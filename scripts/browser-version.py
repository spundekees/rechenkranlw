#!/usr/bin/env python3
"""Erzeugt rechentest-browser.html (Browser-Version, Speicherung im localStorage) aus einmaleins-test.html
(LearningView-Version). Aufgaben, Eingabeprüfung und Auswertung bleiben dadurch in beiden Versionen gleich.

Aufruf (im Repo-Hauptordner):
  python3 scripts/browser-version.py          # Datei neu erzeugen
  python3 scripts/browser-version.py --check  # nur prüfen, ob die Datei aktuell ist (Exit-Code 1, wenn nicht)
Nach jeder Änderung an einmaleins-test.html neu erzeugen; tests/browser.test.mjs prüft das.
"""
import re, sys
src=open('einmaleins-test.html', encoding='utf-8').read()
h=src
def rep(a,b,cnt=1):
    global h
    assert h.count(a)==cnt, (h.count(a), a[:90]); h=h.replace(a,b)
def splice(start,end,new):
    global h
    i=h.index(start); j=h.index(end,i); h=h[:i]+new+h[j:]

# ---------- Kopf, CSS, Leiste ----------
rep('<meta name="learningview-settings" content="1">\n','')
rep('<title>Einmaleins-Test</title>','<title>Rechentest</title>')
rep("  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }\n</style>",
"""  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

  /* Namensauswahl und Bereich für Erwachsene */
  .names { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr)); gap: 14px; max-width: 900px; margin: 0 auto; }
  .names .big-btn { width: 100%; margin: 0; font-size: calc(30px * var(--k)); }
  .adultlink { display: block; margin: 40px auto 0; border: 2px solid var(--line); background: var(--btn); color: var(--btn-fg);
    border-radius: 10px; font-size: 16px; padding: 8px 14px; }
  .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
  .form { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin: 8px 0; }
  .form input { font-size: 20px; padding: 8px 10px; border: 3px solid var(--line); border-radius: 10px; background: var(--btn); color: var(--btn-fg); min-width: 0; }
  .form input.pin { width: 9em; letter-spacing: 4px; }
  .kidlist { list-style: none; padding: 0; max-width: 640px; }
  .kidlist li { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; border-bottom: 2px solid var(--line); padding: 8px 0; font-size: 18px; }
  .kidlist li span { flex: 1; font-weight: 700; }
  .small { font-size: 16px; padding: 6px 10px; }
  .danger { border-color: #b00020; color: #b00020; }
  .printhead { display: none; }
  @media print {
    .bar, .noprint, .tabs, tr.click + tr.detail .noprint { display: none !important; }
    .printhead { display: block; }
    main { max-width: none; padding: 0; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :root.dark { --bg: #fff; --fg: #000; --line: #000; --on: #000; --on-fg: #fff; }
  }
</style>""")
rep('''  <h1>1 · 1 Test</h1>
  <span class="prog" id="prog" aria-live="polite"></span>''','''  <h1>Rechentest</h1>
  <span class="prog" id="prog" aria-live="polite"></span>
  <button class="tool" id="btnWho" hidden title="Anderes Kind">👤 <span id="whoName"></span></button>''')

# ---------- LearningView → Speicherung im Browser ----------
rep('''/* ---------- LearningView ---------- */
const LV_ORIGIN = 'https://learningview.org';
const IN_FRAME = window.parent !== window;
const LV = window.learningView || null;
const lvMode = LV && LV.mode ? LV.mode : (IN_FRAME ? 'student' : null);   // null = eigenständig
const lvSend = (m) => { if (IN_FRAME) window.parent.postMessage(m, LV_ORIGIN); };

// Einstellungen der Lehrperson (appTemplate)''',
'''/* ---------- Browser-Version ----------
   Eigenständige Version ohne LearningView: Einstellungen, Namen und Ergebnisse liegen nur im localStorage
   dieses Browsers (siehe docs/DATENSCHUTZ.md). appMode: 'student' = Kind rechnet, 'settings' = Erwachsene. */
let appMode = 'student';
const STORE_KEY = 'rechentest-browser-v1';

// Einstellungen der Erwachsenen''')
rep("loadCfg(LV && LV.appTemplate);\n","")
# lvMode → appMode im restlichen Code
h=h.replace('lvMode','appMode')

