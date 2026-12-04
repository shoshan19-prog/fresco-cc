// THE ASSISTANTS' BOARD + PRIVATE MODE (David, 4.12).
//   A. every assistant screen says the conversation is visible to management, and offers private mode;
//   B. the switch shows "private" only when the server confirmed it — a failed switch never looks as if it worked;
//   C. a reload reads the state back from the server;
//   D. the Command Center opens the board from the team block and prints questions with answers;
//   E. private questions are a count, answers from before the disclosure are named as hidden;
//   F. nothing overflows sideways on a phone.
// The server is in memory; nothing here reaches the network.   node test-assistant-board.mjs [--shots dir]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
const url = (f) => 'file://' + fileURLToPath(new URL('./' + f, import.meta.url));
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
let bad = 0, total = 0;
const ok = (label, cond, extra) => { total++; if (!cond) { console.log(`FAIL  ${label}${extra ? '\n      ' + extra : ''}`); bad++; } };
const browser = await chromium.launch();

// ── the assistants' screens ──
for (const [file, key] of [['lab.html', 'lab_code'], ['orna.html', 'orna_code'], ['yaeli.html', 'yaeli_code']]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const srv = { private: false, fail: false, sets: [] };
  await page.route('**/functions/v1/**', async (route) => {
    const b = JSON.parse(route.request().postData() || '{}');
    let status = 200, json = { ok: true };
    if (b.action === 'chat_sync' && b.set_private !== undefined) {
      srv.sets.push(b.set_private);
      if (srv.fail) { status = 500; json = { ok: false }; } else { srv.private = b.set_private === true; json = { ok: true, private: srv.private, conversation_id: 'c'.repeat(32) }; }
    } else if (b.action === 'chat_sync' && b.get_private) json = { ok: true, private: srv.private, conversation_id: 'c'.repeat(32), disclosure_text: 'טקסט גילוי מהשרת' };
    else if (b.action === 'chat_sync') json = { conversation_id: 'c'.repeat(32), messages: [], accepted: 1 };
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(json) });
  });
  await page.addInitScript((k) => localStorage.setItem(k, 'FR-TEST'), key);
  await page.goto(url(file));
  await page.waitForSelector('#app', { state: 'visible', timeout: 5000 });
  await page.waitForFunction(() => document.getElementById('privTxt').textContent.includes('מהשרת'), null, { timeout: 5000 }).catch(() => {});
  const txt = () => page.textContent('#privTxt');
  ok(`${file} A: the bar is visible and carries the server's disclosure text`, await page.isVisible('#privBar') && (await txt()).includes('טקסט גילוי מהשרת'), await txt());
  ok(`${file} A: private mode starts off`, (await page.getAttribute('#privBtn', 'aria-pressed')) === 'false' && !(await page.evaluate(() => document.getElementById('privBar').classList.contains('on'))));

  srv.fail = true; await page.click('#privBtn'); await page.waitForFunction(() => !document.getElementById('privBtn').disabled);
  ok(`${file} B: a switch the server refused stays OFF and says the conversation is still visible`,
    (await page.getAttribute('#privBtn', 'aria-pressed')) === 'false' && /עדיין גלויה/.test(await txt()), await txt());

  srv.fail = false; await page.click('#privBtn'); await page.waitForFunction(() => document.getElementById('privBar').classList.contains('on'));
  ok(`${file} B: confirmed by the server — private is on, and the bar says so`, srv.private === true && /מצב פרטי פעיל/.test(await txt()) && (await page.getAttribute('#privBtn', 'aria-pressed')) === 'true');
  if (shots && file === 'lab.html') await page.screenshot({ path: `${shots}/assistant-private-on.png` });

  await page.reload(); await page.waitForSelector('#app', { state: 'visible' });
  await page.waitForFunction(() => document.getElementById('privBar').classList.contains('on'), null, { timeout: 5000 }).catch(() => {});
  ok(`${file} C: after a reload the state comes back from the server`, await page.evaluate(() => document.getElementById('privBar').classList.contains('on')));

  srv.fail = true; await page.click('#privBtn'); await page.waitForFunction(() => !document.getElementById('privBtn').disabled);
  ok(`${file} B: a failed switch-off stays private`, await page.evaluate(() => document.getElementById('privBar').classList.contains('on')) && /עדיין פעיל/.test(await txt()), await txt());
  srv.fail = false; await page.click('#privBtn'); await page.waitForFunction(() => !document.getElementById('privBar').classList.contains('on'));
  ok(`${file} B: back to work — off, and the disclosure text returns`, srv.private === false && /גלויות להנהלה/.test(await txt()), await txt());
  if (shots && file === 'lab.html') await page.screenshot({ path: `${shots}/assistant-private-off.png` });
  ok(`${file} F: no sideways overflow on a phone`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  ok(`${file}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── the Command Center ──
const TEAM = [{ who: 'rachel', name: 'רחל', role: 'מעבדה', active: true, turns: 12, active_days: 3, last_active: '2026-12-06T09:30:00Z', questions: [{ q: 'מה הצמיגות?' }], needs: [] },
  { who: 'orna', name: 'אורנה', role: 'הנהלת חשבונות', active: false, turns: 0, active_days: 0, questions: [], needs: [] }];
const BOARD = { rows: [{ who: 'rachel', name: 'רחל', role: 'מעבדה', questions: 3, unmet: 1, conversations_total: 1, private_questions: 2, private_now: false, last_active: '2026-12-06T09:30:00Z',
  conversations: [{ conversation_id: 'c1', title: 'צמיגות', category_he: 'מו"פ', last_at: '2026-12-06T09:30:00Z', questions: 5, private_questions: 2, private_now: false, pairs: [
    { at: '2026-12-04T08:00:00Z', q: 'שאלה ישנה <b>עם תגית</b>', a: null, answer_hidden: 'before_disclosure', unmet: false },
    { at: '2026-12-06T08:00:00Z', q: 'מה הצמיגות של אצווה 4412?', a: 'הצמיגות היא 12,400 cP.', answer_hidden: null, unmet: false },
    { at: '2026-12-06T09:30:00Z', q: 'מה המלאי של טיטניום?', a: 'אין לי גישה לנתון הזה.', answer_hidden: null, unmet: true }] }] }],
  disclosure_at: '2026-12-05T00:00:00Z' };
for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 780 }]) {
  const ctx = await browser.newContext({ viewport: vp, locale: 'he-IL' });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const asked = [];
  await page.route('**/functions/v1/**', async (route) => {
    const b = JSON.parse(route.request().postData() || '{}');
    let json = { ok: true };
    if (b.action === 'state') json = { ok: true, approvals: [], items: [], objects: [], queue: [] };
    else if (b.action === 'tower') json = { departments: [] };
    else if (b.action === 'cap' && b.name === 'team_activity') json = { rows: TEAM };
    else if (b.action === 'cap' && b.name === 'team_board') { asked.push(b.args); json = BOARD; }
    else if (b.action === 'cap') json = { rows: [] };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(json) });
  });
  await page.addInitScript(() => localStorage.setItem('lia_code', 'test-code'));
  await page.goto(url('index.html'));
  const tag = `CC ${vp.width}`;
  await page.waitForSelector('.team .tm[data-who="rachel"]', { timeout: 8000 });
  await page.click('#boardBtn');
  await page.waitForSelector('#detail.on .brd details', { timeout: 5000 });
  ok(`${tag} D: the board opens for everyone, 7 days`, asked[0] && asked[0].days === 7 && !asked[0].person, JSON.stringify(asked[0]));
  const body = await page.textContent('#db');
  ok(`${tag} D: the person's summary — questions, unmet`, /3\s*שאלות/.test(body) && /1 בלי מענה מלא/.test(body), body.slice(0, 300));
  ok(`${tag} E: private questions are a count, never words`, /2 במצב פרטי \(לא מוצגות\)/.test(body));
  ok(`${tag} D: newest question first`, await page.evaluate(() => document.querySelector('#db details summary').textContent.includes('טיטניום')));
  await page.click('#db details:nth-of-type(2) summary');
  ok(`${tag} D: a question opens to its answer`, await page.isVisible('text=הצמיגות היא 12,400 cP.'));
  await page.click('#db details:nth-of-type(3) summary');
  ok(`${tag} E: an answer from before the disclosure is named as hidden`, await page.isVisible('text=היא לא מוצגת'));
  ok(`${tag}: stored text is printed as text, never as markup`, await page.evaluate(() => !document.querySelector('#db summary b')));
  ok(`${tag} F: no sideways overflow`, await page.evaluate(() => document.querySelector('#detail').scrollWidth <= window.innerWidth + 1));
  if (shots) await page.screenshot({ path: `${shots}/board-${vp.width}.png` });
  await page.click('#db [data-bd="30"]'); await page.waitForFunction(() => document.querySelector('#db [data-bd="30"]').classList.contains('on'));
  await page.click('#db [data-bw="rachel"]'); await page.waitForSelector('#db details');
  const last = asked[asked.length - 1];
  ok(`${tag} D: person and period are asked of the server`, last.days === 30 && last.person === 'rachel', JSON.stringify(last));
  await page.click('#back');
  ok(`${tag}: back closes the board`, !(await page.evaluate(() => document.querySelector('#detail').classList.contains('on'))));
  await page.click('.team .tm[data-who="rachel"]'); await page.waitForSelector('#detail.on .brd details');
  ok(`${tag} D: a person's row opens her board`, asked[asked.length - 1].person === 'rachel');
  ok(`${tag}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}
// G. the board is reachable from the header and by a direct link (David, 4.12: "אני לא מצליח לראות")
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, locale: 'he-IL' });
  const page = await ctx.newPage(); const asked = [];
  await page.route('**/functions/v1/**', async (route) => { const b = JSON.parse(route.request().postData() || '{}');
    let json = { ok: true }; if (b.action === 'cap' && b.name === 'team_board') { asked.push(b.args); json = BOARD; } else if (b.action === 'cap') json = { rows: [] };
    else if (b.action === 'state') json = { ok: true, approvals: [] };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(json) }); });
  await page.addInitScript(() => localStorage.setItem('lia_code', 'test-code'));
  await page.goto(url('index.html') + '#board');
  await page.waitForSelector('#detail.on .brd details', { timeout: 6000 }).catch(() => {});
  ok('G: index.html#board opens the board at once, even when the team block is empty', asked.length >= 1 && await page.isVisible('#detail.on .brd'));
  await page.click('#back'); await page.click('#boardTop'); await page.waitForSelector('#detail.on .brd details', { timeout: 6000 }).catch(() => {});
  ok('G: the header button opens it', asked.length >= 2 && await page.isVisible('#boardTop'));
  await ctx.close();
}
await browser.close();
console.log(`${total - bad}/${total} passed`);
process.exit(bad ? 1 : 0);
