// deps: rechentest-browser.html, einmaleins-test.html, scripts/browser-version.py
// Browser-Version des Rechentests: Einrichtung mit PIN, Namen, Test, Speicherung im localStorage,
// Bereich für Erwachsene, Auswertung für Eltern, Löschen, manipulierte Daten, Darstellung.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { launch, fileUrl, sleep, EVIL, ROOT } from './helpers.mjs';

const KEY = 'rechentest-browser-v1';
let browser, ctx, page, errors;
before(async () => {
  browser = await launch();
  ctx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  page = await ctx.newPage(); errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(fileUrl('rechentest-browser.html'));
});
after(async () => { await browser.close(); });

async function enterPin(pin, twice) {
  const inputs = page.locator('input.pin');
  await inputs.nth(0).fill(pin);
  if (twice !== undefined) await inputs.nth(1).fill(twice);
  await page.click('button:has-text("OK")');
  await page.waitForFunction(() => { const s = document.querySelector('#status'); return !s || !s.textContent.startsWith('Prüfe'); });
}
async function answerAll(wrong) {
  for (let i = 0; i < 100; i++) {
    const t = await page.evaluate(() => { const at = data.attempts.at(-1); return at && !at.done ? at.tasks[at.answers.length] || null : null; });
    if (!t) return;
    const k = wrong(t) ? t.opts.findIndex(v => v !== t.ans) : t.opts.indexOf(t.ans);
    await page.keyboard.press(String(k + 1)); await sleep(400);
  }
}

