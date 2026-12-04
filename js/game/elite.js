// Elite auctions (Auction house → «💎 Элитные торги»): things for the very rich that never show up in shops or on
// Oliks — superyachts, jets, masterpieces, record diamonds, football clubs, oil fields, a stake in a tech giant, the
// mining rights to an asteroid ($5 million … $1 trillion). Three lots run at a time; bots bid; the winner pays and
// owns the asset (it counts in net worth, it doesn't take storage). An asset can go back on the elite block: after a
// while it sells for 85–110 % of its worth minus the house's 5 %.
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { RNG } from '../core/rng.js';
import { uid, clamp } from '../core/util.js';
import { fmt } from '../core/money.js';
import { spend, earn, notify, stat, addXP } from './player.js';

const A = (id, ic, n, usd, kind) => ({ id, ic, n, usd, kind });
export const ELITE = [
  A('meteor', '☄️', ['Марсианский метеорит, 25 кг', 'Марсіанський метеорит, 25 кг', 'Martian meteorite, 25 kg'], 5.3e6, 'rare'),
  A('stamp', '📮', ['Марка «Британская Гвиана, 1 цент»', 'Марка «Британська Гвіана, 1 цент»', 'British Guiana 1c stamp'], 9.5e6, 'rare'),
  A('necklace', '💎', ['Ожерелье «Сердце океана»', 'Намисто «Серце океану»', '“Heart of the Ocean” necklace'], 15e6, 'jewel'),
  A('heli', '🚁', ['Вертолёт Airbas H160 VIP', 'Гелікоптер Airbas H160 VIP', 'Airbas H160 VIP helicopter'], 18e6, 'air'),
  A('noire', '🏎', ['Bugatte «Чёрная карета» — единственная', 'Bugatte «Чорна карета» — єдина', 'Bugatte “Black Carriage” — one of one'], 18.7e6, 'car'),
  A('coin', '🪙', ['Золотой «Двойной орёл» 1933', 'Золотий «Подвійний орел» 1933', '1933 gold Double Eagle'], 18.9e6, 'rare'),
  A('sail', '⛵', ['Парусная яхта «Белая чайка», 60 м', 'Вітрильна яхта «Біла чайка», 60 м', 'Sailing yacht “White Gull”, 60 m'], 25e6, 'sea'),
  A('trex', '🦖', ['Скелет тираннозавра «Стэн»', 'Скелет тиранозавра «Стен»', '“Stan” the T. rex skeleton'], 31.8e6, 'rare'),
  A('egg', '🥚', ['Императорское яйцо Фаберже', 'Імператорське яйце Фаберже', 'Imperial Fabergé egg'], 33e6, 'jewel'),
  A('winery', '🍷', ['Винодельня в Бордо', 'Виноробня в Бордо', 'A Bordeaux winery'], 40e6, 'estate'),
  A('gto', '🏁', ['Ferarri 250 GTO 1962', 'Ferarri 250 GTO 1962', '1962 Ferarri 250 GTO'], 51e6, 'car'),
  A('loire', '🏰', ['Замок на Луаре', 'Замок на Луарі', 'A château on the Loire'], 60e6, 'estate'),
  A('pinkstar', '💖', ['Розовый бриллиант «Звезда», 59 карат', 'Рожевий діамант «Зірка», 59 карат', '“Star” pink diamond, 59 ct'], 71e6, 'jewel'),
  A('monet', '🖼', ['Мане «Кувшинки», 1917', 'Мане «Латаття», 1917', 'Manet “Water Lilies”, 1917'], 75e6, 'art'),
  A('g700', '🛩', ['Бизнес‑джет Gulfstrim G700', 'Бізнес‑джет Gulfstrim G700', 'Gulfstrim G700 business jet'], 78e6, 'air'),
  A('eclipse', '🛥', ['Суперяхта «Эклипс II», 120 м', 'Суперяхта «Екліпс II», 120 м', 'Superyacht “Eclipse II”, 120 m'], 85e6, 'sea'),
  A('atoll', '🏝', ['Атолл в Тихом океане', 'Атол у Тихому океані', 'A Pacific atoll'], 95e6, 'estate'),
  A('picasso', '🎨', ['Пикассе «Женщина в синем»', 'Пікассе «Жінка в синьому»', 'Picasse “Woman in Blue”'], 110e6, 'art'),
  A('vip787', '✈️', ['Боинг 787 VIP «Небесный дворец»', 'Боїнг 787 VIP «Небесний палац»', 'Boing 787 VIP “Sky Palace”'], 400e6, 'air'),
  A('salvator', '🖼', ['Леонарди «Спаситель мира»', 'Леонарді «Спаситель світу»', 'Leonardi “Salvator Mundi”'], 450e6, 'art'),
  A('spaceship', '🚀', ['Корабль для космического туризма', 'Корабель для космічного туризму', 'A space tourism ship'], 450e6, 'air'),
  A('azzurro', '🛳', ['Мегаяхта «Аццурро», 180 м', 'Мегаяхта «Аццурро», 180 м', 'Megayacht “Azzurro”, 180 m'], 600e6, 'sea'),
  A('tower', '🏙', ['Небоскрёб в Дубае', 'Хмарочос у Дубаї', 'A Dubai skyscraper'], 900e6, 'estate'),
  A('liner', '🚢', ['Круизный лайнер на 4000 мест', 'Круїзний лайнер на 4000 місць', 'A 4,000‑berth cruise liner'], 1.1e9, 'sea'),
  A('hotels', '🏨', ['Сеть отелей на побережье', 'Мережа готелів на узбережжі', 'A coastal hotel chain'], 1.2e9, 'biz'),
  A('stadium', '🏟', ['Стадион на 60 000 мест', 'Стадіон на 60 000 місць', 'A 60,000‑seat stadium'], 1.5e9, 'biz'),
  A('club', '⚽', ['Футбольный клуб высшей лиги', 'Футбольний клуб вищої ліги', 'A top‑flight football club'], 2.5e9, 'biz'),
  A('bank', '🏦', ['Частный банк', 'Приватний банк', 'A private bank'], 3e9, 'biz'),
  A('port', '⚓', ['Морской порт', 'Морський порт', 'A seaport'], 6e9, 'biz'),
  A('oil', '🛢', ['Нефтяное месторождение', 'Нафтове родовище', 'An oil field'], 12e9, 'biz'),
  A('sats', '🛰', ['Спутниковая интернет‑сеть', 'Супутникова інтернет‑мережа', 'A satellite internet network'], 25e9, 'biz'),
  A('chips', '💽', ['Завод микрочипов', 'Завод мікрочипів', 'A microchip foundry'], 40e9, 'biz'),
  A('techgiant', '🧠', ['Контрольный пакет технокорпорации', 'Контрольний пакет технокорпорації', 'A controlling stake in a tech giant'], 180e9, 'biz'),
  A('psyche', '🪐', ['Права на добычу на астероиде «Психея»', 'Права на видобуток на астероїді «Психея»', 'Mining rights to the asteroid Psyche'], 1e12, 'space'),
];
export const eliteById = (id) => ELITE.find((x) => x.id === id);
const st = () => { const s = G.s; s.elite ||= { lots: [], owned: [], sales: [], round: -1 }; return s.elite; };
export const ownedAssets = () => st().owned;
export const assetsWorth = () => st().owned.reduce((a, o) => a + (o.value || eliteById(o.id)?.usd || 0), 0);

