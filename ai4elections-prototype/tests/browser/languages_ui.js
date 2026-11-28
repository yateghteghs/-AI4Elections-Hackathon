const { chromium } = require('playwright');
(async () => {
  const [dist, out] = process.argv.slice(2);
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 1000, height: 1300 } });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + dist + '/index.html');
  console.log('menu:', (await p.$$eval('#langSel option', o => o.map(x => x.textContent))).join(' | '));
  const cases = [
    ['yo', 'Ọmọ ọdún mélòó ni mo gbọ́dọ̀ jẹ́ kí n tó lè dìbò?'],
    ['ig', 'Onye ka m ga-atụrụ vootu?'],
    ['ha', "Me zai faru idan na'urar BVAS ta lalace a rumfar zaɓe?"],
    ['tiv', 'Can I vote if I am 17?'],
  ];
  for (const [code, q] of cases) {
    await p.selectOption('#langSel', code);
    await p.fill('#q', q); await p.click('#askBtn'); await p.waitForTimeout(150);
    const card = await p.$('#feed .card:last-child');
    const tags = await card.$$eval('.meta .tag', t => t.slice(0, 4).map(x => x.textContent).join(' / '));
    console.log(`[${code}] label="${await p.textContent('label[for=q]')}" | notice="${(await p.textContent('#langNotice')).slice(0, 60)}" | card: ${tags} | text: ${(await card.$eval('.answer-text', e => e.textContent)).slice(0, 70)} | flag btn: ${await card.$eval('.flagbtn', e => e.textContent)}`);
  }
  await p.selectOption('#langSel', 'ha');
  await p.screenshot({ path: out + '/lang-ha.png' });
  await p.selectOption('#langSel', 'auto');
  await p.fill('#q', 'Wa zan zaɓa a zaɓen shugaban ƙasa?'); await p.click('#askBtn'); await p.waitForTimeout(150);
  console.log('[auto] UI label stays:', await p.textContent('label[for=q]'), '| answer:', (await p.$eval('#feed .card:last-child .answer-text', e => e.textContent)).slice(0, 60));
  await p.reload(); console.log('remembered choice after reload:', await p.$eval('#langSel', s => s.value));
  await p.setViewportSize({ width: 375, height: 800 }); await p.selectOption('#langSel', 'yo');
  console.log('mobile hscroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  await p.screenshot({ path: out + '/lang-yo-mobile.png' });
  const a = await b.newPage({ viewport: { width: 1200, height: 900 } }); a.on('pageerror', e => errs.push('admin: ' + e.message));
  await a.goto('file://' + dist + '/admin.html?demo'); await a.waitForSelector('.tile');
  console.log('admin tile:', await a.$$eval('.tile', t => t.map(x => x.textContent.replace(/\s+/g, ' ')).find(x => /English/.test(x))));
  console.log('errors:', errs);
  await b.close();
})();
