const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const [dist, out] = process.argv.slice(2);
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; if (!path.extname(p)) p += '.html';
    const f = path.join(dist, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] }); fs.createReadStream(f).pipe(res);
  }).listen(5091);
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 2, permissions: ['microphone'] });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5091/');
  console.log('mic button visible:', await p.isVisible('#micBtn'), '| tip:', await p.textContent('#kbdTip'));
  // Hausa selected -> Hausa model
  await p.selectOption('#langSel', 'ha');
  await p.click('#micBtn'); await p.waitForTimeout(2500);
  console.log('while recording:', await p.textContent('#micBtn'), '|', await p.textContent('#voiceStatus'));
  await p.click('#micBtn');
  await p.waitForFunction(() => document.getElementById('q').value.length > 0, null, { timeout: 30000 });
  console.log('question box:', await p.inputValue('#q'), '| status:', await p.textContent('#voiceStatus'));
  const form = await p.$('#askForm'); const box = await form.boundingBox();
  await p.screenshot({ path: out + '/voice-input.png', clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, 300) } });
  // Auto language -> English model + hint
  await p.selectOption('#langSel', 'auto'); await p.fill('#q', '');
  await p.click('#micBtn'); await p.waitForTimeout(1200);
  console.log('auto hint:', (await p.textContent('#voiceStatus')).slice(-70));
  await p.click('#micBtn'); await p.waitForFunction(() => document.getElementById('q').value.length > 0, null, { timeout: 30000 });
  console.log('auto -> ', await p.inputValue('#q'));
  // server down -> friendly error
  const ctx2 = await b.newContext({ permissions: ['microphone'] }); const p2 = await ctx2.newPage();
  await p2.route('http://127.0.0.1:7861/**', r => r.abort());
  await p2.goto('http://localhost:5091/'); await p2.click('#micBtn'); await p2.waitForTimeout(800); await p2.click('#micBtn');
  await p2.waitForFunction(() => /isn't working|no dey work/.test(document.getElementById('voiceStatus').textContent), null, { timeout: 15000 });
  console.log('server down:', await p2.textContent('#voiceStatus'), '| button usable again:', !(await p2.$eval('#micBtn', b => b.disabled)));
  // mic denied
  const ctx3 = await b.newContext({ permissions: [] }); const p3 = await ctx3.newPage();
  await p3.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('denied')); });
  await p3.goto('http://localhost:5091/'); await p3.click('#micBtn'); await p3.waitForTimeout(300);
  console.log('mic denied:', await p3.textContent('#voiceStatus'));
  await p.setViewportSize({ width: 375, height: 800 }); console.log('mobile hscroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