// three lots at a time, a new batch every ~20 minutes
export function eliteLots() {
  const s = G.s, E = st(), round = Math.floor(s.t / 20);
  if (E.round !== round || !E.lots.length) {
    E.round = round;
    const keep = E.lots.filter((l) => !l.done && l.mine);
    const r = new RNG(`elite|${s.id}|${round}`);
    const taken = new Set([...E.owned.map((o) => o.id), ...keep.map((l) => l.id)]);
    const pool = ELITE.filter((x) => !taken.has(x.id));
    const fresh = r.sample(pool, Math.max(0, 3 - keep.length)).map((x) => {
      const start = Math.round(x.usd * r.float(0.55, 0.75));
      return { lot: uid('el'), id: x.id, start, bid: start, bidder: null, mine: false, end: s.t + r.int(12, 20), done: false, max: x.usd * r.float(0.85, 1.12) };
    });
    E.lots = [...keep, ...fresh];
  }
  return E.lots;
}
export const minBid = (l) => Math.round(l.bid * 1.05);
export function eliteBid(lotId) {
  const s = G.s, l = eliteLots().find((x) => x.lot === lotId);
  if (!l || l.done) return { ok: false };
  const need = minBid(l);
  if (s.money < need) return { ok: false, msg: T(`Нужно подтвердить средства: ${fmt(need)} на счёте`, `Треба підтвердити кошти: ${fmt(need)} на рахунку`, `Proof of funds needed: ${fmt(need)} on the account`) };
  l.bid = need; l.bidder = 'me'; l.mine = true;
  if (l.end - s.t < 2) l.end = s.t + 2;
  emit('market');
  return { ok: true };
}
// every game minute: bots answer, lots close, assets on sale find a buyer
export function eliteTick() {
  const s = G.s, E = s.elite; if (!E) return;
  for (const l of E.lots) {
    if (l.done) continue;
    if (s.t >= l.end) {
      l.done = true;
      if (l.bidder === 'me') {
        const x = eliteById(l.id);
        if (spend(l.bid, 'auction', L(x.n))) { E.owned.push({ id: l.id, paid: l.bid, value: x.usd, at: s.t }); stat('eliteBought'); addXP(200); notify('auction', T('💎 Вы выиграли элитные торги!', '💎 Ви виграли елітні торги!', '💎 You won the elite auction!'), `${x.ic} ${L(x.n)} — ${fmt(l.bid)}`); }
        else notify('auction', T('Элитный лот аннулирован', 'Елітний лот анульовано', 'Elite lot cancelled'), T('Не хватило денег на оплату', 'Не вистачило грошей на оплату', 'Not enough money to pay'));
      }
      continue;
    }
    // a rival collector raises when the price is still below what they will pay
    if (Math.random() < 0.06 && l.bid * 1.05 < l.max && l.bidder !== 'bot') {
      const was = l.bidder === 'me';
      l.bid = Math.round(l.bid * 1.05); l.bidder = 'bot';
      if (l.end - s.t < 2) l.end = s.t + 2;
      if (was) notify('auction', T('Вашу ставку перебили', 'Вашу ставку перебили', 'You were outbid'), `${eliteById(l.id).ic} ${L(eliteById(l.id).n)} — ${fmt(l.bid)}`);
    }
  }
  for (const sale of E.sales || []) {
    if (sale.done || s.t < sale.at) continue;
    sale.done = true;
    const x = eliteById(sale.id), price = Math.round((sale.value || x.usd) * sale.k), net = Math.round(price * 0.95);
    earn(net, 'sale', L(x.n));
    notify('auction', T('💎 Актив продан', '💎 Актив продано', '💎 Asset sold'), `${x.ic} ${L(x.n)} — ${fmt(price)} (−5 %)`);
  }
  E.sales = (E.sales || []).filter((x) => !x.done);
}
export function sellAsset(idx) {
  const s = G.s, E = st(), o = E.owned[idx]; if (!o) return { ok: false };
  E.owned.splice(idx, 1);
  const r = new RNG(uid('es'));
  E.sales.push({ id: o.id, value: o.value, k: r.float(0.85, 1.1), at: s.t + r.int(10, 20) });
  emit('market');
  return { ok: true };
}
