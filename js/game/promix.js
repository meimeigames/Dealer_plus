// Marketplace (Промікс, ВайлдМаркет, Онлайнэр…). Every product comes as a glossy card: a studio "photo", big
// claims, a discount, a rating and a seller. Official stores and big shops send what is on the card; cheap sellers
// with neural‑network pictures often send something else — another colour, a smaller version, a cheaper model,
// an opened or used unit, a scratched one or a replica. For half an hour after delivery you can return it
// or ask for a discount. Bulk lots work the same way. Also here: the free gift of the day, the box of the day
// and of the week, the container of the day and of the week.
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { uid, clamp } from '../core/util.js';
import { RNG } from '../core/rng.js';
import { nicePrice } from '../core/money.js';
import { CATS, MODEL, MODELS, DEFECTS, CAT_DEFECTS } from '../data/catalog.js';
import { countryOf } from '../data/world.js';
import { hasPhoto } from '../ui/real_photo.js';
import { makeItem, itemValue, itemTitle, varsOf, sizeUnits } from './items.js';
import { spend, earn, stat, addXP, addItem, removeItem, getItem, notify, freeSpace, upLevel } from './player.js';
import { deliveryTime, shipFee, shipKm, maxValForLevel } from './market.js';
import { BOXES } from './sources.js';
import { wt } from '../core/wait.js';
import { perk } from './perks.js';

const O = (ru, uk, en) => [ru, uk, en];
export const shopName = () => countryOf(G.s.player.city).apps.marketplace[0];
export const pmx = () => (G.s.pmx ||= { orders: [], day: -1, dayN: 0, week: -1, weekN: 0, gift: -1 });
export const DAY = 1440, WEEK = 10080;
export const dayIdx = () => Math.floor(G.s.t / DAY);
export const weekIdx = () => Math.floor(G.s.t / WEEK);
export const RET_WIN = 30; // minutes to decide after a delivery

// ---------------------------------------------------------------- sellers
export const SELLER = {
  official: { n: O('Официальный магазин', 'Офіційний магазин', 'Official store'), risk: 0.03, ai: 0, rate: [4.86, 4.97], rev: [9000, 80000], price: [0.98, 1.08], disc: [0.05, 0.2], comp: 0.95, days: [1500, 4000], w: 16 },
  top: { n: O('Топ‑продавец', 'Топ‑продавець', 'Top seller'), risk: 0.08, ai: 0.2, rate: [4.7, 4.86], rev: [1500, 15000], price: [0.88, 0.99], disc: [0.1, 0.3], comp: 0.8, days: [600, 2500], w: 24 },
  mid: { n: O('Продавец', 'Продавець', 'Seller'), risk: 0.18, ai: 0.5, rate: [4.4, 4.65], rev: [150, 2500], price: [0.78, 0.92], disc: [0.15, 0.4], comp: 0.55, days: [120, 900], w: 24 },
  import: { n: O('Продавец из Китая', 'Продавець з Китаю', 'Seller from China'), risk: 0.26, ai: 0.75, rate: [4.3, 4.7], rev: [400, 9000], price: [0.6, 0.78], disc: [0.3, 0.6], comp: 0.45, days: [200, 2000], w: 18, imp: true },
  noname: { n: O('Новый продавец', 'Новий продавець', 'New seller'), risk: 0.42, ai: 0.92, rate: [4.85, 5], rev: [3, 45], price: [0.52, 0.72], disc: [0.5, 0.78], comp: 0.25, days: [2, 30], w: 14 },
};
const SHOPS = ['ГаджетХаб', 'ТехноРай', 'BestPrice24', 'TopTrend', 'Mega_Store', 'SneakPeak', 'Гаджет‑Плюс', 'Smart Dom', 'УмныйВыбор', 'ProGadget', 'Тренд‑Маркет', 'Fashion Room', 'KidsLand', 'ParfumClub', 'DigitalZone', 'Склад №1', 'Город Гаджетов', 'Mr.Sneaker'];
const NONAME = ['Shop_2281', 'BEST SELLER', 'ТоварыДляВас', 'Super_Price!!', 'ИП Петренко', 'Original100%', 'Luxe_Store_77', 'Магазин Скидок', 'TOP1 STORE', 'gadget.mall', 'ЛучшаяЦена', 'Brand_Outlet'];
const IMPORTS = ['SHENZHEN DIRECT', 'Guangzhou Trade', 'Yiwu Market', 'HK Global Store', 'AliTrend Official', 'Dragon Electronics'];
function makeSeller(rng, it, k) {
  const S = SELLER[k];
  const name = k === 'official' ? `${MODEL[it.m]?.brand || 'Brand'} Official` : k === 'noname' ? rng.pick(NONAME) : k === 'import' ? rng.pick(IMPORTS) : rng.pick(SHOPS);
  return { k, name, rate: Math.round(rng.float(S.rate[0], S.rate[1]) * 10) / 10, rev: rng.int(S.rev[0], S.rev[1]), days: rng.int(S.days[0], S.days[1]) };
}
const pickSellerKind = (rng, skip = []) => rng.weighted(Object.keys(SELLER).filter((k) => !skip.includes(k)), (k) => SELLER[k].w);

