package com.bakedbar.buildgen;

import androidx.annotation.NonNull;

import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * BakedBar 420.69.41: optional tip jar through Google Play Billing (Play Billing Library 9).
 * Tips are one-time consumable products that unlock nothing. Each completed purchase is consumed
 * right away so the same tip can be bought again. No server, no user data: Google Play handles
 * the payment and the app only learns "purchased / cancelled / pending".
 *
 * JS: Capacitor.Plugins.TipJar.getProducts({ ids }) / .tip({ id }); event "tipResult".
 */
@CapacitorPlugin(name = "TipJar")
public class TipJarPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient billing;
    private final Map<String, ProductDetails> details = new HashMap<>();
    private final Map<String, String> offerTokens = new HashMap<>();
    private final List<Object[]> whenReady = new ArrayList<>(); // {Runnable task, PluginCall call or null}
    private boolean connecting = false;

    @Override
    public void load() {
        billing = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
        // Finish any tip that was paid while the app was closed (or is no longer pending).
        withConnection(this::consumeOutstanding, null);
    }

    @Override
    protected void handleOnDestroy() {
        if (billing != null) billing.endConnection();
    }

    /** Runs task once the billing service is connected; reports failure to call (if any). */
    private void withConnection(Runnable task, PluginCall call) {
        if (billing.isReady()) { task.run(); return; }
        synchronized (whenReady) {
            whenReady.add(new Object[] { task, call });
            if (connecting) return;
            connecting = true;
        }
        billing.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                List<Object[]> tasks;
                synchronized (whenReady) {
                    connecting = false;
                    tasks = new ArrayList<>(whenReady);
                    whenReady.clear();
                }
                boolean ok = result.getResponseCode() == BillingClient.BillingResponseCode.OK;
                for (Object[] t : tasks) {
                    if (ok) ((Runnable) t[0]).run();
                    else if (t[1] != null) ((PluginCall) t[1]).reject("Google Play billing is not available (" + result.getResponseCode() + ")", String.valueOf(result.getResponseCode()));
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                synchronized (whenReady) { connecting = false; }
            }
        });
    }

    @PluginMethod
    public void getProducts(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids == null || ids.length() == 0) { call.reject("No product ids"); return; }
        List<QueryProductDetailsParams.Product> list = new ArrayList<>();
        try {
            for (int i = 0; i < ids.length(); i++) {
                list.add(QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(ids.getString(i))
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build());
            }
        } catch (Exception e) { call.reject("Bad product ids"); return; }
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(list).build();
        withConnection(() -> billing.queryProductDetailsAsync(params, (result, res) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                call.reject("Could not load tips (" + result.getResponseCode() + ")", String.valueOf(result.getResponseCode()));
                return;
            }
            JSArray out = new JSArray();
            for (ProductDetails pd : res.getProductDetailsList()) {
                List<ProductDetails.OneTimePurchaseOfferDetails> offers = pd.getOneTimePurchaseOfferDetailsList();
                if (offers == null || offers.isEmpty()) continue;
                ProductDetails.OneTimePurchaseOfferDetails offer = offers.get(0);
                details.put(pd.getProductId(), pd);
                offerTokens.put(pd.getProductId(), offer.getOfferToken());
                JSObject o = new JSObject();
                o.put("id", pd.getProductId());
                o.put("title", pd.getName());
                o.put("price", offer.getFormattedPrice());
                o.put("priceMicros", offer.getPriceAmountMicros());
                o.put("currency", offer.getPriceCurrencyCode());
                out.put(o);
            }
            JSObject ret = new JSObject();
            ret.put("products", out);
            call.resolve(ret);
        }), call);
    }

    @PluginMethod
    public void tip(PluginCall call) {
        String id = call.getString("id");
        ProductDetails pd = id == null ? null : details.get(id);
        if (pd == null) { call.reject("Tip not loaded yet"); return; }
        BillingFlowParams flow = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(java.util.Collections.singletonList(
                BillingFlowParams.ProductDetailsParams.newBuilder()
                    .setProductDetails(pd)
                    .setOfferToken(offerTokens.get(id))
                    .build()))
            .build();
        withConnection(() -> getActivity().runOnUiThread(() -> {
            BillingResult r = billing.launchBillingFlow(getActivity(), flow);
            if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) call.resolve();
            else call.reject("Could not open Google Play (" + r.getResponseCode() + ")", String.valueOf(r.getResponseCode()));
        }), call);
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        int code = result.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            for (Purchase p : purchases) handlePurchase(p, true);
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            emit("cancelled", null, 0);
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            // A previous tip was never consumed; finish it so this one can go through next time.
            consumeOutstanding();
            emit("error", null, 0);
        } else {
            emit("error", null, 0);
        }
    }

    private void handlePurchase(Purchase p, boolean live) {
        String product = p.getProducts().isEmpty() ? null : p.getProducts().get(0);
        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
            ConsumeParams cp = ConsumeParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build();
            billing.consumeAsync(cp, (r, token) -> {
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) emit("thanks", product, p.getQuantity());
            });
        } else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING && live) {
            emit("pending", product, p.getQuantity());
        }
    }

    private void consumeOutstanding() {
        QueryPurchasesParams q = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build();
        billing.queryPurchasesAsync(q, (r, list) -> {
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK || list == null) return;
            for (Purchase p : list) handlePurchase(p, false);
        });
    }

    private void emit(String status, String product, int quantity) {
        JSObject o = new JSObject();
        o.put("status", status);
        if (product != null) o.put("id", product);
        if (quantity > 0) o.put("quantity", quantity);
        notifyListeners("tipResult", o, true);
    }
}