# ---------- Speichern ----------
splice("/* ---------- Speichern (nacheinander, auf \"SAVED\" warten) ---------- */", "/* ---------- Einstellungen (Lehrperson bzw. eigenständig) ---------- */", r'''/* ---------- Speichern im Browser ---------- */
// store = { version, pin: {salt, hash, iter} | null, cfg, children: [{id, name}], results: {id: {prefs, attempts}} }
let store = { version: 1, pin: null, cfg: null, children: [], results: {} };
let currentChild = null;
let storageOk = true;
const b64 = /^[A-Za-z0-9+/=]{8,200}$/;
function sanitizeStore(o) {
  const out = { version: 1, pin: null, cfg: null, children: [], results: Object.create(null) };
  if (!o || typeof o !== 'object') return out;
  const p = o.pin;
  if (p && typeof p === 'object' && b64.test(String(p.salt)) && b64.test(String(p.hash)) && isInt(p.iter, 100000, 5000000)) out.pin = { salt: p.salt, hash: p.hash, iter: p.iter };
  out.cfg = sanitizeCfg(o.cfg);
  const seen = new Set();
  if (Array.isArray(o.children)) for (const c of o.children.slice(0, 200)) {
    if (!c || typeof c !== 'object' || !/^[a-z0-9]{1,16}$/.test(String(c.id)) || seen.has(c.id)) continue;
    const name = cleanName(c.name);
    if (!name) continue;
    seen.add(c.id); out.children.push({ id: c.id, name });
  }
  if (o.results && typeof o.results === 'object') for (const c of out.children) {
    if (!Object.prototype.hasOwnProperty.call(o.results, c.id)) continue;
    const d = sanitizeData(o.results[c.id]);
    if (d) { if (d.dropped) LOG.warning('daten', `${d.dropped} ungültige Durchgänge verworfen`); delete d.dropped; out.results[c.id] = d; }
  }
  return out;
}
function cleanName(v) { return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 30) : ''; }
function loadStore() {
  let raw = null;
  try { raw = localStorage.getItem(STORE_KEY); } catch (e) { storageOk = false; LOG.error('speicher', 'localStorage nicht verfügbar', e); }
  store = sanitizeStore(parseJSON(raw, 'Speicher'));
  if (store.cfg) { cfg = { ...DEFAULT_CFG, ...store.cfg }; cfgSet = true; }
  LOG.info('speicher', `geladen: ${store.children.length} Kinder, PIN ${store.pin ? 'gesetzt' : 'nicht gesetzt'}`);
}
function saveStore() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); storageOk = true; return true; }
  catch (e) { storageOk = false; LOG.error('speicher', 'Speichern im Browser fehlgeschlagen', e); setStatus('Speichern im Browser nicht möglich!', true); return false; }
}
function persist() {
  if (appMode !== 'student' || !currentChild) return;
  store.results[currentChild] = data;
  if (saveStore()) setStatus('✓ Gespeichert');
}
function saveCfg() {
  if (appMode !== 'settings') return;
  store.cfg = { ...cfg }; cfgSet = true;
  if (saveStore()) setStatus('✓ Einstellungen gespeichert');
}
function setStatus(text, warn) { const s = $('#status'); if (s) { s.textContent = text; s.classList.toggle('warn', !!warn); } }

/* ---------- PIN (PBKDF2-SHA-256 über die Web Crypto API des Browsers) ----------
   Hinweis: Die Projektvorgaben nennen bcrypt/scrypt/Argon2; Browser bieten nativ nur PBKDF2 (siehe docs/SICHERHEIT.md). */
const PIN_ITER = 600000;
const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function derive(pin, salt, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
}
const cryptoOk = () => !!(window.crypto && crypto.subtle && crypto.getRandomValues);
const validPin = (p) => /^\d{4,8}$/.test(p);
async function setPin(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  store.pin = { salt: toB64(salt), hash: toB64(await derive(pin, salt, PIN_ITER)), iter: PIN_ITER };
  saveStore();
  LOG.info('pin', 'PIN festgelegt');
}
let pinFails = 0, pinLockedUntil = 0;
async function checkPin(pin) {
  if (!store.pin || Date.now() < pinLockedUntil) return false;
  const a = new Uint8Array(await derive(pin, fromB64(store.pin.salt), store.pin.iter)), b = fromB64(store.pin.hash);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++) diff |= a[i] ^ b[i];
  if (diff === 0) { pinFails = 0; return true; }
  pinFails++;
  if (pinFails >= 5) { pinLockedUntil = Date.now() + 30000; pinFails = 0; LOG.warning('pin', '5 falsche PINs – 30 Sekunden gesperrt'); }
  return false;
}

''')

