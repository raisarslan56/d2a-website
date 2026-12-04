// End-to-end smoke test of the built site (run after `pnpm build`).
// Starts the production worker locally with a throwaway database, then checks
// admin sign-in, the dashboard, uploads of several file types, publishing,
// inquiries, password changes and sign-out. Never touches the hosted site.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
process.env.WRANGLER_SEND_METRICS = 'false';
const PORT = 8799;
const BASE = `http://127.0.0.1:${PORT}`;
// Outside the project so the dev server's file watcher never reloads mid-test.
const STATE = path.join(tmpdir(), 'd2a-smoke-state-' + process.pid);
const wrangler = ['--import', './scripts/sites-env.mjs', './node_modules/wrangler/bin/wrangler.js'];
const config = ['--config', 'dist/server/wrangler.json', '--persist-to', STATE];

function run(args) {
  const result = spawnSync(process.execPath, [...wrangler, ...args], { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });
  if (result.status !== 0) throw new Error('wrangler ' + args.join(' ') + ' failed:\n' + result.stdout);
}

rmSync(STATE, { recursive: true, force: true });
for (const file of readdirSync('drizzle').filter(f => f.endsWith('.sql')).sort()) run(['d1', 'execute', 'DB', '--local', ...config, '--file', 'drizzle/' + file]);

const PASSWORD = 'Smoke-Test-Pass-2026';
const salt = randomBytes(16);
const hash = `pbkdf2_sha256$100000$${salt.toString('base64')}$${pbkdf2Sync(PASSWORD, salt, 100000, 32, 'sha256').toString('base64')}`;
const now = new Date().toISOString();
// The seeded administrator (migration 0005) must exist; give it a known test password.
run(['d1', 'execute', 'DB', '--local', ...config, '--command', `UPDATE admin_users SET password_hash='${hash}', updated_at='${now}' WHERE username='admin' AND email='info@d2a.pro'`]);

const server = spawn(process.execPath, [...wrangler, 'dev', ...config, '--local', '--ip', '127.0.0.1', '--port', String(PORT), '--inspector-port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = '';
server.stdout.on('data', d => { serverLog += d; });
server.stderr.on('data', d => { serverLog += d; });

let passed = 0;
const check = async (name, fn) => {
  try { await fn(); passed++; console.log('  ✓ ' + name); }
  catch (error) { console.error('  ✗ ' + name); throw error; }
};
const req = async (path, options = {}) => {
  for (let attempt = 0; ; attempt++) {
    let response;
    // The local dev server occasionally stalls; time out and retry instead of hanging the whole run.
    try { response = await fetch(BASE + path, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...options }); }
    catch (error) { if (attempt < 3) { await new Promise(r => setTimeout(r, 2000)); continue; } throw error; }
    // The local dev server occasionally reloads; it then answers 503 without running the worker.
    if (response.status === 503 && attempt < 3 && /restarted mid-request/.test(await response.clone().text())) { await new Promise(r => setTimeout(r, 1500)); continue; }
    return response;
  }
};
const json = (path, body, cookie, extra = {}) => req(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: BASE, ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: JSON.stringify(body) });
const cookieFrom = response => (response.headers.get('set-cookie') || '').split(';')[0];
const isRedirectToLogin = async response => {
  if (response.status >= 300 && response.status < 400) return (response.headers.get('location') || '').includes('/admin/login');
  const body = await response.text();
  return !body.includes('dash-kpis') && body.includes('/admin/login');
};

