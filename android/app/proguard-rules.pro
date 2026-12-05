# BakedBar R8 rules (Capacitor-safe).
# Capacitor core and plugins ship their own consumer rules; these add belt-and-braces keeps for the
# reflection Capacitor uses (plugin classes are loaded by name from capacitor.plugins.json, plugin methods
# are found via annotations, and the JS bridge uses @JavascriptInterface).
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,JavascriptInterface
-keep class com.getcapacitor.** { *; }
-keep interface com.getcapacitor.** { *; }
-keep class com.capacitorjs.plugins.** { *; }
-keep class io.ionic.libs.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class * extends com.getcapacitor.Plugin { *; }
-keep class com.bakedbar.buildgen.MainActivity { *; }
# Cordova compatibility layer bundled by Capacitor (no Cordova plugins are used).
-keep class org.apache.cordova.** { *; }
-dontwarn org.apache.cordova.**
# Keep line numbers for readable Play Console crash stack traces (mapping.txt is uploaded with the bundle).
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Play Billing Library ships its own consumer rules; keep the local tip-jar plugin (found by annotation).
-keep class com.bakedbar.buildgen.TipJarPlugin { *; }