// ---------------------------------------------------------------- claims on the card
const F = (ic, ru, uk, en) => [ic, [ru, uk, en]];
const FEATS = {
  phones: [F('📸', 'Камера 50 Мп', 'Камера 50 Мп', '50 MP camera'), F('🔋', 'Батарея на 2 дня', 'Батарея на 2 дні', '2‑day battery'), F('⚡', 'Быстрая зарядка', 'Швидка зарядка', 'Fast charging'), F('🛡', 'Защита IP68', 'Захист IP68', 'IP68'), F('✨', 'Экран 120 Гц', 'Екран 120 Гц', '120 Hz screen'), F('🧠', 'ИИ‑функции', 'ШІ‑функції', 'AI features')],
  electronics: [F('⚡', 'Мощный процессор', 'Потужний процесор', 'Powerful chip'), F('🔋', 'До 18 ч работы', 'До 18 год роботи', 'Up to 18 h'), F('🖥', 'Яркий экран', 'Яскравий екран', 'Bright screen'), F('🪶', 'Лёгкий корпус', 'Легкий корпус', 'Light body'), F('🔊', 'Объёмный звук', 'Обʼємний звук', 'Rich sound')],
  consoles: [F('🎮', '4K 120 FPS', '4K 120 FPS', '4K 120 FPS'), F('💾', 'Быстрый SSD', 'Швидкий SSD', 'Fast SSD'), F('🕹', 'Геймпад в комплекте', 'Геймпад у комплекті', 'Controller included'), F('🤫', 'Тихое охлаждение', 'Тихе охолодження', 'Quiet cooling')],
  accessories: [F('🎧', 'Шумоподавление', 'Шумозаглушення', 'Noise cancelling'), F('🔋', '30 ч музыки', '30 год музики', '30 h playback'), F('💧', 'Влагозащита', 'Вологозахист', 'Water resistant'), F('📶', 'Bluetooth 5.3', 'Bluetooth 5.3', 'Bluetooth 5.3')],
  sneakers: [F('☁️', 'Мягкая амортизация', 'Мʼяка амортизація', 'Soft cushioning'), F('🧵', 'Натуральная кожа', 'Натуральна шкіра', 'Genuine leather'), F('🌬', 'Дышащий верх', 'Дихаючий верх', 'Breathable upper'), F('👟', 'Лёгкая подошва', 'Легка підошва', 'Light sole')],
  clothing: [F('🧶', '100 % хлопок', '100 % бавовна', '100% cotton'), F('🌡', 'Тёплая и лёгкая', 'Тепла й легка', 'Warm and light'), F('💧', 'Не промокает', 'Не промокає', 'Waterproof'), F('✂️', 'Оверсайз‑крой', 'Оверсайз‑крій', 'Oversized fit')],
  perfume: [F('🌸', 'Стойкость 12 ч', 'Стійкість 12 год', 'Lasts 12 h'), F('✨', 'Оригинальный аромат', 'Оригінальний аромат', 'Original scent'), F('🎁', 'Подарочная упаковка', 'Подарункове пакування', 'Gift box')],
  toys: [F('🧸', 'Безопасные материалы', 'Безпечні матеріали', 'Safe materials'), F('🎁', 'В подарочной коробке', 'У подарунковій коробці', 'Gift boxed'), F('⭐', 'Коллекционная серия', 'Колекційна серія', 'Collector series')],
  default: [F('✓', 'Оригинал', 'Оригінал', 'Original'), F('🚚', 'Быстрая доставка', 'Швидка доставка', 'Fast delivery'), F('⭐', 'Хит продаж', 'Хіт продажів', 'Bestseller')],
};
const pickFeats = (rng, it) => rng.sample(FEATS[it.cat] || FEATS.default, 3);

