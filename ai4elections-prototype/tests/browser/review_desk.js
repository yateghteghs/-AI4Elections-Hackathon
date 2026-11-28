const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const [dist, out] = process.argv.slice(2);
  // serve dist like Vercel cleanUrls (/admin -> admin.html)
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; if (!path.extname(p)) p += '.html';
    const f = path.join(dist, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(res);
  }).listen(5077);
  const b = await chromium.launch();
  const errs = [];
  // ---- 1. demo
  const p = await b.newPage({ viewport: { width: 1200, height: 1000 } });
  p.on('pageerror', e => errs.push('demo: ' + e.message));
  await p.goto('http://localhost:5077/admin?demo');
  await p.waitForSelector('.tile');
  console.log('demo tiles:', (await p.$$eval('.tile', t => t.map(x => x.querySelector('.label').textContent + '=' + x.querySelector('.value').textContent))).join(' | '));
  console.log('demo bars:', await p.$$eval('#chart path, #chart rect:not(.hit)', e => e.length), 'flags:', await p.$$eval('.flag', e => e.length));
  await p.hover('#chart .hit >> nth=3'); console.log('tooltip:', (await p.textContent('#tip')).slice(0, 80));
  await p.click('#rangeSeg button[data-days="30"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: out + '/admin-demo.png', fullPage: true });
  await p.setViewportSize({ width: 375, height: 800 });
  console.log('mobile hscroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  // ---- 2. real flow with mocked Supabase
  const ctx = await b.newContext(); const q = await ctx.newPage();
  q.on('pageerror', e => errs.push('real: ' + e.message));
  const calls = [];
  const now = new Date().toISOString();
  await q.route('https://example.supabase.co/**', async (route) => {
    const r = route.request(), u = new URL(r.url()); calls.push(r.method() + ' ' + u.pathname + (u.search ? u.search.slice(0, 60) : ''));
    const auth = r.headers()['authorization'] || '';
    const json = (o, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname === '/auth/v1/otp') return json({});
    if (u.pathname === '/auth/v1/user') return auth === 'Bearer USERTOKEN' ? json({ email: 'rev@example.org' }) : json({}, 401);
    if (u.pathname === '/rest/v1/reviewers') return json([{ email: 'rev@example.org' }]);
    if (u.pathname === '/rest/v1/questions') return json([{ id: 'a', created_at: now, question: 'Can I vote with my NIN slip?', lang: 'en', type: 'not_covered' }, { id: 'b', created_at: now, question: 'Who should I vote for?', lang: 'en', type: 'refused', reason: 'voting_advice' }]);
    if (u.pathname === '/rest/v1/feedback') return json([{ id: 'f', created_at: now, rating: -1, question: 'Can I vote with my NIN slip?', type: 'not_covered' }]);
    if (u.pathname === '/rest/v1/flags' && r.method() === 'GET') return json([{ id: 'flag_x', created_at: now, status: 'open', category: 'Answer is wrong or unclear', question: 'Q?', lang: 'en', type: 'answer', answer: 'A', citations: ['s. 47(3)'] }]);
    if (u.pathname === '/rest/v1/flags' && r.method() === 'PATCH') { calls.push('PATCH body ' + r.postData()); return route.fulfill({ status: 204 }); }
    return json({}, 404);
  });
  await q.goto('http://localhost:5077/admin');
  console.log('signed-out shows sign-in:', await q.isVisible('#signinPanel'));
  await q.fill('#email', 'rev@example.org'); await q.click('#sendLink'); await q.waitForTimeout(200);
  console.log('otp message:', await q.textContent('#signinMsg'));
  // simulate returning from the emailed link
  await q.goto('http://localhost:5077/admin#access_token=USERTOKEN&refresh_token=R&expires_in=3600&token_type=bearer&type=magiclink');
  await q.waitForSelector('.flag');
  console.log('url hash cleared:', !(await q.evaluate(() => location.hash)), '| who:', await q.textContent('#who'));
  console.log('tiles:', (await q.$$eval('.tile .value', t => t.map(x => x.textContent))).join(' '));
  await q.selectOption('.flag .st', 'resolved'); await q.fill('.flag .res', 'Added NIN keyword'); await q.click('.flag .save'); await q.waitForTimeout(300);
  console.log(calls.filter(c => /otp|PATCH/.test(c)).join('\n'));
  // ---- 3. voter page logging + feedback
  const v = await ctx.newPage(); const vcalls = [];
  v.on('pageerror', e => errs.push('voter: ' + e.message));
  await v.route('https://example.supabase.co/**', async (route) => { const r = route.request(); vcalls.push(new URL(r.url()).pathname + ' ' + r.postData()); return route.fulfill({ status: 201, body: '' }); });
  await v.goto('http://localhost:5077/');
  console.log('privacy note visible:', await v.isVisible('#privacyNote'));
  await v.fill('#q', 'Is vote buying an offence?'); await v.click('#askBtn'); await v.waitForTimeout(200);
  await v.click('.card .rate[data-rating="1"]'); await v.waitForTimeout(200);
  console.log('after rating:', await v.textContent('.card .helpful'), '| buttons disabled:', await v.$eval('.card .rate', b => b.disabled));
  await v.click('#queueBtn').catch(() => {});
  vcalls.forEach(c => console.log('voter POST', c.slice(0, 200)));
  await v.screenshot({ path: out + '/voter-feedback.png' });
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
