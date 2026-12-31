// LIZ'S PHOTO FEEDER on the page (31.12).  node test-liz-feed.mjs [--shots dir]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs';
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png' };
const http = createServer((q, r) => { const f = q.url.slice(1).split('?')[0]; try { const b = readFileSync(new URL('./' + f, import.meta.url)); const t = T[f.split('.').pop()]; r.setHeader('content-type', t + (t.startsWith('image') ? '' : '; charset=utf-8')); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
let bad = 0, n = 0; const ok = (l, c, x) => { n++; if (!c) { bad++; console.log('FAIL', l, x ?? ''); } };
const STAGES = { before: 'לפני', sample: 'דוגמה', work: 'בעבודה', after: 'אחרי' };
const browser = await chromium.launch();
const mk = await browser.newPage(); const pics = [];
for (const [a, b] of [['#cdb88f', '#8d7a53'], ['#a9b7ba', '#2f5560'], ['#d9cdb8', '#8a2f27']]) { await mk.setContent(`<body style="margin:0;background:${a}"><div style="position:absolute;left:25%;top:15%;width:50%;height:85%;background:${b}"></div>`); await mk.setViewportSize({ width: 2400, height: 1500 }); pics.push(await mk.screenshot({ type: 'png' })); } await mk.close();
const file = (i, name) => ({ name: name || `p${i}.png`, mimeType: 'image/png', buffer: pics[i % 3] });
const world = () => { const S = { items: [], acts: [], fail: '', drop: false };
  const F = (label, value, source) => ({ label, value, source });
  S.act = (a) => { S.acts.push(a); if (a.op === 'list') return { ok: true, items: S.items, stages: STAGES, missing: [{ date: '2026-12-29', name: 'הדקל 5', contractor: 'ברוש שימור', key: 'PR1' }], missing_at: 'x' };
    if (S.fail) return { ok: false, reason: S.fail };
    let it = S.items.find((x) => x.id === a.id); const none = { ok: true, why: '' };
    if (a.op === 'add') { if (!it) S.items.unshift(it = { id: a.id, address: '', private: false, state: 'NEW', project: null, options: [], facts: [], people: [], post: null, back: '', sent: [], may: none, photos: [] });
      for (const p of a.photos) { const b = Buffer.from(p.data_b64, 'base64'); S.jpeg = b[0] === 0xff && b[1] === 0xd8; S.max = Math.max(S.max || 0, b.length); it.photos.push({ path: `${a.id}/${it.photos.length}.jpg`, stage: a.stage, at: '2026-12-31T08:00:00Z', url: 'data:image/jpeg;base64,' + p.data_b64 }); } }
    if (a.op === 'address') { it.address = a.text; it.private = a.private; it.state = 'ADDRESSED'; it.options = []; it.facts = []; it.project = null; it.people = [];
      if (/הדקל/.test(a.text) && !a.key) it.options = [{ key: 'PR99000011', name: 'הדקל 10, תל אביב', contractor: 'א' }, { key: 'PR99000040', name: 'הדקל 10, תל אביב', contractor: 'ב' }];
      else if (/לא קיים/.test(a.text)) it.people = [{ role: 'אדריכל', name: '', tag: '' }];
      else { it.project = { key: 'PR99000023', name: 'האורן 11', contractor: 'קבוצת אלון ברוש בע"מ' }; it.facts = [F('הפרויקט', 'האורן 11 (PR99000023)', 'פריוריטי'), F('קבלן', 'קבוצת אלון ברוש בע"מ', 'פריוריטי'), F('החומרים', 'טיח נטורלה גס · weber san evocalce · <img src=x onerror=boom()>', '4 תעודות משלוח'), F('אדריכל', 'דנה לביא', 'קובץ המעקב שלך')];
        it.people = [{ role: 'קבלן', name: 'אלון ברוש', tag: '' }, { role: 'אדריכל', name: 'דנה לביא', tag: '' }]; } }
    if (a.op === 'write') { it.post = { text: 'בהאורן 11 בתל אביב מטפלים עכשיו בלחות שעולה בקירות האבן.\nעובדים בטיח מסיר לחות, שמאפשר לקיר להתייבש.', at: '', stages: ['work'], by: 'draft', sources: it.private ? [] : [{ title: 'האורן 11, תיק תיעוד', url: 'https://example.com/a' }] }; it.state = 'DRAFT'; it.back = ''; }
    if (a.op === 'private') { it.private = a.value; it.post = null; it.state = it.address ? 'ADDRESSED' : 'NEW'; }
    if (a.op === 'out') { const ph = it.photos.find((p) => p.path === a.path); it.photos = it.photos.filter((p) => p !== ph); const neu = { ...it, id: a.to, address: '', state: 'NEW', project: null, options: [], facts: [], people: [], post: null, sent: [], may: none, photos: [ph] }; S.items.unshift(neu); return { ok: true, item: neu, was: it }; }
    if (a.op === 'recall') it.state = 'DRAFT';
    if (a.op === 'person') it.people = it.people.map((p) => p.role === a.role ? { role: a.role, name: a.name, tag: a.tag } : p);
    if (a.op === 'stage') it.photos.find((p) => p.path === a.path).stage = a.stage;
    if (a.op === 'verdict') { it.state = a.value === 'ok' ? 'FOR_DAVID' : 'NO'; if (a.text) it.post.text = a.text; }
    if (a.op === 'published') { it.sent = [{ at: 'x', stages: ['work'] }]; it.post = null; it.state = 'ADDRESSED'; it.may = { ok: false, why: 'על הבניין הזה כבר יצא פוסט. הבא אפשרי מ-21.1, כדי לא להעמיס על הקהל.' }; }
    return { ok: true, item: it }; };
  return S; };
const open = async (width, S, board = true) => { const ctx = await browser.newContext({ viewport: { width, height: 860 }, locale: 'he-IL', permissions: ['clipboard-read', 'clipboard-write'] }), page = await ctx.newPage(); page.errs = [];
  page.on('pageerror', (e) => page.errs.push(e.message)); await page.addInitScript(() => localStorage.setItem('liz_code', 'FR-TEST'));
  await page.route('**/functions/v1/**', async (r) => { const b = JSON.parse(r.request().postData() || '{}'); if (S.drop && b.feed) return r.abort(); let j = { ok: true };
    if (b.feed) j = S.act(b.feed); else if (b.day) j = board ? { ok: true, question: { id: 'q', text: 'שאלה?', why: '', options: ['כן'] }, answer: null, topics: [], sheet: null, today: {} } : { ok: true, day: null };
    else if (b.action === 'kernel') j = { answer: 'תשובה' }; else if (b.action === 'chat_sync') j = { ok: true, conversation_id: 'c', messages: [], accepted: 1 };
    await r.fulfill({ contentType: 'application/json', body: JSON.stringify(j) }); });
  await page.goto(`http://127.0.0.1:${http.address().port}/liz.html`); await page.waitForTimeout(400); return page; };
const over = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
for (const width of [390, 1280]) { const N = width, S = world(), p = await open(width, S); await p.waitForSelector('#feedBox');
  ok(`${N}: feeder first, David's question after it`, await p.evaluate(() => { const a = document.getElementById('feedIn').getBoundingClientRect(), b = document.getElementById('dayBox').getBoundingClientRect(); return a.height > 100 && b.height > 50 && b.top >= a.bottom; }));
  ok(`${N}: deliveries with no photo`, /הדקל 5/.test(await p.textContent('.fmissing'))); if (shots) await p.screenshot({ path: `${shots}/a-${N}.png` });
  await p.click('[data-f=stage][data-i=before]'); await p.setInputFiles('#fPick', [file(0), file(1), file(2)]); await p.waitForSelector('text=3 תמונות נשמרו');
  ok(`${N}: shrunk to jpeg, two at a time, in the stage she chose`, S.jpeg && S.max < 900000 && S.acts.filter((a) => a.op === 'add').length === 2 && S.items.length === 1 && S.items[0].photos.every((x) => x.stage === 'before'));
  ok(`${N}: it asks which building`, /איזה בניין זה/.test(await p.textContent('.fg em')) && await p.evaluate(() => document.activeElement.id === 'fAddr'));
  if (shots) await p.screenshot({ path: `${shots}/b-${N}.png` });
  await p.fill('#fAddr', 'האורן 11, תל אביב'); await p.press('#fAddr', 'Enter'); await p.waitForSelector('.fpost .tx');
  ok(`${N}: facts with their source, the post written by itself`, /4 תעודות משלוח/.test(await p.textContent('.fmain')) && S.acts.at(-1).op === 'write' && S.acts.find((a) => a.op === 'address').private === false);
  ok(`${N}: server text is text`, !(await p.locator('.ffact img').count()));
  await p.fill('[data-p=tag][data-r="אדריכל"]', 'https://www.linkedin.com/in/x'); await p.press('[data-p=tag][data-r="אדריכל"]', 'Tab'); await p.waitForFunction(() => document.getElementById('fPerSay').textContent === 'נשמר.'); ok(`${N}: a page to tag`, S.acts.at(-1).op === 'person' && S.acts.at(-1).name === 'דנה לביא');
  await p.fill('[data-p=name][data-r="אדריכל"]', 'דנה לביא כהן'); await p.click('[data-p=tag][data-r="קבלן"]'); await p.keyboard.type('@broosh'); await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  ok(`${N}: typing goes on while a name is saved`, S.items[0].people.some((x) => x.tag === '@broosh') && S.items[0].people.some((x) => x.name === 'דנה לביא כהן'));
  await p.click('.fstage [data-f=big] >> nth=0'); if (shots) await p.screenshot({ path: `${shots}/d-${N}.png` }); await p.click('#fbig [data-i=after]'); await p.waitForSelector('text=התמונה עברה שלב'); ok(`${N}: a photo moves along the timeline`, S.items[0].photos.filter((x) => x.stage === 'after').length === 1);
  if (shots) { const h = await p.evaluate(() => { const b = document.getElementById('feedBox'); b.scrollTop = 0; return document.getElementById('feedIn').scrollHeight; }); await p.setViewportSize({ width, height: Math.min(h + 200, 4000) }); await p.waitForTimeout(150); await p.screenshot({ path: `${shots}/c-${N}.png` }); await p.setViewportSize({ width, height: 860 }); }
  S.fail = 'הפוסט קצר מדי.'; await p.click('[data-f=ok]'); await p.waitForSelector('.say.bad >> text=הפוסט קצר מדי'); ok(`${N}: a refusal is said and nothing looks sent`, S.items[0].state === 'DRAFT' && await p.isVisible('[data-f=ok]')); S.fail = '';
  S.drop = true; await p.click('[data-f=ok]'); await p.waitForSelector('text=אין חיבור, ולכן לא נשמר'); S.drop = false;
  await p.click('[data-f=edit]'); await p.fill('#fText', 'במילים שלי, הקיר הזה מתייבש עכשיו לאט, כמו שצריך.'); await p.click('[data-f=own]'); await p.waitForSelector('text=הפוסט אצל דוד');
  ok(`${N}: her words go to David, no publish button yet`, /במילים שלי/.test(S.items[0].post.text) && !(await p.locator('[data-f=pub]').count()) && !(await p.locator('#fText').count()));
  await p.click('[data-f=recall]'); await p.waitForSelector('[data-f=ok]'); await p.click('[data-f=ok]'); await p.waitForSelector('text=הפוסט אצל דוד');
  S.items[0].state = 'APPROVED'; await p.reload(); await p.waitForSelector('[data-f=pub]'); await p.click('[data-f=copy]'); await p.waitForSelector('text=הטקסט הועתק'); await p.click('[data-f=pub]'); await p.waitForSelector('text=כדי לא להעמיס על הקהל'); ok(`${N}: after publishing it waits`, !(await p.locator('[data-f=write]').count()));
  await p.setInputFiles('#fMore', [file(1)]); await p.waitForSelector('text=התמונה נשמרה'); ok(`${N}: more photos join the same building`, S.items.length === 1 && S.items[0].photos.length === 4);
  await p.setInputFiles('#fPick', [file(2)]); await p.waitForFunction(() => document.querySelectorAll('.fg').length === 2); await p.fill('#fAddr', 'הדקל 10'); await p.click('[data-f=addr]'); await p.waitForSelector('[data-f=opt]'); if (shots) await p.screenshot({ path: `${shots}/e-${N}.png` });
  ok(`${N}: two projects, she chooses`, await p.locator('[data-f=opt]').count() === 2 && !S.items[0].post); await p.click('[data-f=opt] >> nth=1'); await p.waitForSelector('.fpost .tx'); ok(`${N}: her choice is sent`, S.acts.filter((a) => a.op === 'address').at(-1).key === 'PR99000040');
  await p.setInputFiles('#fPick', [file(0)]); await p.waitForFunction(() => document.querySelectorAll('.fg').length === 3); await p.check('#fPriv'); await p.waitForSelector('text=סומן כבית פרטי'); await p.click('[data-f=stage][data-i=sample]'); ok(`${N}: the private mark stays`, await p.isChecked('#fPriv') && S.items[0].private); await p.fill('#fAddr', 'לא קיים 3'); await p.click('[data-f=addr]'); await p.waitForSelector('text=אין פרויקט בכתובת הזאת');
  ok(`${N}: private is said before any search; no tags, no post without a material`, S.acts.filter((a) => a.op === 'address').at(-1).private === true && !(await p.locator('.fper').count()) && !(await p.locator('[data-f=write]').count()) && await p.isVisible('[data-f=edit]') && S.acts.at(-1).op === 'address');
  await p.click('.fg >> nth=2'); await p.click('.fstage [data-f=big] >> nth=0'); await p.click('#fbig [data-f=out]'); await p.waitForSelector('text=מאיזה בניין היא'); ok(`${N}: a photo of another building leaves alone`, S.items.length === 4 && S.items[0].photos.length === 1 && S.items[0].address === '');
  /* a dropped picture is a building photo here, an attachment in the conversation */
  const drop = (sel) => p.evaluate(async (sel) => { const c = document.createElement('canvas'); c.width = c.height = 50; const b = await new Promise((r) => c.toBlob(r)); const d = new DataTransfer(); d.items.add(new File([b], 'x.png', { type: 'image/png' })); document.querySelector(sel).dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: d })); }, sel);
  await drop('#fDrop'); await p.waitForFunction(() => document.querySelectorAll('.fg').length === 5); ok(`${N}: a drop is a new building`, !(await p.locator('.att').count()));
  await p.fill('#note', 'שאלה'); await p.click('#send'); await p.waitForSelector('text=/^תשובה$/'); ok(`${N}: the conversation still works`, await p.isVisible('#thread') && !(await p.isVisible('#feedBox'))); await drop('#thread'); await p.waitForSelector('.att'); ok(`${N}: in the conversation it is an attachment`, S.items.length === 5); await p.click('#tabDay'); ok(`${N}: and back`, await p.isVisible('#feedBox'));
  ok(`${N}: the chosen stage is readable`, await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#feedIn [data-f=stage][aria-pressed=true]')); return c.color !== c.backgroundColor; }));
  ok(`${N}: no overflow`, await over(p)); ok(`${N}: targets are big enough`, await p.evaluate(() => [...document.querySelectorAll('#feedIn button:not(.fstage button),#feedIn input[type=text]')].every((b) => b.getBoundingClientRect().height >= 44))); ok(`${N} errors`, !p.errs.length, p.errs.join()); await p.context().close(); }
{ const S = world(); S.act = () => ({ ok: true, items: null }); const p = await open(390, S, false); ok('not hers: the page stays the chat', await p.isVisible('#thread') && !(await p.locator('#feedBox').count()) && !p.errs.length); await p.context().close(); }
{ const p = await open(390, world(), false); ok('no board: the feeder still opens', await p.isVisible('#feedBox') && !p.errs.length); await p.fill('#note', 'שאלה'); await p.click('#send'); await p.waitForSelector('text=/^תשובה$/'); ok('and the answer is seen', await p.isVisible('#thread')); await p.context().close(); }
{ const p = await browser.newPage({ viewport: { width: 390, height: 800 } }); await p.goto(`http://127.0.0.1:${http.address().port}/photos.html`); ok('the instruction page fits a phone', await over(p)); await p.setViewportSize({ width: 794, height: 1123 }); if (shots) await p.screenshot({ path: `${shots}/photos.png`, fullPage: true });
  const pdf = await p.pdf({ format: 'A4', preferCSSPageSize: true }); ok('and one printed page', (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length === 1); }
for (const width of [390, 1280]) { const ctx = await browser.newContext({ viewport: { width, height: 860 } }), p = await ctx.newPage(), acts = [], errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.addInitScript(() => localStorage.setItem('lia_code', 'FR-D'));
  const it = (id, state) => ({ id, state, address: 'האורן ' + id, private: false, photos: [{ url: 'data:image/png;base64,' + pics[0].toString('base64'), stage: 'before' }], facts: [{ label: 'החומרים', value: '<img src=x onerror=boom()>', source: 'פריוריטי' }], people: [], post: { text: 'טקסט הפוסט', at: 'T-' + id, sources: [] } }); const items = [it('1', 'FOR_DAVID'), it('2', 'DRAFT'), it('3', 'FOR_DAVID')]; let codes = new Set();
  await p.route('**/functions/v1/**', async (r) => { codes.add(r.request().headers()['x-fresco-code']); const f = JSON.parse(r.request().postData()).feed; if (f.op === 'decide') { acts.push(f); items.find((x) => x.id === f.id).state = f.value === 'approve' ? 'APPROVED' : 'DRAFT'; } await r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, items, stages: STAGES }) }); });
  await p.goto(`http://127.0.0.1:${http.address().port}/posts.html`); await p.waitForSelector('article'); ok(`David ${width}: only what waits for him`, await p.locator('article').count() === 2 && !(await p.locator('.d img').count())); if (shots) await p.screenshot({ path: `${shots}/posts-${width}.png` });
  await p.click('[data-a=approve] >> nth=0'); await p.waitForSelector('text=אושר. ליז תפרסם.'); await p.click('[data-a=back]'); await p.fill('textarea', 'לקצר'); await p.click('[data-a=send]'); await p.waitForSelector('text=אין כרגע פוסט');
  ok(`David ${width}: approve and return, on the text he saw`, acts[0].value === 'approve' && acts[0].saw === 'T-1' && acts[1].value === 'back' && acts[1].note === 'לקצר' && codes.size === 1 && !errs.length && await over(p), JSON.stringify(acts)); await ctx.close(); }
http.close(); await browser.close(); console.log(`${n - bad}/${n}`); process.exit(bad ? 1 : 0);
