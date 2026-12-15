/* Headless smoke test of www/ with its CSP, served over http://127.0.0.1 (same-origin like Capacitor's https://localhost).
   Usage: node tests-smoke/smoke.js [outDir] */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const WWW = path.resolve(__dirname, '..', 'www');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'out'));
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const NOTICE = '© ArenaNet LLC. All rights reserved. NCSOFT, ArenaNet, Guild Wars, Guild Wars 2, GW2, Heart of Thorns, Path of Fire, End of Dragons, Secrets of the Obscure, Janthir Wilds, Visions of Eternity, and all associated logos, designs, and composite marks are trademarks or registered trademarks of NCSOFT Corporation. All other trademarks are the property of their respective owners.';
const DISCLAIMER = 'BakedBar is an unofficial, fan-made tool. It is not affiliated with, endorsed, sponsored, or approved by ArenaNet, LLC or NCSOFT Corporation.';
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = path.join(WWW, u === '/' ? 'index.html' : u);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
const results = []; const ok = (name, pass, info) => { results.push({ name, pass: !!pass, info: info || '' }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info ? ' :: ' + info : '')); };
function gwOutside(text) {
  let t = text.split(NOTICE).join(' ').split(DISCLAIMER).join(' ');
  const re = /guild ?wars|guildwars|gwbge|gw build|\bGW\b/gi; const hits = []; let m;
  while ((m = re.exec(t))) hits.push(t.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' '));
  return hits;
}
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
  const errors = [], cspv = [], notFound = [];
  async function newPage(vp) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: vp.width < 900, hasTouch: vp.width < 900 });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('response', r => { if (r.status() >= 400) notFound.push(r.status() + ' ' + r.url()); });
    await page.addInitScript(() => { document.addEventListener('securitypolicyviolation', e => { (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + e.blockedURI); }); });
    return page;
  }
  // Galaxy Z Fold 4 cover screen (~904x2316 px @ ~2.6) ≈ 344x882 CSS px; inner screen ≈ 673x841 CSS px
  for (const [label, vp] of [['fold-cover', { width: 344, height: 882 }], ['fold-inner', { width: 673, height: 841 }], ['desktop', { width: 1280, height: 900 }]]) {
    const page = await newPage(vp);
    await page.goto(base + 'index.html', { waitUntil: 'load' });
    ok(`${label}: title`, (await page.title()) === 'BakedBar: Build Generator', await page.title());
    ok(`${label}: header`, (await page.textContent('header h1')).trim() === 'BakedBar' && /Build Generator/.test(await page.textContent('header')), (await page.textContent('header h1')).trim());
    await page.click('#generate');
    await page.waitForFunction(() => document.querySelectorAll('#team .sk img, #cards article.card, #team [data-member]').length > 0, null, { timeout: 120000 });
    await page.waitForFunction(() => !document.querySelector('.go-row.generating'), null, { timeout: 180000 });
    await page.waitForTimeout(500);
    const party = await page.evaluate(() => ({ members: document.querySelectorAll('#cards article.card').length, team: document.querySelectorAll('#team [data-member]').length, imgs: document.querySelectorAll('img').length, imgsNoAlt: [...document.querySelectorAll('.sk img')].filter(i => !i.getAttribute('alt')).length, status: (document.getElementById('status') || {}).textContent || '' }));
    ok(`${label}: Generate produces a party`, party.members >= 4 || party.team >= 4, JSON.stringify(party));
    ok(`${label}: skill icons have alt text`, party.imgsNoAlt === 0, 'missing alt: ' + party.imgsNoAlt);
    const brokenImgs = await page.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.src).map(i => i.src).slice(0, 5));
    ok(`${label}: no broken images`, brokenImgs.length === 0, brokenImgs.join(', '));
    await page.screenshot({ path: path.join(OUT, `party-${label}.png`) });
    // visible text check on main page with About closed
    const vis = await page.evaluate(() => document.body.innerText);
    ok(`${label}: visible text has no GW mentions outside notice/disclaimer`, gwOutside(vis).length === 0, gwOutside(vis).join(' | '));
    // About
    await page.click('#aboutBtn');
    await page.waitForSelector('#aboutDlg:not([hidden])');
    const about = await page.evaluate(() => document.getElementById('aboutDlg').innerText);
    ok(`${label}: About shows notice`, about.includes(NOTICE));
    ok(`${label}: About shows disclaimer`, about.includes(DISCLAIMER));
    const aboutHits = gwOutside(about).filter(h => !/wiki\.guildwars\.com|gw-memorial\.net/.test(h));
    ok(`${label}: About text has no other GW mentions (credits domains excepted)`, aboutHits.length === 0, gwOutside(about).join(' | '));
    if (label === 'fold-cover') {
      await page.screenshot({ path: path.join(OUT, 'about.png') });
    }
    if (label === 'desktop') await page.screenshot({ path: path.join(OUT, 'about-desktop.png') });
    await page.keyboard.press('Escape');
    ok(`${label}: About closes`, await page.evaluate(() => document.getElementById('aboutDlg').hidden));
    // How to Use guide text
    await page.click('#howTo');
    const guide = await page.evaluate(() => document.getElementById('guide').innerText);
    ok(`${label}: guide has no GW mentions`, gwOutside(guide).length === 0, gwOutside(guide).join(' | '));
    await page.keyboard.press('Escape');
    // Privacy page via footer button
    await page.click('#privacyBtn');
    await page.waitForURL(/privacy\.html/);
    const priv = await page.evaluate(() => document.body.innerText);
    ok(`${label}: privacy has notice + disclaimer`, priv.includes(NOTICE) && priv.includes(DISCLAIMER));
    ok(`${label}: privacy has no other GW mentions`, gwOutside(priv).length === 0, gwOutside(priv).join(' | '));
    ok(`${label}: privacy names BakedBar, email, date`, /BakedBar/.test(priv) && /alphametagamma420@gmail\.com/.test(priv) && /December 5, 2026/.test(priv));
    if (label === 'fold-cover') await page.screenshot({ path: path.join(OUT, 'privacy.png'), fullPage: false });
    await page.click('#backToApp');
    await page.waitForURL(/index\.html|\/$/);
    await page.waitForSelector('#generate');
    const csp = await page.evaluate(() => window.__csp || []);
    cspv.push(...csp.map(x => label + ': ' + x));
    await page.context().close();
  }
  ok('no console errors / page errors', errors.length === 0, errors.slice(0, 10).join(' || '));
  ok('no CSP violations', cspv.length === 0, cspv.slice(0, 10).join(' || '));
  ok('no 4xx/5xx requests', notFound.length === 0, notFound.slice(0, 10).join(' || '));
  fs.writeFileSync(path.join(OUT, 'smoke-results.json'), JSON.stringify({ results, errors, cspv, notFound }, null, 2));
  await browser.close(); srv.close();
  const failed = results.filter(r => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
