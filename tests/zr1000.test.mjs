// deps: index.html
// Zahlenraum bis 1000: Einordnung des Übergangs, erzeugte Aufgaben, Ablenker, Tipps, Menü, Spielablauf, Eingabeprüfung.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openPage, fileUrl, sleep } from './helpers.mjs';

let browser, page, errors;
before(async () => { browser = await launch(); ({ page, errors } = await openPage(browser, fileUrl('index.html'))); });
after(async () => { await browser.close(); });

const KINDS = ['HZ+HZ', 'HZE+H', 'HZE+Z', 'HZE+E', 'HZE+ZE', 'HZE+HZE'];

test('Übergang wird richtig eingeordnet (ohne / Zehner / Hunderter)', async () => {
  const cases = [
    ['+', 456, 32, 'ohne'], ['+', 456, 37, 'zehner'], ['+', 456, 78, 'hunderter'], ['+', 456, 200, 'ohne'],
    ['+', 456, 4, 'ohne'],        // genau bis zum Zehner
    ['+', 460, 40, 'ohne'],       // genau bis zum Hunderter
    ['+', 250, 60, 'hunderter'], ['+', 456, 278, 'hunderter'], ['+', 456, 44, 'hunderter'],
    ['−', 485, 23, 'ohne'], ['−', 482, 45, 'zehner'], ['−', 512, 45, 'hunderter'], ['−', 500, 3, 'hunderter'],
    ['−', 731, 254, 'hunderter'], ['−', 856, 300, 'ohne'], ['−', 456, 6, 'ohne'],
  ];
  for (const [op, a, b, want] of cases) {
    assert.equal(await page.evaluate(([op, a, b]) => cross3({ a, op, b }), [op, a, b]), want, `${a} ${op} ${b}`);
  }
});

test('Erzeugte Aufgaben passen zu Aufgabenart, Übergang und Zahlenraum; Ablenker sind gültig', async () => {
  const problems = await page.evaluate((KINDS) => {
    const bad = [];
    for (const kind of KINDS) for (const cross of ['ohne', 'zehner', 'hunderter']) for (const ops of [['plus'], ['minus']]) {
      const s = { ...settings, mode: 'add', range: 1000, addOps: ops, types1000: [kind], cross1000: [cross] };
      const tasks = makeTasks(40, s);
      if (!groups1000(s).length) { if (tasks.length) bad.push(`${kind}/${cross}: Aufgaben trotz leerer Gruppe`); continue; }
      if (tasks.length !== 40) bad.push(`${kind}/${cross}/${ops}: nur ${tasks.length} Aufgaben`);
      for (const t of tasks) {
        const calc = t.op === '+' ? t.a + t.b : t.a - t.b;
        if (calc !== t.ans || t.ans < 0 || t.ans > 1000) bad.push(`falsches Ergebnis ${t.a}${t.op}${t.b}=${t.ans}`);
        if (!fitsKind1000(kind, t.op, t.a, t.b)) bad.push(`${t.a}${t.op}${t.b} passt nicht zu ${kind}`);
        if (cross3(t) !== cross) bad.push(`${t.a}${t.op}${t.b} ist nicht ${cross}`);
        const o = makeOptions(t);
        if (o.length !== 5 || new Set(o).size !== 5 || !o.includes(t.ans) || o.some(v => v < 0 || v > 1000)) bad.push(`Ablenker ${t.a}${t.op}${t.b}: ${o}`);
      }
    }
    return bad;
  }, KINDS);
  assert.deepEqual(problems.slice(0, 10), []);
});

test('Tipps im ZR1000', async () => {
  const tips = await page.evaluate(() => [
    tipFor({ a: 456, op: '+', b: 278, max: 1000 }), tipFor({ a: 250, op: '+', b: 60, max: 1000 }),
    tipFor({ a: 512, op: '−', b: 45, max: 1000 }), tipFor({ a: 503, op: '−', b: 6, max: 1000 }),
    tipFor({ a: 456, op: '+', b: 200, max: 1000 }), tipFor({ a: 456, op: '+', b: 7, max: 1000 }),
  ]);
  assert.deepEqual(tips, [
    'Tipp: Erst die Hunderter: 456 + 200 = 656, dann + 78',
    'Tipp: Erst bis 300: 250 + 50, dann noch + 10',
    'Tipp: Erst die Zehner: 512 − 40 = 472, dann − 5',
    'Tipp: Erst bis 500: 503 − 3, dann noch − 3',
    'Tipp: Nur die Hunderter ändern sich: 456 + 2 Hunderter',
    'Tipp: Erst bis 460: 456 + 4, dann noch + 3',
  ]);
});

