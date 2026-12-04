// Real estate like in real life. Listings in your city — to rent (by the day, week or month, paid up front)
// or to buy — with photos, area, floor, metro, district and five kinds of condition: shabby, dated
// ("granny's renovation"), cosmetic, euro renovation, designer. A month is cheapest per day but takes a deposit,
// and agencies charge half a month. Homes you buy can be lived in, rented out to tenants (daily income, late
// payers, wear and tear), renovated to the next level (worth more, rents for more) or sold.
// Everyone starts in a room paid for one week; older saves get that week minus the days already played.
// Before renting or buying you write to the landlord (js/game/realty_chat.js): is it still free, who they let
// to, are the photos current, will they haggle or drop the fee. Every listing has hidden facts: some are
// already gone, some owners never answer, some are scammers wanting a "booking prepayment".
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { RNG } from '../core/rng.js';
import { clamp, uid } from '../core/util.js';
import { CITY, countryOf } from '../data/world.js';
import { HOUSING, houseDef, spend, charge, earn, notify, stat, canAfford, log, addXP } from './player.js';
import { fmt, nicePrice } from '../core/money.js';
import { HOME_PHOTOS } from '../data/home_photos.js';
import { marksCount } from './crime.js';
import { wt } from '../core/wait.js';

export const PERIODS = {
  day: { n: ['сутки', 'доба', 'day'], per: ['сутки', 'добу', 'day'], days: 1, k: 1 },
  week: { n: ['неделя', 'тиждень', 'week'], per: ['неделю', 'тиждень', 'week'], days: 7, k: 0.86 },
  month: { n: ['месяц', 'місяць', 'month'], per: ['месяц', 'місяць', 'month'], days: 30, k: 0.72 },
};
export const TIERS = {
  shabby: { n: ['Обшарпанная', 'Обшарпана', 'Run‑down'], rent: 0.6, sale: 0.65, sleep: -0.08, col: '#9a6b4f', d: ['Обои отходят, линолеум протёрт, на потолке разводы, мебель советская. Зато очень дёшево.', 'Шпалери відходять, лінолеум протертий, на стелі розводи, меблі радянські. Зате дуже дешево.', 'Peeling wallpaper, worn lino, stains on the ceiling, Soviet furniture. Dirt cheap, though.'] },
  meh: { n: ['Бабушкин ремонт', 'Бабусин ремонт', 'Dated'], rent: 0.8, sale: 0.82, sleep: -0.03, col: '#b08d57', d: ['Ремонт из девяностых: ковёр на стене, полированная стенка, старый паркет. Чисто, но «такое себе».', 'Ремонт із девʼяностих: килим на стіні, полірована стінка, старий паркет. Чисто, але «таке собі».', 'A 1990s job: a rug on the wall, a lacquered wardrobe, old parquet. Clean, but meh.'] },
  normal: { n: ['Косметический ремонт', 'Косметичний ремонт', 'Cosmetic'], rent: 1, sale: 1, sleep: 0, col: '#4da3ff', d: ['Свежая покраска, ламинат, простая современная мебель. Заезжай и живи.', 'Свіже фарбування, ламінат, проста сучасна меблі. Заїжджай і живи.', 'Fresh paint, laminate, simple modern furniture. Move right in.'] },
  euro: { n: ['Евроремонт', 'Євроремонт', 'Renovated'], rent: 1.25, sale: 1.15, sleep: 0.03, col: '#2ec27e', d: ['Новый ремонт: светлые стены, встроенная кухня, хорошая сантехника.', 'Новий ремонт: світлі стіни, вбудована кухня, хороша сантехніка.', 'Brand‑new renovation: light walls, a fitted kitchen, good plumbing.'] },
  lux: { n: ['Дизайнерская', 'Дизайнерська', 'Designer'], rent: 1.65, sale: 1.45, sleep: 0.06, col: '#c9a227', d: ['Дизайнерский проект: мрамор, дорогая мебель, свет по сценариям.', 'Дизайнерський проєкт: мармур, дорогі меблі, світло за сценаріями.', 'A designer project: marble, pricey furniture, smart lighting.'] },
};
export const TIER_ORDER = ['shabby', 'meh', 'normal', 'euro', 'lux'];
// kinds of homes: housing stats (store/garage/sleep) come from HOUSING by `def`
export const KINDS = {
  hostel: { def: 'hostel', n: ['Койка в хостеле', 'Ліжко в хостелі', 'Hostel bed'], area: [5, 8], m2Day: 1.6, m2Sale: 0, tiers: ['shabby', 'normal'], pool: 'hostel', rent: ['day', 'week', 'month'] },
  room: { def: 'room', n: ['Комната', 'Кімната', 'Room'], area: [10, 19], m2Day: 0.9, m2Sale: 900, tiers: ['shabby', 'meh', 'normal'], pool: 'room', rent: ['day', 'week', 'month'] },
  studio: { def: 'studio', n: ['Студия', 'Студія', 'Studio'], area: [18, 30], m2Day: 1.0, m2Sale: 1300, tiers: TIER_ORDER, pool: 'apt', rent: ['day', 'week', 'month'] },
  flat: { def: 'flat', n: ['1‑комнатная', '1‑кімнатна', 'One‑bed'], area: [30, 45], m2Day: 0.95, m2Sale: 1250, tiers: TIER_ORDER, pool: 'apt', rent: ['week', 'month'] },
  flat2: { def: 'flat2', n: ['2‑комнатная', '2‑кімнатна', 'Two‑bed'], area: [44, 70], m2Day: 0.9, m2Sale: 1200, tiers: TIER_ORDER, pool: 'apt', rent: ['week', 'month'] },
  flat3: { def: 'flat3', n: ['3‑комнатная', '3‑кімнатна', 'Three‑bed'], area: [64, 100], m2Day: 0.85, m2Sale: 1150, tiers: TIER_ORDER, pool: 'apt', rent: ['month'] },
  townhouse: { def: 'townhouse', n: ['Таунхаус', 'Таунхаус', 'Townhouse'], area: [90, 150], m2Day: 0.7, m2Sale: 1000, tiers: ['meh', 'normal', 'euro', 'lux'], pool: 'house', rent: ['month'] },
  house: { def: 'house', n: ['Дом с участком', 'Будинок з ділянкою', 'House with a plot'], area: [80, 220], m2Day: 0.6, m2Sale: 850, tiers: TIER_ORDER, pool: 'house', rent: ['month'] },
  penthouse: { def: 'penthouse', n: ['Пентхаус', 'Пентхаус', 'Penthouse'], area: [140, 280], m2Day: 1.6, m2Sale: 2400, tiers: ['euro', 'lux'], pool: 'pent', rent: ['month'] },
  villa: { def: 'villa', n: ['Вилла', 'Вілла', 'Villa'], area: [280, 600], m2Day: 1.3, m2Sale: 2000, tiers: ['euro', 'lux'], pool: 'villa', rent: ['month'] },
  // the agent's exclusives: homes that never reach the public listings, up to fabulous sums
  mansion: { def: 'villa', n: ['Особняк', 'Особняк', 'Mansion'], area: [600, 1400], m2Day: 1.6, m2Sale: 4200, tiers: ['lux'], pool: 'villa', rent: ['month'], agent: true },
  skyloft: { def: 'penthouse', n: ['Пентхаус на крыше небоскрёба', 'Пентхаус на даху хмарочоса', 'Skyscraper penthouse'], area: [400, 900], m2Day: 2.4, m2Sale: 9000, tiers: ['lux'], pool: 'pent', rent: ['month'], agent: true },
  estate: { def: 'villa', n: ['Поместье с парком', 'Маєток із парком', 'Estate with a park'], area: [1200, 3000], m2Day: 1.4, m2Sale: 7000, tiers: ['lux'], pool: 'villa', rent: ['month'], agent: true },
  castle: { def: 'villa', n: ['Замок XVIII века', 'Замок XVIII століття', '18th‑century castle'], area: [2500, 6000], m2Day: 1.2, m2Sale: 14000, tiers: ['lux'], pool: 'villa', rent: ['month'], agent: true },
  island: { def: 'villa', n: ['Частный остров с виллой', 'Приватний острів із віллою', 'Private island with a villa'], area: [4000, 12000], m2Day: 1.1, m2Sale: 28000, tiers: ['lux'], pool: 'villa', rent: ['month'], agent: true },
};
const SCENES = { apt: ['room', 'out', 'kitchen', 'bed', 'bath'], room: ['room', 'kitchen', 'bath'], hostel: ['room', 'bath', 'out'], house: ['out', 'room', 'kitchen', 'bath'], pent: ['room', 'terrace', 'kitchen', 'bath'], villa: ['out', 'room', 'bed', 'bath'] };
const HAS = new Set(HOME_PHOTOS);
const DISTRICTS = [['Центр', 'Центр', 'Centre', 1.3], ['Спальный район', 'Спальний район', 'Suburbs', 0.85], ['У вокзала', 'Біля вокзалу', 'By the station', 0.95], ['Старый город', 'Старе місто', 'Old town', 1.15], ['Новый район', 'Новий район', 'New district', 1], ['Промзона', 'Промзона', 'Industrial area', 0.75]];
const cityK = (cityId) => countryOf(cityId).rent * (CITY[cityId]?.idx || 1);
export function photosOf(x, seed = 1) {
  const k = KINDS[x.type]; if (!k) return [];
  const r = new RNG(`ph|${x.id || x.type}|${seed}`);
  const out = [];
  for (const sc of SCENES[k.pool]) { const n = r.int(0, 1); const key = `${k.pool}_${x.tier}_${sc}_${n}`; if (HAS.has(key)) out.push(key); else if (HAS.has(`${k.pool}_${x.tier}_${sc}_${1 - n}`)) out.push(`${k.pool}_${x.tier}_${sc}_${1 - n}`); }
  return out;
}
export const photoUrl = (key) => `assets/homes/${key}.webp`;
export const kindName = (type) => L(KINDS[type]?.n || houseDef(type).n);
export const tierName = (t) => L((TIERS[t] || TIERS.normal).n);
export const tierTag = (l) => tierName(l.tier);
export const sleepOf = (x) => +(houseDef(KINDS[x.type]?.def || x.type).energy + (TIERS[x.tier]?.sleep || 0)).toFixed(2);
export const titleOf = (x) => `${kindName(x.type)}${x.type === 'hostel' ? '' : `, ${x.m2} м²`}${x.floor ? `, ${x.floor}/${x.floors} ${T('эт.', 'пов.', 'fl.')}` : ''}`;
// money: rent per day and the sale price of a concrete place
export function perDayOf(x) { const k = KINDS[x.type]; return (x.type === 'hostel' ? 9 : x.m2 * k.m2Day) * TIERS[x.tier].rent * cityK(x.city) * (x.dk || 1); }
// buying costs as many months of rent as in that country in real life (price‑to‑rent: Ukraine ~10 years, Germany ~22)
export function saleValue(x) { const k = KINDS[x.type]; return x.m2 * k.m2Sale * TIERS[x.tier].sale * cityK(x.city) * 1.4 * (x.dk || 1) * ((countryOf(x.city).ptr || 61) / 61.4); }
export const priceFor = (x, period) => nicePrice(perDayOf(x) * PERIODS[period].days * PERIODS[period].k);

