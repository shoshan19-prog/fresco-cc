// A SCREEN NOBODY IS LOOKING AT ASKS NOTHING (David, 1.12) — lia.html.
//   A. a visible tab keeps its 8-second beat;
//   B. a hidden tab sends nothing at all;
//   C. shown again, it catches up at once;
//   D. "רענן עכשיו" asks the engine for a recompute (fresco_snapshot refresh:true) — the one explicit way, now that the
//      engine recomputes from Priority once an hour.
// The server is in memory; nothing here reaches the network.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const PAGE = 'file://' + fileURLToPath(new URL('./lia.html', import.meta.url));
const SRC = readFileSync(new URL('./lia.html', import.meta.url), 'utf8');
const CC = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
let bad = 0, total = 0;
const ok = (label, cond, extra) => { total++; if (!cond) { console.log(`FAIL  ${label}${extra ? '\n      ' + extra : ''}`); bad++; } };
const seen = [];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'he-IL' });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.route('**/functions/v1/**', async (route) => {
  const body = JSON.parse(route.request().postData() || '{}');
  seen.push({ at: Date.now(), action: body.action, name: body.name, args: body.args || null });
  let json = { ok: true };
  if (body.action === 'state') json = { ok: true, items: [], objects: [], queue: [], model: true, counts: { active: 0, canonical: 0, pending_notes: 0, expired: 0 } };
  else if (body.action === 'tower') json = { departments: [] };
  else if (body.action === 'chat_sync') json = { conversation_id: 'a'.repeat(32), canon_switched: false, messages: [], cursor: '' };
  else if (body.action === 'cap') json = { rows: [] };
  await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(json) });
});
await page.addInitScript(() => localStorage.setItem('lia_code', 'test-code'));
await page.goto(PAGE);
await page.waitForSelector('#app', { state: 'visible', timeout: 5000 });
const setHidden = (h) => page.evaluate((hid) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => hid });
  document.dispatchEvent(new Event('visibilitychange')); }, h);
const since = (t0) => seen.filter((r) => r.at >= t0);

// A. visible: the 8-second beat is alive
await page.waitForTimeout(1500);
let t0 = Date.now(); await page.waitForTimeout(9200);
ok('A. a visible tab keeps asking (the 8-second state beat)', since(t0).some((r) => r.action === 'state'), JSON.stringify(since(t0).map((r) => r.action)));
// B. hidden: silence
await setHidden(true); await page.waitForTimeout(400);
t0 = Date.now(); await page.waitForTimeout(9500);
ok('B. a hidden tab sends nothing at all', since(t0).length === 0, JSON.stringify(since(t0).map((r) => r.action + ':' + (r.name || ''))));
// C. shown again: one catch-up, at once
t0 = Date.now(); await setHidden(false); await page.waitForTimeout(1200);
{ const got = since(t0).map((r) => r.action);
  ok('C. shown again, it catches up at once (state + tower + chat)', got.includes('state') && got.includes('tower') && got.includes('chat_sync'), JSON.stringify(got)); }
// D. the explicit refresh
t0 = Date.now(); await page.evaluate(() => kpiRefresh()); await page.waitForTimeout(900);
{ const got = since(t0);
  ok('D1. "רענן עכשיו" asks for a recompute', got.some((r) => r.action === 'cap' && r.name === 'fresco_snapshot' && r.args && r.args.refresh === true), JSON.stringify(got.map((r) => [r.name, r.args])));
  ok('D2. …and then redraws the panel from a plain read', got.filter((r) => r.name === 'fresco_snapshot').length >= 2 && got.some((r) => r.action === 'tower'));
  ok('D3. the link is on the panel', await page.evaluate(() => !!document.getElementById('kpiRefresh') && /רענן עכשיו/.test(document.getElementById('kpiRefresh').textContent))); }
ok('SRC lia: every beat skips a hidden tab', (SRC.match(/setInterval\([^\n]*document\.hidden/g) || []).length >= 5, String((SRC.match(/setInterval\([^\n]*document\.hidden/g) || []).length));
ok('SRC command center: its minute beat skips a hidden tab and catches up when shown', /if\(!code\(\)\|\|document\.hidden\)return;fetchAll\(\)/.test(CC) && /addEventListener\('visibilitychange'/.test(CC));
ok('SRC command center: a snapshot is asked again after an hour, not ten minutes', /age>60\*60000/.test(CC) && !/age>10\*60000/.test(CC));
ok('no page errors', errors.length === 0, errors.join('\n'));
await browser.close();
console.log(bad ? `FAIL ${bad}/${total}` : `PASS ${total}/${total} — a hidden tab is silent, a shown one catches up, and the refresh is explicit`);
process.exit(bad ? 1 : 0);