try {
  const started = Date.now();
  for (;;) {
    try { if ((await fetch(BASE + '/')).status < 500) break; } catch { /* starting */ }
    if (Date.now() - started > 90000) throw new Error('Server did not start.\n' + serverLog);
    await new Promise(r => setTimeout(r, 1000));
  }
  console.log('Smoke test against ' + BASE);

  await check('public pages render with the WeChat button', async () => {
    for (const path of ['/', '/services', '/projects', '/about', '/contact']) {
      const r = await req(path); assert.equal(r.status, 200, path);
      const html = await r.text(); assert.match(html, /WeChat/, path + ' has WeChat');
    }
  });
  await check('admin pages redirect signed-out visitors to the login page', async () => {
    for (const path of ['/admin', '/admin/projects', '/admin/inquiries', '/admin/account']) assert(await isRedirectToLogin(await req(path)), path);
  });
  await check('forged identity headers do not grant access', async () => {
    const r = await req('/admin', { headers: { 'oai-authenticated-user-id': 'x', 'oai-authenticated-user-email': 'info@d2a.pro' } });
    assert(await isRedirectToLogin(r));
    assert.equal((await req('/api/admin/stats', { headers: { 'oai-authenticated-user-id': 'x', 'oai-authenticated-user-email': 'info@d2a.pro' } })).status, 401);
  });
  await check('login page renders', async () => {
    const r = await req('/admin/login'); assert.equal(r.status, 200); assert.match(await r.text(), /Administrator sign-in/);
  });
  await check('wrong password and cross-site sign-in are rejected', async () => {
    assert.equal((await json('/api/admin/login', { identifier: 'admin', password: 'wrong-password' })).status, 401);
    assert.equal((await json('/api/admin/login', { identifier: 'admin', password: PASSWORD }, '', { Origin: 'https://evil.example' })).status, 403);
  });

  let cookie = '';
  await check('sign in with username and with email', async () => {
    let r = await json('/api/admin/login', { identifier: 'admin', password: PASSWORD });
    assert.equal(r.status, 200, await r.clone().text());
    const header = r.headers.get('set-cookie') || '';
    assert.match(header, /d2a_admin_session=/); assert.match(header, /HttpOnly/i);
    r = await json('/api/admin/login', { identifier: 'INFO@d2a.pro', password: PASSWORD });
    assert.equal(r.status, 200);
    cookie = cookieFrom(r);
  });
  const authed = (path, options = {}) => req(path, { ...options, headers: { Cookie: cookie, Origin: BASE, ...(options.headers || {}) } });

  await check('signed-in admin pages render', async () => {
    let r = await authed('/admin'); assert.equal(r.status, 200); assert.match(await r.text(), /Dashboard/);
    for (const path of ['/admin/projects', '/admin/inquiries', '/admin/account']) { r = await authed(path); assert.equal(r.status, 200, path); }
    r = await authed('/admin/login'); assert(r.status >= 300 && r.status < 400 || !(await r.text()).includes('Administrator sign-in'), 'signed-in users skip the login page');
  });

  let stats;
  await check('dashboard statistics start empty', async () => {
    const r = await authed('/api/admin/stats'); assert.equal(r.status, 200);
    stats = await r.json();
    assert.equal(stats.projects.total, 0); assert.equal(stats.email.address, 'info@d2a.pro'); assert.equal(stats.inquiries.weekly.length, 12);
  });

  const input = { slug: 'smoke-sales-dashboard', title: 'Smoke sales dashboard', category: 'Analytics & BI', summary: 'A finished sales dashboard for testing.', description: 'This project checks uploads of several formats and publishing to the website.', organization: '', tools: 'Python, Power BI', outcome: '', note: '', steps: [], chartType: 'bars', chartTitle: '', chartData: [], isSample: false, featured: true, status: 'draft', primaryAssetId: null, coverAssetId: null };
  let project;
  await check('create a draft project', async () => {
    const r = await authed('/api/admin/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    assert.equal(r.status, 201, await r.clone().text()); project = (await r.json()).project;
  });

  const upload = async (name, contents, type) => {
    const form = new FormData(); form.append('file', new File([contents], name, { type }));
    return authed('/api/admin/projects/' + project.id + '/assets', { method: 'POST', body: form });
  };
  const assets = {};
  await check('upload files of any extension', async () => {
    const files = [
      ['report.pdf', '%PDF-1.4\nSmoke report\n%%EOF', 'application/pdf'],
      ['dashboard.html', '<!doctype html><html><body><h1>Smoke dashboard</h1></body></html>', 'text/html'],
      ['proposal.docx', randomBytes(400), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ['analysis.ipynb', '{"cells":[]}', 'application/json'],
      ['model.pkl', randomBytes(200), 'application/octet-stream'],
    ];
    for (const [name, body, type] of files) {
      const r = await upload(name, body, type); assert.equal(r.status, 201, name + ': ' + await r.clone().text());
      assets[name] = (await r.json()).asset;
    }
    assert.equal(assets['report.pdf'].kind, 'pdf'); assert.equal(assets['dashboard.html'].kind, 'html');
    assert.equal(assets['proposal.docx'].kind, 'download'); assert.equal(assets['model.pkl'].kind, 'download');
  });
  await check('unknown file types are only ever downloaded', async () => {
    const r = await authed('/api/portfolio-assets/' + assets['proposal.docx'].id);
    assert.equal(r.status, 200); assert.match(r.headers.get('content-disposition') || '', /^attachment;/); assert.equal(r.headers.get('content-type'), 'application/octet-stream');
  });
  await check('drafts and their files stay private', async () => {
    assert.equal((await req('/api/portfolio-assets/' + assets['report.pdf'].id)).status, 404);
    assert.equal((await req('/projects/' + input.slug)).status === 200 && (await (await req('/projects/' + input.slug)).text()).includes(input.title), false);
  });
  await check('publish the project and see it on the website', async () => {
    const r = await authed('/api/admin/projects/' + project.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, status: 'published', primaryAssetId: assets['report.pdf'].id }) });
    assert.equal(r.status, 200, await r.clone().text());
    const page = await req('/projects/' + input.slug); assert.equal(page.status, 200); assert.match(await page.text(), /Smoke sales dashboard/);
    assert.equal((await req('/api/portfolio-assets/' + assets['report.pdf'].id)).status, 200);
  });
  await check('a project with only a non-preview file can be published', async () => {
    let r = await authed('/api/admin/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, slug: 'smoke-excel-only', title: 'Excel only project', summary: '', description: '', tools: 'Excel' }) });
    assert.equal(r.status, 201, await r.clone().text()); const p2 = (await r.json()).project;
    const form = new FormData(); form.append('file', new File([randomBytes(300)], 'model.xlsm', { type: 'application/octet-stream' }));
    r = await authed('/api/admin/projects/' + p2.id + '/assets', { method: 'POST', body: form }); assert.equal(r.status, 201); const a = (await r.json()).asset;
    r = await authed('/api/admin/projects/' + p2.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, slug: 'smoke-excel-only', title: 'Excel only project', summary: '', description: '', tools: 'Excel', status: 'published', primaryAssetId: a.id }) });
    assert.equal(r.status, 200, await r.clone().text());
    const page = await req('/projects/smoke-excel-only'); assert.equal(page.status, 200); assert.match(await page.text(), /model\.xlsm/);
    const list = await (await req('/projects')).text(); assert.match(list, /Excel only project/); assert.match(list, /pf-card/);
  });
  await check('dashboard statistics update immediately', async () => {
    stats = await (await authed('/api/admin/stats')).json();
    assert.equal(stats.projects.total, 2); assert.equal(stats.projects.published, 2); assert.equal(stats.files.total, 6);
    assert(stats.files.byExtension.some(e => e.name === 'docx'));
    assert(stats.projectList.some(p => p.primary && p.primary.kind === 'pdf'));
    assert.equal(stats.byCategory.find(c => c.name === 'Analytics & BI').published, 2);
  });
  await check('contact form saves an inquiry and records its email status', async () => {
    const r = await json('/api/inquiries', { name: 'Smoke Tester', email: 'tester@example.com', company: 'Example', services: ['Analytics & BI'], description: 'We need a dashboard for weekly sales performance across regions.', timeline: 'Within a month', budget: 'Let’s discuss', consent: true });
    assert.equal(r.status, 201, await r.clone().text());
    stats = await (await authed('/api/admin/stats')).json();
    assert.equal(stats.inquiries.total, 1); assert.equal(stats.inquiries.recent[0].emailStatus, 'not_configured');
    assert.match(await (await authed('/admin/inquiries')).text(), /Smoke Tester/);
  });
  await check('/inquiries redirects into the admin', async () => {
    const r = await req('/inquiries'); assert(r.status >= 300 && r.status < 400 || (await r.text()).includes('/admin/inquiries'));
  });
  await check('change password', async () => {
    assert.equal((await json('/api/admin/password', { current: PASSWORD, next: 'short' }, cookie)).status, 400);
    assert.equal((await json('/api/admin/password', { current: 'wrong', next: 'Another-Strong-Pass-99' }, cookie)).status, 400);
    assert.equal((await json('/api/admin/password', { current: PASSWORD, next: 'Another-Strong-Pass-99' }, cookie)).status, 200);
    assert.equal((await json('/api/admin/login', { identifier: 'admin', password: PASSWORD })).status, 401);
    assert.equal((await json('/api/admin/login', { identifier: 'admin', password: 'Another-Strong-Pass-99' })).status, 200);
  });
  if (process.env.SCREENSHOTS_DIR && process.env.PLAYWRIGHT_MODULE) {
    await check('capture screenshots', async () => {
      const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
      const dir = process.env.SCREENSHOTS_DIR;
      const fresh = cookieFrom(await json('/api/admin/login', { identifier: 'admin', password: 'Another-Strong-Pass-99' }));
      const browser = await chromium.launch();
      const shot = async (name, path, { mobile = false, auth = false, action } = {}) => {
        const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: 1 });
        if (auth) await context.addCookies([{ name: 'd2a_admin_session', value: fresh.split('=')[1], domain: '127.0.0.1', path: '/' }]);
        const page = await context.newPage();
        await page.goto(BASE + path, { waitUntil: 'networkidle' });
        await page.waitForTimeout(1200);
        if (action) await action(page);
        await page.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 60, fullPage: !action });
        await context.close();
      };
      await shot('01-login', '/admin/login');
      await shot('02-dashboard', '/admin', { auth: true });
      await shot('03-dashboard-project-drawer', '/admin', { auth: true, action: async page => { await page.click('.dash-project-card'); await page.waitForTimeout(800); } });
      await shot('04-projects', '/admin/projects', { auth: true });
      // Use the quick upload form in a real browser: name, stack, problem, results, one HTML file → publish.
      { const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        await context.addCookies([{ name: 'd2a_admin_session', value: fresh.split('=')[1], domain: '127.0.0.1', path: '/' }]);
        const page = await context.newPage(); await page.goto(BASE + '/admin/projects', { waitUntil: 'networkidle' });
        await page.fill('.quick-fields input >> nth=0', 'Iris Flower Classification');
        await page.fill('.quick-pair input', 'Python, Plotly, Scikit-learn');
        await page.fill('.quick-fields textarea >> nth=0', 'Classify iris species from flower measurements.');
        await page.fill('.quick-fields textarea >> nth=1', 'Interactive explorer with 97% accuracy.');
        await page.setInputFiles('.quick-drop input[type=file]', [{ name: 'iris.html', mimeType: 'text/html', buffer: Buffer.from('<!doctype html><html><body style="font-family:sans-serif;margin:0"><div style="background:#0b2a47;color:#fff;padding:24px 32px;font-size:28px">Iris flower measurements, explored</div><div style="display:flex;gap:20px;padding:24px">' + [60,90,45,120,80].map(h => '<div style="width:120px;height:' + (h*2) + 'px;background:#1268e9;align-self:flex-end"></div>').join('') + '</div></body></html>') }, { name: 'iris-data.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2') }]);
        await page.screenshot({ path: `${dir}/04b-quick-upload-filled.jpg`, type: 'jpeg', quality: 60 });
        await page.click('.quick-actions .button >> nth=0');
        await page.waitForSelector('.quick-done', { timeout: 20000 });
        await page.screenshot({ path: `${dir}/04c-quick-upload-done.jpg`, type: 'jpeg', quality: 60 });
        await context.close(); }
      const live = await (await req('/projects/iris-flower-classification')).text(); assert.match(live, /Iris Flower Classification/); assert.match(live, /97% accuracy/);
      await shot('17-portfolio-grid', '/projects', { action: async page => { await page.waitForTimeout(2500); const r = await page.evaluate(() => [...document.querySelectorAll('.pf-thumb iframe')].map(f => { const b = f.getBoundingClientRect(); return [f.getAttribute('src'), Math.round(b.width), Math.round(b.height), getComputedStyle(f).transform]; })); console.log('THUMBS ' + JSON.stringify(r)); await page.evaluate(() => window.scrollTo(0, 350)); await page.waitForTimeout(800); } });
      await shot('18-project-detail', '/projects/iris-flower-classification');
      await shot('19-m-portfolio-grid', '/projects', { mobile: true });
      await shot('05-inquiries', '/admin/inquiries', { auth: true });
      await shot('06-account', '/admin/account', { auth: true });
      await shot('07-contact-wechat-dialog', '/contact', { action: async page => { await page.click('.wechat-fab'); await page.waitForTimeout(500); } });
      await shot('08-home-footer', '/');
      await shot('09-mobile-dashboard', '/admin', { auth: true, mobile: true });
      await shot('10-mobile-wechat', '/', { mobile: true, action: async page => { await page.click('.wechat-fab'); await page.waitForTimeout(500); } });
      for (const [name, path] of [['12-m-services', '/services']]) {
        await shot(name, path, { mobile: true });
      }
      // Report any element wider than the phone screen (horizontal overflow).
      { const context = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await context.newPage();
        for (const path of ['/', '/services', '/about', '/contact', '/projects', '/projects/' + input.slug]) {
          await page.goto(BASE + path, { waitUntil: 'networkidle' });
          const wide = await page.evaluate(() => { const out = []; const W = document.documentElement.clientWidth; for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > W + 1 || r.left < -1) && getComputedStyle(el).position !== 'fixed') out.push((el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : el.tagName) + ' ' + Math.round(r.left) + '→' + Math.round(r.right)); } return { scroll: document.documentElement.scrollWidth, W, items: out.slice(0, 15) }; });
          console.log('OVERFLOW ' + path + ' ' + JSON.stringify(wide));
        }
        await context.close(); }
      await browser.close();
    });
    await check('WeChat button can be dragged anywhere and still opens on click', async () => {
      const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
      const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage();
      await page.goto(BASE + '/contact', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
      const before = await page.locator('.wechat-fab').boundingBox();
      await page.mouse.move(before.x + 40, before.y + 20); await page.mouse.down();
      await page.mouse.move(600, 400, { steps: 12 }); await page.mouse.move(300, 300, { steps: 12 }); await page.mouse.up();
      const after = await page.locator('.wechat-fab').boundingBox();
      assert(Math.abs(after.x - (300 - 40)) < 4 && Math.abs(after.y - (300 - 20)) < 4, 'button follows the pointer: ' + JSON.stringify(after));
      assert.equal(await page.isVisible('.wechat-dialog'), false, 'dragging does not open the dialog');
      await page.click('.wechat-fab'); assert(await page.isVisible('.wechat-dialog'), 'a click still opens the dialog'); await page.keyboard.press('Escape');
      await page.goto(BASE + '/services', { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
      const other = await page.locator('.wechat-fab').boundingBox();
      assert(Math.abs(other.x - after.x) < 4 && Math.abs(other.y - after.y) < 4, 'position is remembered on other pages');
      await page.mouse.move(other.x + 40, other.y + 20); await page.mouse.down(); await page.mouse.move(5000, 5000, { steps: 8 }); await page.mouse.up();
      const edge = await page.locator('.wechat-fab').boundingBox();
      assert(edge.x + edge.width <= 1440 && edge.y + edge.height <= 900, 'button never leaves the screen');
      await page.dblclick('.wechat-fab'); await page.waitForTimeout(300);
      const reset = await page.locator('.wechat-fab').boundingBox();
      assert(reset.x > 1200 && reset.y > 780, 'double-click returns it to the corner: ' + JSON.stringify(reset));
      await page.mouse.move(reset.x + 40, reset.y + 20); await page.mouse.down(); await page.mouse.move(700, 120, { steps: 10 }); await page.mouse.up();
      await page.screenshot({ path: `${process.env.SCREENSHOTS_DIR}/22-wechat-dragged.jpg`, type: 'jpeg', quality: 60 });
      await b.close();
    });
    await check('galaxy hand control starts with a camera and reacts to gestures', async () => {
      const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
      const dir = process.env.SCREENSHOTS_DIR;
      const camBrowser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
      const context = await camBrowser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['camera'] });
      const page = await context.newPage();
      const logs = []; page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
      await page.goto(BASE + '/galaxy/index.html', { waitUntil: 'networkidle' });
      await page.waitForFunction(() => typeof window.__d2aGalaxyState === 'function', null, { timeout: 20000 });
      assert(await page.isVisible('#handBtn'), 'hand control button is shown on laptops');
      await page.click('#handBtn');
      await page.waitForFunction(() => /SHOW YOUR HAND|OPEN HAND|PINCH|FIST|TWO HANDS/.test(document.getElementById('sceneStatus').textContent), null, { timeout: 60000 })
        .catch(async e => { throw new Error('Hand tracking did not start. Status: ' + await page.textContent('#sceneStatus') + ' Errors: ' + logs.join(' | ')); });
      const result = await page.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const hand = (cx, cy, mode) => { const pts = Array.from({ length: 21 }, () => ({ x: cx, y: cy, z: 0 }));
          pts[0] = { x: cx, y: cy + 0.15, z: 0 };
          [5, 9, 13, 17].forEach((i, k) => { pts[i] = { x: cx - 0.06 + k * 0.04, y: cy, z: 0 }; });
          [8, 12, 16, 20].forEach((i, k) => { pts[i] = mode === 'fist' ? { x: cx - 0.06 + k * 0.04, y: cy + 0.07, z: 0 } : { x: cx - 0.06 + k * 0.04, y: cy - 0.15, z: 0 }; });
          [6, 7, 10, 11, 14, 15, 18, 19].forEach(i => { const tip = pts[Math.ceil(i / 4) * 4], base = pts[Math.floor(i / 4) * 4 + 1]; pts[i] = { x: (tip.x + base.x) / 2, y: (tip.y + base.y) / 2, z: 0 }; });
          pts[4] = mode === 'pinch' ? { ...pts[8] } : { x: cx - 0.12, y: cy + 0.02, z: 0 };
          [1, 2, 3].forEach(i => { pts[i] = { x: (pts[0].x + pts[4].x) / 2, y: (pts[0].y + pts[4].y) / 2, z: 0 }; });
          return pts; };
        const s0 = window.__d2aGalaxyState();
        window.__d2aHandTest([hand(0.5, 0.5)]); window.__d2aHandTest([hand(0.62, 0.45)]);
        const s1 = window.__d2aGalaxyState();
        window.__d2aHandTest([hand(0.5, 0.5, 'pinch')]); window.__d2aHandTest([hand(0.5, 0.35, 'pinch')]);
        const s2 = window.__d2aGalaxyState();
        window.__d2aHandTest([hand(0.5, 0.5, 'fist')]); await wait(450); window.__d2aHandTest([hand(0.5, 0.5, 'fist')]);
        const s3 = window.__d2aGalaxyState();
        window.__d2aHandTest([hand(0.5, 0.5)]);
        const s4 = window.__d2aGalaxyState();
        window.__d2aHandTest([hand(0.3, 0.5), hand(0.7, 0.5)]); window.__d2aHandTest([hand(0.2, 0.5), hand(0.8, 0.5)]);
        const s5 = window.__d2aGalaxyState();
        return { s0, s1, s2, s3, s4, s5, status: document.getElementById('sceneStatus').textContent };
      });
      console.log('HAND ' + JSON.stringify(result));
      assert.notEqual(result.s1.goalLongitude, result.s0.goalLongitude, 'open hand movement rotates');
      assert.notEqual(result.s1.goalLatitude, result.s0.goalLatitude, 'open hand movement tilts');
      assert(result.s2.goalDistance < result.s1.goalDistance, 'pinch moving up zooms in');
      assert.equal(result.s3.autoplay, false, 'fist pauses the orbit');
      assert.equal(result.s4.autoplay, true, 'open hand resumes the orbit');
      assert(result.s5.goalDistance < result.s4.goalDistance, 'two hands moving apart zoom in');
      await page.screenshot({ path: `${dir}/20-galaxy-hand-control.jpg`, type: 'jpeg', quality: 60 });
      await page.click('#handClose');
      assert.equal((await page.evaluate(() => window.__d2aGalaxyState())).handOn, false, 'closing turns the camera off');
      assert(!logs.some(l => /hand tracking failed/i.test(l)), logs.join(' | '));
      const home = await context.newPage(); await home.goto(BASE + '/', { waitUntil: 'networkidle' });
      assert.match(await home.getAttribute('.galaxy-frame', 'allow'), /camera/);
      await home.waitForTimeout(1500); await home.screenshot({ path: `${dir}/21-home-hand-button.jpg`, type: 'jpeg', quality: 60 });
      const phone = await camBrowser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      const pp = await phone.newPage(); await pp.goto(BASE + '/galaxy/index.html', { waitUntil: 'networkidle' });
      assert.equal(await pp.isVisible('#handBtn'), false, 'hand control is hidden on phones');
      await camBrowser.close();
    });
  }
  await check('sign out ends the session', async () => {
    const r = await json('/api/admin/logout', {}, cookie);
    assert.equal(r.status, 200); assert.match(r.headers.get('set-cookie') || '', /Max-Age=0/);
    assert.equal((await authed('/api/admin/stats')).status, 401);
  });
  console.log(`\nAll ${passed} smoke checks passed.`);
} catch (error) {
  console.error(error);
  console.error('\n--- server log ---\n' + serverLog.slice(-6000));
  process.exitCode = 1;
} finally {
  server.kill('SIGTERM');
  // wrangler leaves a workerd child behind; exit explicitly so CI never hangs.
  setTimeout(() => process.exit(process.exitCode ?? 0), 500);
}