// what the ad doesn't say, fixed per listing (seeded): learn it by asking the landlord or going to a viewing
// avail: yes | taken | ghost (never answers) | scam;  req (who they rent to): none | family | long | clean | income
export const REQS = ['none', 'none', 'none', 'none', 'family', 'long', 'clean', 'income'];
export function factsOf(x) {
  const r = new RNG(`refx|${G.s.id}|${x.id}`);
  const sale = x.kind === 'sale', hostel = x.type === 'hostel';
  const scam = !hostel && r.chance(sale ? 0.05 : 0.1);
  const roll = r.next();
  const avail = scam ? 'scam' : hostel ? 'yes' : roll < (sale ? 0.14 : 0.22) ? 'taken' : roll < (sale ? 0.2 : 0.3) ? 'ghost' : 'yes';
  const i = TIER_ORDER.indexOf(x.tier);
  const oldPhotos = !hostel && i > 0 && r.chance(0.2);
  const req = sale || hostel ? 'none' : r.pick(REQS);
  return {
    avail, req, oldPhotos,
    realTier: oldPhotos ? TIER_ORDER[i - 1] : x.tier,
    disc: hostel ? 0 : r.pick([0, 0, 0.03, 0.05, 0.05, 0.07, 0.1]) * (x.agency ? 0.6 : 1),
    feeK: x.agency ? r.pick([1, 1, 0.5, 0.5, 0]) : 1,
    debtK: sale && r.chance(0.3) ? r.float(0.01, 0.045) : 0,
    hold: !sale && !x.agency && avail === 'yes' && r.chance(0.2),
    who: r.int(0, 99), style: r.int(0, 99),
  };
}
// your conversation about a listing (null if you haven't written yet)
export const dealOf = (id) => G.s.reChats?.[id] || null;
// online booking: hostels don't need a chat
export const needsChat = (l) => l.type !== 'hostel' && !l.agent; // the agent has already agreed everything
export const confirmed = (l) => !needsChat(l) || dealOf(l.id)?.st === 'ok';
// the landlord's rules, checked when you actually try to move in
export function reqBlock(l, period) {
  const f = factsOf(l);
  if (f.req === 'family') return T('Хозяева сдают только семейной паре.', 'Господарі здають лише сімейній парі.', 'The owners only let to a married couple.');
  if (f.req === 'long' && period !== 'month') return T('Только на долгий срок — от месяца.', 'Лише на довгий термін — від місяця.', 'Long‑term only — a month or more.');
  if (f.req === 'clean' && marksCount() > 0) return T('Проверили по базе: с проблемами с полицией не сдают.', 'Перевірили по базі: з проблемами з поліцією не здають.', 'They checked: no tenants with police trouble.');
  if (f.req === 'income' && G.s.money < priceFor(l, l.periods.includes('month') ? 'month' : 'week') * 3) return T('Нужно показать доход: на счету хотя бы три платежа.', 'Треба показати дохід: на рахунку хоча б три платежі.', 'They want proof of income: at least three payments in the bank.');
  return null;
}

