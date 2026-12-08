// deps: einmaleins-test.html, index.html
// Plus-Minus-Test: Bereiche stimmen mit dem Rechenkran überein, Ablauf, Ergebnis, Übergabe, Lehrkraft-Ansichten, Eingabeprüfung.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openLV, openPage, fileUrl, sleep, EVIL } from './helpers.mjs';

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

const TEMPLATE = JSON.stringify({ version: 1, mode: 'add', areas: ['Z20m', 'ZE_o'], addOps: ['plus', 'minus'], perRow: 3, attempts: 'multi', showResult: true, feedback: false, practice: true });

test('Bereiche des Tests enthalten genau die Aufgaben des Rechenkrans (gleiche Regeln für Zahlenraum und Übergang)', async () => {
  const t = await openPage(browser, fileUrl('einmaleins-test.html'));
  const k = await openPage(browser, fileUrl('index.html'));
  const map = { Z10: { range: 10 }, Z20o: { range: 20, cross: ['ohne'] }, Z20m: { range: 20, cross: ['mit'] },
    E_o: { range: 100, types: ['ZE+E'], cross: ['ohne'] }, E_m: { range: 100, types: ['ZE+E'], cross: ['mit'] },
    ZE_o: { range: 100, types: ['ZE+ZE'], cross: ['ohne'] }, ZE_m: { range: 100, types: ['ZE+ZE'], cross: ['mit'] } };
  for (const [area, s] of Object.entries(map)) for (const [op, addOp] of [['+', 'plus'], ['−', 'minus']]) {
    const mine = await t.page.evaluate(([a, o]) => poolAdd(a, o).map(x => `${x.a}${x.op}${x.b}`).sort(), [area, op]);
    const kran = await k.page.evaluate(([s, addOp]) => buildPool({ ...settings, mode: 'add', addOps: [addOp], types: s.types || ['ZE+E'], cross: s.cross || ['ohne', 'mit'], range: s.range })
      .map(x => `${x.a}${x.op}${x.b}`).sort(), [s, addOp]);
    assert.ok(mine.length > 0, `${area} ${op}: Aufgaben vorhanden`);
    assert.deepEqual(mine, kran, `${area} ${op}: gleiche Aufgaben wie im Rechenkran`);
  }
  assert.deepEqual([...t.errors, ...k.errors], []);
  await t.page.close(); await k.page.close();
});

test('Erzeugte Aufgaben und Antwortknöpfe sind gültig', async () => {
  const { page, errors } = await openPage(browser, fileUrl('einmaleins-test.html'));
  const bad = await page.evaluate(() => {
    const out = [];
    const c = { ...cfg, mode: 'add', areas: AREAS.slice(), addOps: ['plus', 'minus'], perRow: 10 };
    const tasks = makeTasks(c);
    if (tasks.length !== countFor(c)) out.push(`Anzahl ${tasks.length} ≠ ${countFor(c)}`);
    for (const t of tasks) {
      const max = AREA_INFO[t.area].range;
      if ((t.op === '+' ? t.a + t.b : t.a - t.b) !== t.ans || t.ans < 0 || t.ans > max) out.push(`falsch ${t.a}${t.op}${t.b}=${t.ans}`);
      if (t.opts.length !== 4 || new Set(t.opts).size !== 4 || !t.opts.includes(t.ans) || t.opts.some(v => v < 0 || v > max)) out.push(`Knöpfe ${t.a}${t.op}${t.b}: ${t.opts}`);
    }
    return out;
  });
  assert.deepEqual(bad.slice(0, 10), []);
  assert.deepEqual(errors, []);
  await page.close();
});

test('Kind: Plus-Minus-Test, Ergebnis nach Bereichen, Übergabe an den Rechenkran mit passender Übung', async () => {
  const lv = await openLV(browser, 'einmaleins-test.html', { mode: 'student', template: TEMPLATE });
  assert.equal(await lv.frame.textContent('.bar h1'), 'Plus-Minus-Test');
  await lv.frame.click('.big-btn');
  for (let i = 0; i < 50; i++) {
    const t = await lv.frame.evaluate(() => { const at = data.attempts.at(-1); return at && !at.done ? at.tasks[at.answers.length] || null : null; });
    if (!t) break;
    const wrong = t.area === 'Z20m' && t.op === '−';
    const k = wrong ? t.opts.findIndex(v => v !== t.ans) : t.opts.indexOf(t.ans);
    await lv.frame.press('body', String(k + 1)); await sleep(400);
  }
  await sleep(300);
  const text = await lv.frame.textContent('main');
  assert.match(text, /9 von 12 richtig · 75 %/);
  assert.match(text, /bis 20 mit Übergang3 von 6 · 50 %Hier musst du noch üben\./);
  assert.match(text, /ZE ± ZE ohne Übergang6 von 6 · 100 %(Super|Spitze|Klasse)!/);   // Lob wechselt bewusst
  const saved = JSON.parse((await lv.store()).answer);
  assert.equal(saved.attempts[0].mode, 'add');
  await lv.frame.click('text=Jetzt üben');
  assert.match(await lv.frame.textContent('main'), /bis 20 mit Übergang.*Minus −/s);
  assert.equal(await lv.frame.getAttribute('a.big-btn', 'href'), 'https://digiscreen-mtk.de/rechenkran/?mode=add&range=20&ops=minus&cross=mit&count=20&from=test');
  assert.deepEqual(lv.errors, []);
  await lv.ctx.close();
});

