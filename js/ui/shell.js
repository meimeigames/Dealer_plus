// Phone OS shell: home screen, status bar, app windows, navigation, sheets, dialogs, toasts, banners.
import { G, on, emit, save } from '../core/state.js';
import { T, L, clockDur, dur, fmtDate, lang } from '../core/i18n.js';
import { $, $$, esc, clamp, pad2 } from '../core/util.js';
import { fmt, curCode, rate, priceStep, symOf, fmtNum, toLoc, fromLoc } from '../core/money.js';
import { CITY, countryOf } from '../data/world.js';
import { icon } from './icons.js';
import { shadowLocked, burnTodo, burn } from '../game/shadow.js';
import { clearUnread, netWorth, notifPref } from '../game/player.js';
import { sfx, setSfxGate } from './sfx.js';
import { morphHTML } from './morph.js';
import { renderHomeScreen, homeActions, initHome, HOME } from './home.js';
import { isInstalled, vpnActive } from '../game/phone.js';
import { APP_META } from '../data/appmeta.js';
import { townLine } from '../game/city.js';
import { noNeeds, restPts } from '../game/needs.js';

export const UI = { app: null, view: 'main', params: {}, stack: [], apps: {}, list: [], dock: [], scroll: {} };
export function registerApps(list, dock) { UI.list = list; UI.dock = dock; for (const a of list) UI.apps[a.id] = a; }

// ---------------------------------------------------------------- time helpers
export const gameDate = (t = G.s.t) => { const d = new Date(G.s.startDate + 'T00:00:00'); d.setDate(d.getDate() + Math.floor(t / 1440)); return d; };
export const gameClock = (t = G.s.t) => `${pad2(Math.floor((t % 1440) / 60))}:${pad2(t % 60)}`;
export const dayNum = () => Math.floor(G.s.t / 1440) + 1;
// relative time as a live span: liveUpdate() refreshes the text, so views don't have to re-render each minute
export const ago = (t) => `<span data-ago="${t}">${agoText(t)}</span>`;
export const agoText = (t) => {
  const m = G.s.t - t;
  if (m < 2) return T('только что', 'щойно', 'just now');
  if (m < 60) return T(`${m} мин назад`, `${m} хв тому`, `${m} min ago`);
  const h = Math.floor(m / 60);
  if (h < 24) return T(`${h} ч назад`, `${h} год тому`, `${h} h ago`);
  return T(`${Math.floor(h / 24)} дн назад`, `${Math.floor(h / 24)} дн тому`, `${Math.floor(h / 24)} d ago`);
};

// ---------------------------------------------------------------- status bar
export function renderStatus() {
  const s = G.s; if (!s) return;
  const el = $('#status');
  const city = CITY[s.player.city];
  const c = countryOf(s.player.city);
  const en = noNeeds() ? restPts() : s.energy; // in "needs off" mode the battery shows strength coming back
  const bars = [4, 6, 8, 11].map((h, i) => `<i style="height:${h}px;opacity:${i < 3 + (s.energy > 50 ? 1 : 0) ? 1 : 0.3}"></i>`).join('');
  el.innerHTML = `<span class="st-time">${gameClock()}</span><span class="st-day">${T('Д', 'Д', 'D')}${dayNum()}</span><span class="st-mid">${s.travel ? '✈ ' + T('в пути', 'в дорозі', 'travelling') : townLine() || `${c.flag} ${esc(L(city.name))}`}</span><span class="st-net">${bars}</span>${s.sick && s.sick.until > s.t ? '<span class="st-sick" title="sick">🤢</span>' : ''}<span class="st-en" title="energy"><b><i style="width:${clamp(en, 3, 100)}%;background:${en < 20 ? 'var(--red)' : en < 45 ? 'var(--yel)' : 'var(--acc)'}"></i></b></span>`;
}

// ---------------------------------------------------------------- home screen
export function appColors(a) { const c = typeof a.colors === 'function' ? a.colors() : a.colors; return c || ['#2a63ff', '#1b3fb0']; }
export const appName = (a) => (typeof a.name === 'function' ? a.name() : L(a.name));
export const appLocked = () => false; // every app can be downloaded and opened from the start
function appBadge(a) { const n = (a.badge ? a.badge() : 0) || G.s.unread[a.id] || 0; return n; }
export function iconHTML(a, dock = false, removable = false) {
  const [c1, c2] = appColors(a);
  const lock = appLocked(a);
  const n = lock ? 0 : appBadge(a);
  const act = HOME.edit ? '' : `data-a="open" data-v="${a.id}"`;
  const secret = APP_META[a.id]?.secret;
  return `<button class="ic${lock ? ' locked' : ''}${secret ? ' secret' : ''}" data-key="i-${a.id}" ${act}>${removable ? `<span class="wx" data-a="homeUninstall" data-v="${a.id}">−</span>` : ''}${n && !HOME.edit ? `<span class="badge">${n > 99 ? '99+' : n}</span>` : ''}${lock ? `<span class="lockb">🔒 ${a.lvl}</span>` : ''}<div class="ico" style="--a:${c1};--b:${c2};--g:${a.glyphColor || '#fff'}">${icon(a.glyph)}<span class="glow"></span></div><span>${esc(appName(a))}</span></button>`;
}
export function renderHome() { renderHomeScreen(); }

