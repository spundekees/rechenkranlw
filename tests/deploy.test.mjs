// deps: index.html, deploy/.htaccess
// Auslieferung auf dem Server: Rechenkran läuft mit den Sicherheits-Headern aus deploy/.htaccess
// (Content-Security-Policy usw.), lädt nichts von fremden Servern und übernimmt die Übung aus dem Link.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, ROOT, sleep } from './helpers.mjs';

const HOST = 'https://digiscreen-mtk.de';
// eslint-disable-next-line security/detect-non-literal-fs-filename -- feste Datei im Repo
const htaccess = readFileSync(join(ROOT, 'deploy', '.htaccess'), 'utf8');
const headers = Object.fromEntries([...htaccess.matchAll(/Header always set ([\w-]+) "([^"]+)"/g)].map(m => [m[1], m[2]]));
// eslint-disable-next-line security/detect-non-literal-fs-filename -- feste Datei im Repo
const page = readFileSync(join(ROOT, 'index.html'), 'utf8');

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

async function openServed(query) {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  const foreign = [];
  await ctx.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(`${HOST}/rechenkran/`) && !url.includes('favicon')) return route.fulfill({ contentType: 'text/html; charset=utf-8', headers, body: page });
    if (!url.startsWith('blob:') && !url.startsWith('data:')) foreign.push(url);
    return route.fulfill({ status: 404, body: '' });
  });
  const p = await ctx.newPage();
  const errors = [], csp = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (/Content Security Policy|Refused to/.test(m.text())) csp.push(m.text()); });
  await p.goto(`${HOST}/rechenkran/${query}`);
  return { ctx, p, errors, csp, foreign };
}

test('.htaccess enthält die Sicherheits-Header', () => {
  assert.match(headers['Content-Security-Policy'], /default-src 'none'/);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['Referrer-Policy'], 'no-referrer');
});

test('Rechenkran läuft unter der CSP, ohne Anfragen an fremde Server', async () => {
  const s = await openServed('?rows=7,8&ops=mul&count=12&from=test');
  assert.match(await s.p.textContent('#lvFixed'), /Deine Übung nach dem Test: Einmaleins Mal · 7er- und 8er-Reihe/);
  await s.p.click('#btnStart');
  // zwei Kisten holen und abliefern
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 100; i++) { if (await s.p.evaluate(() => st.mode === 'play')) break; await sleep(100); }
    await s.p.evaluate(() => { moveCraneTo(0); drop(); });
    for (let i = 0; i < 100; i++) { if (await s.p.evaluate(() => st.mode === 'play' && st.carrying)) break; await sleep(100); }
    await s.p.evaluate(() => { const i = st.options.indexOf(st.queue[st.idx].ans) + 1; moveCraneTo(i); drop(); });
    await sleep(1800);
  }
  assert.equal(await s.p.evaluate(() => st.idx), 2, 'zwei Aufgaben gelöst');
  // Jahreszeiten-SVG und Kran sind gezeichnet (innerHTML unter CSP erlaubt)
  assert.ok(await s.p.evaluate(() => document.querySelector('#craneSvg').childElementCount > 10));
  assert.deepEqual(s.csp, [], 'keine CSP-Verstöße');
  assert.deepEqual(s.foreign, [], 'keine Anfragen an andere Server');
  assert.deepEqual(s.errors, []);
  await s.ctx.close();
});

test('Debug-Log lässt sich unter der CSP herunterladen', async () => {
  const s = await openServed('?debug=1');
  const [download] = await Promise.all([s.p.waitForEvent('download'), s.p.click('text=Herunterladen')]);
  assert.match(download.suggestedFilename(), /\.log$/);
  assert.deepEqual(s.csp, []);
  await s.ctx.close();
});

test('Rechenkran lässt sich im LearningView-Fenster öffnen, auch wenn der Server X-Frame-Options: SAMEORIGIN sendet', async () => {
  assert.match(headers['Content-Security-Policy'], /frame-ancestors 'self' https:\/\/learningview\.org/);
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
  const url = `${HOST}/rechenkran/?rows=7,8&ops=mul&count=12&from=test`;
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(`${HOST}/rechenkran/`)) return route.fulfill({ contentType: 'text/html; charset=utf-8', headers: { ...headers, 'X-Frame-Options': 'SAMEORIGIN' }, body: page });
    if (u.startsWith('https://learningview.org/')) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><iframe src="${url}" style="width:1000px;height:700px"></iframe>` });
    return route.fulfill({ status: 404, body: '' });
  });
  const p = await ctx.newPage();
  await p.goto('https://learningview.org/app/');
  await sleep(800);
  const frame = p.frames().find(f => f.url().startsWith(`${HOST}/rechenkran/`));
  assert.ok(frame, 'Rechenkran-Fenster vorhanden');
  assert.match(await frame.textContent('#lvFixed'), /Deine Übung nach dem Test/, 'Rechenkran wird im LearningView-Fenster angezeigt');
  await ctx.close();
});

test('Fremde Seiten dürfen den Rechenkran nicht einbetten', async () => {
  const ctx = await browser.newContext();
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(`${HOST}/rechenkran/`)) return route.fulfill({ contentType: 'text/html; charset=utf-8', headers, body: page });
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><iframe src="${HOST}/rechenkran/"></iframe>` });
  });
  const p = await ctx.newPage();
  await p.goto('https://example.org/');
  await sleep(800);
  const frame = p.frames().find(f => f.url().startsWith(`${HOST}/rechenkran/`));
  const shown = frame ? await frame.evaluate(() => !!document.querySelector('#menu')).catch(() => false) : false;
  assert.equal(shown, false, 'auf fremden Seiten blockiert');
  await ctx.close();
});