// this week's listings in a city: kind 'rent' or 'sale'
export function listings(cityId = G.s.player.city, kind = 'rent') {
  const s = G.s, week = Math.floor(s.t / (1440 * 7));
  const r = new RNG(`flats2|${s.id}|${cityId}|${week}|${kind}`);
  const big = (CITY[cityId]?.size || 1) >= 3;
  const plan = kind === 'rent'
    ? [['hostel', 2], ['room', 3], ['studio', 3], ['flat', 3], ['flat2', 3], ['flat3', 2], ['townhouse', 1], ['house', 2], ['penthouse', 1], ['villa', big ? 1 : 0]]
    : [['room', 2], ['studio', 3], ['flat', 3], ['flat2', 3], ['flat3', 2], ['townhouse', 1], ['house', 3], ['penthouse', 1], ['villa', 1]];
  const out = [];
  for (const [type, n] of plan) for (let i = 0; i < n; i++) {
    const k = KINDS[type];
    const tier = r.pick(k.tiers);
    const d = r.pick(DISTRICTS);
    const flatty = !['house', 'townhouse', 'villa'].includes(type);
    const floors = flatty ? (tier === 'shabby' || tier === 'meh' ? r.pick([5, 5, 9]) : type === 'penthouse' ? r.int(18, 40) : r.pick([9, 12, 16, 17, 25])) : 0;
    const x = { id: `hm_${kind}_${cityId}_${week}_${type}_${i}`, kind, type, tier, m2: r.int(...k.area), floor: flatty ? (type === 'penthouse' ? floors : r.int(1, floors)) : 0, floors, metro: r.int(3, 28), district: d.slice(0, 3), dk: d[3] * r.float(0.94, 1.06), agency: type !== 'hostel' && r.chance(0.55), city: cityId };
    x.photos = photosOf(x, week);
    // price vs the market: scammers lure with "too good to be true", a few honest owners sell in a hurry
    const fx = factsOf(x), pr = new RNG(`px|${x.id}`);
    x.mk = d[3];
    if (fx.avail === 'scam') x.dk *= pr.float(0.55, 0.7);
    else if (pr.chance(0.1)) x.dk *= pr.float(0.76, 0.86);
    if (kind === 'rent') { x.perDay = perDayOf(x); x.periods = k.rent; } else x.price = nicePrice(saleValue(x) * r.float(0.92, 1.1));
    out.push(x);
  }
  return out;
}
export const marketDelta = (x) => (x.mk ? x.dk / x.mk - 1 : 0);
export const findListing = (id) => (id.includes('_agent') ? agentListings(G.s.player.city, id.includes('_sale_') ? 'sale' : 'rent') : listings(G.s.player.city, id.includes('_sale_') ? 'sale' : 'rent')).find((x) => x.id === id);