// ---------------------------------------------------------------- app window
// running apps: leaving an app keeps its screen (views, scroll, a snapshot for the app switcher);
// opening it again from the home screen or the switcher brings you back to the same place
UI.recent = [];
function remember() {
  const a = UI.app; if (!a) return;
  const body = $('.abody');
  UI.scroll[UI.view] = body?.scrollTop || 0;
  const w = $('#appwin');
  const snap = w ? w.innerHTML.slice(0, 400000).replace(/\sid="[^"]*"/g, '').replace(/\sdata-a="/g, ' data-x="') : ''; // a picture, not live controls
  UI.recent = [{ id: a.id, stack: UI.stack.map((x) => ({ view: x.view, params: { ...x.params } })), view: UI.view, params: { ...UI.params }, scroll: { ...UI.scroll }, top: body?.scrollTop || 0, snap, at: Date.now() }, ...UI.recent.filter((r) => r.id !== a.id)].slice(0, 10);
}
export const recentApps = () => UI.recent.filter((r) => UI.apps[r.id]);
export function forgetApp(id) { UI.recent = UI.recent.filter((r) => r.id !== id); }
export function openApp(id, view = 'main', params = {}) {
  const a = UI.apps[id];
  if (!a) return;
  if (G.s?.jail && G.s.jail.until > G.s.t) { toast(T('Телефон изъят — вы в обезьяннике', 'Телефон вилучено — ви в мавпятнику', 'Your phone is confiscated'), 'r'); return; }
  if (!isInstalled(id)) { toast(T('Сначала скачайте приложение в App Store', 'Спочатку завантажте застосунок в App Store', 'Download it from the App Store first')); sfx('err'); if (id !== 'appstore' && UI.apps.appstore) openApp('appstore', 'app', { id }); return; }
  if (appLocked(a)) { toast(T(`Откроется на ${a.lvl} уровне`, `Відкриється на ${a.lvl} рівні`, `Unlocks at level ${a.lvl}`)); sfx('err'); return; }
  if (APP_META[id]?.secret) {
    if (shadowLocked()) { const td = burnTodo(); toast(T(`Вас вычислили: ${td.wifi ? '✓' : '✗'} смените Wi‑Fi · ${td.moved ? '✓' : '✗'} уезжайте в ${td.lvl >= 2 ? 'другую страну' : 'другой город'}`, `Вас вирахували: ${td.wifi ? '✓' : '✗'} змініть Wi‑Fi · ${td.moved ? '✓' : '✗'} поїдьте в ${td.lvl >= 2 ? 'іншу країну' : 'інше місто'}`, `You’re traced: ${td.wifi ? '✓' : '✗'} switch Wi‑Fi · ${td.moved ? '✓' : '✗'} leave for another ${td.lvl >= 2 ? 'country' : 'city'}`), 'r'); sfx('err'); return; }
    if (!vpnActive() && !params?.__burnOk) {
      confirmBox(T('Без VPN?', 'Без VPN?', 'No VPN?'), T('Скрытое приложение без VPN засветит ваш адрес. Придётся сменить Wi‑Fi и уехать на время в другой город (в другой раз — в другую страну).', 'Приховане застосування без VPN засвітить вашу адресу. Доведеться змінити Wi‑Fi й поїхати на час в інше місто (наступного разу — в іншу країну).', 'A hidden app without a VPN leaks your address. You’ll have to switch Wi‑Fi and leave for another city for a while (another country next time).'), T('Всё равно войти', 'Все одно увійти', 'Go in anyway'), T('Отмена', 'Скасувати', 'Cancel'), true).then((ok) => { if (!ok) return; burn(id); sfx('err'); openApp(id, view, { ...params, __burnOk: 1 }); });
      return;
    }
  }
  closeSheet();
  if (UI.app && UI.app.id !== id) { remember(); if (UI.app.onClose) UI.app.onClose(); }
  // a plain open (home icon, switcher) of an app that is still running → resume where it was left
  const r = view === 'main' && !Object.keys(params || {}).length ? UI.recent.find((x) => x.id === id) : null;
  UI.app = a;
  if (r) { UI.stack = r.stack.map((x) => ({ ...x })); UI.view = r.view; UI.params = r.params; Object.assign(UI.scroll, r.scroll); }
  // opened straight into an inner screen (a notification, a link from another app): the app's main screen sits
  // underneath, so the back arrow leads there instead of closing the app
  else { UI.view = view; UI.params = params; UI.stack = view !== 'main' && a.views?.main ? [{ view: 'main', params: {} }, { view, params }] : [{ view, params }]; }
  if (a.onOpen) a.onOpen(UI.params);
  clearUnread(id);
  const w = $('#appwin');
  w.classList.remove('hidden', 'closing');
  w.style.animation = 'none'; void w.offsetWidth; w.style.animation = '';
  document.body.classList.add('in-app');
  sfx('tap');
  render(true, r ? r.top : 0);
}
export function go(view, params = {}) {
  UI.scroll[UI.view] = $('.abody')?.scrollTop || 0;
  UI.stack.push({ view, params });
  UI.view = view; UI.params = params;
  render(true);
}
export function replace(view, params = {}) { UI.stack[UI.stack.length - 1] = { view, params }; UI.view = view; UI.params = params; render(true); }
// jump to a bottom tab of the current app (resets the back stack, like tapping the tab)
export function switchTab(view) { UI.stack = [{ view, params: {} }]; UI.view = view; UI.params = {}; render(true); }
export function back() {
  if ($('#sheet-layer').children.length) { closeSheet(); return; }
  if (UI.stack.length > 1) {
    UI.stack.pop();
    const top = UI.stack[UI.stack.length - 1];
    UI.view = top.view; UI.params = top.params;
    render(false, UI.scroll[UI.view]);
  } else home();
}
export function home() {
  closeSheet();
  if (!UI.app) return;
  remember();
  if (UI.app.onClose) UI.app.onClose();
  const w = $('#appwin');
  w.classList.add('closing');
  setTimeout(() => { w.classList.add('hidden'); w.classList.remove('closing'); w.innerHTML = ''; }, 190);
  UI.app = null;
  document.body.classList.remove('in-app');
  $('#status').classList.remove('on-app', 'dark-head', 'light-head', 'bare-head');
  renderHome(); renderStatus();
}
// while the finger is on the screen or the list is still gliding, background updates wait
// ...but right after a tap the player is waiting for the answer, so those renders go out at once
let renderQueued = false, busyUntil = 0, retryT = 0, tapUntil = 0;
export function markBusy(ms = 650) { busyUntil = Math.max(busyUntil, performance.now() + ms); }
export function markTap(ms = 900) { busyUntil = 0; tapUntil = performance.now() + ms; if (renderQueued) { clearTimeout(retryT); renderQueued = false; rerender(); } }
export function rerender() {
  if (renderQueued || !UI.app) return;
  renderQueued = true;
  const run = () => {
    const wait = performance.now() < tapUntil ? 0 : busyUntil - performance.now();
    if (wait > 0) { clearTimeout(retryT); retryT = setTimeout(run, wait + 30); return; }
    requestAnimationFrame(() => { renderQueued = false; if (UI.app) render(false); });
  };
  run();
}
function render(fresh = false, scrollTo) {
  const a = UI.app; if (!a) return;
  const w = $('#appwin');
  const prev = w.querySelector('.abody');
  if (!fresh && prev && w.dataset.app === a.id && w.dataset.view === UI.view) return patchRender(a, w, prev);
  const keep = fresh ? (scrollTo || 0) : prev ? prev.scrollTop : 0;
  const v = a.views[UI.view] ? UI.view : 'main';
  let body = '';
  try { body = a.views[v](UI.params || {}); } catch (e) { console.error(e); body = `<div class="empty"><b>Ошибка</b>${esc(e.message)}</div>`; }
  const [c1, c2] = appColors(a);
  const dark = typeof a.dark === 'function' ? a.dark(v) : a.dark;
  const title = a.title ? a.title(v, UI.params) : appName(a);
  const sub = a.sub ? a.sub(v, UI.params) : '';
  const right = a.right ? a.right(v, UI.params) : `<span class="pill" data-live="money">${fmt(G.s.money)}</span>`;
  const showBack = UI.stack.length > 1;
  const tabs = a.tabs ? a.tabs.filter((t) => !t.hide || !t.hide()) : null;
  const tabOf = a.tabOf ? a.tabOf(v) : v;
  const tabsHTML = tabs ? `<div class="atabs">${tabs.map((t) => { const n = t.badge ? t.badge() : 0; return `<button class="${t.v === tabOf ? 'on' : ''}" data-a="tab" data-v="${t.v}">${n ? `<span class="badge">${n}</span>` : ''}${icon(t.icon)}${esc(L(t.label))}</button>`; }).join('')}</div>` : '';
  w.style.setProperty('--c1', c1); w.style.setProperty('--c2', c2); w.style.setProperty('--ac', a.accent || c1);
  w.innerHTML = `<div class="ahead${dark ? ' dark' : ''}">${headHTML(showBack, title, sub, right)}</div><div class="abody${tabs ? ' has-tabs' : ''}">${body}</div>${tabsHTML}`;
  w.dataset.app = a.id; w.dataset.view = UI.view; w._body = body;
  const st = $('#status');
  st.classList.add('on-app'); st.classList.toggle('dark-head', !!dark);
  st.style.setProperty('--c1', c1);
  applyBare(a, v, w, st);
  const nb = w.querySelector('.abody');
  nb.scrollTop = keep;
  if (a.after) try { a.after(v, nb, UI.params); } catch (e) { console.error(e); }
  liveUpdate();
}
// apps that draw their own chrome (e.g. the bank in the style of the real bank app): no shell header,
// the status bar takes the colour of the app's top edge
function applyBare(a, v, w, st) {
  const bare = typeof a.bare === 'function' ? a.bare(v) : !!a.bare;
  w.classList.toggle('bare', bare);
  st.classList.toggle('bare-head', bare);
  for (const c of [...w.classList]) if (c.startsWith('skin-')) w.classList.remove(c);
  if (!bare) { st.classList.remove('light-head'); return; }
  const sb = a.statusBar ? a.statusBar(v) : { bg: '#000', light: false };
  if (sb.cls) w.classList.add('skin-' + sb.cls);
  st.classList.remove('dark-head');
  st.style.setProperty('--c1', sb.bg);
  st.classList.toggle('light-head', !!sb.light);
}
function headHTML(showBack, title, sub, right) {
  return `${showBack ? `<button class="back" data-a="back">${icon('back')}</button>` : ''}<h1>${esc(title)}${sub ? `<small>${sub}</small>` : ''}</h1>${right}`;
}
function tabsBar(a, v) {
  const tabs = a.tabs ? a.tabs.filter((t) => !t.hide || !t.hide()) : null;
  if (!tabs) return '';
  const tabOf = a.tabOf ? a.tabOf(v) : v;
  return tabs.map((t) => { const n = t.badge ? t.badge() : 0; return `<button class="${t.v === tabOf ? 'on' : ''}" data-a="tab" data-v="${t.v}">${n ? `<span class="badge">${n}</span>` : ''}${icon(t.icon)}${esc(L(t.label))}</button>`; }).join('');
}
// background refresh of the open screen: patch only what changed, keep scroll and untouched photos
function patchRender(a, w, body) {
  const v = a.views[UI.view] ? UI.view : 'main';
  let html = '';
  try { html = a.views[v](UI.params || {}); } catch (e) { console.error(e); return; }
  const dark = typeof a.dark === 'function' ? a.dark(v) : a.dark;
  const head = w.querySelector('.ahead');
  const hh = headHTML(UI.stack.length > 1, a.title ? a.title(v, UI.params) : appName(a), a.sub ? a.sub(v, UI.params) : '', a.right ? a.right(v, UI.params) : `<span class="pill" data-live="money">${fmt(G.s.money)}</span>`);
  if (head && head._h !== hh) { morphHTML(head, hh); head._h = hh; }
  if (head) head.classList.toggle('dark', !!dark);
  applyBare(a, v, w, $('#status'));
  if (w._body !== html) {
    // keep whatever the player is looking at in place even if something was added above it
    const top = body.scrollTop;
    const box = body.getBoundingClientRect();
    let anchor = null, at = 0;
    if (top > 0) for (const el of body.querySelectorAll('[data-id],[data-key],.card,.list-item')) { const r = el.getBoundingClientRect(); if (r.bottom > box.top + 4) { anchor = el; at = r.top; break; } }
    morphHTML(body, html); w._body = html;
    if (anchor && anchor.isConnected) body.scrollTop = top + (anchor.getBoundingClientRect().top - at);
    else if (body.scrollTop !== top) body.scrollTop = top;
  }
  const tb = w.querySelector('.atabs');
  if (tb) { const th = tabsBar(a, v); if (tb._h !== th) { morphHTML(tb, th); tb._h = th; } }
  liveUpdate();
}
export const currentView = () => (UI.app ? UI.view : null);