// ---------------------------------------------------------------- reviews
const RNAMES = ['Анна К.', 'Дмитрий', 'Олег П.', 'Катя', 'Сергей В.', 'Ирина', 'Max', 'Юля Т.', 'Артём', 'Наталья', 'Влад', 'Оксана', 'Тарас', 'Lena'];
const GOOD = [O('Всё как на фото, оригинал 👍', 'Усе як на фото, оригінал 👍', 'Exactly like the photo, genuine 👍'), O('Пришло быстро, запечатано', 'Прийшло швидко, запечатано', 'Fast, sealed'), O('Отличный продавец, рекомендую', 'Чудовий продавець, рекомендую', 'Great seller, recommend'), O('Цена супер, всё работает', 'Ціна супер, усе працює', 'Great price, works fine'), O('Брала в подарок — довольна', 'Брала в подарунок — задоволена', 'Bought as a gift — happy')];
const BAD = [O('Пришло не как на картинке, цвет другой 😡', 'Прийшло не як на картинці, колір інший 😡', 'Not like the picture, wrong colour 😡'), O('Версия не та, что заказывал', 'Версія не та, що замовляв', 'Wrong version'), O('Коробка вскрыта, следы использования', 'Коробку розкрито, сліди використання', 'Box opened, signs of use'), O('Похоже на копию, вес не тот', 'Схоже на копію, вага не та', 'Feels like a copy, wrong weight'), O('Фото явно нарисовано нейросетью', 'Фото явно намальовано нейромережею', 'The photo is clearly AI‑made'), O('Царапина на корпусе прямо из коробки', 'Подряпина на корпусі просто з коробки', 'Scratched right out of the box'), O('Прислали другую модель, дешевле', 'Надіслали іншу модель, дешевшу', 'Sent a cheaper model')];
const BOT = O('Супер!!! Всё пришло 👍👍👍', 'Супер!!! Усе прийшло 👍👍👍', 'Super!!! All arrived 👍👍👍');
function makeRevs(rng, k) {
  const S = SELLER[k];
  // bot reviews: the same text from the same day — a tell of a fresh shop
  if (k === 'noname' && rng.chance(0.55)) return [0, 1, 2].map(() => ({ n: rng.pick(RNAMES), st: 5, tx: BOT, d: 1 }));
  return [0, 1, 2].map(() => { const bad = rng.chance(S.risk * 1.5); return { n: rng.pick(RNAMES), st: bad ? rng.int(1, 2) : rng.chance(0.8) ? 5 : 4, tx: bad ? rng.pick(BAD) : rng.pick(GOOD), d: rng.int(1, 60) }; });
}