# ---------- Einstellungen: Text und Reiter ----------
rep("  if (appMode === 'settings') kids.push(el('div', { class: 'note' }, '⚙️ Einstellungen für diese Aufgabe. Alles wird automatisch gespeichert.'));",
    "  if (appMode === 'settings') kids.push(adultTabs('settings'), el('div', { class: 'note' }, '⚙️ Einstellungen für den Test auf diesem Gerät. Alles wird automatisch gespeichert.'));")
rep("  if (!appMode) kids.push(el('button', { class: 'big-btn', disabled: !ok, onclick: () => startAttempt() }, 'Test starten ▶'));\n","")

# ---------- Ablauf ----------
rep("  if (appMode && !cfgSet && appMode !== 'preview') {\n    view.replaceChildren(el('p', { class: 'center' }, 'Dieser Test ist noch nicht eingerichtet.'));",
    "  if (!cfgSet) {\n    view.replaceChildren(el('p', { class: 'center' }, 'Dieser Test ist noch nicht eingerichtet. Bitte eine erwachsene Person fragen.'), backToNames());")
rep("  } else if (last && cfg.attempts === 'once' && appMode === 'student') {","  } else if (last && cfg.attempts === 'once') {")
rep("  view.replaceChildren(...kids);\n  const b = view.querySelector('.big-btn'); if (b) b.focus();\n}",
    "  kids.push(backToNames());\n  view.replaceChildren(...kids);\n  const b = view.querySelector('.big-btn'); if (b) b.focus();\n}")
rep("  if (ev.total) lvSend({ result: { score: { raw: ev.right, max: ev.total } } });\n","")
rep("  if (cfg.attempts !== 'once' || !appMode) kids.push(el('button', { class: 'big-btn alt', onclick: () => appMode ? startAttempt() : showSettings() }, 'Test noch einmal'));",
    "  if (cfg.attempts !== 'once') kids.push(el('button', { class: 'big-btn alt', onclick: () => startAttempt() }, 'Test noch einmal'));\n  kids.push(backToNames());")

# ---------- Auswertung ----------
rep("cfg.mode === 'add' ? 'Klassenübersicht nach Bereichen' : 'Klassenübersicht nach Reihen'","cfg.mode === 'add' ? 'Übersicht nach Bereichen' : 'Übersicht nach Reihen'")
rep("  if (!kids.length) { box.append(el('p', {}, 'Keine Lernenden im Kurs.')); return view.replaceChildren(box); }",
    "  if (!kids.length) { box.append(el('p', {}, 'Noch keine Kinder angelegt (Reiter „Kinder“).')); return view.replaceChildren(adultTabs('report'), box); }")