test('Menü: „bis 1000“ mit 6 Aufgabenarten und 3 Übergangs-Stufen', async () => {
  await page.click('#modeTabs button[data-mode=add]');
  await page.click('#rangeChips >> text=bis 1000');
  assert.equal(await page.locator('#typeChips button').count(), 6);
  assert.deepEqual(await page.locator('#crossChips button').evaluateAll(b => b.map(x => x.firstChild.textContent)), ['ohne', 'Zehnerübergang', 'Hunderterübergang']);
  assert.equal(await page.textContent('#crossBox h2'), 'Übergang');
  assert.match(await page.textContent('#poolInfo'), /^[\d.]+ verschiedene Aufgaben$/);
  // alle Übergangs-Stufen abwählen → Hinweis, Start gesperrt
  for (const label of ['ohne', 'Zehnerübergang', 'Hunderterübergang']) {
    const on = await page.locator(`#crossChips button:has-text("${label}")`).evaluate(b => b.classList.contains('on'));
    if (on) await page.click(`#crossChips button:has-text("${label}")`);
  }
  assert.equal(await page.textContent('#poolInfo'), 'Wähle mindestens eine Übergangs-Stufe');
  assert.equal(await page.isDisabled('#btnStart'), true);
  assert.deepEqual(errors, []);
});

test('Beschreibung der Übung und Eingabeprüfung', async () => {
  const r = await page.evaluate(() => ({
    desc: describeExercise({ mode: 'add', addOps: ['plus', 'minus'], range: 1000, types1000: ['HZ+HZ', 'HZE+ZE'], cross1000: ['zehner', 'hunderter'] }),
    clean: sanitizeSettings({ range: 1000, types1000: ['HZE+ZE', '<b>x</b>'], cross1000: ['hunderter', 'mit'] }),
  }));
  assert.equal(r.desc, 'Plus & Minus bis 1000 · H/Z ± H/Z, HZE ± ZE · Zehnerübergang, Hunderterübergang');
  assert.deepEqual(r.clean, { range: 1000, types1000: ['HZE+ZE'], cross1000: ['hunderter'] });
});

test('Spielrunde mit HZE ± HZE: läuft bis zum Ende, Aufgabe passt auf die Kiste', async () => {
  const p2 = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  const errs = []; p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(fileUrl('index.html'));
  await p2.evaluate(() => { Object.assign(settings, { mode: 'add', range: 1000, addOps: ['plus', 'minus'], types1000: ['HZE+HZE'], cross1000: ['hunderter'], count: 12 }); renderMenu(); });
  await p2.click('#btnStart');
  let checkedLabel = false;
  for (let step = 0; step < 600; step++) {
    const s = await p2.evaluate(() => ({ mode: st.mode, carrying: st.carrying, ans: st.carrying ? st.queue[st.idx].ans : null, opts: st.options }));
    if (s.mode === 'end') break;
    if (s.mode !== 'play') { await sleep(150); continue; }
    if (s.carrying && !checkedLabel) {
      const fit = await p2.evaluate(() => { const l = document.querySelector('#taskLabel'), c = document.querySelector('#crate'); return l.getBoundingClientRect().width <= c.getBoundingClientRect().width; });
      assert.ok(fit, 'Aufgabentext passt auf die Kiste');
      checkedLabel = true;
    }
    const target = s.carrying ? s.opts.indexOf(s.ans) + 1 : 0;
    await p2.evaluate((i) => { if (st.slot !== i) moveCraneTo(i); drop(); }, target);
    await sleep(250);
  }
  await sleep(1500);
  assert.ok(await p2.isVisible('#endScreen.show'), 'Endbildschirm sichtbar');
  assert.ok(checkedLabel);
  assert.deepEqual(errs, []);
  await p2.close();
});