// ---------------------------------------------------------------- live values (updated every tick without re-render)
export function liveUpdate() {
  const s = G.s; if (!s) return;
  for (const el of $$('[data-live]')) {
    const k = el.dataset.live;
    if (k === 'money') el.textContent = fmt(s.money);
    else if (k === 'worth') el.textContent = fmt(netWorth(), { short: true });
    else if (k === 'energy') el.textContent = Math.round(s.energy);
    else if (k === 'food') el.textContent = Math.round(s.food);
    else if (k === 'energybar') el.style.width = s.energy + '%';
    else if (k === 'foodbar') el.style.width = s.food + '%';
  }
  for (const el of $$('[data-cd]')) {
    const left = +el.dataset.cd - s.t - (G.frac || 0); // game minutes; shown as real time
    el.textContent = el.dataset.fmt === 'long' ? dur(left) : clockDur(left);
    if (left <= 0 && el.dataset.done) el.textContent = el.dataset.done;
  }
  for (const el of $$('[data-ago]')) { const tx = agoText(+el.dataset.ago); if (el.textContent !== tx) el.textContent = tx; }
  for (const el of $$('[data-bar-from]')) {
    const a = +el.dataset.barFrom, b = +el.dataset.barTo;
    el.style.width = clamp(((s.t + (G.frac || 0) - a) / Math.max(1, b - a)) * 100, 0, 100) + '%';
  }
}

