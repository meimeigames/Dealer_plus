// Auctions app (lots, containers at auction, elite lots, your own auctions). The marketplace lives in promix.js.
import { morphHTML } from '../ui/morph.js';
import { G } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { esc } from '../core/util.js';
import { fmt } from '../core/money.js';
import { CATS } from '../data/catalog.js';
import { icon } from '../ui/icons.js';
import { go, rerender, toast, askPrice, confirmBox, sheet, closeSheet } from '../ui/shell.js';
import { img, empty, tags, specs, defectList } from '../ui/comp.js';
import { itemTitle, itemSub } from '../game/items.js';
import { auctions, aucHold, collectHold, shipHold, minNext, placeBid } from '../game/sources.js';
import { getItem } from '../game/player.js';
import { shipFee, shipKm } from '../game/market.js';
import { regName, regColors } from './common.js';
import { sfx } from '../ui/sfx.js';
import { isAt } from '../game/city.js';
import { eliteLots, eliteById, eliteBid, minBid, ownedAssets, sellAsset } from '../game/elite.js';

// ---------------------------------------------------------------- AUCTIONS
function lotCard(lot) {
  const s = G.s;
  const title = lot.container ? T(`Контейнер · ${lot.items.length} вещей`, `Контейнер · ${lot.items.length} речей`, `Storage unit · ${lot.items.length} items`) : itemTitle(lot.item);
  const pic = lot.container ? `<div style="width:100%;height:100%;display:grid;place-items:center;background:linear-gradient(160deg,#5a5040,#2a2418);font-size:54px">📦<div class="tiny m" style="position:absolute;bottom:8px">${lot.hint.map((c) => CATS[c].icon).join(' ')} …</div></div>` : img(lot.item, { tilt: true });
  return `<div class="tile" data-a="go" data-v="lot" data-id="${lot.id}"><div class="img" style="position:relative">${pic}${lot.done ? `<div class="sold">${lot.won ? T('ВАШ', 'ВАШ', 'WON') : T('ЗАКРЫТ', 'ЗАКРИТО', 'CLOSED')}</div>` : ''}</div><div class="pr">${fmt(lot.bid)}</div><div class="nm">${esc(title)}</div><div class="ct">${lot.done ? '—' : `⏱ <span data-cd="${lot.end}"></span>`} · ${lot.mine ? `<span class="g">${T('ваша ставка', 'ваша ставка', 'your bid')}</span>` : esc(lot.bidder || T('нет ставок', 'немає ставок', 'no bids'))}</div></div>`;
}
function holdCard() {
  const hs = aucHold(); if (!hs.length) return '';
  const fee = shipFee(shipKm('auc_' + G.s.player.city)) * 1.6;
  return `<div class="card hl"><b>📦 ${T('Ждут выдачи в Аукционном доме', 'Чекають видачі в Аукціонному домі', 'Waiting at the Auction house')}</b>${hs.map((h) => `<div class="row between mt"><span>${esc(h.title)}${h.items.length > 1 ? ` · ${h.items.length} ${T('шт', 'шт', 'pcs')}` : ''}</span>${isAt('auc') ? `<button class="btn xs" data-a="aucget" data-v="${h.id}">${T('Забрать', 'Забрати', 'Collect')}</button>` : `<button class="btn xs dark" data-a="aucship" data-v="${h.id}">🚚 ${fmt(fee)} · 20 ${T('мин', 'хв', 'min')}</button>`}</div>`).join('')}<div class="small m mt">${isAt('auc') ? T('Вы на месте — забирайте.', 'Ви на місці — забирайте.', 'You are here — collect.') : T('Заберите сами (Карта → Аукционный дом) или закажите доставку — она самая долгая.', 'Заберіть самі (Мапа → Аукціонний дім) або замовте доставку — вона найдовша.', 'Collect in person (Map → Auction house) or order the slowest delivery.')}</div></div>`;
}
// 💎 elite auctions: assets for the very rich ($5 million … $1 trillion), only here
function eliteView() {
  const lots = eliteLots(), own = ownedAssets();
  const lotCard = (l) => { const x = eliteById(l.id); const lead = l.bidder === 'me'; return `<div class="card el-lot${lead ? ' lead' : ''}"><div class="row"><div class="el-ic">${x.ic}</div><div class="grow"><b>${esc(L(x.n))}</b><div class="small m">${T('оценка', 'оцінка', 'estimate')} ~${fmt(x.usd, { short: true })}</div></div></div><div class="row between mt"><div><small class="m">${lead ? T('ваша ставка', 'ваша ставка', 'your bid') : T('ставка', 'ставка', 'bid')}</small><div class="el-bid">${fmt(l.bid, { short: true })}</div></div>${l.done ? `<span class="tag">${l.bidder === 'me' ? '✓ ' + T('ваш', 'ваш', 'yours') : T('продано', 'продано', 'sold')}</span>` : `<div class="center"><small class="m"><span data-cd="${l.end}"></span></small><button class="btn sm mt" data-a="ebid" data-v="${l.lot}">${T('Ставка', 'Ставка', 'Bid')} ${fmt(minBid(l), { short: true })}</button></div>`}</div></div>`; };
  return `<div class="el-head"><h3>💎 ${T('Элитные торги', 'Елітні торги', 'Elite auctions')}</h3><p class="small m">${T('Яхты, самолёты, шедевры, бриллианты, клубы, месторождения — от 5 млн до 1 трлн $. Ставить можно, только если деньги на счёте; три лота, новые каждые ~20 минут.', 'Яхти, літаки, шедеври, діаманти, клуби, родовища — від 5 млн до 1 трлн $. Ставити можна, лише якщо гроші на рахунку; три лоти, нові кожні ~20 хвилин.', 'Yachts, jets, masterpieces, diamonds, clubs, oil fields — from $5 million to $1 trillion. Bid only with the money on your account; three lots, new ones every ~20 minutes.')}</p></div>${lots.map(lotCard).join('')}${own.length ? `<h3 class="sub">${T('Ваши активы', 'Ваші активи', 'Your assets')}</h3>${own.map((o, i) => { const x = eliteById(o.id); return `<div class="card row"><div class="el-ic sm">${x.ic}</div><div class="grow"><b>${esc(L(x.n))}</b><div class="small m">${T('куплено за', 'куплено за', 'bought for')} ${fmt(o.paid, { short: true })}</div></div><button class="btn xs dark" data-a="esell" data-v="${i}">${T('На торги', 'На торги', 'Sell')}</button></div>`; }).join('')}` : ''}`;
}
function aucMain() {
  const A = auctions();
  const lots = A.lots.filter((l) => !l.done || l.mine);
  return holdCard() + `<button class="btn block mb el-entry" data-a="go" data-v="elite">💎 ${T('Элитные торги: от 5 млн до 1 трлн $', 'Елітні торги: від 5 млн до 1 трлн $', 'Elite auctions: $5 million to $1 trillion')}</button>` + `<button class="dr-tab" data-a="audrawer">📋<small>${drCount()}</small></button><p class="p">${T('Торги идут в реальном времени. Ставка в последние секунды продлевает аукцион. «Контейнеры» — кот в мешке: внутри может быть хлам или сокровище.', 'Торги йдуть у реальному часі. Ставка в останні секунди подовжує аукціон.', 'Live bidding. Last‑second bids extend the timer. Storage units are a gamble.')}</p><div class="tiles">${lots.map(lotCard).join('')}</div>`;
}
function lotView(p) {
  const A = auctions();
  const lot = A.lots.find((l) => l.id === p.id);
  if (!lot) return empty('gavel', T('Лот не найден', 'Лот не знайдено', 'Lot not found'));
  const s = G.s;
  const next = minNext(lot);
  const head = lot.container ? `<div class="card center" style="background:linear-gradient(160deg,#5a5040,#2a2418)"><div style="font-size:80px">📦</div><b>${T('Контейнер с неизвестным содержимым', 'Контейнер з невідомим вмістом', 'Unknown storage unit')}</b><div class="small m">${T('Видно', 'Видно', 'Visible')}: ${lot.hint.map((c) => `${CATS[c].icon} ${L(CATS[c].name)}`).join(', ')} · ${T('мест на складе', 'місць на складі', 'storage units')}: ${lot.units}</div></div>` : `<div class="gallery"><div class="gimg">${img(lot.item)}</div></div><div style="font-size:18px;font-weight:700">${esc(itemTitle(lot.item))}</div><div class="small m">${esc(itemSub(lot.item))}</div>${tags(lot.item)}`;
  return `${head}
    <div class="card mt"><div class="row between"><span class="m">${T('Текущая ставка', 'Поточна ставка', 'Current bid')}</span><b style="font-size:24px">${fmt(lot.bid)}</b></div><div class="row between"><span class="m">${T('Лидер', 'Лідер', 'Leader')}</span><b class="${lot.mine ? 'g' : ''}">${esc(lot.mine ? T('Вы', 'Ви', 'You') : lot.bidder || '—')}</b></div><div class="row between"><span class="m">${T('До конца', 'До кінця', 'Ends in')}</span><b class="mono" data-cd="${lot.end}" data-done="${T('завершён', 'завершено', 'ended')}"></b></div></div>
    ${lot.done ? `<div class="card ${lot.won ? 'hl' : 'warn'}">${lot.won ? T('Вы выиграли! Вещи на складе.', 'Ви виграли! Речі на складі.', 'You won! Items are in storage.') : lot.failed ? T('Лот аннулирован (нет денег/места)', 'Лот анульовано', 'Cancelled (no money/space)') : T('Аукцион завершён', 'Аукціон завершено', 'Auction ended')}</div>` : `<div class="btns"><button class="btn" data-a="bid" data-v="${lot.id}" data-w="${next}">${T('Ставка', 'Ставка', 'Bid')} ${fmt(next)}</button><button class="btn dark" data-a="bidc" data-v="${lot.id}">${T('Своя', 'Своя', 'Custom')}</button></div><div class="small m mt">${T('Баланс', 'Баланс', 'Balance')}: ${fmt(s.money)}</div>`}
    ${!lot.container ? `<h3 class="sub">${T('Состояние', 'Стан', 'Condition')}</h3>${defectList(lot.item, false)}<div class="card mt">${specs(lot.item)}</div>` : ''}`;
}
// ---------------------------------------------------------------- "My lots" panel on the right: your bids, your own
// items on auction, the bid history of each lot, current prices and how the finished ones went
const hm = (t) => `${String(Math.floor((t % 1440) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
const lotTitle = (lot) => (lot.container ? T(`Контейнер · ${lot.items.length} вещей`, `Контейнер · ${lot.items.length} речей`, `Storage unit · ${lot.items.length} items`) : itemTitle(lot.item));
function histHTML(h) {
  if (!h?.length) return `<div class="dr-h m">${T('Ставок ещё нет', 'Ставок ще немає', 'No bids yet')}</div>`;
  return h.slice(-6).reverse().map((x, i) => `<div class="dr-h ${x.me ? 'me' : ''} ${i === 0 ? 'top' : ''}"><span>${hm(x.t)}</span><span>${esc(x.me ? T('Вы', 'Ви', 'You') : x.who)}</span><b>${fmt(x.amt)}</b></div>`).join('');
}
const myLots = () => auctions().lots.filter((l) => l.touched && !l.done);
const myOwn = () => (G.s.ownAuctions || []).filter((a) => !a.done && getItem(a.itemId));
function drawerHTML() {
  const s = G.s, mine = myLots(), own = myOwn(), log = s.aucLog || [];
  const frozen = mine.filter((l) => l.mine).reduce((a, l) => a + l.bid, 0);
  let h = `<div class="dr-sum"><div><small>${T('Лидирую', 'Лідирую', 'Leading')}</small><b class="g">${mine.filter((l) => l.mine).length}</b></div><div><small>${T('Перебили', 'Перебили', 'Outbid')}</small><b class="r">${mine.filter((l) => !l.mine).length}</b></div><div><small>${T('В ставках', 'У ставках', 'In bids')}</small><b>${fmt(frozen)}</b></div></div>`;
  h += `<div class="dr-sec">🔨 ${T('Мои ставки', 'Мої ставки', 'My bids')}</div>` + (mine.length ? mine.map((l) => `<div class="dr-card ${l.mine ? 'lead' : 'out'}" data-a="drgo" data-v="${l.id}"><div class="row between"><b>${esc(lotTitle(l))}</b><span class="tag ${l.mine ? 'g' : 'r'}">${l.mine ? T('лидирую', 'лідирую', 'leading') : T('перебили', 'перебили', 'outbid')}</span></div>
      <div class="dr-kv"><span>${T('Текущая', 'Поточна', 'Current')}</span><b>${fmt(l.bid)}</b></div><div class="dr-kv"><span>${T('Моя ставка', 'Моя ставка', 'My bid')}</span><b>${fmt(l.myBid || 0)}</b></div><div class="dr-kv"><span>${T('До конца', 'До кінця', 'Ends in')}</span><b class="mono" data-cd="${l.end}"></b></div>
      ${histHTML(l.hist)}${!l.mine ? `<button class="btn xs mt" data-a="bid" data-v="${l.id}" data-w="${minNext(l)}">${T('Перебить', 'Перебити', 'Outbid')} ${fmt(minNext(l))}</button>` : ''}</div>`).join('') : `<div class="dr-empty">${T('Вы пока ни на что не ставили', 'Ви поки ні на що не ставили', 'You haven’t bid on anything yet')}</div>`);
  h += `<div class="dr-sec">🏷 ${T('Мои вещи на аукционе', 'Мої речі на аукціоні', 'My items on auction')}</div>` + (own.length ? own.map((a) => { const it = getItem(a.itemId); const au = it.auction || {}; return `<div class="dr-card"><div class="row between"><b>${esc(itemTitle(it))}</b><span class="tag ${au.bids ? 'g' : ''}">${au.bids || 0} ${T('ставок', 'ставок', 'bids')}</span></div><div class="dr-kv"><span>${T('Старт', 'Старт', 'Start')}</span><b>${fmt(a.start)}</b></div><div class="dr-kv"><span>${T('Сейчас', 'Зараз', 'Now')}</span><b class="${au.bid ? 'g' : 'm'}">${au.bid ? fmt(au.bid) : '—'}</b></div><div class="dr-kv"><span>${T('Вам после комиссии 8%', 'Вам після комісії 8%', 'You get after 8% fee')}</span><b>${au.bid ? fmt(au.bid * 0.92) : '—'}</b></div><div class="dr-kv"><span>${T('До конца', 'До кінця', 'Ends in')}</span><b class="mono" data-cd="${a.end}"></b></div>${histHTML(a.hist)}</div>`; }).join('') : `<div class="dr-empty">${T('Выставить вещь: Склад → вещь → Продать → Аукцион', 'Виставити річ: Склад → річ → Продати → Аукціон', 'List one: Storage → item → Sell → Auction')}</div>`);
  const KIND = { won: ['🏆', T('Выиграл', 'Виграв', 'Won'), 'g'], lost: ['💨', T('Упустил', 'Упустив', 'Lost'), 'r'], sold: ['💰', T('Продал', 'Продав', 'Sold'), 'g'], nobid: ['🙈', T('Без ставок', 'Без ставок', 'No bids'), 'm'], failed: ['⛔', T('Аннулирован', 'Анульовано', 'Cancelled'), 'r'] };
  h += `<div class="dr-sec">🕘 ${T('История', 'Історія', 'History')}</div>` + (log.length ? log.slice(0, 20).map((e) => { const k = KIND[e.kind] || KIND.lost; return `<div class="dr-log"><span>${k[0]}</span><div class="grow"><b>${esc(e.title)}</b><small>${esc(k[1])}${e.kind === 'lost' && e.my ? ` · ${T('моя', 'моя', 'mine')} ${fmt(e.my)} → ${esc(e.who || '')}` : ''}${e.kind === 'sold' ? ` · ${e.bids || 0} ${T('ставок', 'ставок', 'bids')}` : ''} · ${hm(e.t)}</small></div><b class="${k[2]}">${fmt(e.net || e.price || 0)}</b></div>`; }).join('') : `<div class="dr-empty">${T('Пока пусто', 'Поки порожньо', 'Nothing yet')}</div>`);
  return h;
}
let drTimer = 0;
async function openDrawer() {
  clearInterval(drTimer);
  const p = sheet(`<div class="dr-head"><b>📋 ${T('Мои лоты', 'Мої лоти', 'My lots')}</b><button class="dr-x" data-a="closeSheet">✕</button></div><div class="dr-body">${drawerHTML()}</div>`, { cls: 'drawer-r' });
  // live: prices, leaders and timers move while the panel is open
  drTimer = setInterval(() => { const b = document.querySelector('.sheet.drawer-r .dr-body'); if (!b) { clearInterval(drTimer); return; } morphHTML(b, drawerHTML()); }, 1000);
  await p; clearInterval(drTimer);
}
const drCount = () => myLots().length + myOwn().length;
export const auctionApp = {
  id: 'auction', glyph: 'gavel', lvl: 3,
  name: () => regName('auction'), colors: () => regColors('auction'),
  views: { main: aucMain, lot: lotView, elite: eliteView },
  live: true,
  right: () => `<button class="pill dr-open" data-a="audrawer">☰ ${T('Мои лоты', 'Мої лоти', 'My lots')}${drCount() ? ` · ${drCount()}` : ''}</button>`,
  actions: {
    ebid: (id) => { const r = eliteBid(id); if (!r.ok) return toast(r.msg || '—', 'r'); sfx('tap'); toast(T('Ставка принята', 'Ставку прийнято', 'Bid placed'), 'g'); rerender(); },
    esell: async (i) => { const o = ownedAssets()[+i]; if (!o) return; const x = eliteById(o.id); if (!(await confirmBox(T('Выставить на элитные торги?', 'Виставити на елітні торги?', 'Put it up for auction?'), T(`${x.ic} ${L(x.n)} — уйдёт за 85–110 % оценки через 10–20 минут, дом берёт 5 %.`, `${x.ic} ${L(x.n)} — піде за 85–110 % оцінки за 10–20 хвилин, дім бере 5 %.`, `${x.ic} ${L(x.n)} — sells for 85–110 % of the estimate in 10–20 minutes, the house takes 5 %.`), T('Выставить', 'Виставити', 'Sell')))) return; sellAsset(+i); sfx('ok'); rerender(); },
    aucget: (id) => { const r = collectHold(id); if (!r.ok) return toast(r.msg || '—', 'r'); sfx('win'); toast(T('Забрали — лот на складе', 'Забрали — лот на складі', 'Collected — it is in storage'), 'g'); rerender(); },
    aucship: async (id) => { const fee = shipFee(shipKm('auc_' + G.s.player.city)) * 1.6; if (!(await confirmBox(T('Доставка с аукциона', 'Доставка з аукціону', 'Auction delivery'), T(`${fmt(fee)}, привезут через 20 минут.`, `${fmt(fee)}, привезуть за 20 хвилин.`, `${fmt(fee)}, arrives in 20 minutes.`), T('Заказать', 'Замовити', 'Order')))) return; const r = shipHold(id, fee); if (!r.ok) return toast(r.msg || '—', 'r'); sfx('ok'); toast(T('Курьер приедет через 20 минут', 'Курʼєр приїде за 20 хвилин', 'The courier comes in 20 minutes'), 'g'); rerender(); },
    audrawer: () => openDrawer(),
    drgo: (id, el, ev) => { if (ev?.target?.closest('[data-a="bid"]')) return; closeSheet(); go('lot', { id }); },
    bid: (id, el) => { const lot = auctions().lots.find((l) => l.id === id); const r = placeBid(lot, +el.dataset.w); if (r.ok) { sfx('hit'); toast(T('Ставка принята', 'Ставку прийнято', 'Bid placed'), 'g'); } else toast(r.msg || T('Не удалось', 'Не вдалося', 'Failed'), 'r'); rerender(); },
    bidc: async (id) => { const lot = auctions().lots.find((l) => l.id === id); const v = await askPrice({ title: T('Ваша ставка', 'Ваша ставка', 'Your bid'), value: minNext(lot), min: minNext(lot), max: Math.max(G.s.money, minNext(lot)) }); if (!v) return; const r = placeBid(lot, v); toast(r.ok ? T('Ставка принята', 'Ставку прийнято', 'Bid placed') : r.msg, r.ok ? 'g' : 'r'); rerender(); },
  },
};
