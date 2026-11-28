const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const [dist, out] = process.argv.slice(2);
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; if (!path.extname(p)) p += '.html';
    const f = path.join(dist, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end('{}'); }
    res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] }); fs.createReadStream(f).pipe(res);
  }).listen(5079);
  const b = await chromium.launch(); const errs = [];
  // demo
  const d = await b.newPage({ viewport: { width: 1100, height: 900 } });
  d.on('pageerror', e => errs.push('demo: ' + e.message));
  await d.goto('http://localhost:5079/admin?demo');
  await d.waitForSelector('#teamPanel tr[data-id]');
  console.log('demo team rows:', await d.$$eval('#teamPanel tbody tr', r => r.length), '| who:', await d.textContent('#who'));
  await d.fill('#inviteEmail', 'new.reviewer@example.org'); await d.click('#inviteBtn'); await d.waitForTimeout(100);
  console.log('demo invite:', await d.textContent('#teamMsg'), '| rows:', await d.$$eval('#teamPanel tbody tr', r => r.length));
  await d.click('#teamPanel tr:nth-child(2) .remove'); console.log('first click label:', await d.textContent('#teamPanel tr:nth-child(2) .remove'));
  await d.click('#teamPanel tr:nth-child(2) .remove'); await d.waitForTimeout(100);
  console.log('after confirm:', await d.textContent('#teamMsg'), '| rows:', await d.$$eval('#teamPanel tbody tr', r => r.length));
  await d.evaluate(() => document.getElementById('teamPanel').scrollIntoView());
  await d.screenshot({ path: out + '/team.png' });
  // real, super admin
  const ctx = await b.newContext(); const q = await ctx.newPage();
  q.on('pageerror', e => errs.push('real: ' + e.message));
  const now = new Date().toISOString(); const calls = [];
  await q.route('https://example.supabase.co/**', async (route) => {
    const u = new URL(route.request().url()); const json = (o, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname === '/auth/v1/user') return json({ email: 'boss@example.org' });
    if (u.pathname === '/rest/v1/reviewers') return json([{ email: 'boss@example.org', role: 'super_admin' }]);
    if (u.pathname === '/rest/v1/flags') return json([]);
    return json([]);
  });
  let team = [{ user_id: '11111111-1111-1111-1111-111111111111', email: 'boss@example.org', role: 'super_admin', added_at: now }, { user_id: '22222222-2222-2222-2222-222222222222', email: 'rev@example.org', role: 'reviewer', added_at: now, invited_by: 'boss@example.org' }];
  await q.route('http://localhost:5079/api/team', async (route) => {
    const r = route.request(); calls.push(r.method() + ' ' + (r.postData() || '') + ' auth=' + (r.headers().authorization || '').slice(0, 14));
    const body = r.postData() ? JSON.parse(r.postData()) : null;
    if (body && body.action === 'role') team = team.map(m => m.user_id === body.user_id ? { ...m, role: body.role } : m);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ me: team[0], members: team, message: body ? 'Done: ' + body.action : '' }) });
  });
  await q.goto('http://localhost:5079/admin#access_token=USERTOKEN&refresh_token=R&expires_in=3600');
  await q.waitForSelector('#teamPanel tr[data-id]');
  console.log('real: panel visible:', await q.isVisible('#teamPanel'), '| who:', await q.textContent('#who'));
  await q.selectOption('#teamPanel tr:nth-child(2) .teamrole', 'super_admin'); await q.waitForTimeout(200);
  console.log('real: role change msg:', await q.textContent('#teamMsg'));
  console.log('api calls:\n  ' + calls.join('\n  '));
  // real, ordinary reviewer: panel hidden
  const ctx2 = await b.newContext(); const r2 = await ctx2.newPage();
  await r2.route('https://example.supabase.co/**', route => { const u = new URL(route.request().url()); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(u.pathname === '/auth/v1/user' ? { email: 'rev@example.org' } : u.pathname === '/rest/v1/reviewers' ? [{ email: 'rev@example.org', role: 'reviewer' }] : []) }); });
  await r2.goto('http://localhost:5079/admin#access_token=T2&refresh_token=R&expires_in=3600'); await r2.waitForSelector('.tile');
  console.log('reviewer: team panel visible?', await r2.isVisible('#teamPanel'));
  // super admin but server key not configured
  const ctx3 = await b.newContext(); const r3 = await ctx3.newPage();
  await r3.route('https://example.supabase.co/**', route => { const u = new URL(route.request().url()); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(u.pathname === '/auth/v1/user' ? { email: 'boss@example.org' } : u.pathname === '/rest/v1/reviewers' ? [{ email: 'boss@example.org', role: 'super_admin' }] : []) }); });
  await r3.route('http://localhost:5079/api/team', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ code: 'not_configured', error: 'x' }) }));
  await r3.goto('http://localhost:5079/admin#access_token=T3&refresh_token=R&expires_in=3600'); await r3.waitForTimeout(800);
  console.log('not configured msg:', await r3.textContent('#teamMsg'), '| invite form hidden:', await r3.$eval('#inviteForm', f => f.hidden));
  // before 003 migration: role column missing -> falls back
  const ctx4 = await b.newContext(); const r4 = await ctx4.newPage();
  await r4.route('https://example.supabase.co/**', route => { const u = new URL(route.request().url()); if (u.pathname === '/rest/v1/reviewers' && u.search.includes('role')) return route.fulfill({ status: 400, body: '{"message":"column reviewers.role does not exist"}' }); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(u.pathname === '/auth/v1/user' ? { email: 'old@example.org' } : u.pathname === '/rest/v1/reviewers' ? [{ email: 'old@example.org' }] : []) }); });
  await r4.goto('http://localhost:5079/admin#access_token=T4&refresh_token=R&expires_in=3600'); await r4.waitForSelector('.tile');
  console.log('without 003: dashboard loads:', await r4.isVisible('#dash'), '| team hidden:', !(await r4.isVisible('#teamPanel')));
  await d.setViewportSize({ width: 375, height: 800 }); console.log('mobile hscroll:', await d.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