// ---------------------------------------------------------------- sheets & dialogs
let sheetResolve = null;
export function sheet(html, o = {}) {
  closeSheet(true);
  const layer = $('#sheet-layer');
  layer.innerHTML = `<div class="dimbg" data-a="${o.modal ? '' : 'closeSheet'}"></div><div class="sheet${o.cls ? ' ' + o.cls : ''}">${html}</div>`;
  if (o.after) o.after(layer.querySelector('.sheet'));
  return new Promise((r) => { sheetResolve = r; });
}
export function closeSheet(silent, value) {
  const layer = $('#sheet-layer');
  if (!layer || !layer.children.length) return;
  layer.innerHTML = '';
  if (sheetResolve) { const r = sheetResolve; sheetResolve = null; r(value ?? null); }
}
export function resolveSheet(v) { closeSheet(true, v); }
export function dialog(html) {
  const layer = $('#sheet-layer');
  layer.innerHTML = `<div class="dimbg"></div><div class="dialog">${html}</div>`;
  return new Promise((r) => { sheetResolve = r; });
}
export function confirmBox(title, text = '', ok = T('Да', 'Так', 'Yes'), cancel = T('Отмена', 'Скасувати', 'Cancel'), danger = false) {
  return dialog(`<h2>${esc(title)}</h2>${text ? `<p class="p">${text}</p>` : ''}<div class="btns"><button class="btn dark" data-a="resolve" data-v="0">${esc(cancel)}</button><button class="btn ${danger ? 'red' : ''}" data-a="resolve" data-v="1">${esc(ok)}</button></div>`).then((v) => v === '1');
}
export function alertBox(title, text = '', ok = 'OK') {
  return dialog(`<h2>${esc(title)}</h2>${text ? `<p class="p">${text}</p>` : ''}<div class="btns"><button class="btn" data-a="resolve" data-v="1">${esc(ok)}</button></div>`);
}
// choose from options: [{v, label, sub, cls}]
export function choose(title, opts, text = '') {
  return sheet(`<h2>${esc(title)}</h2>${text ? `<p class="p">${text}</p>` : ''}<div class="btns col">${opts.map((o) => `<button class="btn ${o.cls || 'dark'} block" data-a="resolve" data-v="${esc(o.v)}" ${o.dis ? 'disabled' : ''}>${esc(o.label)}${o.sub ? ` <span class="small m">${esc(o.sub)}</span>` : ''}</button>`).join('')}</div>`);
}
// price picker in the display currency. Returns USD or null
export function askPrice({ title, sub = '', value, min = 0, max, hint = '', ok = T('Готово', 'Готово', 'Done') }) {
  const code = curCode();
  const r = rate(code);
  const toL = (u) => Math.round(u * r);
  let loc = toL(value);
  const lo = toL(min), hi = toL(max ?? value * 3);
  const step = Math.max(1, Math.round(priceStep(value, code) * r));
  const html = `<h2>${esc(title)}</h2>${sub ? `<p class="p">${sub}</p>` : ''}
    <div class="center" style="margin:8px 0 4px"><span class="price-big" id="ap-big">${fmt(value)}</span></div>
    <input type="range" id="ap-range" min="${lo}" max="${hi}" step="${step}" value="${loc}">
    <div class="row" style="gap:8px;margin:6px 0 10px">
      <button class="btn dark sm" data-a="apStep" data-v="-10">−10%</button><button class="btn dark sm" data-a="apStep" data-v="-1">−</button>
      <input class="input" id="ap-input" inputmode="numeric" style="text-align:center;font-weight:800" value="${loc}">
      <button class="btn dark sm" data-a="apStep" data-v="1">+</button><button class="btn dark sm" data-a="apStep" data-v="10">+10%</button>
    </div>
    ${hint ? `<div class="small m mb">${hint}</div>` : ''}
    <button class="btn block" data-a="apOk">${esc(ok)}</button>`;
  return sheet(html, {
    after(el) {
      const big = el.querySelector('#ap-big'), range = el.querySelector('#ap-range'), inp = el.querySelector('#ap-input');
      const set = (v, from) => { loc = clamp(Math.round(v), lo, Math.max(hi, lo)); big.textContent = fmt(loc / r); if (from !== 'range') range.value = loc; if (from !== 'input') inp.value = loc; };
      range.addEventListener('input', () => set(+range.value, 'range'));
      inp.addEventListener('input', () => { const v = +inp.value.replace(/\D/g, ''); if (v) { loc = v; big.textContent = fmt(v / r); range.value = v; } });
      el._step = (k) => set(Math.abs(k) === 10 ? loc * (1 + k / 100) : loc + k * step);
      el._ok = () => resolveSheet(Math.max(lo, loc) / r);
    },
  });
}

