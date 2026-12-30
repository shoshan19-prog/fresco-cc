// HER DAY on lab.html (David, 29.12).  node test-rachel-day.mjs [--shots dir]
//   A. a code with no board sees the chat it always saw; B. her question is answered by a tap or in her own words, and "saved" is shown only
//   when the server said so; C. she picks, changes and closes the topic of the day, and a reload brings it back; D. a refused save says so and
//   keeps her words; E. text from the server is text, never markup; F. phone and desktop, no sideways overflow, no page errors.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs';
const http = createServer((q, r) => { if (q.url.endsWith('.png')) return r.end(readFileSync(new URL('./fresco-logo.png', import.meta.url))); for (const f of ['day.js', 'day.css']) if (q.url === '/' + f) { r.setHeader('content-type', f.endsWith('js') ? 'text/javascript; charset=utf-8' : 'text/css; charset=utf-8'); return r.end(readFileSync(new URL('./' + f, import.meta.url))); } r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(readFileSync(fileURLToPath(new URL('./lab.html', import.meta.url)))); }).listen(0);
const url = `http://127.0.0.1:${http.address().port}/lab.html`;
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
let bad = 0, n = 0; const ok = (l, c, x) => { n++; if (!c) { bad++; console.log('FAIL', l, x ?? ''); } };
const browser = await chromium.launch();
for (const vp of [{ width: 390, height: 780 }, { width: 1280, height: 860 }]) for (const has of [false, true]) {
  const T = `${vp.width}${has ? '' : ' no board'}`, ctx = await browser.newContext({ viewport: vp, locale: 'he-IL' }), page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const srv = { ok: true, day: 1, question: { id: 'q1', text: 'הוויברטור <img src=x onerror=boom()> הגיע?', why: 'ממנו תלויה היציקה.', options: ['הגיע', 'עוד לא'] }, answer: null,
    topics: [{ id: 'intu', name: 'צבע מתנפח', state: '100 מתוך 120', why: 'א', stuck: 'ב', step: 'ג' }, { id: 'r4', name: 'R4', state: 'חדש', why: 'א', stuck: 'ב', step: 'להכין תערובות' }], today: { topic: null, result: null, note: '' },
    sheet: { title: 'התקדמות לדוגמה', asof: 'מדידה מ-1.1', lead: 'שורה', bars: [{ label: 'נמדדו', value: 10 }, { label: 'ביעד', value: 0 }], items: [{ name: 'דוגמה <img src=x>', value: '1.1–1.2', note: 'הערה', ok: false }], next: ['צעד ראשון'] } };
  let fail = false; const asked = [], acts = [];
  await page.route('**/functions/v1/**', async (route) => {
    const b = JSON.parse(route.request().postData() || '{}'); let status = 200, json = { ok: true, assistant_name: 'מיכל' };
    if (b.action === 'kernel') { asked.push(b.body); json = { answer: 'תשובה' }; }
    else if (b.action === 'chat_sync' && b.day) {
      if (b.day.op !== 'get') acts.push(b.day);
      if (!has) json = { ok: true, day: null };
      else if (fail) { status = 500; json = null; }
      else { const d = b.day;
        if (d.op === 'answer') srv.answer = { text: d.text, option: srv.question.options.includes(d.text) };
        if (d.op === 'pick') srv.today = { topic: d.topic, result: null, note: '' };
        if (d.op === 'result') srv.today = { ...srv.today, result: d.result, note: d.note ?? srv.today.note };
        json = srv; }
    } else if (b.action === 'chat_sync' && b.get_private) json = { ok: true, private: false };
    else if (b.action === 'chat_sync') json = { conversation_id: 'c'.repeat(32), messages: [{ role: 'me', content: 'שאלה ישנה' }, { role: 'lia', content: 'תשובה ישנה' }], accepted: 1 };
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(json) });
  });
  await page.addInitScript(() => localStorage.setItem('lab_code', 'FR-TEST'));
  await page.goto(url); await page.waitForSelector('#app', { state: 'visible' }); await page.waitForTimeout(400);
  if (!has) { ok(`${T} A: the chat as it was`, await page.isVisible('#thread') && !(await page.isVisible('#dayBox')) && !(await page.isVisible('#dayTabs'))); ok(`${T} errors`, !errors.length, errors.join()); await ctx.close(); continue; }
  ok(`${T}: opens on the day, first-time explanation`, await page.isVisible('#dayBox .q') && await page.isVisible('text=המסך החדש שלך'));
  ok(`${T} E: server text is text`, await page.locator('#dayBox img').count() === 0 && (await page.textContent('.qt')).includes('<img'));
  await page.click('[data-d=seen]'); if (shots) await page.screenshot({ path: `${shots}/day-${vp.width}.png` });
  fail = true; await page.click('#dayBox .q button >> nth=0'); await page.waitForSelector('.say.bad');
  ok(`${T} D: a refused answer is not shown as saved`, await page.locator('.q [aria-pressed=true]').count() === 0);
  fail = false; await page.click('#dayBox .q button >> nth=0'); await page.waitForSelector('text=דוד יראה את התשובה');
  ok(`${T} B: a tap is an answer`, acts.at(-1).text === 'הגיע' && await page.locator('.q [aria-pressed=true]').textContent() === 'הגיע');
  await page.click('[data-d=own]'); await page.fill('#ownTxt', 'הגיע, רועד מדי'); fail = true; await page.click('[data-d=ownsend]'); await page.waitForSelector('.say.bad');
  ok(`${T} D: her words stay after a failure`, await page.inputValue('#ownTxt') === 'הגיע, רועד מדי');
  fail = false; await page.click('[data-d=ownsend]'); await page.waitForSelector('text=ענית: הגיע, רועד מדי'); ok(`${T} B: her own words`, acts.at(-1).text === 'הגיע, רועד מדי');
  await page.click('details:nth-of-type(2) summary'); await page.click('details[open] [data-d=pick]'); await page.waitForSelector('text=הנושא של היום');
  ok(`${T} C: the second topic, her choice`, srv.today.topic === 'r4' && (await page.textContent('.tod b')) === 'R4');
  await page.click('[data-d=res][data-i=stuck]'); await page.fill('#dayNote', 'חסר מפזר'); await page.click('[data-d=note]'); await page.waitForFunction(() => /נשמר/.test(document.getElementById('dayBox').textContent));
  ok(`${T} C: stuck, with the reason`, srv.today.result === 'stuck' && srv.today.note === 'חסר מפזר');
  ok(`${T}: the logo loads`, await page.evaluate(() => document.getElementById('frLogo').naturalWidth > 0));
  if (shots) await page.screenshot({ path: `${shots}/day-${vp.width}-picked.png` });
  await page.reload(); await page.waitForSelector('.tod b'); { const v = await page.inputValue('#dayNote'), w = await page.isVisible('text=המסך החדש שלך'); ok(`${T} C: a reload brings it back`, v === 'חסר מפזר' && !w, JSON.stringify([v, w])); }
  ok(`${T} G: the sheet is there, closed, and is text`, await page.locator('details.sheet').count() === 1 && !(await page.locator('details.sheet').getAttribute('open')) && await page.locator('.sheet img').count() === 0);
  await page.click('.sheet summary'); ok(`${T} G: it opens, with its date, bars and steps`, await page.isVisible('text=מדידה מ-1.1') && await page.locator('.sheet .bar').count() === 2 && await page.isVisible('.sheet li'));
  if (shots) await page.locator('details.sheet').screenshot({ path: `${shots}/sheet-${vp.width}.png` });
  await page.click('[data-d=change]'); ok(`${T} G: it stays open when the page redraws`, await page.locator('details.sheet[open]').count() === 1); await page.click('.sheet summary'); await page.waitForTimeout(50); await page.click('details:nth-of-type(1) summary'); await page.click('details[open] [data-d=pick]'); await page.waitForFunction(() => document.querySelector('.tod b')?.textContent === 'צבע מתנפח'); ok(`${T} C: the topic may change`, srv.today.topic === 'intu');
  await page.click('text=אילו תיקונים במטריאה'); await page.waitForSelector('text=/^תשובה$/', { state: 'visible' });
  ok(`${T}: asking opens the conversation`, asked[0].includes('תיקונים') && await page.isVisible('#thread') && !(await page.isVisible('#dayBox')));
  await page.click('#tabDay'); ok(`${T}: and back to the day, no tabs over it`, !(await page.isVisible('#tabDay'))); ok(`${T}: and back to the day`, await page.isVisible('#dayBox .q'));
  ok(`${T} F: microphone, writing and files are there`, await page.isVisible('#mic') && await page.isVisible('#note') && await page.isVisible('#clip'));
  ok(`${T} F: no sideways overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); ok(`${T} errors`, !errors.length, errors.join());
  await ctx.close();
}
{ /* H. a code with the sheet alone: no question, no topics, the sheet open, and the chat one tap away */
  const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, locale: 'he-IL' })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/functions/v1/**', (route) => { const b = JSON.parse(route.request().postData() || '{}'); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.day ? { ok: true, question: null, answer: null, topics: [], today: { topic: null, result: null, note: '' }, sheet: { title: 'התקדמות לדוגמה', asof: 'מ-1.1', lead: '', bars: [{ label: 'א', value: 3 }], items: [], next: [] } } : { ok: true, assistant_name: 'אלפא', conversation_id: 'c'.repeat(32), messages: [] }) }); });
  await page.addInitScript(() => localStorage.setItem('lab_code', 'FR-TEST')); await page.goto(url); await page.waitForSelector('details.sheet[open]');
  ok('H: the sheet alone', await page.locator('.q').count() === 0 && !(await page.isVisible('text=על מה עובדים היום')) && !(await page.isVisible('text=שאלה אחת מדוד')));
  if (shots) await page.screenshot({ path: `${shots}/sheet-only.png` });
  await page.click('[data-d=chat]'); ok('H: and the chat', await page.isVisible('#thread')); ok('H errors', !errors.length, errors.join());
}
await browser.close(); console.log(`${n - bad}/${n}`); process.exit(bad ? 1 : 0);