test('Lehrkraft: Klassenübersicht nach Bereichen, manipulierte Plus-Aufgabe wird verworfen', async () => {
  const at = { t: '2026-12-08T10:00:00Z', mode: 'add', areas: ['Z10', 'E_m'], ops: ['plus', 'minus'], done: true,
    tasks: [{ a: 4, op: '+', b: 5, ans: 9, area: 'Z10', opts: [] }, { a: 38, op: '+', b: 5, ans: 43, area: 'E_m', opts: [] }, { a: 42, op: '−', b: 7, ans: 35, area: 'E_m', opts: [] }],
    answers: [{ given: 9, ms: 2000 }, { given: 33, ms: 4000 }, { given: 35, ms: 3000 }] };
  const evil = { ...at, tasks: [{ a: 4, op: '+', b: 5, ans: 10, area: 'Z10', opts: [] }], answers: [{ given: 10, ms: 1 }] };   // 4 + 5 = 10 ist manipuliert
  const classData = [
    { studentId: '1', name: 'Ada', surname: 'Müller', data: JSON.stringify({ attempts: [at] }) },
    { studentId: '2', name: EVIL, surname: 'X', data: JSON.stringify({ attempts: [evil] }) },
  ];
  const lv = await openLV(browser, 'einmaleins-test.html', { mode: 'class', template: TEMPLATE, classData });
  await sleep(300);
  assert.match(await lv.frame.textContent('main'), /Klassenübersicht nach Bereichen/);
  const heads = await lv.frame.evaluate(() => [...document.querySelectorAll('thead th')].map(th => th.textContent));
  assert.deepEqual(heads.slice(0, 4), ['Name', 'bis 10', 'bis 20 m.', 'ZE±E m.']);
  const rows = await lv.frame.evaluate(() => [...document.querySelectorAll('tbody > tr:not(.detail)')].map(tr => tr.textContent));
  assert.ok(rows.some(r => r.startsWith('Ada Müller1/1–1/2–2/3 · 67 %')), rows.join(' | '));
  assert.ok(rows.some(r => r.includes('<img src=x') && r.includes('Ungültiger Speicherstand')));
  await lv.frame.click('tbody tr.click');
  assert.ok((await lv.frame.textContent('tbody')).includes('38 + 5 → 33'), 'Fehler mit Antwort des Kindes');
  assert.equal(await lv.frame.evaluate(() => window.__xss), undefined);
  assert.deepEqual(lv.errors, []);
  await lv.ctx.close();
});

test('Lehrkraft: Testart „Plus & Minus“ wird in den Einstellungen gespeichert', async () => {
  const lv = await openLV(browser, 'einmaleins-test.html', { mode: 'settings' });
  await lv.frame.click('text=Plus & Minus');
  await lv.frame.click('button:has-text("ZE ± ZE mit Übergang")');
  await sleep(1200);
  const tpl = JSON.parse((await lv.store()).template);
  assert.equal(tpl.mode, 'add');
  assert.deepEqual(tpl.areas, ['Z10', 'Z20o', 'Z20m', 'ZE_m']);
  assert.deepEqual(lv.errors, []);
  await lv.ctx.close();
});

test('Rechenkran übernimmt die Plus/Minus-Übung aus dem Link, ungültige Angaben werden verworfen', async () => {
  const ok = await openPage(browser, fileUrl('index.html', 'mode=add&range=100&ops=minus&types=ZE%2BZE&cross=mit&count=20&from=test'));
  assert.deepEqual(await ok.page.evaluate(() => ({ mode: settings.mode, range: settings.range, ops: settings.addOps, types: settings.types, cross: settings.cross })),
    { mode: 'add', range: 100, ops: ['minus'], types: ['ZE+ZE'], cross: ['mit'] });
  assert.match(await ok.page.textContent('#lvFixed'), /Deine Übung nach dem Test: Minus bis 100 · ZE ± ZE · mit Zehnerübergang/);
  // „+“ als Leerzeichen (unkodierte Adresse)
  const sp = await openPage(browser, fileUrl('index.html', 'mode=add&range=100&ops=plus&types=ZE+E&cross=ohne'));
  assert.deepEqual(await sp.page.evaluate(() => settings.types), ['ZE+E']);
  const bad = await openPage(browser, fileUrl('index.html', `mode=add&range=55&ops=${encodeURIComponent(EVIL)}`));
  assert.equal(await bad.page.evaluate(() => document.querySelector('#lvFixed').hidden), true, 'kein gültiger Link → normale Auswahl');
  assert.deepEqual([...ok.errors, ...sp.errors, ...bad.errors], []);
  await ok.page.close(); await sp.page.close(); await bad.page.close();
});