// ---------------------------------------------------------------- toasts & banners
export function toast(text, cls = '') {
  const l = $('#toast-layer');
  const d = document.createElement('div');
  d.className = 'toast ' + cls; d.textContent = text;
  l.appendChild(d);
  setTimeout(() => { d.style.transition = 'opacity .3s'; d.style.opacity = '0'; setTimeout(() => d.remove(), 300); }, 2300);
}
export function banner({ app, title, text, go: target, quiet }) {
  if (G.catchup) return; // catching up missed time: one summary instead of a hundred banners
  const a = UI.apps[app] || UI.apps.news;
  if (UI.app && UI.app.id === app && !target) return; // already looking at it
  const l = $('#banner-layer');
  while (l.children.length > 1) l.firstChild.remove();
  const [c1, c2] = a ? appColors(a) : ['#333', '#111'];
  const d = document.createElement('div');
  d.className = 'banner';
  d.innerHTML = `<div class="bi" style="--a:${c1};--b:${c2}">${icon(a?.glyph || 'bell')}</div><div class="grow"><div class="bt">${esc(title)}</div><div class="bs">${esc(text)}</div></div><small>${gameClock()}</small>`;
  let sx = null, sy = 0, moved = false, held = false;
  d.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; moved = false; held = true; d.style.transition = 'none'; d.setPointerCapture?.(e.pointerId); });
  d.addEventListener('pointermove', (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = Math.min(0, e.clientY - sy) + Math.max(0, e.clientY - sy) * 0.2;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
    d.style.transform = `translate(${dx}px, ${dy}px)`; d.style.opacity = String(1 - Math.min(0.75, (Math.abs(dx) + Math.max(0, -dy) * 2) / 320));
  });
  const release = (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; held = false;
    d.style.transition = 'transform .22s ease, opacity .22s ease';
    if (dy < -24 || Math.abs(dx) > 70) { d.style.transform = dy < -24 && Math.abs(dx) < 70 ? 'translateY(-150%)' : `translateX(${dx > 0 ? 130 : -130}%)`; d.style.opacity = '0'; setTimeout(() => d.remove(), 230); }
    else { d.style.transform = ''; d.style.opacity = ''; }
  };
  d.addEventListener('pointerup', release); d.addEventListener('pointercancel', release);
  d.onclick = () => { if (moved) return; d.remove(); const t = target || [app]; openApp(t[0], t[1] || 'main', t[2] || {}); };
  l.appendChild(d);
  if (!quiet) sfx('note');
  const hide = () => { if (!d.isConnected) return; if (held) return setTimeout(hide, 800); d.classList.add('out'); setTimeout(() => d.remove(), 320); };
  setTimeout(hide, 3800);
}