// ---------------------------------------------------------------- what really comes
export const FATE = {
  color: { n: O('Другой цвет', 'Інший колір', 'Wrong colour'), d: O('Цвет не как на картинке, и коробка уже вскрывалась — чей‑то возврат.', 'Колір не як на картинці, і коробку вже розкривали — чийсь повернення.', 'Not the colour on the picture, and the box was opened before — someone’s return.') },
  var: { n: O('Другая версия', 'Інша версія', 'Wrong version'), d: O('Прислали младшую версию — на картинке была другая.', 'Надіслали молодшу версію — на картинці була інша.', 'They sent the base version, not the one on the picture.') },
  model: { n: O('Другая модель', 'Інша модель', 'Different model'), d: O('В коробке модель попроще. «Это аналог, качество то же самое».', 'У коробці модель простіша. «Це аналог, якість та сама».', 'A cheaper model inside. “It’s an equivalent, same quality.”') },
  used: { n: O('Б/у вместо нового', 'Вживане замість нового', 'Used, not new'), d: O('Без плёнок и пломб, следы использования — не «новое», как обещали.', 'Без плівок і пломб, сліди використання — не «нове», як обіцяли.', 'No films or seals, signs of use — not “new” as promised.') },
  defect: { n: O('С дефектом', 'З дефектом', 'Defective'), d: O('На вещи дефект, которого не было на картинке.', 'На речі дефект, якого не було на картинці.', 'It has a defect that wasn’t on the picture.') },
  fake: { n: O('Реплика', 'Репліка', 'Replica'), d: O('Это копия, а не оригинал.', 'Це копія, а не оригінал.', 'It’s a copy, not the real thing.') },
};
function rollFate(rng, it, k) {
  if (!rng.chance(SELLER[k].risk)) return 'ok';
  const m = MODEL[it.m] || {};
  const opts = [['model', 2], ['used', 3], ['defect', 3]];
  if ((m.colors || []).length > 1 && !hasPhoto(m.id)) opts.push(['color', 2]);
  if (varsOf(m).length > 1 && (it.v || 0) > 0) opts.push(['var', 3]);
  if (CATS[it.cat]?.fake) opts.push(['fake', k === 'noname' ? 5 : k === 'import' ? 3 : 1]);
  return rng.weighted(opts, (o) => o[1])[0];
}
// change the item into what really arrived
function applyFate(it, fate) {
  const r = new RNG(`fate|${it.id}`);
  const m = MODEL[it.m] || {};
  if (fate === 'color') { const other = (m.colors || []).filter((c) => c !== it.color); if (other.length) it.color = r.pick(other); it.sealed = false; it.cond = r.int(90, 97); }
  else if (fate === 'var') it.v = 0;
  else if (fate === 'model') {
    const v0 = itemValue(it, G.s.player.city, 'true');
    const pool = MODELS.filter((x) => x.cat === it.cat && x.id !== it.m && x.price < (m.price || 1) * 0.8 && x.price > (m.price || 1) * 0.25);
    const same = pool.filter((x) => x.brand === m.brand);
    const nm = r.pick(same.length ? same : pool.length ? pool : [m]);
    if (nm !== m) { it.m = nm.id; it.v = 0; it.color = (nm.colors || [it.color])[0]; it.rar = nm.rare || 0; if (nm.years) it.year = nm.years[1]; }
    if (itemValue(it, G.s.player.city, 'true') >= v0) { it.sealed = false; it.cond = r.int(60, 80); }
  } else if (fate === 'used') { it.sealed = false; it.cond = r.int(58, 84); it.docs = false; if (r.chance(0.5)) it.box = false; }
  else if (fate === 'defect') {
    const pool = (CAT_DEFECTS[it.cat] || []).filter((c) => DEFECTS[c] && DEFECTS[c].vis !== 'hidden' && DEFECTS[c].sev <= 0.22);
    if (pool.length) { const c = r.pick(pool); it.defects.push({ c, x: r.float(0.3, 0.7), y: r.float(0.3, 0.7), view: DEFECTS[c].view || 'any', known: true }); }
    it.sealed = false; it.cond = clamp(it.cond - r.int(10, 25), 30, 100);
  } else if (fate === 'fake') { it.fake = 2; it.fakeKnown = false; it.authOk = false; }
}