rep("    const det = el('tr', { class: 'detail', hidden: true }, el('td', { colspan: rows.length + 4 }, k.attempts.slice().reverse().map(attemptTable)));",
    "    const det = el('tr', { class: 'detail', hidden: true }, el('td', { colspan: rows.length + 4 },\n      el('button', { class: 'chip small noprint', onclick: (e) => { e.stopPropagation(); showChildReport(k.s.studentId); } }, '🖨 Auswertung für die Eltern'),\n      k.attempts.slice().reverse().map(attemptTable)));")
rep("box.append(el('h2', {}, 'Häufigste Fehler in der Klasse'),","box.append(el('h2', {}, 'Häufigste Fehler'),")
rep("    el('button', { class: 'chip', onclick: () => { view.replaceChildren(el('p', {}, 'Lade …')); lvSend({ type: 'getClassAnswerData' }); } }, '↻ Aktualisieren'));\n  view.replaceChildren(box);",
    "    el('button', { class: 'chip noprint', onclick: () => window.print() }, '🖨 Übersicht drucken'));\n  view.replaceChildren(adultTabs('report'), box);")

# ---------- Start: ersetzt durch Browser-Ablauf ----------
splice("/* ---------- Start ---------- */", "</script>", r'''/* ---------- Namensauswahl ---------- */
function backToNames() { return el('button', { class: 'adultlink noprint', onclick: () => showNames() }, '👤 Anderes Kind / Zur Namensauswahl'); }
function setBar(kind) {
  const kid = kind === 'kid';
  $('#btnContrast').hidden = !kid; $('#btnBig').hidden = !kid; $('#btnWho').hidden = !kid;
  if (kid) { const c = store.children.find(x => x.id === currentChild); $('#whoName').textContent = c ? c.name : ''; }
}
function showNames() {
  appMode = 'student'; currentChild = null; data = { version: 1, prefs: {}, attempts: [] };
  applyPrefs(); applyTitle(); setBar('names'); $('#prog').textContent = '';
  const kids = [el('h2', { class: 'center' }, 'Wer rechnet?')];
  if (!storageOk) kids.push(el('p', { class: 'center warn' }, 'Achtung: Dieser Browser kann nichts speichern (z. B. privates Fenster). Ergebnisse gehen verloren.'));
  if (!store.children.length) kids.push(el('p', { class: 'center' }, 'Noch keine Namen angelegt. Bitte eine erwachsene Person fragen.'));
  else kids.push(el('div', { class: 'names' }, store.children.slice().sort((a, b) => a.name.localeCompare(b.name, 'de'))
    .map(c => el('button', { class: 'big-btn alt', onclick: () => pickChild(c.id) }, c.name))));
  kids.push(el('button', { class: 'adultlink', onclick: () => askPin() }, '🔒 Für Erwachsene (Einstellungen und Auswertung)'));
  view.replaceChildren(...kids);
}
function pickChild(id) {
  currentChild = id;
  data = store.results[id] ? { ...store.results[id] } : { version: 1, prefs: {}, attempts: [] };
  LOG.info('kind', 'Kind ausgewählt');   // keine Namen im Log
  applyPrefs(); setBar('kid'); showStart();
}
$('#btnWho').onclick = () => showNames();

/* ---------- Bereich für Erwachsene ---------- */
function adultTabs(active) {
  const t = (key, label, fn) => el('button', { class: 'chip small', 'aria-pressed': active === key ? 'true' : 'false', onclick: fn }, label);
  return el('div', { class: 'tabs noprint' },
    t('report', '📊 Auswertung', () => showReport()), t('settings', '⚙️ Einstellungen', () => { appMode = 'settings'; showSettings(); }),
    t('kids', '👤 Kinder', () => showKids()), t('data', '🔒 PIN & Daten', () => showData()),
    el('button', { class: 'chip small', onclick: () => showNames() }, '◀ Zurück zu den Kindern'));
}
function enterAdult() { appMode = 'settings'; currentChild = null; data = { version: 1, prefs: {}, attempts: [] }; applyPrefs(); setBar('adult'); $('#prog').textContent = ''; }
function pinForm(title, onOk, confirmTwice) {
  const p1 = el('input', { class: 'pin', type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: '8', 'aria-label': 'PIN' });
  const p2 = confirmTwice ? el('input', { class: 'pin', type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: '8', 'aria-label': 'PIN wiederholen' }) : null;
  const msg = el('p', { class: 'status', id: 'status' });
  const go = async () => {
    if (!validPin(p1.value)) { msg.textContent = 'Die PIN besteht aus 4 bis 8 Ziffern.'; msg.classList.add('warn'); return; }
    if (p2 && p1.value !== p2.value) { msg.textContent = 'Die beiden PINs stimmen nicht überein.'; msg.classList.add('warn'); return; }
    msg.textContent = 'Prüfe …'; msg.classList.remove('warn');
    await onOk(p1.value, msg);
  };
  [p1, p2].forEach(i => i && i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }));
  setTimeout(() => p1.focus(), 0);
  return el('div', {}, el('h2', {}, title),
    el('div', { class: 'form' }, p1, p2 ? 'wiederholen:' : '', p2 || '', el('button', { class: 'chip', onclick: go }, 'OK')), msg);
}
function showSetup() {
  enterAdult(); applyTitle();
  if (!cryptoOk()) {
    view.replaceChildren(el('p', { class: 'warn' }, 'Dieser Browser unterstützt die sichere PIN-Speicherung nicht. Bitte die Datei in einem aktuellen Browser (Safari, Chrome, Firefox, Edge) öffnen.'));
    return;
  }
  view.replaceChildren(
    el('h2', {}, 'Willkommen beim Rechentest'),
    el('p', {}, 'Dieser Test speichert alles nur in diesem Browser auf diesem Gerät. Lege zuerst eine PIN für Erwachsene fest. Damit kommen Lehrkräfte und Eltern zu Einstellungen und Auswertung – Kinder nicht.'),
    pinForm('PIN festlegen (4–8 Ziffern)', async (pin) => { await setPin(pin); showKids(true); }, true));
}
function askPin() {
  enterAdult();
  view.replaceChildren(pinForm('🔒 PIN für Erwachsene', async (pin, msg) => {
    if (await checkPin(pin)) { LOG.info('pin', 'Bereich für Erwachsene geöffnet'); showReport(); }
    else { msg.textContent = Date.now() < pinLockedUntil ? 'Zu viele Versuche. Bitte 30 Sekunden warten.' : 'Falsche PIN.'; msg.classList.add('warn'); }
  }), el('button', { class: 'adultlink', onclick: () => showNames() }, '◀ Zurück'));
}
function showReport() {
  enterAdult(); applyTitle();
  const d = { data: store.children.map(c => ({ studentId: c.id, name: c.name, surname: '', data: store.results[c.id] ? JSON.stringify(store.results[c.id]) : '' })) };
  showClassReport(d);
}
function showChildReport(id) {
  const c = store.children.find(x => x.id === id); if (!c) return;
  const res = store.results[id] || { attempts: [] };
  const box = el('div', { class: 'rep' },
    el('div', { class: 'tabs noprint' }, el('button', { class: 'chip small', onclick: () => window.print() }, '🖨 Drucken / als PDF speichern'),
      el('button', { class: 'chip small', onclick: () => showReport() }, '◀ Zurück zur Übersicht')),
    el('h2', {}, `Rechentest – Auswertung für ${c.name}`),
    el('p', {}, `Stand: ${new Date().toLocaleDateString('de-DE')}. Je Reihe bzw. Bereich: richtig gelöste von allen Aufgaben, die typische Antwortzeit und die falsch gelösten Aufgaben mit der Antwort des Kindes.`),
    legend());
  if (!res.attempts.length) box.append(el('p', {}, 'Noch kein Test gemacht.'));
  else res.attempts.slice().reverse().forEach(at => box.append(attemptTable(at)));
  box.append(el('p', {}, 'Grün: sitzt sicher. Gelb: kleine Lücken. Rot: hier lohnt sich Üben, z. B. mit dem Rechenkran (Knopf „Jetzt üben“ nach dem Test).'));
  view.replaceChildren(box);
}
function showKids(firstRun = false) {
  enterAdult();
  const input = el('input', { type: 'text', maxlength: '30', placeholder: 'Vorname', 'aria-label': 'Name des Kindes' });
  const msg = el('p', { class: 'status', id: 'status' });
  const add = () => {
    const name = cleanName(input.value);
    if (!name) { msg.textContent = 'Bitte einen Namen eingeben.'; msg.classList.add('warn'); return; }
    if (store.children.some(c => c.name.toLowerCase() === name.toLowerCase())) { msg.textContent = 'Diesen Namen gibt es schon.'; msg.classList.add('warn'); return; }
    const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36)).join('').slice(0, 12);
    store.children.push({ id, name }); saveStore(); showKids(firstRun);
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  const list = el('ul', { class: 'kidlist' }, store.children.map(c => el('li', {}, el('span', {}, c.name),
    el('button', { class: 'chip small', onclick: () => { const n = cleanName(prompt('Neuer Name:', c.name) || ''); if (n && !store.children.some(x => x !== c && x.name.toLowerCase() === n.toLowerCase())) { c.name = n; saveStore(); showKids(firstRun); } } }, 'Umbenennen'),
    el('button', { class: 'chip small', onclick: () => { if (confirm(`Ergebnisse von ${c.name} löschen?`)) { delete store.results[c.id]; saveStore(); showKids(firstRun); } } }, 'Ergebnisse löschen'),
    el('button', { class: 'chip small danger', onclick: () => { if (confirm(`${c.name} mit allen Ergebnissen entfernen?`)) { store.children = store.children.filter(x => x !== c); delete store.results[c.id]; saveStore(); showKids(firstRun); } } }, 'Entfernen'))));
  view.replaceChildren(
    firstRun ? el('p', { class: 'note' }, 'Schritt 2: Namen der Kinder anlegen, die auf diesem Gerät rechnen. Danach im Reiter „Einstellungen“ den Test einrichten.') : adultTabs('kids'),
    el('h2', {}, 'Kinder auf diesem Gerät'),
    store.children.length ? list : el('p', {}, 'Noch keine Namen.'),
    el('div', { class: 'form' }, input, el('button', { class: 'chip', onclick: add }, '+ Hinzufügen')), msg,
    el('p', { style: 'font-size:15px' }, 'Tipp: Vornamen genügen. Die Namen bleiben auf diesem Gerät und werden nicht übertragen.'),
    firstRun ? el('button', { class: 'big-btn', onclick: () => { appMode = 'settings'; showSettings(); } }, 'Weiter zu den Einstellungen ▶') : '');
  setTimeout(() => input.focus(), 0);
}
function showData() {
  enterAdult();
  const oldPin = el('input', { class: 'pin', type: 'password', inputmode: 'numeric', maxlength: '8', 'aria-label': 'Bisherige PIN' });
  const newPin = el('input', { class: 'pin', type: 'password', inputmode: 'numeric', maxlength: '8', 'aria-label': 'Neue PIN' });
  const msg = el('p', { class: 'status', id: 'status' });
  const change = async () => {
    if (!validPin(newPin.value)) { msg.textContent = 'Die neue PIN besteht aus 4 bis 8 Ziffern.'; msg.classList.add('warn'); return; }
    if (!(await checkPin(oldPin.value))) { msg.textContent = 'Die bisherige PIN ist falsch.'; msg.classList.add('warn'); return; }
    await setPin(newPin.value); msg.textContent = '✓ PIN geändert'; msg.classList.remove('warn'); oldPin.value = newPin.value = '';
  };
  view.replaceChildren(adultTabs('data'),
    el('h2', {}, 'PIN ändern'), el('div', { class: 'form' }, 'bisher:', oldPin, 'neu:', newPin, el('button', { class: 'chip', onclick: change }, 'Ändern')), msg,
    el('h2', {}, 'Daten'),
    el('p', { style: 'font-size:17px' }, 'Alle Namen, Einstellungen und Ergebnisse liegen nur in diesem Browser auf diesem Gerät. Sie werden nicht ins Internet übertragen. Wer die Browserdaten löscht oder ein anderes Gerät benutzt, sieht sie nicht.'),
    el('div', { class: 'form' },
      el('button', { class: 'chip danger', onclick: () => { if (confirm('Alle Ergebnisse aller Kinder löschen? Namen und Einstellungen bleiben.')) { store.results = Object.create(null); saveStore(); LOG.info('speicher', 'alle Ergebnisse gelöscht'); showData(); } } }, 'Alle Ergebnisse löschen'),
      el('button', { class: 'chip danger', onclick: () => { if (confirm('Wirklich ALLES löschen (PIN, Namen, Einstellungen, Ergebnisse)?')) { try { localStorage.removeItem(STORE_KEY); } catch (e) { LOG.error('speicher', 'Löschen fehlgeschlagen', e); } loadStore(); cfg = { ...DEFAULT_CFG }; cfgSet = false; LOG.info('speicher', 'alles gelöscht'); showSetup(); } } }, 'Alles zurücksetzen')));
}

/* ---------- Start ---------- */
LOG.info('start', 'Rechentest (Browser-Version) gestartet');
loadStore();
applyPrefs();
if (!store.pin) showSetup(); else showNames();
''')
# Einstellungen: nach dem Speichern auch Reiter zeigen (showSettings nutzt adultTabs schon)
rep("el('td', {}, el('strong', {}, 'Klasse'))", "el('td', {}, el('strong', {}, 'Alle Kinder'))")
# Variante A (wie LearningView): verworfene Durchgänge dauerhaft zählen (invalid) und als „Ungültiger Speicherstand“ zeigen.
# Im Browser wird der bereinigte Stand wieder gespeichert – ohne Zähler ginge der Hinweis beim nächsten Laden verloren.
rep("  return { version: 1, prefs, attempts: attempts.filter(Boolean), dropped: bad };",
    "  const invalid = isInt(o.invalid, 0, 100000) ? o.invalid : 0;   // früher bereits verworfene Durchgänge\n  return { version: 1, prefs, attempts: attempts.filter(Boolean), dropped: bad, invalid: invalid + bad };")