// ---------------------------------------------------------------- global event delegation
const GLOBAL = {
  ...homeActions,
  open: (v, el) => openApp(v, el.dataset.w || 'main', el.dataset.p ? JSON.parse(el.dataset.p) : {}),
  go: (v, el) => go(v, el.dataset.p ? JSON.parse(el.dataset.p) : el.dataset.id ? { id: el.dataset.id } : {}),
  back: () => back(),
  home: () => home(),
  tab: (v) => { UI.stack = [{ view: v, params: {} }]; UI.view = v; UI.params = {}; render(true); },
  closeSheet: () => closeSheet(),
  // a badge in any profile → the achievement sheet (how to get it)
  badgeinfo: (v, el) => import('../apps/misc.js').then((m) => m.achSheet(v, +el.dataset.t || 0)),
  achinfo: (v) => import('../apps/misc.js').then((m) => m.achSheet(v)),
  resolve: (v) => resolveSheet(v),
  apStep: (v, el) => el.closest('.sheet')._step(+v),
  apOk: (v, el) => el.closest('.sheet')._ok(),
};
let swipedAt = 0;
export function initShell() {
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (!el || el.dataset.a === '') return;
    if (el.closest('[data-swipe]') && performance.now() - swipedAt < 350) return; // that was a swipe, not a tap
    if (el.closest('.mini') && !el.closest('.mres') && !el.dataset.global) return; // minigames handle their own clicks
    const name = el.dataset.a, v = el.dataset.v;
    ev.preventDefault();
    markTap();
    const fn = (UI.app?.actions && UI.app.actions[name]) || GLOBAL[name];
    if (!fn) { console.warn('no action', name); return; }
    try { const r = fn(v, el, ev); if (r && r.catch) r.catch((e) => console.error(e)); } catch (e) { console.error(e); toast('⚠ ' + e.message, 'r'); }
  });
  document.addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-in]');
    if (!el || !UI.app?.inputs) return;
    const fn = UI.app.inputs[el.dataset.in];
    if (fn) fn(el.value, el, ev);
  });
  // rows you can swipe away (messages): drag left past a third of the width → the row's swipe action
  let sw = null;
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-swipe]');
    if (!el || e.button > 0) return;
    sw = { el, x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
  }, { passive: true });
  document.addEventListener('pointermove', (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 10) return; sw.on = true; sw.el.style.transition = 'none'; sw.el.closest('.sw-wrap')?.classList.add('swiping'); }
    sw.el.style.transform = `translateX(${Math.min(0, dx)}px)`;
  }, { passive: true });
  const swEnd = (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const { el, on } = sw, dx = e.clientX - sw.x; sw = null;
    if (!on) return;
    swipedAt = performance.now();
    el.style.transition = 'transform .2s ease';
    const wrap = el.closest('.sw-wrap');
    if (dx < -Math.max(80, el.offsetWidth * 0.33)) {
      el.style.transform = 'translateX(-110%)';
      setTimeout(() => {
        wrap?.classList.add('gone');
        const fn = UI.app?.actions?.[el.dataset.swipe];
        setTimeout(() => { try { fn?.(el.dataset.v, el); } catch (err) { console.error(err); } }, 160);
      }, 180);
    } else { el.style.transform = ''; setTimeout(() => wrap?.classList.remove('swiping'), 200); }
  };
  document.addEventListener('pointerup', swEnd, { passive: true });
  document.addEventListener('pointercancel', swEnd, { passive: true });
  // finger down / momentum scroll: hold background re-renders until the screen settles
  document.addEventListener('scroll', () => markBusy(450), { capture: true, passive: true });
  document.addEventListener('touchstart', () => markBusy(900), { passive: true });
  document.addEventListener('touchmove', () => markBusy(900), { passive: true });
  document.addEventListener('pointerdown', () => markBusy(350), { passive: true });
  // the bar at the bottom: a tap goes back, a swipe up leaves the app; on the home screen a swipe up opens the
  // app switcher (running apps: open one where you left it, or swipe it away)
  const hb = $('#homebar');
  let hy = null, hx = null;
  const busyMini = () => !!$('#mini-layer').children.length;
  hb.addEventListener('pointerdown', (e) => { hy = e.clientY; hx = e.clientX; hb.setPointerCapture?.(e.pointerId); });
  hb.addEventListener('pointerup', (e) => {
    if (hy == null || busyMini()) { hy = null; return; }
    const dy = hy - e.clientY, dx = Math.abs(e.clientX - hx); hy = null;
    if (dy > 28 && dy > dx) { swipeUp(); return; }
    if (dy < 10 && dx < 14) { if ($('#switcher-layer')) closeSwitcher(); else if (UI.app) back(); }
  });
  hb.addEventListener('pointercancel', () => { hy = null; });
  // a swipe up starting anywhere along the bottom edge works too
  let sy = null;
  $('#screen').addEventListener('touchstart', (e) => { const t = e.touches[0]; const r = $('#screen').getBoundingClientRect(); sy = t.clientY > r.bottom - 30 && !e.target.closest('#homebar') ? t.clientY : null; }, { passive: true });
  $('#screen').addEventListener('touchend', (e) => { if (sy == null) return; const t = e.changedTouches[0]; if (sy - t.clientY > 60 && !busyMini()) swipeUp(); sy = null; }, { passive: true });
  on('banner', banner);
  on('badges', () => { if (!UI.app) renderHome(); });
  on('levelup', (lvl) => { toast(T(`🎉 Уровень ${lvl}!`, `🎉 Рівень ${lvl}!`, `🎉 Level ${lvl}!`), 'g'); sfx('win'); if (!UI.app) renderHome(); });
}
export function refreshAll() { renderStatus(); if (UI.app) rerender(); else renderHome(); }

