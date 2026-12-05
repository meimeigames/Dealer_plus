// Going out in the city. Places sit on the city map; you walk (or take the bus, a taxi, your own car) there and back in
// real minutes: 3 min on foot, 2 by bus (with a pass), 1 by taxi (pricey), instantly by your own car (needs a driving
// licence). 10 outings a day, up to 30 with the Stamina upgrade: leaving home starts an outing, a chain
// home → A → B → home is one.
// While you are out the phone still works, but selling (listings, the Shade drop, channel posts) is only possible
// from home. Meeting a buyer in person is a dot on the map: walk there, meet, walk on.
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { RNG } from '../core/rng.js';
import { uid, clamp } from '../core/util.js';
import { countryOf } from '../data/world.js';
import { nicePrice } from '../core/money.js';
import { notify, spend, charge, stat, upLevel } from './player.js';
import { useEnergy, hasEnergy, noNeeds } from './needs.js';
import { docState } from './jobs.js';

// outings a day: 10, each Stamina level adds 4 (30 at the top)
export const OUT_BASE = 10;
export const outPerDay = () => OUT_BASE + upLevel('stamina') * 4;
const KM_PER_UNIT = 0.16; // map units (0–100) → km: the whole city is ~16–22 km across
export const PLACE_DEFS = [
  { id: 'home', x: 14, y: 84, e: '🏠', n: ['Дом', 'Дім', 'Home'] },
  { id: 'flea', x: 22, y: 30, e: '🧺', n: ['Барахолка', 'Барахолка', 'Flea market'] },
  { id: 'pawn', x: 60, y: 22, e: '💍', n: ['Ломбард', 'Ломбард', 'Pawn shop'] },
  { id: 'dump', x: 82, y: 62, e: '🗑️', n: ['Мусорки', 'Смітники', 'Dumpsters'] },
  { id: 'mall', x: 46, y: 52, e: '🛍', n: ['ТЦ', 'ТЦ', 'Mall'] },
  { id: 'auc', x: 72, y: 40, e: '🔨', n: ['Аукционный дом', 'Аукціонний дім', 'Auction house'] },
  { id: 'work', x: 30, y: 66, e: '💼', n: ['Центр занятости', 'Центр зайнятості', 'Job centre'] },
  { id: 'gov', x: 38, y: 16, e: '🏛', n: ['Правительство', 'Уряд', 'Government'] },
  { id: 'bank', x: 54, y: 78, e: '🏦', n: ['Банк', 'Банк', 'Bank'] },
  { id: 'station', x: 88, y: 86, e: '🚉', n: ['Вокзал / аэропорт', 'Вокзал / аеропорт', 'Station / airport'] },
  { id: 'realty', x: 86, y: 16, e: '🏢', n: ['Агентство недвижимости', 'Агенція нерухомості', 'Realty agency'] },
];
export const MODES = {
  walk: { ic: '🚶', n: ['Пешком', 'Пішки', 'On foot'], min: 3, en: 3 },
  bus: { ic: '🚌', n: ['Автобус', 'Автобус', 'Bus'], min: 2, en: 2 },
  taxi: { ic: '🚕', n: ['Такси', 'Таксі', 'Taxi'], min: 1, en: 1 },
  car: { ic: '🚗', n: ['Своя машина', 'Своє авто', 'Own car'], min: 0, en: 1 },
};

export function cityState() {
  const s = G.s;
  s.town ||= { at: null, walk: null, outDay: -1, outN: 0, passUntil: 0, meets: [] };
  s.town.meets ||= [];
  if (s.town.city && s.town.city !== s.player.city) { s.town.at = null; s.town.walk = null; s.town.meets = []; } // moved to another city: you are home there
  s.town.city = s.player.city;
  return s.town;
}
const today = () => Math.floor(G.s.t / 1440);
export const atHome = () => { const st = cityState(); return !st.walk && !st.at; };
export const hereId = () => cityState().at; // place id (or meet id) where you are, null at home / on the way
export const isAt = (id) => cityState().at === id && !cityState().walk;
export const walking = () => cityState().walk;
export function outingsLeft() { const st = cityState(); if (st.outDay !== today()) return outPerDay(); return Math.max(0, outPerDay() - st.outN); }