// ---------------------------------------------------------------- "New" feed
const STORE_CATS = ['phones', 'electronics', 'consoles', 'accessories', 'sneakers', 'clothing', 'perfume', 'toys'];
export function storeFeed() {
  const s = G.s, city = s.player.city, cur = countryOf(city).cur;
  let st = s.pmxStore;
  if (!st || st.refreshAt <= s.t || st.city !== city) {
    const rng = new RNG(`${s.id}:pstore:${s.t}`);
    const items = [];
    const maxVal = Math.max(2500, maxValForLevel() / 3);
    for (let i = 0; i < 40 && items.length < 12; i++) {
      const it = makeItem(rng, { city, quality: 'new', cats: STORE_CATS, maxVal, fakeMult: 0, lockRate: 0 });
      if (it.year && it.year < 2023) continue;
      it.sealed = true; it.cond = 100; it.defects = [];
      const k = pickSellerKind(rng);
      const S = SELLER[k];
      const v = itemValue(it, city, 'true');
      const price = nicePrice(v * rng.float(S.price[0], S.price[1]), cur);
      const disc = rng.float(S.disc[0], S.disc[1]);
      items.push({ id: uid('st'), item: it, seller: makeSeller(rng, it, k), price, old: nicePrice(price / (1 - disc), cur), ai: rng.chance(S.ai), hit: rng.chance(0.22), feats: pickFeats(rng, it), revs: makeRevs(rng, k), fate: rollFate(rng, it, k), sold: false, imp: !!S.imp });
    }
    st = s.pmxStore = { refreshAt: s.t + wt(600), city, items };
  }
  return st;
}
export const storeCosts = (x) => {
  const comm = Math.round(x.price * 0.03 * 100) / 100;
  const ship = shipFee(x.imp ? 1500 : shipKm(G.s.player.city, x.id));
  const duty = x.imp ? Math.round(x.price * 0.15 * 100) / 100 : 0;
  const disc = Math.round(x.price * perk('pmx') * 100) / 100; // marketplace warehouse staff discount
  return { comm, ship, duty, disc, total: x.price - disc + comm + ship + duty };
};
export const storeEta = (x) => deliveryTime(x.imp ? 'szx' : G.s.player.city, G.s.player.city) * (x.imp ? 2 : 1);
const snap = (it) => ({ ...JSON.parse(JSON.stringify(it)), id: it.id + '_pic' });
export function buyStore(id) {
  const s = G.s, x = storeFeed().items.find((y) => y.id === id);
  if (!x || x.sold) return { ok: false };
  const c = storeCosts(x);
  if (!spend(c.total, 'buy', itemTitle(x.item))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  x.sold = true; x.item.paid = c.total;
  const o = { id: uid('po'), kind: 'item', itemId: x.item.id, pic: snap(x.item), title: itemTitle(x.item), price: x.price, paid: c.total, ship: c.ship, seller: x.seller, fate: x.fate, st: 'way', start: s.t, eta: s.t + storeEta(x), ai: x.ai };
  pmx().orders.unshift(o); trimOrders();
  s.deliveries.push({ id: uid('d'), kind: 'in', item: x.item, from: x.imp ? 'szx' : s.player.city, to: s.player.city, start: s.t, eta: o.eta, price: c.total, who: shopName(), pmx: o.id });
  stat('bought'); addXP(5); emit('pmx');
  return { ok: true, order: o };
}
function trimOrders() { const p = pmx(); const keep = p.orders.filter((o) => o.st === 'way' || o.st === 'bad' || o.st === 'hold'); const done = p.orders.filter((o) => !keep.includes(o)).slice(0, 20); p.orders = [...keep, ...done].sort((a, b) => b.start - a.start); }
export const orderById = (id) => pmx().orders.find((o) => o.id === id);

// called by the delivery loop when a marketplace parcel arrives (before it goes into storage)
export function pmxArrive(d, it) {
  const s = G.s, o = orderById(d.pmx);
  if (!o) return;
  o.arr = s.t; o.until = s.t + RET_WIN;
  if (o.fate && o.fate !== 'ok') applyFate(it, o.fate);
  // a replica looks fine — you only get a hunch
  if (o.fate && o.fate !== 'ok' && o.fate !== 'fake') {
    o.st = 'bad';
    notify('shop', T('Пришло не как на картинке', 'Прийшло не як на картинці', 'Not like the picture'), `${o.title}: ${L(FATE[o.fate].n).toLowerCase()}. ${T('Можно вернуть или попросить скидку — 30 минут', 'Можна повернути або попросити знижку — 30 хвилин', 'Return it or ask for a discount — 30 minutes')}`, { go: ['shop', 'orders'] });
  } else {
    o.st = 'ok';
    notify('shop', T('Заказ доставлен', 'Замовлення доставлено', 'Order delivered'), o.fate === 'fake' ? T(`${o.title}: коробка какая‑то лёгкая… Стоит проверить в Легит‑чеке, пока можно вернуть.`, `${o.title}: коробка якась легка… Варто перевірити в Легіт‑чеку, поки можна повернути.`, `${o.title}: the box feels light… Worth a legit check while you can still return it.`) : o.title, { go: ['shop', 'orders'] });
  }
  emit('pmx');
}
// can still act on this order
export const canReturn = (o) => (o.st === 'ok' || o.st === 'bad') && G.s.t < (o.until || 0) && (o.kind === 'lot' || !!getItem(o.itemId));
// a replica you proved yourself counts as "not as described"
export const isBad = (o) => o.st === 'bad' || (o.fate === 'fake' && !!getItem(o.itemId)?.fakeKnown);
export function returnOrder(id) {
  const o = orderById(id);
  if (!o || !canReturn(o)) return { ok: false, msg: T('Срок возврата прошёл', 'Строк повернення минув', 'The return window is over') };
  // not as described → the seller pays the delivery too; otherwise you lose the delivery and fees
  const back = isBad(o) ? o.paid : o.price;
  if (o.kind === 'lot') {
    const items = (o.ids || []).map(getItem).filter(Boolean);
    if (items.length < (o.ids || []).length) return { ok: false, msg: T('Часть партии уже продана — вернуть нельзя', 'Частину партії вже продано — повернути не можна', 'Part of the lot is sold — no return') };
    for (const it of items) removeItem(it.id);
  } else removeItem(o.itemId);
  earn(back, 'refund', T(`Возврат: ${o.title}`, `Повернення: ${o.title}`, `Return: ${o.title}`));
  o.st = 'ret'; o.back = back;
  emit('pmx'); emit('inv');
  return { ok: true, back };
}
export function askDiscount(id) {
  const o = orderById(id);
  if (!o || !canReturn(o) || !isBad(o) || o.asked) return { ok: false };
  o.asked = true;
  const S = SELLER[o.seller?.k] || SELLER.mid;
  const r = new RNG(`disc|${o.id}`);
  if (!r.chance(S.comp)) { emit('pmx'); return { ok: true, refused: true }; }
  const share = o.kind === 'lot' ? clamp((o.badN || 0) / Math.max(1, o.n || 1), 0.1, 0.6) * r.float(0.5, 0.8) : r.float(0.2, 0.4);
  const amt = Math.round(o.price * share * 100) / 100;
  earn(amt, 'refund', T(`Компенсация: ${o.title}`, `Компенсація: ${o.title}`, `Compensation: ${o.title}`));
  o.st = 'kept'; o.comp = amt;
  emit('pmx');
  return { ok: true, amt };
}
export const orderBadge = () => pmx().orders.filter((o) => o.st === 'bad' && canReturn(o)).length;

// ---------------------------------------------------------------- bulk lots ("Опт"): the same cards, delivered
const LOT_NAMES = {
  phones: O('Партия смартфонов', 'Партія смартфонів', 'Smartphone lot'), electronics: O('Партия техники', 'Партія техніки', 'Electronics lot'),
  consoles: O('Партия приставок', 'Партія приставок', 'Console lot'), sneakers: O('Партия кроссовок', 'Партія кросівок', 'Sneaker lot'),
  clothing: O('Сток одежды', 'Сток одягу', 'Clothing stock'), accessories: O('Коробка аксессуаров', 'Коробка аксесуарів', 'Accessory box'),
  perfume: O('Партия парфюма', 'Партія парфумів', 'Perfume lot'), toys: O('Партия игрушек', 'Партія іграшок', 'Toy lot'),
};
const LOT_CLAIMS = [F('✓', 'Всё рабочее', 'Усе робоче', 'All working'), F('📦', 'Как на фото', 'Як на фото', 'As pictured'), F('🔥', 'Ликвидация склада', 'Ліквідація складу', 'Warehouse clearance'), F('💯', 'Оригинал', 'Оригінал', 'Genuine'), F('🚚', 'Отправка сегодня', 'Відправка сьогодні', 'Ships today')];
export function lotFeed() {
  const s = G.s, city = s.player.city, cur = countryOf(city).cur;
  let st = s.pmxLots;
  if (!st || st.refreshAt <= s.t || st.city !== city) {
    const rng = new RNG(`${s.id}:plots:${s.t}`);
    const deals = [];
    const n = 4 + Math.floor(upLevel('network') / 2);
    const maxVal = Math.max(200, maxValForLevel() / 4);
    for (let i = 0; i < n; i++) {
      const cat = rng.pick(['phones', 'phones', 'electronics', 'consoles', 'sneakers', 'clothing', 'accessories', 'perfume', 'toys']);
      const k = pickSellerKind(rng, ['official']);
      const S = SELLER[k];
      const cnt = rng.int(5, 15);
      const items = [];
      // honest shops sell what they show; the riskier the seller, the more junk, locks and copies hide in the lot
      for (let j = 0; j < cnt; j++) {
        const junk = rng.chance(S.risk * 1.3);
        items.push(makeItem(rng, { city, cat, quality: junk ? 'junk' : rng.chance(0.55) ? 'good' : 'any', maxVal, lockRate: S.risk * 0.4, fakeMult: S.risk * 6 }));
      }
      const total = items.reduce((a, it) => a + itemValue(it, city, 'true'), 0);
      const show = items.reduce((b, it) => (itemValue(it, city, 'true') > itemValue(b, city, 'true') ? it : b), items[0]);
      const price = nicePrice(total * rng.float(0.5, 0.78) * (1 + (0.2 - S.risk) * 0.6), cur);
      const disc = rng.float(S.disc[0], S.disc[1]);
      deals.push({ id: uid('pl'), cat, name: LOT_NAMES[cat] || LOT_NAMES.phones, items, show: show.id, price, old: nicePrice(price / (1 - disc), cur), seller: makeSeller(rng, show, k), ai: rng.chance(Math.max(0.3, S.ai)), claims: rng.sample(LOT_CLAIMS, 3), revs: makeRevs(rng, k), sold: false });
    }
    st = s.pmxLots = { refreshAt: s.t + wt(900), city, deals };
  }
  return st;
}
export const lotUnits = (d) => d.items.reduce((a, it) => a + sizeUnits(it), 0);
export const lotEta = () => deliveryTime(G.s.player.city, G.s.player.city) + 2;
export function buyLot(id) {
  const s = G.s, d = lotFeed().deals.find((x) => x.id === id);
  if (!d || d.sold) return { ok: false };
  if (!spend(d.price, 'buy', L(d.name))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  d.sold = true;
  const show = d.items.find((it) => it.id === d.show) || d.items[0];
  const o = { id: uid('po'), kind: 'lot', title: `${L(d.name)} · ${d.items.length} ${T('шт', 'шт', 'pcs')}`, pic: snap(show), price: d.price, paid: d.price, seller: d.seller, st: 'way', start: s.t, eta: s.t + lotEta(), items: d.items, n: d.items.length, ai: d.ai };
  pmx().orders.unshift(o); trimOrders();
  stat('wholesale'); addXP(15); emit('pmx');
  return { ok: true, order: o };
}
// what a buyer would call "not like the photo": broken, locked or worn out
const lotBad = (it) => it.cond < 50 || !!it.lock || it.defects.some((x) => DEFECTS[x.c]?.vis === 'visible' && DEFECTS[x.c].sev >= 0.2);
export function pmxTick() {
  const s = G.s, p = s.pmx;
  if (!p?.orders?.length) return;
  for (const o of p.orders) {
    // a parcel the courier lost: the delivery loop refunds it after the investigation
    if (o.kind === 'item' && o.st === 'way' && s.t > o.eta + 1 && !s.deliveries.some((d) => d.pmx === o.id)) { o.st = 'lost'; emit('pmx'); continue; }
    if (o.kind !== 'lot' || (o.st !== 'way' && o.st !== 'hold') || s.t < o.eta) continue;
    const units = o.items.reduce((a, it) => a + sizeUnits(it), 0);
    if (freeSpace() < units) {
      if (o.st !== 'hold') { o.st = 'hold'; notify('shop', T('Партия ждёт на пункте выдачи', 'Партія чекає на пункті видачі', 'Lot waiting at the pickup point'), T(`${o.title}: на складе нужно ${units} мест — освободите место.`, `${o.title}: на складі потрібно ${units} місць — звільніть місце.`, `${o.title}: needs ${units} storage units — free some space.`), { go: ['inventory'] }); emit('pmx'); }
      continue;
    }
    const per = o.price / o.items.length;
    for (const it of o.items) addItem(it, per, 'wholesale');
    stat('bought', o.items.length);
    o.ids = o.items.map((it) => it.id);
    o.badN = o.items.filter(lotBad).length;
    o.items = undefined;
    o.arr = s.t; o.until = s.t + RET_WIN;
    o.st = o.badN / o.n >= 0.25 ? 'bad' : 'ok';
    notify('shop', o.st === 'bad' ? T('Партия не как на фото', 'Партія не як на фото', 'Lot not as pictured') : T('Партия на складе', 'Партія на складі', 'Lot in storage'), T(`${o.title}: ${o.n - o.badN} как на фото, ${o.badN} — брак или не то.`, `${o.title}: ${o.n - o.badN} як на фото, ${o.badN} — брак або не те.`, `${o.title}: ${o.n - o.badN} as pictured, ${o.badN} faulty or wrong.`), { go: ['shop', 'orders'] });
    emit('pmx'); emit('inv');
  }
}

// ---------------------------------------------------------------- gift, box and container of the day / week
const WEEK_THEMES = [
  { id: 'tech', n: O('Бокс недели: Техно', 'Бокс тижня: Техно', 'Box of the week: Tech'), cats: ['phones', 'electronics', 'consoles'], price: 220, color: '#4da3ff', ic: '📱' },
  { id: 'kicks', n: O('Бокс недели: Сникеры', 'Бокс тижня: Снікери', 'Box of the week: Sneakers'), cats: ['sneakers', 'clothing'], price: 180, color: '#ff8a3d', ic: '👟' },
  { id: 'lux', n: O('Бокс недели: Люкс', 'Бокс тижня: Люкс', 'Box of the week: Luxury'), cats: ['watches', 'bags', 'jewelry'], price: 1500, color: '#c9a227', ic: '⌚' },
  { id: 'coll', n: O('Бокс недели: Коллекционер', 'Бокс тижня: Колекціонер', 'Box of the week: Collector'), cats: ['cards', 'comics', 'collectibles', 'toys'], price: 260, color: '#ffcc33', ic: '🃏' },
  { id: 'gamer', n: O('Бокс недели: Геймер', 'Бокс тижня: Геймер', 'Box of the week: Gamer'), cats: ['consoles', 'pcparts', 'accessories'], price: 240, color: '#7b61ff', ic: '🎮' },
  { id: 'scent', n: O('Бокс недели: Ароматы', 'Бокс тижня: Аромати', 'Box of the week: Scents'), cats: ['perfume', 'accessories'], price: 120, color: '#ff6ea8', ic: '🌸' },
];
export const DAY_LIMIT = 3, WEEK_LIMIT = 2;
function counters() { const p = pmx(), d = dayIdx(), w = weekIdx(); if (p.day !== d) { p.day = d; p.dayN = 0; } if (p.week !== w) { p.week = w; p.weekN = 0; } return p; }
export function giftBox() {
  const p = pmx();
  return { id: 'gift', n: O('Подарок дня', 'Подарунок дня', 'Gift of the day'), price: 0, base: 10, ev: 1, cats: null, color: '#3ecf8e', taken: p.gift === dayIdx(), until: (dayIdx() + 1) * DAY };
}
export function dayBox() {
  const d = dayIdx(), r = new RNG(`pbd|${G.s.id}|${d}`);
  const pool = BOXES.filter((b) => b.lvl <= Math.max(1, G.s.level));
  const b = r.pick(pool);
  return { ...b, id: 'day', def: b.id, n: b.n, base: b.price, price: Math.round(b.price * 0.85 * 100) / 100, ev: b.ev * 1.1, left: DAY_LIMIT - counters().dayN, until: (d + 1) * DAY };
}
export function weekBox() {
  const w = weekIdx(), th = WEEK_THEMES[new RNG(`pbw|${G.s.id}|${w}`).int(0, WEEK_THEMES.length - 1)];
  return { ...th, id: 'week', def: th.id, base: th.price, ev: 1.1, minTier: 1, left: WEEK_LIMIT - counters().weekN, until: (w + 1) * WEEK };
}
export const specialBox = (id) => (id === 'gift' ? giftBox() : id === 'day' ? dayBox() : id === 'week' ? weekBox() : BOXES.find((b) => b.id === id));
// pays (or claims the gift); the roulette is spun by the app
export function paySpecial(box) {
  const p = counters();
  if (box.id === 'gift') { if (box.taken) return false; p.gift = dayIdx(); emit('pmx'); return true; }
  if (box.left <= 0) return false;
  if (!spend(box.price, 'box', L(box.n))) return false;
  if (box.id === 'day') p.dayN++; else if (box.id === 'week') p.weekN++;
  emit('pmx');
  return true;
}
export const shopBadge = () => orderBadge() + (giftBox().taken ? 0 : 1);
