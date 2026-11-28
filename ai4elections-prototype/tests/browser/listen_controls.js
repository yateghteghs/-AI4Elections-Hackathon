const { chromium } = require('playwright');
const VOICES = [
  { name: 'Microsoft David - English (United States)', lang: 'en-US', localService: true },
  { name: 'Microsoft Abeo Online (Natural) - English (Nigeria)', lang: 'en-NG', localService: false },
  { name: 'Microsoft Ezinne Online (Natural) - English (Nigeria)', lang: 'en-NG', localService: false },
  { name: 'Google UK English Female', lang: 'en-GB', localService: false },
  { name: 'Bad News', lang: 'en-US', localService: true },
  { name: 'Yoruba Voice', lang: 'yo-NG', localService: true },
];
const mock = `
  window.__spoken = [];
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(t) { this.text = t; } } });
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => ${JSON.stringify(VOICES)},
    speak(u) { window.__spoken.push({ text: u.text, voice: u.voice && u.voice.name, rate: u.rate }); if (window.__spoken.filter(x=>!x.cancel).length === 2 && u.onstart) u.onstart(); },
    cancel() { window.__spoken.push({ cancel: true }); },
    addEventListener() {} } });`;
(async () => {
  const [dist, out] = process.argv.slice(2);
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 900, height: 1100 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(mock);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + dist + '/index.html');
  await p.fill('#q', 'What happens if the BVAS fails at my polling unit and is not replaced?'); await p.click('#askBtn');
  await p.waitForTimeout(300);
  const opts = await p.$$eval('.card .voice-sel option', o => o.map(x => x.textContent));
  console.log('voice menu:', opts.join(' | '));
  console.log('speed buttons:', await p.$$eval('.card .speed button', b => b.map(x => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' ')));
  await p.click('.card .listen-btn'); await p.waitForTimeout(100);
  let sp = await p.evaluate(() => window.__spoken.filter(x => !x.cancel));
  console.log('default voice:', sp[0].voice, '| rate:', sp[0].rate);
  // change speed mid-reading: should restart from current sentence at new rate
  await p.click('.card .speed button[data-rate="slow"]'); await p.waitForTimeout(100);
  const all = await p.evaluate(() => window.__spoken);
  const after = all.slice(all.map(x => !!x.cancel).lastIndexOf(true) + 1);
  console.log('after Slow: resumed with', after.length, 'sentences at rate', after[0].rate, '| first resumed:', after[0].text.slice(0, 50), '| still speaking:', await p.textContent('.card .listen-btn'));
  // choose another voice
  await p.selectOption('.card .voice-sel', 'Google UK English Female'); await p.waitForTimeout(100);
  const all2 = await p.evaluate(() => window.__spoken); const after2 = all2.slice(all2.map(x => !!x.cancel).lastIndexOf(true) + 1);
  console.log('after voice change:', after2[0].voice, after2[0].rate);
  await p.click('.card .listen-btn');
  // remembered after reload
  await p.reload(); await p.fill('#q', 'Is vote buying an offence?'); await p.click('#askBtn'); await p.waitForTimeout(300);
  console.log('after reload: speed', await p.$eval('.card .speed button[aria-pressed="true"]', b => b.textContent), '| voice', await p.$eval('.card .voice-sel', s => s.value));
  await p.evaluate(() => { window.__spoken = []; }); await p.click('.card .listen-btn'); await p.waitForTimeout(100);
  sp = await p.evaluate(() => window.__spoken.filter(x => !x.cancel)); console.log('   reads with:', sp[0].voice, sp[0].rate);
  const card = await p.$('.card'); const box = await card.boundingBox();
  await p.screenshot({ path: out + '/listen-controls.png', clip: { x: box.x, y: box.y, width: box.width, height: 260 } });
  // Yoruba: has yo voice -> menu lists it
  await p.selectOption('#langSel', 'yo'); await p.fill('#q', 'Ta ni kí n dìbò fún?'); await p.click('#askBtn'); await p.waitForTimeout(300);
  console.log('yo menu:', (await p.$$eval('#feed .card:last-child .voice-sel option', o => o.map(x => x.textContent))).join(' | '), '| speed labels:', (await p.$$eval('#feed .card:last-child .speed button', b => b.map(x => x.textContent))).join('/'));
  await p.setViewportSize({ width: 375, height: 800 }); console.log('mobile hscroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('errors:', errs);
  await b.close();
})();