// the places of the current city (each city shifts them a little, so maps differ)
export function places() {
  const s = G.s, r = new RNG('town|' + s.player.city);
  const list = PLACE_DEFS.map((p) => ({ ...p, x: clamp(p.x + (p.id === 'home' ? 0 : r.int(-5, 5)), 6, 94), y: clamp(p.y + (p.id === 'home' ? 0 : r.int(-5, 5)), 6, 94) }));
  for (const m of cityState().meets) list.push({ id: m.id, x: m.x, y: m.y, e: '📍', n: [m.who, m.who, m.who], meet: m });
  return list;
}
export const placeById = (id) => places().find((p) => p.id === id);
export const placeName = (id) => { const p = placeById(id); return p ? L(p.n) : ''; };
const kmBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM_PER_UNIT;
// where you stand now (for distances): home, a place, or — on the way — where you are heading
const herePoint = () => { const st = cityState(); return placeById(st.walk?.to || st.at || 'home') || placeById('home'); };
export const kmTo = (id) => Math.round(kmBetween(herePoint(), placeById(id) || herePoint()) * 10) / 10;

// what each way of getting there costs from where you are now
export const busPass = () => (cityState().passUntil || 0) > G.s.t;
export const passPrice = () => nicePrice(9 * Math.max(0.35, countryOf(G.s.player.city).wage), countryOf(G.s.player.city).cur);
const hasCar = () => G.s.inv.some((i) => i.cat === 'cars' && !i.shop && !i.listed && (i.loc || G.s.player.city) === G.s.player.city);
export const hasLicence = () => docState('license') === 'ready';
export function trip(id, modeId) {
  const km = kmBetween(herePoint(), placeById(id) || herePoint());
  const m = MODES[modeId];
  const mins = m.min; // the same anywhere in town: 3 on foot, 2 by bus, 1 by taxi, 0 by car
  const w = Math.max(0.35, countryOf(G.s.player.city).wage), cur = countryOf(G.s.player.city).cur;
  const price = modeId === 'taxi' ? nicePrice((5 + km * 1.3) * w, cur) : modeId === 'car' ? Math.round(km * 0.09 * 100) / 100 : 0;
  let why = '';
  if (modeId === 'bus' && !busPass()) why = T('нужен проездной', 'потрібен проїзний', 'needs a bus pass');
  if (modeId === 'car' && !hasCar()) why = T('нет машины в этом городе', 'немає авто в цьому місті', 'no car in this city');
  else if (modeId === 'car' && !hasLicence()) why = T('без прав нельзя', 'без прав не можна', 'no driving licence');
  return { mode: modeId, km: Math.round(km * 10) / 10, mins, price, why, energy: m.en };
}
export const trips = (id) => Object.keys(MODES).map((k) => trip(id, k));

