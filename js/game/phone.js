// The phone itself: installed apps, downloads from the App Store, VPN subscription, and the shadow market
// that only works through a VPN (cheap grey goods that may be stolen, account unlocks, fake reviews).
import { isFound } from './shadow.js';
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { RNG } from '../core/rng.js';
import { uid, chance, clamp } from '../core/util.js';
import { fmt, nicePrice } from '../core/money.js';
import { APP_META, PREINSTALLED, SYSTEM_APPS } from '../data/appmeta.js';
import { BY_CAT } from '../data/catalog.js';
import { countryOf } from '../data/world.js';
import { makeItem, itemValue, itemTitle } from './items.js';
import { spend, earn, charge, notify, addItem, getItem, removeItem, canStore, addReview, removeReview, stat, addXP, log } from './player.js';
import { strike } from './support.js';
import { arrest } from './crime.js';
import { makeHot, watchHot } from './hot.js';
import { bannedListing, bannedBoxListing } from './banned.js';
import { wt } from '../core/wait.js';

// ---------------------------------------------------------------- installed apps
export function ensurePhone(allApps) {
  const s = G.s;
  if (!s.installed) {
    // older saves: keep every app the player could already open
    s.installed = s.t > 8 * 60 + 5 && allApps ? allApps.filter((a) => !APP_META[a.id]?.secret).map((a) => a.id) : [...PREINSTALLED];
  }
  for (const id of PREINSTALLED) if (!s.installed.includes(id)) s.installed.push(id);
  s.dl ||= {};
  s.vpn ||= { on: false, until: 0 };
  s.home ||= { widgets: [{ id: 'w1', k: 'clock', size: 's', page: 0 }, { id: 'w2', k: 'needs', size: 's', page: 0 }, { id: 'w3', k: 'log', size: 'm', page: 0 }] };
}
export const isInstalled = (id) => !APP_META[id] || (G.s.installed || []).includes(id);
export const isSystem = (id) => SYSTEM_APPS.includes(id);
export const vpnActive = () => !!(G.s.vpn?.on && G.s.vpn.until > G.s.t);
export const downloading = (id) => G.s.dl?.[id];
// downloads run on real seconds (Date.now): 10–23 s depending on the app size, a VPN adds a couple
export function dlProgress(id) { const d = G.s.dl?.[id]; if (!d) return 0; if (!d.rs) return 1; return clamp((Date.now() - d.rs) / Math.max(1, d.re - d.rs), 0, 1); }
export const dlLeftSec = (id) => { const d = G.s.dl?.[id]; return d?.re ? Math.max(0, Math.ceil((d.re - Date.now()) / 1000)) : 0; };

