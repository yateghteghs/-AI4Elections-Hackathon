const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
(async () => {
  const [dist, out] = process.argv.slice(2);
  let bytes = 0;
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; if (!path.extname(p)) p += '.html';
    const f = path.join(dist, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    const body = fs.readFileSync(f), gz = /gzip/.test(req.headers['accept-encoding'] || '') && !/\.png$/.test(f);
    const data = gz ? zlib.gzipSync(body, { level: 9 }) : body; bytes += data.length;
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', ...(gz ? { 'Content-Encoding': 'gzip' } : {}), 'Cache-Control': 'no-cache' }); res.end(data);
  }).listen(5093);
  const b = await chromium.launch(); const errs = [];

  // 1. offline after first visit
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5093/');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload(); await p.evaluate(() => navigator.serviceWorker.ready);
  console.log('service worker active:', await p.evaluate(() => !!navigator.serviceWorker.controller));
  const cached = await p.evaluate(async () => { const k = await caches.keys(); const c = await caches.open(k[0]); return (await c.keys()).length; });
  console.log('files cached for offline:', cached);
  await ctx.setOffline(true);
  await p.reload({ waitUntil: 'load' });
  console.log('offline reload title:', await p.title(), '| offline notice:', (await p.textContent('#offlineNotice')).slice(0, 60));
  await p.fill('#q', 'What happens if the BVAS fails at my polling unit and is not replaced?'); await p.click('#askBtn');
  console.log('offline answer:', (await p.textContent('.card .answer-text')).slice(0, 70), '| conflict panel:', await p.$$eval('.conflict', e => e.length));
  await p.goto('http://localhost:5093/privacy'); console.log('offline privacy page:', await p.title());
  await p.goto('http://localhost:5093/'); await p.selectOption('#langSel', 'ha'); console.log('offline notice in Hausa:', (await p.textContent('#offlineNotice')).slice(0, 50));
  await p.screenshot({ path: out + '/offline.png' });
  await ctx.close();

  // 2. first visit on slow networks + slow CPU
  const profiles = {
    '2G (250 kbps, 300 ms)': { downloadThroughput: 250e3 / 8, uploadThroughput: 50e3 / 8, latency: 300 },
    'slow 3G (400 kbps, 400 ms)': { downloadThroughput: 400e3 / 8, uploadThroughput: 400e3 / 8, latency: 400 },
    'fast 3G (1.6 Mbps, 150 ms)': { downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8, latency: 150 },
  };
  for (const [name, net] of Object.entries(profiles)) {
    const c = await b.newContext({ viewport: { width: 360, height: 740 } }); const pg = await c.newPage();
    const cdp = await c.newCDPSession(pg);
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, ...net });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    bytes = 0; const t0 = Date.now();
    await pg.goto('http://localhost:5093/', { waitUntil: 'domcontentloaded', timeout: 180000 });
    const tDom = Date.now() - t0;
    await pg.waitForFunction(() => document.querySelectorAll('#chips .chip').length > 0, null, { timeout: 180000 });
    const tReady = Date.now() - t0;
    const tq = Date.now(); await pg.fill('#q', 'Can I vote if I am 17?'); await pg.click('#askBtn'); await pg.waitForSelector('.card'); const tAns = Date.now() - tq;
    console.log(`${name}: transferred ${(bytes / 1024).toFixed(0)} KB | page shown ${(tDom / 1000).toFixed(1)}s | ready to ask ${(tReady / 1000).toFixed(1)}s | answer in ${tAns} ms (4x slower CPU)`);
    await c.close();
  }
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