rep("    if (d) { if (d.dropped) LOG.warning('daten', `${d.dropped} ungültige Durchgänge verworfen`); delete d.dropped; out.results[c.id] = d; }",
    "    if (d) { if (d.dropped) LOG.warning('daten', `${d.dropped} ungültige Durchgänge verworfen`); delete d.dropped; if (!d.invalid) delete d.invalid; out.results[c.id] = d; }")
rep("      if (o) { attempts = o.attempts; dropped = o.dropped; } else bad = true;",
    "      if (o) { attempts = o.attempts; dropped = o.invalid; } else bad = true;")
# In der Browser-Version nicht benötigt: Laden aus appTemplate und LearningView-Einzelansicht
import re as _re
h, n1 = _re.subn(r"function loadCfg\(text\) \{\n.*?\n\}\n", "", h, count=1, flags=_re.S)
h, n2 = _re.subn(r"function showStudentReport\(\) \{\n.*?\n\}\n", "", h, count=1, flags=_re.S)
assert n1 == 1 and n2 == 1, (n1, n2)
OUT = 'rechentest-browser.html'
if '--check' in sys.argv:
    current = open(OUT, encoding='utf-8').read()
    if current != h:
        print(f'{OUT} ist nicht aktuell – bitte python3 scripts/browser-version.py ausführen'); sys.exit(1)
    print(f'{OUT} ist aktuell')
else:
    open(OUT, 'w', encoding='utf-8').write(h)
    print(f'{OUT} erzeugt ({len(h.splitlines())} Zeilen)')