// download time grows with the app size; a VPN slows it down a bit
export function startDownload(app) {
  const s = G.s;
  const meta = APP_META[app.id] || {};
  if (isInstalled(app.id) || s.dl[app.id]) return { ok: false };
  if (meta.secret && !vpnActive()) return { ok: false, msg: T('Скрытые приложения качаются только через VPN', 'Приховані застосунки завантажуються лише через VPN', 'Hidden apps download only over a VPN') };
  if (meta.secret && !isFound(app.id)) return { ok: false, msg: T('Ссылку на это приложение ещё надо найти — на чужих флешках, дисках и телефонах', 'Посилання на цей застосунок ще треба знайти — на чужих флешках, дисках і телефонах', 'You still need to find a link to this app — on other people’s drives and phones') };
  if (meta.price && !(s.bought || []).includes(app.id)) {
    if (!spend(meta.price, 'apps', T(`Покупка: ${L(app.name)}`, `Покупка: ${L(app.name)}`, `Purchase: ${L(app.name)}`))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
    (s.bought ||= []).push(app.id);
  }
  const secs = Math.round(Math.min(23, Math.max(10, 10 + (meta.mb || 40) / 18)) + (vpnActive() ? 2 : 0));
  const now = Date.now();
  s.dl[app.id] = { rs: now, re: now + secs * 1000 };
  emit('apps');
  return { ok: true, secs };
}
export function uninstall(id) {
  const s = G.s;
  if (isSystem(id)) return false;
  s.installed = s.installed.filter((x) => x !== id);
  s.home.widgets = s.home.widgets.filter((w) => w.app !== id);
  emit('apps');
  return true;
}
export const PHONE = { nameOf: (id) => id };
// called every real second (sim.js) and every game minute: finished downloads get installed
export function dlTick() {
  const s = G.s; if (!s?.dl) return;
  const now = Date.now();
  let live = false;
  for (const [id, d] of Object.entries(s.dl)) {
    if (d.re && d.re > now) { live = true; continue; }
    delete s.dl[id];
    if (!s.installed.includes(id)) s.installed.push(id);
    notify('appstore', T('Приложение установлено', 'Застосунок встановлено', 'App installed'), PHONE.nameOf(id), { go: [id], silent: true });
    emit('apps');
  }
  if (live) emit('dl'); // the progress rings on the home screen and in the store move every second
}
export function phoneTick() {
  const s = G.s;
  dlTick();
  if (s.vpn?.on && s.vpn.until <= s.t) { s.vpn.on = false; notify('vpn', 'VPN', T('Подписка закончилась — соединение не защищено', 'Підписка скінчилася — зʼєднання не захищене', 'Subscription ended — connection unprotected')); emit('apps'); }
  darkTick();
}

// ---------------------------------------------------------------- VPN
export const VPN_PLANS = [
  { d: 1, price: 0.99, n: ['1 день', '1 день', '1 day'] },
  { d: 7, price: 4.49, n: ['7 дней', '7 днів', '7 days'] },
  { d: 30, price: 12.99, n: ['30 дней', '30 днів', '30 days'] },
];
export function buyVpn(i) {
  const p = VPN_PLANS[i];
  if (!spend(p.price, 'apps', `VPN ${L(p.n)}`)) return false;
  const s = G.s;
  s.vpn.until = Math.max(s.vpn.until, s.t) + p.d * 1440;
  s.vpn.on = true;
  emit('apps');
  return true;
}
export function toggleVpn() { const s = G.s; if (s.vpn.until <= s.t) return false; s.vpn.on = !s.vpn.on; emit('apps'); return true; }

// ---------------------------------------------------------------- shadow market
// Four kinds of goods: 🔥 stolen (the seller says so — cheapest, carries traces), 📦 grey import (clean, no papers,
// no warranty), 🎭 1:1 replicas (sold as replicas — passing them off as originals is a crime), and "clean" offers
// that are secretly hot (no label, the price is just a bit too good). A new batch every 4 hours.
const DARK_CATS = ['phones', 'phones', 'electronics', 'consoles', 'watches', 'bags', 'sneakers', 'jewelry', 'bikes', 'perfume', 'clothing', 'instruments', 'cars'];
const SELLERS = ['ghost_77', 'n1ght', 'tovar24', 'shadowbox', 'anon_seller', 'quiet_m', 'dropzone', 'sklad_bez_voprosov', 'tihiy_opt', 'grey_import', 'replica_lux', 'kot_v_meshke'];
// the seller's handle fits what they sell (no «replica_lux» selling a stolen motorbike, no «grey_import» with boxes of cigarettes)
const SELLERS_BY = {
  hot: ['ghost_77', 'n1ght', 'quiet_m', 'dropzone', 'kot_v_meshke', 'tovar24', 'nochnoy_dvor'],
  grey: ['grey_import', 'china_direct', 'tovar24', 'shadowbox', 'parallel_opt', 'bez_poshlin'],
  replica: ['replica_lux', 'copy_1to1', 'top_quality_aaa', 'luxe_copy'],
  banned: ['anon_seller', 'shadowbox', 'dropzone', 'zapretka_24', 'quiet_m'],
  opt: ['sklad_bez_voprosov', 'tihiy_opt', 'korobki_24', 'opt_bez_bumag'],
};
const sellerFor = (rng, kind) => rng.pick(SELLERS_BY[kind] || SELLERS);
export const DARK_KINDS = {
  hot: { ic: '🔥', n: ['Краденое', 'Крадене', 'Stolen'] },
  grey: { ic: '📦', n: ['Серый импорт', 'Сірий імпорт', 'Grey import'] },
  replica: { ic: '🎭', n: ['Реплика 1:1', 'Репліка 1:1', '1:1 replica'] },
  banned: { ic: '⛔', n: ['Запрещённое', 'Заборонене', 'Forbidden'] },
  opt: { ic: '🗃', n: ['Опт‑коробки', 'Опт‑коробки', 'Wholesale boxes'] },
};
function darkFeed() {
  const s = G.s;
  s.dark ||= { feed: [], at: 0, watch: [] };
  if (s.dark.at > s.t && s.dark.feed.length) return s.dark.feed;
  const rng = new RNG(`${s.id}:dark2:${Math.floor(s.t / 240)}`);
  const city = s.player.city, cur = countryOf(city).cur;
  s.dark.feed = [];
  for (let i = 0; i < 12; i++) {
    let cat = rng.pick(DARK_CATS);
    if (cat === 'cars' && !rng.chance(0.35)) cat = 'phones';
    const kind = rng.weighted(['hot', 'grey', 'replica', 'hidden'], (k) => ({ hot: 4, grey: 4, replica: ['watches', 'bags', 'sneakers', 'jewelry', 'perfume', 'clothing'].includes(cat) ? 3 : 0, hidden: 1.4 }[k]));
    const it = makeItem(rng, { model: rng.pick(BY_CAT[cat]), quality: rng.chance(0.6) ? 'good' : 'any', fakeMult: 0, lockRate: kind === 'hot' ? 0.25 : 0.04 });
    it.box = kind === 'grey' && rng.chance(0.5); it.docs = false; it.grey = true; it.fake = 0;
    const clean = itemValue(it, city, 'true');
    // Shade prices sit closer to the market than they used to: reselling (Telega, orders, a careful Oliks sale)
    // earns a steady 15–20 %, not double or triple. The bottom of each range is where police stings hide.
    const RANGE = { hot: [0.55, 0.68], hidden: [0.62, 0.74], replica: [0.1, 0.16], grey: [0.7, 0.84] };
    const [lo, hi] = RANGE[kind] || RANGE.grey;
    let k = rng.float(lo, hi);
    if (kind === 'hot') makeHot(it, rng, { known: true });
    else if (kind === 'hidden') makeHot(it, rng, { known: false });
    else if (kind === 'replica') { it.fake = 2; it.fakeKnown = true; }
    // a deal that is too good may be a police test purchase — nothing on the listing gives it away
    const mid = (lo + hi) / 2, cheap = clamp((mid - k) / (mid - lo), 0, 1), dear = clamp(Math.log10(Math.max(1, clean) / 150) / 1.6, 0, 1);
    const pSting = kind === 'replica' ? 0 : 0.02 + 0.2 * cheap * (0.4 + 0.6 * dear) + (it.cond >= 90 ? 0.05 : 0);
    s.dark.feed.push({ id: uid('dk'), item: it, kind: kind === 'hidden' ? 'grey' : kind, price: nicePrice(Math.max(5, clean * k), cur), seller: sellerFor(rng, kind === 'hidden' ? 'grey' : kind), sting: rng.chance(pSting), clean });
  }
  // forbidden goods: 2–4 lots per batch (they sell only back through the Shade)
  for (let i = 0, n = rng.int(2, 4); i < n; i++) {
    const b = bannedListing(rng, city);
    const pSting = 0.03 + (b.price / b.clean < 0.5 ? 0.06 : 0);
    s.dark.feed.splice(rng.int(0, s.dark.feed.length), 0, { id: uid('dk'), item: b.it, kind: 'banned', price: b.price, seller: sellerFor(rng, 'banned'), sting: rng.chance(pSting), clean: b.clean });
  }
  // wholesale boxes of forbidden goods: 1–2 per batch — dear, but they sell fast and well
  for (let i = 0, n = rng.int(1, 2); i < n; i++) {
    const b = bannedBoxListing(rng, city);
    s.dark.feed.splice(rng.int(0, s.dark.feed.length), 0, { id: uid('dk'), item: b.it, kind: 'opt', price: b.price, seller: sellerFor(rng, 'opt'), sting: rng.chance(0.04), clean: b.clean });
  }
  // now and then: a flagship in great shape for a fraction of its price. Usually bait, sometimes a real jackpot
  if (rng.chance(0.4)) {
    const cat = rng.pick(['phones', 'phones', 'electronics', 'watches', 'consoles']);
    const top = BY_CAT[cat].slice().sort((a, b) => b.price * (b.year >= 2022 ? 1.5 : 1) - a.price * (a.year >= 2022 ? 1.5 : 1)).slice(0, 25);
    const it = makeItem(rng, { model: rng.pick(top), quality: 'new', fakeMult: 0, lockRate: 0 });
    it.sealed = false; it.box = true; it.docs = false; it.grey = true; it.fake = 0; it.defects = [];
    const clean = itemValue(it, city, 'true');
    const hot = rng.chance(0.5);
    if (hot) makeHot(it, rng, { known: true });
    s.dark.feed.splice(rng.int(0, s.dark.feed.length), 0, { id: uid('dk'), item: it, kind: hot ? 'hot' : 'grey', price: nicePrice(Math.max(5, clean * rng.float(0.18, 0.28)), cur), seller: sellerFor(rng, hot ? 'hot' : 'grey'), sting: rng.chance(0.75), clean, bait: true });
  }
  s.dark.at = s.t + wt(240);
  return s.dark.feed;
}
export const darkListings = () => darkFeed();
export function darkBuy(id) {
  const s = G.s;
  if (!vpnActive()) return { ok: false, msg: T('Без VPN сюда нельзя', 'Без VPN сюди не можна', 'Not without a VPN') };
  const l = s.dark.feed.find((x) => x.id === id);
  if (!l) return { ok: false };
  if (!canStore(l.item)) return { ok: false, msg: T('Склад переполнен', 'Склад переповнений', 'Storage is full') };
  if (!spend(l.price, 'buy', T('Теневой рынок', 'Тіньовий ринок', 'Shadow market'))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  s.dark.feed = s.dark.feed.filter((x) => x !== l);
  // the "seller" was the police: the money is evidence now, a big fine in proportion to the thing, 5 minutes in a cell
  if (l.sting) {
    const value = l.clean || itemValue(l.item, s.player.city, 'true', { clean: true });
    const fine = nicePrice(Math.max(40, value * 0.5), countryOf(s.player.city).cur);
    arrest('sting', { fine, mins: 300, text: itemTitle(l.item) });
    stat('stings'); log('dark', `🚔 ${itemTitle(l.item)}`);
    return { ok: true, sting: true, fine, lost: l.price };
  }
  l.item.shade = l.item.hot ? 'hot' : l.item.banned ? 'banned' : l.kind;
  addItem(l.item, l.price, 'dark');
  // stolen goods get traced sooner or later — unless you wipe the traces (and even then, maybe)
  if (l.item.hot) watchHot(l.item);
  stat('darkBuys'); log('dark', itemTitle(l.item));
  return { ok: true, hot: !!l.item.hot };
}
function darkTick() {
  const s = G.s;
  if (!s.dark?.watch?.length) return;
  const due = s.dark.watch.filter((w) => w.at <= s.t);
  if (!due.length) return;
  s.dark.watch = s.dark.watch.filter((w) => w.at > s.t);
  for (const w of due) {
    if (!chance(0.7)) continue;
    const it = getItem(w.itemId);
    const fine = Math.max(30, w.value * 0.35);
    if (it) removeItem(it.id);
    arrest('stolen', { fine: fine * 0.5, text: w.title });
    notify('gov', T('Полиция', 'Поліція', 'Police'), it ? T(`Изъято краденое: ${w.title}. Штраф ${fmt(fine)}.`, `Вилучено крадене: ${w.title}. Штраф ${fmt(fine)}.`, `Stolen goods seized: ${w.title}. Fine ${fmt(fine)}.`) : T(`Проданная вами вещь оказалась краденой. Штраф ${fmt(fine)}.`, `Продана вами річ виявилася краденою. Штраф ${fmt(fine)}.`, `An item you sold was stolen. Fine ${fmt(fine)}.`));
  }
  emit('inv');
}
// account unlock service for hopelessly locked phones (Pear ID / blacklisted IMEI)
export const unlockPrice = (it) => Math.max(15, itemValue(it, G.s.player.city, 'true') * 0.22);
export function darkUnlock(itemId) {
  const it = getItem(itemId);
  if (!it || !['icloud', 'blacklist'].includes(it.lock) || !vpnActive()) return { ok: false };
  const price = unlockPrice(it);
  if (!spend(price, 'service', T('Теневой сервис', 'Тіньовий сервіс', 'Shadow service'))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  const r = Math.random();
  if (r < 0.55) { it.lock = null; it.grey = true; addXP(12); emit('inv'); return { ok: true, res: 'done' }; }
  if (r < 0.8) { earn(price * 0.5, 'refund', T('Частичный возврат', 'Частковий повернення', 'Partial refund')); return { ok: true, res: 'fail' }; }
  return { ok: true, res: 'scam' };
}
// fake reviews: quick rating boost, but support may catch it
export const BOOST_PRICE = 25;
export function darkBoost() {
  const s = G.s;
  if (!vpnActive()) return { ok: false };
  if (!spend(BOOST_PRICE, 'service', T('Накрутка отзывов', 'Накрутка відгуків', 'Review boosting'))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  const names = ['Ирина', 'Max', 'Олег', 'Kate', 'Дима'];
  const ids = [];
  for (let i = 0; i < 3; i++) { addReview(5, T('Всё супер, рекомендую!', 'Усе супер, рекомендую!', 'All great, recommended!'), { buyer: names[i], fair: false }); ids.push(s.rep.reviews[0].id); }
  if (chance(0.35)) {
    for (const id of ids) removeReview(id);
    strike(T('Накрутка отзывов', 'Накрутка відгуків', 'Fake reviews'));
    return { ok: true, caught: true };
  }
  return { ok: true, caught: false };
}