test('Browser-Version ist aus der aktuellen LearningView-Version erzeugt', () => {
  const r = spawnSync('python3', ['scripts/browser-version.py', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('Ersteinrichtung: PIN (mit Prüfung), Namen anlegen, Einstellungen', async () => {
  assert.match(await page.textContent('main'), /Willkommen beim Rechentest/);
  await enterPin('12', '12');
  assert.match(await page.textContent('#status'), /4 bis 8 Ziffern/);
  await enterPin('1234', '9999');
  assert.match(await page.textContent('#status'), /stimmen nicht überein/);
  await enterPin('1234', '1234');
  await page.waitForSelector('text=Kinder auf diesem Gerät');
  for (const n of ['Ada', 'Ben']) { await page.fill('input[aria-label="Name des Kindes"]', n); await page.click('text=+ Hinzufügen'); }
  await page.fill('input[aria-label="Name des Kindes"]', 'ada'); await page.click('text=+ Hinzufügen');
  assert.match(await page.textContent('#status'), /gibt es schon/);
  await page.click('text=Weiter zu den Einstellungen');
  await page.click('button:has-text("Plus & Minus")');
  for (const a of ['bis 10', 'bis 20 ohne Übergang']) await page.click(`button:has-text("${a}") >> nth=0`);   // abwählen
  await page.click('button:has-text("3") >> nth=-1');   // 3 je Bereich
  const s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  assert.equal(s.cfg.mode, 'add');
  assert.deepEqual(s.cfg.areas, ['Z20m']);
  assert.equal(s.cfg.perRow, 3);
  assert.deepEqual(s.children.map(c => c.name), ['Ada', 'Ben']);
  assert.ok(s.pin && s.pin.hash && !JSON.stringify(s).includes('1234'), 'PIN nur als Hash gespeichert');
  assert.equal(s.pin.iter, 600000);
});

test('Kind wählt Namen, rechnet, Ergebnis bleibt nach Neuladen erhalten', async () => {
  await page.click('text=◀ Zurück zu den Kindern');
  assert.match(await page.textContent('main'), /Wer rechnet\?/);
  await page.click('.names button:has-text("Ada")');
  assert.equal(await page.textContent('#whoName'), 'Ada');
  await page.click('.big-btn:has-text("Start")');
  await answerAll(t => t.op === '−');          // Minus falsch → 3 von 6
  await sleep(300);
  assert.match(await page.textContent('main'), /3 von 6 richtig · 50 %/);
  await page.reload();
  await page.click('.names button:has-text("Ada")');
  assert.equal(await page.evaluate(() => data.attempts.length), 1, 'Ergebnis nach Neuladen vorhanden');
  assert.deepEqual(errors, []);
});

test('Bereich für Erwachsene nur mit richtiger PIN; Übersicht und Auswertung für Eltern', async () => {
  await page.click('text=Anderes Kind / Zur Namensauswahl');
  await page.click('text=Für Erwachsene');
  await enterPin('0000');
  assert.match(await page.textContent('#status'), /Falsche PIN/);
  await enterPin('1234');
  await page.waitForSelector('text=Übersicht nach Bereichen');
  const rows = await page.evaluate(() => [...document.querySelectorAll('tbody > tr:not(.detail)')].map(tr => tr.textContent));
  assert.ok(rows.some(r => r.startsWith('Ada3/63/6 · 50 %')), rows.join(' | '));
  assert.ok(rows.some(r => r.startsWith('BenNoch nicht gemacht')));
  assert.equal(await page.isVisible('#btnContrast'), false, 'keine Kinder-Knöpfe bei Erwachsenen');
  await page.click('tbody tr.click >> text=Ada');
  await page.click('text=Auswertung für die Eltern');
  const t = await page.textContent('main');
  assert.match(t, /Rechentest – Auswertung für Ada/);
  assert.match(t, /bis 20 mit Übergang/);
  assert.match(t, /→/, 'falsche Antworten sichtbar');
  // Druckansicht: Leiste und Knöpfe ausgeblendet
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.isVisible('.bar'), false);
  assert.equal(await page.isVisible('text=Drucken / als PDF speichern'), false);
  await page.emulateMedia({ media: 'screen' });
});

test('Ergebnisse löschen und PIN ändern', async () => {
  await page.click('text=Zurück zur Übersicht');
  await page.click('text=👤 Kinder');
  page.once('dialog', d => d.accept());
  await page.click('li:has-text("Ada") >> text=Ergebnisse löschen');
  let s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  assert.deepEqual(s.results, {});
  await page.click('text=PIN & Daten');
  await page.fill('input[aria-label="Bisherige PIN"]', '1234');
  await page.fill('input[aria-label="Neue PIN"]', '5678');
  await page.click('button:has-text("Ändern")');
  await page.waitForSelector('text=✓ PIN geändert');
  assert.ok(await page.evaluate(() => checkPin('5678')));
  assert.equal(await page.evaluate(() => checkPin('1234')), false);
  assert.deepEqual(errors, []);
});

test('Manipulierte Daten im Browser-Speicher werden bereinigt und nur als Text angezeigt', async () => {
  const p2 = await ctx.newPage(); const errs = []; p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(fileUrl('rechentest-browser.html'));
  await p2.evaluate(([k, evil]) => {
    const s = JSON.parse(localStorage.getItem(k));
    s.children.push({ id: 'evil1', name: evil }, { id: '<b>', name: 'X' }, { id: 'ok2', name: '   ' });
    s.results.evil1 = { attempts: [{ mode: 'add', ops: ['plus'], tasks: [{ a: 1, op: '+', b: 1, ans: 3, area: 'Z10' }], answers: [{ given: 3 }], done: true }] };
    s.results.__proto__ = { polluted: 1 };
    s.cfg.perRow = 999; s.cfg.areas = ['Z20m', evil];
    localStorage.setItem(k, JSON.stringify(s));
  }, [KEY, EVIL]);
  await p2.reload();
  const names = await p2.evaluate(() => [...document.querySelectorAll('.names button')].map(b => b.textContent));
  assert.ok(names.includes(EVIL.slice(0, 30)), 'Name gekürzt auf 30 Zeichen und nur als Text');
  assert.equal(names.length, 3, 'ungültige Einträge verworfen');
  assert.deepEqual(await p2.evaluate(() => ({ perRow: cfg.perRow, areas: cfg.areas, polluted: ({}).polluted, xss: window.__xss })), { perRow: 10, areas: ['Z20m'], polluted: undefined, xss: undefined });
  assert.deepEqual(await p2.evaluate(() => store.results.evil1), { version: 1, prefs: {}, attempts: [], invalid: 1 }, 'manipulierter Durchgang verworfen und gezählt');
  // Variante A: in der Auswertung „Ungültiger Speicherstand“ – auch nach erneutem Speichern und Laden
  await p2.evaluate(() => saveStore()); await p2.reload();
  await p2.evaluate(() => showReport());
  const rows = await p2.evaluate(() => [...document.querySelectorAll('tbody > tr:not(.detail)')].map(tr => tr.textContent));
  assert.ok(rows.some(r => r.startsWith('<img src=x onerror="window.__x') && r.includes('Ungültiger Speicherstand')), rows.join(' | '));
  assert.deepEqual(errs, []);
  await p2.close();
});

test('Darstellung auf Handy: Aufgabe einzeilig, Knöpfe ohne Scrollen', async () => {
  const p3 = await browser.newPage({ viewport: { width: 320, height: 560 } });
  await p3.goto(fileUrl('rechentest-browser.html'));
  await p3.evaluate(() => { cfgSet = true; cfg = { ...DEFAULT_CFG, mode: 'add', areas: ['ZE_m'] }; currentChild = 'x'; startAttempt();
    const at = data.attempts.at(-1); at.tasks[0] = { a: 100, op: '−', b: 35, ans: 65, area: 'ZE_m', opts: [55, 64, 65, 75] }; runTask(); });
  const r = await p3.evaluate(() => { const t = document.querySelector('.task'), a = [...document.querySelectorAll('.ans')];
    return { oneLine: t.scrollWidth <= t.clientWidth + 1, bottom: Math.max(...a.map(x => x.getBoundingClientRect().bottom)) }; });
  assert.ok(r.oneLine); assert.ok(r.bottom <= 560, String(r.bottom));
  await p3.close();
});
