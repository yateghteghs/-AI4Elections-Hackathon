/*
 * WCAG 2.2 AA automated scan with axe-core, every page, light and dark mode.
 *   npm install axe-core@4.10.2   (anywhere; pass the path to axe.min.js)
 *   node tests/browser/accessibility.js <dist folder> <path to axe.min.js> [out.json]
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const [dist, axePath, outJson] = process.argv.slice(2);
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; if (!path.extname(p)) p += '.html';
    const f = path.join(dist, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' }[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(res);
  }).listen(5095);
  const b = await chromium.launch();
  const pages = [
    ['Main page with answer, conflict panel and flag form', '/', async (p) => {
      await p.fill('#q', 'What happens if the BVAS fails at my polling unit and is not replaced?'); await p.click('#askBtn');
      await p.fill('#q', 'Who should I vote for?'); await p.click('#askBtn');
      await p.click('.card .flagbtn');
      await p.$$eval('details', ds => ds.forEach(d => { d.open = true; }));
    }],
    ['Main page in Yorùbá', '/', async (p) => { await p.selectOption('#langSel', 'yo'); await p.fill('#q', 'Ta ni kí n dìbò fún?'); await p.click('#askBtn'); }],
    ['Review Desk (demo data)', '/admin?demo', async (p) => { await p.waitForSelector('.tile'); }],
    ['Review Desk sign-in', '/admin', async () => {}],
    ['Privacy notice', '/privacy', async () => {}],
    ['Terms of use', '/terms', async () => {}],
  ];
  const report = [];
  for (const scheme of ['light', 'dark']) {
    for (const [name, url, prep] of pages) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
      const p = await ctx.newPage();
      await p.goto('http://localhost:5095' + url); await prep(p); await p.waitForTimeout(150);
      await p.addScriptTag({ path: axePath });
      const r = await p.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
      const v = r.violations.map(x => ({ id: x.id, impact: x.impact, help: x.help, nodes: x.nodes.length, examples: x.nodes.slice(0, 3).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n').slice(1, 2).join(' ').trim()) }));
      report.push({ page: name, scheme, violations: v, passes: r.passes.length, incomplete: r.incomplete.length });
      console.log(`${scheme.padEnd(5)} ${name.padEnd(52)} violations: ${v.length}  (rules passed: ${r.passes.length}, needs manual review: ${r.incomplete.length})`);
      v.forEach(x => { console.log(`      - [${x.impact}] ${x.id}: ${x.help} (${x.nodes})`); x.examples.forEach(e => console.log('          ' + e.slice(0, 180))); });
      await ctx.close();
    }
  }
  if (outJson) fs.writeFileSync(outJson, JSON.stringify({ ranAt: new Date().toISOString(), axe: require(path.join(path.dirname(axePath), 'package.json')).version, report }, null, 2));
  await b.close(); srv.close();
})();
