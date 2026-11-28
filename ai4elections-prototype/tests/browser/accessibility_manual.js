/* WCAG 2.2 checks axe-core can't do on its own: target size (2.5.8), reflow at 320 px (1.4.10),
   keyboard-only use (2.1.1) and a visible focus indicator (2.4.7). */
const { chromium } = require('playwright');
(async () => {
  const dist = process.argv[2];
  const b = await chromium.launch();
  for (const page of ['index.html', 'admin.html?demo', 'privacy.html', 'terms.html']) {
    const p = await b.newPage({ viewport: { width: 320, height: 700 } });
    await p.goto('file://' + dist + '/' + page);
    if (page === 'index.html') { await p.fill('#q', 'Is vote buying an offence?'); await p.click('#askBtn'); }
    await p.waitForTimeout(200);
    const small = await p.$$eval('button, a, select, input, textarea, summary', els => els.filter(e => {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') return false;
      const inline = e.tagName === 'A' && getComputedStyle(e).display === 'inline';   // links in running text are exempt
      return !inline && (r.width < 24 || r.height < 24);
    }).map(e => e.tagName + (e.className ? '.' + String(e.className).split(' ')[0] : '') + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)));
    const hscroll = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    console.log(page.padEnd(16), '| reflow at 320px:', hscroll ? 'FAIL (scrolls sideways)' : 'ok', '| targets under 24px:', small.length ? small.join(', ') : 'none');
  }
  // keyboard only: type a question, press Enter, Tab to the Listen/flag buttons, check focus is visible
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto('file://' + dist + '/index.html');
  await p.focus('#q'); await p.keyboard.type('Can I vote if I am 17?'); await p.keyboard.press('Enter');
  await p.waitForSelector('.card');
  const seen = []; let visibleFocus = true;
  for (let i = 0; i < 120; i++) {
    await p.keyboard.press('Tab');
    const f = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { tag: e.tagName, cls: String(e.className || '').split(' ').join('.'), text: (e.textContent || e.value || '').trim().slice(0, 20), outline: cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px' }; });
    seen.push(f.tag + (f.cls ? '.' + f.cls : '') + (f.text ? '(' + f.text + ')' : ''));
    if (!f.outline && f.tag !== 'BODY') visibleFocus = false;
  }
  const reached = (re) => seen.some(s => re.test(s));
  console.log('keyboard: answer shown after Enter: yes | reached flag button:', reached(/flagbtn/), '| reached 👍:', reached(/rate/), '| reached source details:', reached(/SUMMARY/), '| focus always visible:', visibleFocus);
  await b.close();
})();