// ---------------------------------------------------------------- app switcher
function swipeUp() {
  if ($('#switcher-layer')) { closeSwitcher(); return; }
  if (UI.app) { home(); return; }
  openSwitcher();
}
export function closeSwitcher() { const l = $('#switcher-layer'); if (!l) return; l.classList.add('out'); setTimeout(() => l.remove(), 180); document.body.classList.remove('in-switch'); }
function openSwitcher() {
  closeSheet();
  const list = recentApps();
  const layer = document.createElement('div');
  layer.id = 'switcher-layer';
  const scr = $('#screen');
  const W = scr.clientWidth, H = scr.clientHeight, k = 0.62;
  layer.innerHTML = list.length
    ? `<div class="sw-track">${list.map((r) => { const a = UI.apps[r.id]; const [c1, c2] = appColors(a); return `<div class="sw-card" data-id="${r.id}"><div class="sw-head"><span class="sw-ic" style="--a:${c1};--b:${c2};--g:${a.glyphColor || '#fff'}">${icon(a.glyph)}</span><b>${esc(appName(a))}</b></div><div class="sw-shot" style="width:${Math.round(W * k)}px;height:${Math.round(H * k)}px"><div class="sw-inner" style="width:${W}px;height:${H}px;transform:scale(${k})">${r.snap || ''}</div></div></div>`; }).join('')}</div><div class="sw-hint">${T('Смахните карточку вверх, чтобы закрыть приложение', 'Змахніть картку вгору, щоб закрити застосунок', 'Swipe a card up to close the app')}</div>`
    : `<div class="sw-empty">${T('Нет открытых приложений', 'Немає відкритих застосунків', 'No open apps')}</div>`;
  scr.appendChild(layer);
  document.body.classList.add('in-switch');
  layer.addEventListener('click', (e) => { if (!e.target.closest('.sw-card')) closeSwitcher(); });
  layer.querySelectorAll('.sw-card').forEach((card) => {
    let y0 = null, x0 = 0, moved = false;
    card.addEventListener('pointerdown', (e) => { y0 = e.clientY; x0 = e.clientX; moved = false; card.setPointerCapture?.(e.pointerId); });
    card.addEventListener('pointermove', (e) => { if (y0 == null) return; const dy = Math.min(0, e.clientY - y0); if (Math.abs(e.clientX - x0) > 12 && !moved) { y0 = null; card.style.transform = ''; return; } if (dy < -8) { moved = true; card.style.transform = `translateY(${dy}px)`; card.style.opacity = String(Math.max(0.2, 1 + dy / 300)); } });
    const end = (e) => {
      if (y0 == null) return;
      const dy = e.clientY - y0; y0 = null;
      if (moved && dy < -90) { forgetApp(card.dataset.id); card.classList.add('gone'); sfx('tap'); setTimeout(() => { card.remove(); if (!layer.querySelector('.sw-card')) closeSwitcher(); }, 200); return; }
      card.style.transform = ''; card.style.opacity = '';
      if (!moved) { closeSwitcher(); openApp(card.dataset.id); }
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', () => { y0 = null; card.style.transform = ''; card.style.opacity = ''; });
  });
  sfx('tap');
}
// an app muted in Settings plays no sounds of its own (notification sounds follow their own switch)
setSfxGate((name) => name === 'note' || !UI.app || notifPref(UI.app.id).appSound);