export function buyPass() {
  const p = passPrice();
  if (!spend(p, 'transport', T('Проездной на неделю', 'Проїзний на тиждень', 'Weekly bus pass'))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  const st = cityState(); st.passUntil = Math.max(st.passUntil || 0, G.s.t) + 7 * 1440;
  emit('city');
  return { ok: true };
}

// set off: from home (an outing), from a place, or turn around while walking is not allowed — finish the leg first
export function goTo(id, modeId = 'walk') {
  const s = G.s, st = cityState();
  if (st.walk) return { ok: false, msg: T('Вы уже в пути', 'Ви вже в дорозі', 'You are already on the way') };
  if (s.jail && s.jail.until > s.t) return { ok: false, msg: T('Вы в обезьяннике', 'Ви в мавпятнику', 'You are in a holding cell') };
  if (s.travel) return { ok: false, msg: T('Вы в поездке', 'Ви в поїздці', 'You are travelling') };
  const toHome = id === 'home';
  if (toHome && atHome()) return { ok: false, msg: T('Вы и так дома', 'Ви й так удома', 'You are home already') };
  if (!toHome && st.at === id) return { ok: false, msg: T('Вы уже здесь', 'Ви вже тут', 'You are already here') };
  if (!placeById(id)) return { ok: false, msg: T('Этого места больше нет', 'Цього місця вже немає', 'That place is gone') };
  const tr = trip(id, modeId);
  if (tr.why) return { ok: false, msg: tr.why };
  const leaving = atHome();
  if (leaving && outingsLeft() <= 0) return { ok: false, msg: T(`Сегодня вы уже выходили ${outPerDay()} раз — хватит на сегодня, отдохните до завтра (Улучшения → Выносливость: больше выходов)`, `Сьогодні ви вже виходили ${outPerDay()} разів — на сьогодні досить, відпочиньте до завтра (Покращення → Витривалість: більше виходів)`, `You have been out ${outPerDay()} times today — rest until tomorrow (Upgrades → Stamina: more outings)`) };
  if (!noNeeds() && !hasEnergy(tr.energy)) return { ok: false, msg: T('Нет сил идти — поешьте или поспите', 'Немає сил іти — поїжте або поспіть', 'Too tired to go — eat or sleep') };
  if (tr.price > 0 && modeId === 'taxi' && !spend(tr.price, 'transport', T(`Такси: ${placeName(id)}`, `Таксі: ${placeName(id)}`, `Taxi: ${placeName(id)}`))) return { ok: false, msg: T('Не хватает на такси', 'Не вистачає на таксі', 'Not enough for a taxi') };
  if (tr.price > 0 && modeId === 'car') charge(tr.price, 'transport', T('Бензин', 'Бензин', 'Fuel'));
  if (!noNeeds()) useEnergy(tr.energy);
  if (leaving) { if (st.outDay !== today()) { st.outDay = today(); st.outN = 0; } st.outN++; stat('outings'); }
  const fp = herePoint();
  st.walk = { from: st.at || 'home', fx: fp.x, fy: fp.y, to: id, mode: modeId, start: s.t, until: s.t + tr.mins, km: tr.km };
  st.at = null;
  if (!tr.mins) arrive(st); // your own car: you are there at once
  emit('city');
  return { ok: true, mins: tr.mins };
}
function arrive(st) {
  const to = st.walk.to;
  st.walk = null;
  st.at = to === 'home' ? null : to;
  const p = placeById(to);
  notify('map', to === 'home' ? T('Вы дома', 'Ви вдома', 'You are home') : T('Вы на месте', 'Ви на місці', 'You have arrived'), to === 'home' ? T('Снова можно продавать', 'Знову можна продавати', 'You can sell again') : `${p?.e || ''} ${p ? L(p.n) : ''}`, { go: ['map'], silent: true });
  emit('city');
}
// every game minute: arrivals and buyers who stopped waiting at a meeting spot
export function cityTick() {
  const s = G.s, st = cityState();
  if (st.walk && s.t >= st.walk.until) arrive(st);
  const before = st.meets.length;
  st.meets = st.meets.filter((m) => (m.until > s.t && !m.done) || st.at === m.id || st.walk?.to === m.id);
  if (st.meets.length !== before) emit('city');
}

// a meeting with a buyer: a dot on the map where they wait for a while
export function addMeet(o) {
  const st = cityState(), r = new RNG(uid('meet'));
  const home = placeById('home');
  let x, y;
  do { x = r.int(10, 90); y = r.int(10, 90); } while (Math.hypot(x - home.x, y - home.y) < 18);
  const m = { id: uid('mt'), x, y, until: G.s.t + 90, ...o };
  st.meets.push(m);
  emit('city');
  return m;
}
export const meetOf = (id) => cityState().meets.find((m) => m.id === id);
// the deal is done: the spot stays where you stand until you walk off
export function meetDone(id) { const st = cityState(), m = meetOf(id); if (!m) return; if (st.at === id) m.done = true; else st.meets = st.meets.filter((x) => x.id !== id); emit('city'); }
// the status‑bar line while you are out
export function townLine() {
  const st = cityState();
  if (st.walk) return `${MODES[st.walk.mode]?.ic || '🚶'} ${placeName(st.walk.to) || T('в пути', 'у дорозі', 'on the way')}`;
  if (st.at) return `📍 ${placeName(st.at)}`;
  return '';
}