// ---------------------------------------------------------------- a paid realty agent (Map → Realty agency)
// For a week the agent shows ~60 homes the public never sees: better repairs, 5–15 % below market, no scammers —
// and the exclusives, from mansions to castles and private islands.
export const agentFee = () => nicePrice(60 * Math.max(0.35, countryOf(G.s.player.city).wage), countryOf(G.s.player.city).cur);
export const agentOn = () => (G.s.agentUntil || 0) > G.s.t;
export function hireAgent() {
  if (!spend(agentFee(), 'realty', T('Риелтор: подбор на неделю', 'Ріелтор: підбір на тиждень', 'Realtor: a week of search'))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  G.s.agentUntil = Math.max(G.s.agentUntil || 0, G.s.t) + 7 * 1440;
  emit('house');
  return { ok: true };
}
export function agentListings(cityId = G.s.player.city, kind = 'rent') {
  const s = G.s, week = Math.floor(s.t / (1440 * 7));
  const r = new RNG(`agent|${s.id}|${cityId}|${week}|${kind}`);
  const plan = kind === 'rent'
    ? [['studio', 3], ['flat', 4], ['flat2', 5], ['flat3', 4], ['townhouse', 3], ['house', 3], ['penthouse', 3], ['villa', 2], ['mansion', 2], ['skyloft', 1]]
    : [['studio', 2], ['flat', 3], ['flat2', 4], ['flat3', 4], ['townhouse', 3], ['house', 4], ['penthouse', 3], ['villa', 3], ['mansion', 3], ['skyloft', 2], ['estate', 2], ['castle', 1], ['island', 1]];
  const out = [];
  for (const [type, n] of plan) for (let i = 0; i < n; i++) {
    const k = KINDS[type];
    const good = k.tiers.filter((t) => t !== 'shabby' && t !== 'meh');
    const tier = r.pick(good.length ? good : k.tiers);
    const d = r.pick(DISTRICTS.filter((x) => x[3] >= 1) .length ? DISTRICTS.filter((x) => x[3] >= 1) : DISTRICTS);
    const flatty = !['house', 'townhouse', 'villa', 'mansion', 'estate', 'castle', 'island'].includes(type);
    const floors = flatty ? (['penthouse', 'skyloft'].includes(type) ? r.int(25, 90) : r.pick([9, 12, 16, 17, 25])) : 0;
    const x = { id: `hm_agent_${kind}_${cityId}_${week}_${type}_${i}`, kind, type, tier, m2: r.int(...k.area), floor: flatty ? (['penthouse', 'skyloft'].includes(type) ? floors : r.int(2, floors)) : 0, floors, metro: r.int(2, 15), district: d.slice(0, 3), dk: d[3], city: cityId, agent: true };
    x.photos = photosOf(x, week);
    x.mk = d[3];
    x.dk *= r.float(0.85, 0.95); // the agent finds them below market
    if (kind === 'rent') { x.perDay = perDayOf(x); x.periods = k.rent; } else x.price = nicePrice(saleValue(x) * r.float(0.97, 1.05));
    out.push(x);
  }
  return out;
}
export function moveInCost(l, period) {
  const d = dealOf(l.id);
  let price = priceFor(l, period);
  if (d?.disc && period === 'month') price = nicePrice(price * (1 - d.disc));
  const deposit = period === 'month' && l.type !== 'hostel' ? price : 0;
  const fee = l.agency && period === 'month' ? nicePrice(price * 0.5 * (d?.feeK ?? 1)) : 0;
  const held = Math.min(d?.held || 0, price); // a booking deposit already paid counts towards the first payment
  return { price, deposit, fee, held, total: price + deposit + fee - held };
}

// ---------------------------------------------------------------- where you live
export const renting = () => { const h = G.s.house; return h && h.type !== 'none' && !h.own; };
export const paidLeft = () => (renting() ? G.s.house.paidUntil - G.s.t : 0);
const snap = (x) => ({ type: x.type, tier: x.tier, m2: x.m2, floor: x.floor, floors: x.floors, metro: x.metro, district: x.district, dk: x.dk, city: x.city, photos: x.photos || photosOf(x) });
export function rentListing(l, period) {
  const s = G.s, c = moveInCost(l, period);
  if (!confirmed(l)) return { ok: false, msg: T('Сначала напишите хозяину и узнайте, сдаётся ли ещё', 'Спершу напишіть господарю й дізнайтеся, чи ще здається', 'Message the landlord first to check it’s still free') };
  const no = reqBlock(l, period);
  if (no) return { ok: false, msg: no, refused: true };
  if (!canAfford(c.total)) return { ok: false, msg: T(`Нужно ${fmt(c.total)}`, `Потрібно ${fmt(c.total)}`, `You need ${fmt(c.total)}`) };
  const back = moveOut(true);
  const f = factsOf(l), d = dealOf(l.id);
  if (c.price - c.held > 0) spend(c.price - c.held, 'rent', `${titleOf(l)} · ${L(PERIODS[period].per)}`);
  if (c.deposit) spend(c.deposit, 'rent', T('Залог за квартиру', 'Застава за квартиру', 'Rental deposit'));
  if (c.fee) spend(c.fee, 'service', T('Комиссия агентства', 'Комісія агентства', 'Agency commission'));
  // old photos: the place turns out one step shabbier than in the ad
  const real = { ...l, tier: f.realTier };
  if (f.oldPhotos) real.photos = photosOf(real, 7);
  s.house = { v: 3, ...snap(real), type: KINDS[l.type].def, kindType: l.type, own: false, since: s.t, period, price: c.price, perDay: perDayOf(l) * (c.price / priceFor(l, period)), deposit: c.deposit, paidUntil: s.t + PERIODS[period].days * 1440, listing: l.id, auto: true, late: 0 };
  if (d) { d.st = 'done'; d.held = 0; }
  stat('moves'); log('house', titleOf(l));
  emit('house');
  return { ok: true, back, cost: c, surprise: f.oldPhotos && !d?.knowTier ? f.realTier : null };
}
// leaving a rented place: the deposit comes back (if you’re not behind), prepaid days don’t; an owned home just becomes empty
export function moveOut(silent = false) {
  const s = G.s, h = s.house;
  if (!h || h.type === 'none') return 0;
  if (h.own) { const home = myHome(h.homeId); if (home && home.mode === 'live') home.mode = 'empty'; s.house = { v: 3, type: 'none', own: false, city: s.player.city }; if (!silent) emit('house'); return 0; }
  const back = h.deposit && !h.late ? h.deposit : 0;
  if (back) earn(back, 'refund', T('Возврат залога', 'Повернення застави', 'Deposit returned'));
  s.house = { v: 3, type: 'none', own: false, city: s.player.city };
  if (!silent) emit('house');
  return back;
}
export function prepay(periods = 1) {
  const s = G.s, h = s.house;
  if (!renting()) return { ok: false };
  const sum = h.price * periods;
  if (!spend(sum, 'rent', `${homeName()} · ${periods} × ${L(PERIODS[h.period].per)}`)) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  h.paidUntil = Math.max(h.paidUntil, s.t) + PERIODS[h.period].days * 1440 * periods;
  h.late = 0;
  emit('house');
  return { ok: true, sum };
}
export function setPeriod(period) {
  const h = G.s.house; if (!renting() || !PERIODS[period]) return;
  h.period = period; h.price = nicePrice((h.perDay || 0) * PERIODS[period].days * PERIODS[period].k);
  emit('house');
}
export const homeName = () => { const h = G.s.house; if (!h || h.type === 'none') return L(houseDef('none').n); return h.m2 ? titleOf({ ...h, type: h.kindType || h.type }) : h.name ? L(h.name) : L(houseDef(h.type).n); };

// ---------------------------------------------------------------- homes you own
export const homes = () => (G.s.homes ||= []);
export const myHome = (id) => homes().find((x) => x.id === id);
export const homeValue = (h) => saleValue(h) * (h.wear ? 1 - h.wear : 1);
export const marketRent = (h) => perDayOf(h);
export const salePrice = (l) => { const d = dealOf(l.id); return d?.disc ? nicePrice(l.price * (1 - d.disc)) : l.price; };
export function buyListing(l) {
  const s = G.s, price = salePrice(l), f = factsOf(l), d = dealOf(l.id);
  if (!confirmed(l)) return { ok: false, msg: T('Сначала напишите продавцу и узнайте, продаётся ли ещё', 'Спершу напишіть продавцю й дізнайтеся, чи ще продається', 'Message the seller first to check it’s still for sale') };
  if (!spend(price, 'realty', titleOf(l))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  const fee = nicePrice(price * 0.01);
  charge(fee, 'gov', T('Госпошлина и регистрация сделки', 'Держмито й реєстрація угоди', 'Registration fee'));
  const real = { ...l, tier: f.realTier };
  if (f.oldPhotos) real.photos = photosOf(real, 7);
  const h = { id: uid('home'), ...snap(real), paid: price, bought: s.t, mode: 'empty', rentK: 1, wear: 0 };
  homes().push(h);
  if (d) d.st = 'done';
  // nobody asked about the papers: the utility debt is now yours
  const debt = f.debtK && !d?.knowDebt ? nicePrice(l.price * f.debtK) : 0;
  if (debt) { charge(debt, 'gov', T('Долг прежнего владельца за коммуналку', 'Борг попереднього власника за комуналку', 'The previous owner’s utility debt')); notify('realty', T('Нашёлся долг по коммуналке', 'Знайшовся борг за комуналку', 'An unpaid utility bill turned up'), T(`${titleOf(l)}: прежний хозяин не платил — ${fmt(debt)} пришлось погасить вам. В следующий раз спрашивайте про документы.`, `${titleOf(l)}: попередній господар не платив — ${fmt(debt)} довелося погасити вам. Наступного разу питайте про документи.`, `${titleOf(l)}: the old owner never paid — you covered ${fmt(debt)}. Ask about the papers next time.`)); }
  stat('homesBought'); addXP(40);
  emit('house');
  return { ok: true, h, debt, surprise: f.oldPhotos && !d?.knowTier ? f.realTier : null };
}
export function liveIn(id) {
  const s = G.s, h = myHome(id);
  if (!h || h.reno) return { ok: false, msg: T('Сейчас там ремонт', 'Зараз там ремонт', 'It’s under renovation') };
  if (h.mode === 'rent' && h.tenant) return { ok: false, msg: T('Там живут жильцы', 'Там живуть мешканці', 'Tenants live there') };
  const back = moveOut(true);
  for (const x of homes()) if (x.mode === 'live') x.mode = 'empty';
  h.mode = 'live';
  s.house = { v: 3, ...snap(h), type: KINDS[h.type].def, kindType: h.type, own: true, homeId: h.id, since: s.t };
  emit('house');
  return { ok: true, back };
}
export function rentOut(id, k = 1) {
  const s = G.s, h = myHome(id);
  if (!h || h.reno) return { ok: false, msg: T('Сейчас там ремонт', 'Зараз там ремонт', 'It’s under renovation') };
  if (h.mode === 'live') moveOut(true);
  h.mode = 'rent'; h.rentK = clamp(k, 0.6, 1.6);
  if (!h.tenant) h.findAt = s.t + wt(1440 * (0.4 + Math.max(0, h.rentK - 0.85) * 6) * new RNG(`tn|${h.id}|${s.t}`).float(0.6, 1.6));
  emit('house');
  return { ok: true };
}
export function stopRent(id) { const h = myHome(id); if (!h) return; if (h.tenant) notify('realty', T('Жильцы съехали', 'Мешканці зʼїхали', 'Tenants moved out'), titleOf(h)); h.tenant = null; h.mode = 'empty'; h.findAt = 0; emit('house'); }
export const RENO_COST = { shabby: 150, meh: 250, normal: 400, euro: 900 }; // per m², before the city factor
export function renoQuote(h) {
  const i = TIER_ORDER.indexOf(h.tier); if (i < 0 || i >= TIER_ORDER.length - 1) return null;
  const next = TIER_ORDER[i + 1];
  if (!KINDS[h.type].tiers.includes(next)) return null;
  return { next, cost: nicePrice(h.m2 * RENO_COST[h.tier] * cityK(h.city)), days: Math.max(2, Math.round(h.m2 / 25) + i) };
}
export function renovate(id) {
  const s = G.s, h = myHome(id), q = h && renoQuote(h);
  if (!q) return { ok: false };
  if (h.mode === 'rent' && h.tenant) return { ok: false, msg: T('Сначала попросите жильцов съехать', 'Спершу попросіть мешканців зʼїхати', 'Ask the tenants to leave first') };
  if (!spend(q.cost, 'repair', T(`Ремонт: ${titleOf(h)}`, `Ремонт: ${titleOf(h)}`, `Renovation: ${titleOf(h)}`))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  if (h.mode === 'live') moveOut(true);
  h.mode = 'empty'; h.reno = { to: q.next, until: s.t + wt(q.days * 1440) };
  stat('renovations');
  emit('house');
  return { ok: true, q };
}
export function sellHome(id) {
  const s = G.s, h = myHome(id);
  if (!h) return { ok: false };
  if (h.mode === 'live') moveOut(true);
  const v = nicePrice(homeValue(h) * 0.95); // agency 5%
  s.homes = homes().filter((x) => x !== h);
  earn(v, 'realty', T(`Продажа: ${titleOf(h)}`, `Продаж: ${titleOf(h)}`, `Sold: ${titleOf(h)}`));
  addXP(20); stat('homesSold');
  emit('house');
  return { ok: true, v, profit: v - (h.paid || 0) - (h.spent || 0) };
}
const TENANTS = ['Семья с ребёнком', 'Студенты', 'Молодая пара', 'Айтишник', 'Пенсионерка', 'Командировочный', 'Девушка с котом', 'Двое строителей'];
const TENANTS_UK = ['Родина з дитиною', 'Студенти', 'Молода пара', 'Айтівець', 'Пенсіонерка', 'Відрядженець', 'Дівчина з котом', 'Двоє будівельників'];
const TENANTS_EN = ['A family with a kid', 'Students', 'A young couple', 'An IT guy', 'A pensioner', 'A business traveller', 'A girl with a cat', 'Two builders'];
function homesTick() {
  const s = G.s;
  for (const h of homes()) {
    if (h.reno && s.t >= h.reno.until) { h.tier = h.reno.to; h.reno = null; h.wear = 0; h.photos = photosOf({ ...h, id: h.id }, s.t); notify('realty', T('Ремонт готов', 'Ремонт готовий', 'Renovation done'), `${titleOf(h)} · ${tierName(h.tier)}`); emit('house'); }
    if (h.mode !== 'rent') continue;
    if (!h.tenant && h.findAt && s.t >= h.findAt) {
      const r = new RNG(`tenant|${h.id}|${s.t}`);
      const i = r.int(0, TENANTS.length - 1);
      h.tenant = { who: [TENANTS[i], TENANTS_UK[i], TENANTS_EN[i]], perDay: marketRent(h) * h.rentK, since: s.t, until: s.t + r.int(20, 90) * 1440, nextPay: s.t + 1440, late: 0 };
      notify('realty', T('Нашлись жильцы', 'Знайшлися мешканці', 'Tenants found'), `${titleOf(h)}: ${L(h.tenant.who)} · ${fmt(h.tenant.perDay * 30)}/${T('мес', 'міс', 'mo')}`);
      emit('house');
    }
    const tn = h.tenant;
    if (!tn) continue;
    if (s.t >= tn.nextPay) {
      tn.nextPay += 1440;
      const r = new RNG(`pay|${h.id}|${s.t}`);
      if (r.chance(0.03)) { tn.late++; if (tn.late === 1) notify('realty', T('Жильцы задерживают оплату', 'Мешканці затримують оплату', 'Tenants are late'), titleOf(h)); }
      else { const due = tn.perDay * (1 + tn.late); tn.late = 0; earn(due, 'rent', T(`Аренда: ${titleOf(h)}`, `Оренда: ${titleOf(h)}`, `Rent: ${titleOf(h)}`)); h.earned = (h.earned || 0) + due; }
      if (r.chance(0.004)) { h.wear = Math.min(0.25, (h.wear || 0) + 0.06); notify('realty', T('Жильцы что-то сломали', 'Мешканці щось зламали', 'Tenants broke something'), T(`${titleOf(h)}: стоимость чуть упала, ремонт исправит`, `${titleOf(h)}: вартість трохи впала, ремонт виправить`, `${titleOf(h)}: value dipped a bit, a renovation fixes it`)); }
    }
    if (s.t >= tn.until) { h.tenant = null; h.findAt = s.t + wt(1440); notify('realty', T('Жильцы съехали', 'Мешканці зʼїхали', 'Tenants moved out'), T(`${titleOf(h)} — ищем новых`, `${titleOf(h)} — шукаємо нових`, `${titleOf(h)} — looking for new ones`)); emit('house'); }
  }
}

// ---------------------------------------------------------------- the clock (every game minute)
export function rentTick() {
  const s = G.s, h = s.house;
  if (s.homes?.length && s.t % 10 === 0) homesTick();
  if (!h || h.type === 'none' || h.own || !h.paidUntil) return;
  if (s.t < h.paidUntil) {
    if (!h.warned && h.paidUntil - s.t <= 720 && !(h.auto && canAfford(h.price))) { h.warned = true; notify('realty', T('Аренда заканчивается', 'Оренда закінчується', 'Rent runs out soon'), T(`Оплачено ещё на 12 ч. Следующий платёж ${fmt(h.price)}.`, `Оплачено ще на 12 год. Наступний платіж ${fmt(h.price)}.`, `Paid for 12 more hours. Next payment ${fmt(h.price)}.`)); }
    return;
  }
  if (h.auto && canAfford(h.price)) {
    charge(h.price, 'rent', `${homeName()} · ${L(PERIODS[h.period].per)}`);
    h.paidUntil += PERIODS[h.period].days * 1440; h.late = 0; h.warned = false;
    notify('realty', T('Аренда продлена', 'Оренду продовжено', 'Rent renewed'), `${fmt(h.price)} · ${L(PERIODS[h.period].per)}`, { noBadge: true });
    emit('house');
    return;
  }
  if (!h.late) { h.late = 1; h.graceUntil = s.t + 1440; notify('realty', T('Просрочка аренды', 'Прострочка оренди', 'Rent overdue'), T(`Хозяин ждёт ${fmt(h.price)} до завтра — иначе выселение.`, `Господар чекає ${fmt(h.price)} до завтра — інакше виселення.`, `The landlord wants ${fmt(h.price)} by tomorrow or you’re out.`)); emit('house'); return; }
  if (s.t >= h.graceUntil) {
    const lost = h.deposit || 0;
    s.house = { v: 3, type: 'none', own: false, city: s.player.city };
    notify('realty', T('Вас выселили', 'Вас виселили', 'Evicted'), lost ? T(`Залог ${fmt(lost)} пошёл в счёт долга.`, `Заставу ${fmt(lost)} зараховано в борг.`, `The ${fmt(lost)} deposit covered the debt.`) : T('Нечем было платить за жильё.', 'Нічим було платити за житло.', 'You couldn’t pay the rent.'));
    stat('evicted');
    emit('house');
  }
}

// ---------------------------------------------------------------- new games and older saves
const OLD_TIER = { cheap: 'meh', normal: 'normal', lux: 'euro' };
export function ensureHousing() {
  const s = G.s;
  homes();
  if (s.house?.v === 3) return;
  const city = s.player.city;
  // v2 (rent listings without photos): keep the deal, add photos and the new condition names
  if (s.house?.v === 2) {
    const h = s.house;
    if (h.type !== 'none' && !h.own) { h.tier = OLD_TIER[h.tier] || h.tier || 'normal'; h.kindType = h.type; if (!h.m2) h.m2 = KINDS[h.type] ? KINDS[h.type].area[0] : 20; h.photos = photosOf({ ...h, id: h.listing || h.type }); }
    if (h.own) { const home = { id: uid('home'), type: KINDS[h.type] ? h.type : 'flat', tier: 'normal', m2: KINDS[h.type]?.area[1] || 40, floor: 3, floors: 9, metro: 10, district: ['Новый район', 'Новий район', 'New district'], dk: 1, city: h.city || city, paid: h.paid || 0, bought: h.since || 0, mode: 'live', rentK: 1, wear: 0 }; home.photos = photosOf(home); homes().push(home); s.house = { v: 3, ...snap(home), type: KINDS[home.type].def, kindType: home.type, own: true, homeId: home.id, since: home.bought }; return; }
    h.v = 3; return;
  }
  const played = Math.floor(s.t / 1440);
  const left = Math.max(0, 7 - played);
  if (s.house?.own) { s.house.v = 2; return ensureHousing(); }
  const ls = listings(city, 'rent');
  if (s.house && s.house.type !== 'none') {
    // was renting by the day: the same kind of place on a weekly plan; the free week minus played days is prepaid
    const t = KINDS[s.house.type] ? s.house.type : 'room';
    const l = ls.find((x) => x.type === t) || ls.find((x) => x.type === 'room');
    const until = left > 0 ? s.t + left * 1440 : s.t + (1440 - (s.t % 1440));
    s.house = { v: 3, ...snap(l), type: KINDS[t].def, kindType: t, own: false, since: s.house.since || 0, period: 'week', perDay: l.perDay, price: priceFor(l, 'week'), deposit: 0, paidUntil: until, listing: l.id, auto: true, late: 0 };
    return;
  }
  if (left <= 0) { s.house = { v: 3, type: 'none', own: false, city }; return; }
  const room = ls.filter((x) => x.type === 'room').sort((a, b) => a.perDay - b.perDay)[0];
  s.house = { v: 3, ...snap(room), type: 'room', kindType: 'room', own: false, since: s.t, period: 'week', perDay: room.perDay, price: priceFor(room, 'week'), deposit: 0, paidUntil: s.t + left * 1440, listing: room.id, auto: true, late: 0, starter: true };
  if (played === 0) notify('realty', T('Жильё на первую неделю', 'Житло на перший тиждень', 'A home for your first week'), T(`${titleOf(room)} — оплачено на 7 дней. Дальше продлевайте или переезжайте в «Недвижимости».`, `${titleOf(room)} — оплачено на 7 днів. Далі продовжуйте або переїжджайте в «Нерухомості».`, `${titleOf(room)} — paid for 7 days. Then renew or move in Real estate.`), { noBadge: true });
}
