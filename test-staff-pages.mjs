// The day screen on Orna's, Arik's and Liz's pages (30.12).  node test-staff-pages.mjs [--shots dir]
//   A. a code with no board keeps the chat it had; B. with a board: question, topics, sheet with its own headings and its time;
//   C. an act is sent under the page's own code and shown as saved only when the server said so; D. Arik: the speech button is on top,
//   a spoken question is answered aloud, a typed one is not; E. server text is never markup; F. phone width, no overflow, no page errors.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs';
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png' };
const http = createServer((q, r) => { const f = q.url.slice(1).split('?')[0]; try { const b = readFileSync(new URL('./' + f, import.meta.url)); const t = T[f.split('.').pop()]; r.setHeader('content-type', t + (t.startsWith('image') ? '' : '; charset=utf-8')); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
let bad = 0, n = 0; const ok = (l, c, x) => { n++; if (!c) { bad++; console.log('FAIL', l, x ?? ''); } };
const browser = await chromium.launch();
for (const [file, key, person] of [['orna.html', 'orna_code', 'orna'], ['yaeli.html', 'yaeli_code', 'arik'], ['liz.html', 'liz_code', 'liz']]) for (const has of [false, true]) for (const width of [390, 1280]) {
  const N = `${person} ${width}${has ? '' : ' no board'}`, ctx = await browser.newContext({ viewport: { width, height: 780 }, locale: 'he-IL' }), page = await ctx.newPage(), errors = [], acts = [], kernels = [], codes = new Set();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([k]) => { localStorage.setItem(k, 'FR-TEST'); window.__said = [];
    Object.defineProperty(window, 'speechSynthesis', { value: { cancel() {}, getVoices: () => [{ lang: 'he-IL' }], speak: (u) => window.__said.push(u.text) } });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    window.webkitSpeechRecognition = window.SpeechRecognition = function () { this.start = () => setTimeout(() => this.onresult({ results: [[{ transcript: 'מה סופק השבוע' }]] }), 50); this.stop = () => {}; }; }, [key]);
  const srv = { ok: true, question: { id: 'q', text: 'שאלה <img src=x onerror=boom()>?', why: '', options: ['כן', 'לא'] }, answer: null, topics: [{ id: 'a', name: 'נושא א', state: 'מצב', why: 'א', stuck: '', step: 'צעד' }, { id: 'b', name: 'נושא ב', state: '', why: '', stuck: '', step: '' }], today: { topic: null, result: null, note: '' },
    sheet: person === 'liz' ? null : { title: 'כותרת', asof: 'גבייה 1.1 07:01', lead: 'שורה', bars_title: 'כותרת עמודות', bars: [{ label: 'א', value: 11846 }], items_title: 'כותרת פריטים', items: [{ name: 'לקוח <b>', value: '5', note: 'הערה', ok: false }], next_title: 'כותרת המשך', next: ['ספק'] } };
  let fail = false;
  await page.route('**/functions/v1/**', async (route) => { codes.add(route.request().headers()['x-fresco-code']); const b = JSON.parse(route.request().postData() || '{}'); let status = 200, json = { ok: true };
    if (b.action === 'kernel') kernels.push(b.body), json = { answer: 'תשובה' };
    else if (b.day) { if (b.day.op !== 'get') acts.push(b.day); if (!has) json = { ok: true, day: null }; else if (fail) { status = 500; json = null; } else { if (b.day.op === 'answer') srv.answer = { text: b.day.text, option: true }; if (b.day.op === 'pick') srv.today = { topic: b.day.topic, result: null, note: '' }; json = srv; } }
    else if (b.action === 'chat_sync') json = { ok: true, conversation_id: 'c1', messages: [], accepted: 1 };
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(json) }); });
  await page.goto(`http://127.0.0.1:${http.address().port}/${file}`); await page.waitForTimeout(400);
  if (!has) { ok(`${N}: the chat it had`, await page.isVisible('#thread') && !(await page.isVisible('#dayBox')) && !(await page.isVisible('#frLogo'))); ok(`${N} errors`, !errors.length, errors.join()); await ctx.close(); continue; }
  await page.waitForSelector('#dayBox .q');
  ok(`${N}: server text is text`, !(await page.locator('#dayBox img').count()) && !(await page.locator('.it b').count()));
  const body = await page.textContent('#dayBox');
  ok(`${N}: the person's own grammar`, person === 'arik' ? body.includes('ואתה מחליט') && !/את מחליטה|את בוחרת/.test(body) : body.includes('ואת מחליטה'));
  if (person !== 'liz') { await page.click('.sheet summary'); ok(`${N}: the sheet has its own headings and its time`, ['כותרת עמודות', 'כותרת פריטים', 'כותרת המשך', 'גבייה 1.1 07:01', '11,846'].every((x) => body.includes(x)) && !body.includes('הגוונים'), body); await page.click('.sheet summary'); }
  fail = true; await page.click('.q button >> nth=0'); await page.waitForSelector('.say.bad'); ok(`${N}: a refused save is said`, !(await page.locator('.q [aria-pressed=true]').count()));
  fail = false; await page.click('.q button >> nth=0'); await page.waitForSelector('text=דוד יראה את התשובה');
  await page.click('details[name=tp][open] [data-d=pick]'); await page.waitForSelector('text=הנושא של היום'); ok(`${N}: picked`, acts.at(-1).op === 'pick' && acts.at(-1).topic === 'a');
  if (person !== 'arik') { await page.click('[data-d=ask][data-i$=" "] >> nth=0'); ok(`${N}: an unfinished request waits for its ending`, /\s$/.test(await page.inputValue('#note')) && !kernels.length); await page.fill('#note', ''); }
  if (person === 'arik') {
    ok(`${N}: speech is first`, await page.evaluate(() => document.getElementById('dayBox').firstElementChild.classList.contains('talk')));
    await page.click('.talk'); await page.waitForSelector('text=/^תשובה$/'); ok(`${N}: answered aloud`, (await page.evaluate(() => window.__said)).includes('תשובה'));
    await page.fill('#note', 'כתוב'); await page.click('#send'); await page.waitForFunction(() => document.querySelectorAll('.her').length >= 2 && !/חושבת/.test(document.getElementById('thread').textContent));
    ok(`${N}: a typed question stays silent`, (await page.evaluate(() => window.__said.filter((x) => x === 'תשובה'))).length === 1); await page.click('#tabDay');
  }
  ok(`${N}: only this page's code is sent`, codes.size === 1 && codes.has('FR-TEST'));
  ok(`${N}: no sideways overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); ok(`${N} errors`, !errors.length, errors.join()); await ctx.close();
}
{ /* her own buttons (1.1.2027): the server's list replaces the page's, words wait for their ending, the door to MATRIYA is a link, text is never markup */
  const page = await browser.newPage({ viewport: { width: 390, height: 780 } }); let asked = 0; await page.addInitScript(() => localStorage.setItem('lab_code', 'FR-TEST'));
  await page.route('**/functions/v1/**', (r) => { const b = JSON.parse(r.request().postData() || '{}'); if (b.action === 'kernel') asked++; r.fulfill({ contentType: 'application/json', body: JSON.stringify(b.day ? { ok: true, question: null, answer: null, sheet: null, topics: [{ id: 'a', name: 'R4', state: '', why: '', stuck: '', step: '' }], today: { topic: 'a', result: null, note: '' }, asks: [{ text: 'מומחה לכימיה', fill: 'שאלה למומחה לכימיה{on}: ', url: '' }, { text: 'למטריה <b>', fill: '', url: 'https://matriya-workspace.vercel.app/' }] } : { ok: true, answer: 'x', conversation_id: 'c', messages: [], accepted: 1 }) }); });
  await page.goto(`http://127.0.0.1:${http.address().port}/lab.html`); await page.waitForSelector('.opa');
  ok('lab: only the server\'s buttons', await page.locator('[data-d=ask]').count() === 1 && await page.getAttribute('.opa', 'href') === 'https://matriya-workspace.vercel.app/' && !(await page.locator('.opa b').count()));
  await page.click('[data-d=ask]'); ok('lab: the chemistry question waits for its ending, with the topic of the day', await page.inputValue('#note') === 'שאלה למומחה לכימיה לR4: ' && !asked, await page.inputValue('#note')); await page.close(); }
for (const f of ['lab.html', 'orna.html', 'yaeli.html', 'liz.html']) { /* the shared file did not load: the chat still works */
  const page = await browser.newPage(); let got = 0; await page.addInitScript(() => ['lab', 'orna', 'yaeli', 'liz'].forEach((k) => localStorage.setItem(k + '_code', 'FR-TEST')));
  await page.route('**/day.js', (r) => r.abort()); await page.route('**/functions/v1/**', (r) => { const b = JSON.parse(r.request().postData() || '{}'); if (b.action === 'kernel') got++; r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, answer: 'תשובה', conversation_id: 'c', messages: [], accepted: 1 }) }); });
  await page.goto(`http://127.0.0.1:${http.address().port}/${f}`); await page.waitForTimeout(300); await page.fill('#note', 'שאלה'); await page.click('#send'); await page.waitForTimeout(300); ok(`${f}: without day.js the chat works`, got === 1); await page.close(); }
await browser.close(); console.log(`${n - bad}/${n}`); process.exit(bad ? 1 : 0);
