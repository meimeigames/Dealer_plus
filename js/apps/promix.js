// Marketplace app (Промікс / ВайлдМаркет / Онлайнэр / …): a storefront with the gift, boxes and containers of the
// day and of the week, glossy product cards ("New" and "Bulk"), blind containers and an orders tab where things
// that came "not like the picture" can be returned or discounted.
import { G } from '../core/state.js';
import { T, L, dur } from '../core/i18n.js';
import { esc } from '../core/util.js';
import { fmt } from '../core/money.js';
import { CATS } from '../data/catalog.js';
import { rerender, toast, confirmBox, sheet, closeSheet, switchTab, UI } from '../ui/shell.js';
import { img } from '../ui/comp.js';
import { itemTitle } from '../game/items.js';
import { BOXES, rollBox, takeBoxPrize, CONTAINERS, containerOffers, specialContainers, buyContainer, openContainer, contState } from '../game/sources.js';
import { getItem, earn } from '../game/player.js';
import { regName, regColors } from './common.js';
import { sfx } from '../ui/sfx.js';
import { itemSVG } from '../ui/art.js';
import {
  SELLER, FATE, storeFeed, storeCosts, storeEta, buyStore, lotFeed, lotEta, lotUnits, buyLot, pmx, orderById, canReturn, isBad, returnOrder, askDiscount,
  orderBadge, giftBox, dayBox, weekBox, specialBox, paySpecial, DAY_LIMIT, WEEK_LIMIT,
} from '../game/promix.js';

const M = { cat: 'new' };
const cc = (cat) => CATS[cat]?.color || '#888';
const revN = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n));
const disc = (x) => Math.round((1 - x.price / x.old) * 100);
const cdef = (id) => CONTAINERS.find((c) => c.id === id);
const cd = (t, long) => `<span data-cd="${t}"${long ? ' data-fmt="long"' : ''}></span>`;

// ---------------------------------------------------------------- pieces
const giftArt = (color, big) => `<div class="gb${big ? ' big' : ''}" style="--gc:${color}"><i class="lid"></i><i class="body"></i><i class="rib"></i><i class="bow"></i></div>`;
const contArt = (c) => `<div class="px-ctr" style="--kc:${CONT_COLOR[c.id] || '#7a8699'}"><i></i><b>${c.ic}</b></div>`;
const CONT_COLOR = { garage: '#8b6b4a', storage: '#5b7083', move: '#2f8f6b', sea: '#2367c9', customs: '#b8452f', boutique: '#a2338f', estate: '#b38a1e' };
function prodCard(x, i, kind) {
  const it = kind === 'lot' ? x.items.find((y) => y.id === x.show) || x.items[0] : x.item;
  const fts = (kind === 'lot' ? x.claims : x.feats).slice(0, 2);
  const name = kind === 'lot' ? `${L(x.name)} · ${x.items.length} ${T('шт', 'шт', 'pcs')}` : itemTitle(it);
  const eta = kind === 'lot' ? `🚚 ${dur(lotEta())}` : `${x.imp ? '🚢' : '🚚'} ${dur(storeEta(x))}`;
  return `<div class="px-card" data-a="pview" data-v="${x.id}" data-w="${kind}" style="--cc:${cc(it.cat)};--i:${i}">
    <div class="px-pic${x.ai ? ' ai' : ''}"><div class="px-img">${img(it, { tilt: true })}</div><span class="px-disc">−${disc(x)}%</span>${x.hit ? `<span class="px-hit">${T('ХИТ', 'ХІТ', 'HIT')}</span>` : ''}${kind === 'lot' ? `<span class="px-qty">×${x.items.length}</span>` : ''}<div class="px-fts">${fts.map((f) => `<span>${f[0]} ${esc(L(f[1]))}</span>`).join('')}</div></div>
    <div class="px-prc"><b>${fmt(x.price)}</b><s>${fmt(x.old)}</s></div>
    <div class="px-nm">${esc(name)}</div>
    <div class="px-rt"><i>★</i> ${x.seller.rate.toFixed(1)} <span>· ${revN(x.seller.rev)}</span>${x.seller.k === 'official' ? ' <em>✓</em>' : ''}</div>
    <div class="px-eta">${eta}</div>
  </div>`;
}
function dealCard(o) {
  // o: { kind, title, sub, art, price, old, until, left, limit, act, v, color, off }
  return `<div class="px-deal${o.off ? ' off' : ''}" style="--dc:${o.color}" ${o.off ? '' : `data-a="${o.act}" data-v="${o.v}"`}>
    <div class="px-deal-in"><span class="px-dk">${o.kind}</span><div class="px-dart">${o.art}</div><b>${esc(o.title)}</b><small>${o.sub}</small>
    <div class="px-dpr">${o.price ? `<b>${fmt(o.price)}</b>${o.old ? `<s>${fmt(o.old)}</s>` : ''}` : `<b>${T('Бесплатно', 'Безкоштовно', 'Free')}</b>`}</div>
    <div class="px-dft">⏱ ${cd(o.until, true)}${o.limit ? ` · ${T('осталось', 'лишилось', 'left')} ${Math.max(0, o.left)}/${o.limit}` : ''}</div></div></div>`;
}

// ---------------------------------------------------------------- views
function homeView() {
  const s = G.s, g = giftBox(), db = dayBox(), wb = weekBox(), [cdy, cwk] = specialContainers();
  const cdD = cdef(cdy.def), cwD = cdef(cwk.def);
  const st = storeFeed();
  const hits = st.items.filter((x) => !x.sold).sort((a, b) => disc(b) - disc(a)).slice(0, 6);
  const active = pmx().orders.filter((o) => o.st === 'way' || o.st === 'hold').length;
  let h = `<div class="px-hero"><div class="px-shine"></div><div class="px-brand">🛍 ${esc(regName('marketplace'))}</div><div class="px-search" data-a="pcat" data-v="new">🔍 ${T('Искать товары, бренды, боксы', 'Шукати товари, бренди, бокси', 'Search products, brands, boxes')}</div><div class="px-promo"><b>${T('Распродажа дня', 'Розпродаж дня', 'Deal day')}</b> · ${T('до −70%', 'до −70%', 'up to −70%')} · ${T('ещё', 'ще', 'ends in')} ${cd(db.until, true)}</div><div class="px-bub"><span>🎁</span><span>📦</span><span>✨</span><span>👟</span><span>📱</span></div></div>`;
  h += `<div class="px-gift${g.taken ? ' taken' : ''}" ${g.taken ? '' : 'data-a="pbox" data-v="gift"'}>${giftArt('#3ecf8e')}<div class="grow"><b>${T('Подарок дня', 'Подарунок дня', 'Gift of the day')}</b><small>${g.taken ? `${T('Следующий через', 'Наступний через', 'Next in')} ${cd(g.until, true)}` : T('Бесплатный бокс раз в сутки — забирайте!', 'Безкоштовний бокс раз на добу — забирайте!', 'A free box once a day — grab it!')}</small></div>${g.taken ? '<span class="px-chk">✓</span>' : `<span class="btn sm">${T('Открыть', 'Відкрити', 'Open')}</span>`}</div>`;
  if (active || orderBadge()) h += `<div class="px-ostrip" data-a="tab" data-v="orders">📦 ${T('Заказы в пути', 'Замовлення в дорозі', 'Orders on the way')}: <b>${active}</b>${orderBadge() ? ` · <span class="r">⚠ ${T('не как на картинке', 'не як на картинці', 'not like the picture')}: ${orderBadge()}</span>` : ''}<span>›</span></div>`;
  h += `<h3 class="px-h">🔥 ${T('Акции дня и недели', 'Акції дня й тижня', 'Deals of the day & week')}</h3><div class="px-deals">`;
  h += dealCard({ kind: T('Бокс дня', 'Бокс дня', 'Box of the day'), title: L(db.n), sub: `−15% · ${T('шансы выше', 'шанси вищі', 'better odds')}`, art: giftArt(db.color), price: db.price, old: db.base, until: db.until, left: db.left, limit: DAY_LIMIT, act: 'pbox', v: 'day', color: db.color, off: db.left <= 0 });
  h += dealCard({ kind: T('Бокс недели', 'Бокс тижня', 'Box of the week'), title: L(wb.n).replace(/^[^:]*:\s*/, ''), sub: `${wb.ic} ${T('без мелочи', 'без дрібниць', 'no small fry')}`, art: giftArt(wb.color), price: wb.price, until: wb.until, left: wb.left, limit: WEEK_LIMIT, act: 'pbox', v: 'week', color: wb.color, off: wb.left <= 0 });
  h += dealCard({ kind: T('Контейнер дня', 'Контейнер дня', 'Container of the day'), title: L(cdD.n), sub: `−25% · ${cdD.cnt[0]}–${cdD.cnt[1]} ${T('вещей', 'речей', 'items')}`, art: contArt(cdD), price: cdy.price, until: cdy.until, left: cdy.sold ? 0 : 1, limit: 1, act: 'contbuy', v: cdy.id, color: CONT_COLOR[cdD.id], off: cdy.sold });
  h += dealCard({ kind: T('Контейнер недели', 'Контейнер тижня', 'Container of the week'), title: L(cwD.n), sub: `+15% ${T('вещей', 'речей', 'stuff')} · 💎 ${T('джекпот чаще', 'джекпот частіше', 'more jackpots')}`, art: contArt(cwD), price: cwk.price, until: cwk.until, left: cwk.sold ? 0 : 1, limit: 1, act: 'contbuy', v: cwk.id, color: CONT_COLOR[cwD.id], off: cwk.sold });
  h += `</div>`;
  if (hits.length) h += `<h3 class="px-h">⚡ ${T('Хиты со скидкой', 'Хіти зі знижкою', 'Hot deals')}<span class="px-more" data-a="pcat" data-v="new">${T('Все', 'Усі', 'All')} ›</span></h3><div class="px-hscroll">${hits.map((x, i) => prodCard(x, i, 'item')).join('')}</div>`;
  h += `<p class="tiny m center mt">${T('Карточки товаров оформляют сами продавцы — часто нейросетью. Что приедет на самом деле, зависит от продавца.', 'Картки товарів оформлюють самі продавці — часто нейромережею. Що приїде насправді, залежить від продавця.', 'Sellers make their own product cards — often with AI. What really arrives depends on the seller.')}</p>`;
  return `<div class="px">${h}</div>`;
}
function boxesView() {
  const s = G.s, db = dayBox(), wb = weekBox(), g = giftBox();
  let h = `<div class="px-boxhead"><b>🎁 ${T('Мистери‑боксы', 'Містері‑бокси', 'Mystery boxes')}</b><small>${T('Внутри случайная вещь: чем дороже бокс — тем ценнее приз. Бывает джекпот, бывает реплика.', 'Усередині випадкова річ: що дорожчий бокс — то цінніший приз. Буває джекпот, буває репліка.', 'A random item inside: pricier box, better prize. Jackpots happen — so do replicas.')}</small></div>`;
  h += `<div class="px-bgrid special">`;
  h += boxTile({ ...g, sub: g.taken ? `⏱ ${cd(g.until, true)}` : T('раз в сутки', 'раз на добу', 'once a day'), tag: T('Подарок', 'Подарунок', 'Gift'), off: g.taken });
  h += boxTile({ ...db, sub: `⏱ ${cd(db.until, true)} · ${Math.max(0, db.left)}/${DAY_LIMIT}`, tag: T('Бокс дня', 'Бокс дня', 'Daily'), off: db.left <= 0, old: db.base });
  h += boxTile({ ...wb, n: wb.n, sub: `⏱ ${cd(wb.until, true)} · ${Math.max(0, wb.left)}/${WEEK_LIMIT}`, tag: T('Неделя', 'Тиждень', 'Weekly'), off: wb.left <= 0 });
  h += `</div><h3 class="px-h">${T('Все боксы', 'Усі бокси', 'All boxes')}</h3><div class="px-bgrid">`;
  h += BOXES.map((b) => boxTile({ ...b, sub: b.cats ? b.cats.map((c) => CATS[c].icon).join(' ') : T('всё подряд', 'усе підряд', 'anything'), lock: s.level < b.lvl ? b.lvl : 0 })).join('');
  return `<div class="px">${h}</div></div>`;
}
function boxTile(b) {
  const dis = b.off || b.lock;
  return `<div class="px-btile${dis ? ' off' : ''}" style="--gc:${b.color}" ${dis ? '' : `data-a="pbox" data-v="${b.id}"`}>${b.tag ? `<span class="px-btag">${b.tag}</span>` : ''}${giftArt(b.color)}<b>${esc(L(b.n))}</b><small>${b.sub}</small><div class="px-bpr">${b.lock ? `🔒 ${T('ур.', 'рів.', 'lvl')} ${b.lock}` : b.price ? `${fmt(b.price)}${b.old ? ` <s>${fmt(b.old)}</s>` : ''}` : T('Бесплатно', 'Безкоштовно', 'Free')}</div></div>`;
}
function catalogView() {
  const seg = `<div class="px-seg"><button class="${M.cat === 'new' ? 'on' : ''}" data-a="pcat" data-v="new">✨ ${T('Новое', 'Нове', 'New')}</button><button class="${M.cat === 'bulk' ? 'on' : ''}" data-a="pcat" data-v="bulk">📦 ${T('Опт', 'Опт', 'Bulk')}</button></div>`;
  if (M.cat === 'bulk') {
    const lf = lotFeed(), list = lf.deals.filter((d) => !d.sold);
    return `<div class="px">${seg}<p class="px-note">${T('Оптовые партии: дешевле поштучно, но картинку рисует продавец. У ненадёжных внутри бывает брак, блокировки и копии.', 'Оптові партії: дешевше поштучно, але картинку малює продавець. У ненадійних усередині буває брак, блокування й копії.', 'Bulk lots: cheaper per piece, but the seller draws the picture. Shady ones hide junk, locks and copies.')} ⟳ ${cd(lf.refreshAt)}</p><div class="px-grid">${list.map((d, i) => prodCard(d, i, 'lot')).join('') || `<p class="m">${T('Всё раскупили — ждите обновления', 'Усе розкупили — чекайте оновлення', 'Sold out — wait for a refresh')}</p>`}</div></div>`;
  }
  const st = storeFeed(), list = st.items.filter((x) => !x.sold);
  return `<div class="px">${seg}<p class="px-note">${T('Новые запечатанные товары от разных продавцов. Из Китая дешевле, но едет дольше и с пошлиной.', 'Нові запечатані товари від різних продавців. З Китаю дешевше, але їде довше і з митом.', 'New sealed goods from many sellers. From China: cheaper, slower, with duty.')} ⟳ ${cd(st.refreshAt)}</p><div class="px-grid">${list.map((x, i) => prodCard(x, i, 'item')).join('') || `<p class="m">${T('Всё раскупили — ждите обновления', 'Усе розкупили — чекайте оновлення', 'Sold out — wait for a refresh')}</p>`}</div></div>`;
}
function contsView() {
  const s = G.s, st = contState(), offers = containerOffers(), sp = specialContainers();
  const mine = st.own.filter((o) => !o.opened);
  const last = st.own.filter((o) => o.opened).slice(-3).reverse();
  const card = (o, badge) => { const c = cdef(o.def); return `<div class="px-cc${o.sold ? ' sold' : ''}${badge ? ' sp' : ''}" style="--kc:${CONT_COLOR[c.id]}">${badge ? `<span class="px-ccb">${badge}</span>` : ''}<div class="row">${contArt(c)}<div class="grow"><div class="row between"><b>${esc(L(c.n))}</b><b>${fmt(o.price)}</b></div><div class="small m">${esc(L(c.d))}</div><div class="ct-tags"><span>📦 ${c.cnt[0]}–${c.cnt[1]}</span><span>${o.hint.map((x) => CATS[x].icon).join(' ')} …</span><span>🚛 ${dur(c.eta)}</span>${badge ? `<span>⏱ ${cd(o.until, true)}</span>` : ''}</div></div></div><button class="btn sm block mt" data-a="contbuy" data-v="${o.id}" ${o.sold ? 'disabled' : ''}>${o.sold ? T('Куплен', 'Куплено', 'Bought') : T('Купить вслепую', 'Купити наосліп', 'Buy blind')}</button></div>`; };
  let h = `<p class="px-note">${T('Контейнер покупается вслепую: видно класс, примерное число вещей и пару категорий. Внутри — хлам, обычные вещи и изредка джекпот. Реплик и скрытых дефектов много.', 'Контейнер купується наосліп: видно клас, приблизну кількість речей і пару категорій. Усередині — мотлох, звичайні речі й зрідка джекпот. Реплік і прихованих дефектів багато.', 'Containers are bought blind: class, rough count and a couple of categories. Inside: junk, ordinary things, rarely a jackpot. Lots of replicas and hidden faults.')} ⟳ ${cd(offers[0].until)}</p>`;
  if (mine.length) h += `<h3 class="px-h">${T('Мои контейнеры', 'Мої контейнери', 'My containers')}</h3>` + mine.map((o) => { const c = cdef(o.def); const ready = s.t >= o.eta; return `<div class="px-cc own${ready ? ' ready' : ''}" style="--kc:${CONT_COLOR[c.id]}"><div class="row">${contArt(c)}<div class="grow"><b>${esc(L(c.n))}</b><div class="small m">${fmt(o.price)} · ${ready ? `<span class="g">${T('приехал', 'приїхав', 'arrived')}</span>` : `🚛 ${cd(o.eta)}`}</div>${ready ? '' : `<div class="px-bar"><i data-bar-from="${o.at}" data-bar-to="${o.eta}"></i></div>`}</div><button class="btn sm ${ready ? '' : 'dark'}" data-a="contopen" data-v="${o.id}" ${ready ? '' : 'disabled'}>${T('Вскрыть', 'Розкрити', 'Open')}</button></div></div>`; }).join('');
  h += `<h3 class="px-h">⭐ ${T('Спецпредложения', 'Спецпропозиції', 'Specials')}</h3>` + card(sp[0], `${T('Контейнер дня', 'Контейнер дня', 'Of the day')} · −25%`) + card(sp[1], `${T('Контейнер недели', 'Контейнер тижня', 'Of the week')} · 💎`);
  h += `<h3 class="px-h">${T('В продаже', 'У продажу', 'On sale')}</h3>` + offers.map((o) => card(o)).join('');
  if (last.length) h += `<h3 class="px-h">${T('Недавно вскрытые', 'Нещодавно розкриті', 'Recently opened')}</h3>` + last.map((o) => { const c = cdef(o.def); const d = o.value - o.price; return `<div class="kv"><span>${c.ic} ${esc(L(c.n))} · ${o.n} ${T('вещей', 'речей', 'items')}</span><b class="${d >= 0 ? 'g' : 'r'}">${fmt(o.value)} (${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))})</b></div>`; }).join('');
  return `<div class="px">${h}</div>`;
}
const ST = () => ({
  way: ['🚚', T('В пути', 'У дорозі', 'On the way'), 'b'], hold: ['🏬', T('Ждёт на пункте выдачи', 'Чекає на пункті видачі', 'At the pickup point'), 'y'],
  ok: ['✅', T('Доставлен', 'Доставлено', 'Delivered'), 'g'], bad: ['⚠️', T('Не как на картинке', 'Не як на картинці', 'Not like the picture'), 'r'],
  ret: ['↩️', T('Возвращён', 'Повернуто', 'Returned'), ''], kept: ['🤝', T('Оставлен со скидкой', 'Залишено зі знижкою', 'Kept with a discount'), 'g'], lost: ['🔎', T('Потерян, идёт расследование', 'Загублено, триває розслідування', 'Lost, under investigation'), 'y'],
});
function ordersView() {
  const list = pmx().orders;
  if (!list.length) return `<div class="px"><div class="px-empty">📦<b>${T('Заказов пока нет', 'Замовлень поки немає', 'No orders yet')}</b><small>${T('Купите что‑нибудь в «Новом» или «Опте»', 'Купіть щось у «Новому» чи «Опті»', 'Buy something in New or Bulk')}</small><button class="btn sm" data-a="pcat" data-v="new">${T('В каталог', 'До каталогу', 'Catalog')}</button></div></div>`;
  return `<div class="px">${list.map((o) => orderCard(o)).join('')}<p class="tiny m center">${T('Вернуть можно в течение 30 минут после доставки. Если пришло не то, что на картинке, продавец вернёт и доставку.', 'Повернути можна протягом 30 хвилин після доставки. Якщо прийшло не те, що на картинці, продавець поверне й доставку.', 'Returns within 30 minutes of delivery. If it’s not what the picture showed, the seller refunds delivery too.')}</p></div>`;
}
function orderCard(o) {
  const st = ST(), [ic, label, cls] = st[o.st] || st.ok;
  const now = o.kind === 'item' ? getItem(o.itemId) : null;
  const bad = isBad(o);
  let h = `<div class="px-ord ${o.st}"><div class="row"><div class="px-oth">${img(o.pic, { lite: true })}</div><div class="grow"><b class="px-ot">${esc(o.title)}</b><div class="small m">🏪 ${esc(o.seller?.name || '')} · ${fmt(o.paid)}</div><span class="px-pill ${cls}">${ic} ${label}</span></div></div>`;
  if (o.st === 'way') h += `<div class="px-track"><div class="px-bar"><i data-bar-from="${o.start}" data-bar-to="${o.eta}"></i></div><div class="px-steps"><span class="on">${T('Оформлен', 'Оформлено', 'Placed')}</span><span class="on">${T('Отправлен', 'Відправлено', 'Shipped')}</span><span>${T('Доставка', 'Доставка', 'Arriving')} ${cd(o.eta)}</span></div></div>`;
  if (o.st === 'bad' && o.kind === 'item' && now) h += `<div class="px-vs"><div><small>${T('На картинке', 'На картинці', 'On the picture')}</small><div class="th">${img(o.pic, { lite: true })}</div></div><div class="px-vsx">≠</div><div><small>${T('Пришло', 'Прийшло', 'Arrived')}</small><div class="th f-${o.fate}">${img(now, { lite: true })}</div></div></div><div class="px-why"><b>${esc(L(FATE[o.fate].n))}</b> — ${esc(L(FATE[o.fate].d))}</div>`;
  if (o.kind === 'lot' && o.ids) h += `<div class="px-why">${T(`Как на фото: ${o.n - o.badN} из ${o.n}`, `Як на фото: ${o.n - o.badN} з ${o.n}`, `As pictured: ${o.n - o.badN} of ${o.n}`)}${o.badN ? ` · <span class="r">${T('брак или не то', 'брак або не те', 'faulty or wrong')}: ${o.badN}</span>` : ''}</div>`;
  if (o.fate === 'fake' && now?.fakeKnown && o.st === 'ok') h += `<div class="px-why r">🔎 ${T('Легит‑чек: это реплика. Пока идёт срок возврата, продавец обязан вернуть всё.', 'Легіт‑чек: це репліка. Поки триває строк повернення, продавець має повернути все.', 'Legit check: a replica. Within the window the seller must refund everything.')}</div>`;
  if (o.st === 'ret') h += `<div class="px-why g">+${fmt(o.back || 0)} ${T('вернули на карту', 'повернули на картку', 'refunded')}</div>`;
  if (o.st === 'kept') h += `<div class="px-why g">+${fmt(o.comp || 0)} ${T('компенсация', 'компенсація', 'compensation')}</div>`;
  if (canReturn(o)) h += `<div class="px-oact"><small>⏱ ${T('решить за', 'вирішити за', 'decide in')} ${cd(o.until)}</small><div class="btns"><button class="btn sm ${bad ? '' : 'dark'}" data-a="pret" data-v="${o.id}">↩️ ${T('Вернуть', 'Повернути', 'Return')} +${fmt(bad ? o.paid : o.price)}</button>${bad && !o.asked ? `<button class="btn sm dark" data-a="pdisc" data-v="${o.id}">🤝 ${T('Скидку', 'Знижку', 'Discount')}</button>` : ''}</div>${o.asked && bad ? `<small class="r">${T('Продавец отказал в скидке — можно только вернуть', 'Продавець відмовив у знижці — можна лише повернути', 'The seller refused a discount — return only')}</small>` : ''}</div>`;
  return h + `</div>`;
}

// ---------------------------------------------------------------- product page
function productSheet(x, kind) {
  const it = kind === 'lot' ? x.items.find((y) => y.id === x.show) || x.items[0] : x.item;
  const S = x.seller, SD = SELLER[S.k];
  const c = kind === 'lot' ? null : storeCosts(x);
  const feats = kind === 'lot' ? x.claims : [...x.feats, ['✓', [T('Оригинал', 'Оригінал', 'Original'), T('Оригинал', 'Оригінал', 'Original'), 'Original']], ['🎁', [T('Новый, запечатан', 'Новий, запечатаний', 'New, sealed'), T('Новый, запечатан', 'Новий, запечатаний', 'New, sealed'), 'New, sealed']]];
  const title = kind === 'lot' ? `${L(x.name)} · ${x.items.length} ${T('шт', 'шт', 'pcs')}` : itemTitle(it);
  const units = kind === 'lot' ? lotUnits(x) : 0;
  const cost = kind === 'lot' ? x.price : c.total;
  return `<div class="px-page" style="--cc:${cc(it.cat)}">
    <div class="px-pic big${x.ai ? ' ai' : ''}"><div class="px-img">${img(it, { tilt: true })}</div><span class="px-disc">−${disc(x)}%</span>${x.ai ? `<span class="px-aitag">✨ ${T('Изображение создано ИИ', 'Зображення створено ШІ', 'AI‑generated image')}</span>` : `<span class="px-aitag real">📷 ${T('Реальное фото', 'Реальне фото', 'Real photo')}</span>`}${kind === 'lot' ? `<span class="px-qty">×${x.items.length}</span>` : ''}</div>
    <h2 class="px-ptitle">${esc(title)}</h2>
    <div class="px-prc big"><b>${fmt(x.price)}</b><s>${fmt(x.old)}</s><span class="px-dtag">−${disc(x)}%</span></div>
    <div class="px-claims">${feats.map((f) => `<span>${f[0]} ${esc(L(f[1]))}</span>`).join('')}</div>
    <div class="px-seller"><div class="px-sava" style="--sc:${S.k === 'official' ? '#2fbf71' : S.k === 'noname' ? '#e0484f' : '#5b8def'}">${esc(S.name[0])}</div><div class="grow"><b>${esc(S.name)}${S.k === 'official' ? ' <em class="px-okb">✓</em>' : ''}</b><small>${esc(L(SD.n))} · ★ ${S.rate.toFixed(1)} · ${revN(S.rev)} ${T('отзывов', 'відгуків', 'reviews')} · ${T('на площадке', 'на майданчику', 'on the site')} ${S.days} ${T('дн.', 'дн.', 'days')}</small></div></div>
    <h3 class="px-h">${T('Отзывы', 'Відгуки', 'Reviews')}</h3>
    ${x.revs.map((r) => `<div class="px-rev"><div class="row between"><b>${esc(r.n)}</b><span class="px-st">${'★'.repeat(r.st)}<i>${'★'.repeat(5 - r.st)}</i></span></div><div>${esc(L(r.tx))}</div><small class="m">${r.d} ${T('дн. назад', 'дн. тому', 'days ago')}</small></div>`).join('')}
    <div class="card mt">${kind === 'lot' ? `<div class="kv"><span>${T('В партии', 'У партії', 'In the lot')}</span><b>${x.items.length} ${T('шт', 'шт', 'pcs')} · ${CATS[x.cat].icon}</b></div><div class="kv"><span>${T('≈ за штуку', '≈ за штуку', '≈ each')}</span><b>${fmt(x.price / x.items.length)}</b></div><div class="kv"><span>${T('Места на складе', 'Місця на складі', 'Storage')}</span><b>${units}</b></div><div class="kv"><span>${T('Доставка', 'Доставка', 'Delivery')}</span><b>🚚 ${dur(lotEta())}</b></div>` : `<div class="kv"><span>${T('Цена', 'Ціна', 'Price')}</span><b>${fmt(x.price)}</b></div><div class="kv"><span>${T('Комиссия площадки', 'Комісія майданчика', 'Site fee')}</span><b>${fmt(c.comm)}</b></div><div class="kv"><span>${T('Доставка', 'Доставка', 'Delivery')} · ${dur(storeEta(x))}</span><b>${fmt(c.ship)}</b></div>${c.duty ? `<div class="kv"><span>🚢 ${T('Пошлина 15%', 'Мито 15%', '15% duty')}</span><b>${fmt(c.duty)}</b></div>` : ''}${c.disc ? `<div class="kv"><span>🏷 ${T('Скидка сотрудника', 'Знижка співробітника', 'Staff discount')}</span><b class="g">−${fmt(c.disc)}</b></div>` : ''}`}<div class="kv"><span><b>${T('Итого', 'Разом', 'Total')}</b></span><b>${fmt(cost)}</b></div></div>
    <div class="btns mt"><button class="btn dark" data-a="closeSheet">${T('Закрыть', 'Закрити', 'Close')}</button><button class="btn" data-a="pbuy" data-v="${x.id}" data-w="${kind}">🛒 ${T('Купить', 'Купити', 'Buy')} · ${fmt(cost)}</button></div>
  </div>`;
}

// ---------------------------------------------------------------- box opening: the box shakes, the lid flies, the roulette spins
const RC = ['#8a94a6', '#5fd38d', '#4da3ff', '#b07cff', '#ffb02e', '#ff4d8d'];
async function openBox(box) {
  const { strip, win, winIndex } = rollBox(box);
  await sheet(`<div class="px-open" style="--gc:${box.color}"><h2>${esc(L(box.n))}</h2><div class="px-stage">${giftArt(box.color, true)}<div class="px-rays"></div></div><div class="roulette px-roul hidden"><div class="mark"></div><div class="strip">${strip.map((x) => `<div class="cell" style="--rc:${RC[x.tier]}">${itemSVG(x.it)}</div>`).join('')}</div></div><div class="center mt prize" style="min-height:70px"></div><div class="px-confetti"></div><button class="btn block take hidden">${T('Забрать', 'Забрати', 'Take it')}</button></div>`, {
    modal: true,
    after(el) {
      const stage = el.querySelector('.px-stage'), gb = stage.querySelector('.gb'), rl = el.querySelector('.px-roul');
      gb.classList.add('shake'); sfx('tick');
      setTimeout(() => { gb.classList.remove('shake'); gb.classList.add('open'); sfx('ok'); }, 900);
      setTimeout(() => {
        stage.classList.add('hidden'); rl.classList.remove('hidden');
        const stripEl = rl.querySelector('.strip');
        const target = winIndex * 108 - rl.clientWidth / 2 + 50 + (Math.random() * 60 - 30);
        stripEl.style.transition = 'transform 4.2s cubic-bezier(.12,.6,.1,1)';
        requestAnimationFrame(() => { stripEl.style.transform = `translateX(${-target}px)`; });
        let ticks = 0; const tk = setInterval(() => { ticks++; sfx('tick'); if (ticks > 28) clearInterval(tk); }, 140);
        setTimeout(() => {
          sfx(win.tier >= 3 ? 'win' : 'ok');
          rl.querySelectorAll('.cell')[winIndex]?.classList.add('won');
          el.querySelector('.prize').innerHTML = `<div class="px-prize" style="--rc:${RC[win.tier]}"><b>${esc(itemTitle(win.it))}</b><small>◆ ${T('ценность', 'цінність', 'value')} ≈ ${fmt(win.v)}</small></div>`;
          if (win.tier >= 3) el.querySelector('.px-confetti').innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * 0.08}s;--c:${RC[2 + (i % 4)]}"></i>`).join('');
          const b = el.querySelector('.take'); b.classList.remove('hidden');
          b.onclick = () => { if (!takeBoxPrize(win)) { toast(T('Нет места — приз продан за 50%', 'Немає місця — приз продано за 50%', 'No space — prize sold for 50%'), 'r'); earn(win.v * 0.5, 'sale', 'box'); } closeSheet(); rerender(); };
        }, 4400);
      }, 1500);
    },
  });
}
async function revealContainer(res) {
  const c = cdef(res.own.def), d = res.total - res.own.price;
  await sheet(`<div class="px-open" style="--gc:${CONT_COLOR[c.id]}"><h2>${c.ic} ${esc(L(c.n))}</h2><div class="px-doors"><i></i><i></i></div><div class="ct-reveal">${res.items.map((it, i) => `<div class="ct-it" style="animation-delay:${0.6 + i * 0.12}s"><div class="th">${img(it, { lite: true })}</div><small>${esc(itemTitle(it))}</small><b>${fmt(res.own.items[i].v)}</b></div>`).join('')}</div>
    <div class="card mt"><div class="kv"><span>${T('Вещей', 'Речей', 'Items')}</span><b>${res.items.length}</b></div><div class="kv"><span>${T('Заплачено', 'Сплачено', 'Paid')}</span><b>${fmt(res.own.price)}</b></div><div class="kv"><span>${T('Оценка на вид', 'Оцінка на вигляд', 'Looks worth')}</span><b class="${d >= 0 ? 'g' : 'r'}">${fmt(res.total)} (${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))})</b></div></div>
    <p class="small m">${T('Это оценка «как выглядит». Реплики и скрытые дефекты покажет только легит‑чек и осмотр.', 'Це оцінка «як виглядає». Репліки й приховані дефекти покаже лише легіт‑чек і огляд.', 'That’s what it looks like. Only legit checks and inspection show replicas and hidden defects.')}</p><button class="btn block" data-a="closeSheet">${T('На склад', 'На склад', 'To storage')}</button></div>`);
}

export const shopApp = {
  id: 'shop', glyph: 'cart', lvl: 3, live: true,
  name: () => regName('marketplace'), colors: () => regColors('marketplace'),
  badge: () => orderBadge(),
  views: { main: homeView, boxes: boxesView, catalog: catalogView, conts: contsView, orders: ordersView },
  tabs: [
    { v: 'main', label: ['Главная', 'Головна', 'Home'], icon: 'home' },
    { v: 'boxes', label: ['Боксы', 'Бокси', 'Boxes'], icon: 'gift' },
    { v: 'catalog', label: ['Каталог', 'Каталог', 'Catalog'], icon: 'tag' },
    { v: 'conts', label: ['Контейнеры', 'Контейнери', 'Containers'], icon: 'truck', badge: () => contState().own.filter((o) => !o.opened && G.s.t >= o.eta).length },
    { v: 'orders', label: ['Заказы', 'Замовлення', 'Orders'], icon: 'box', badge: () => orderBadge() },
  ],
  title: (v) => (v === 'main' ? regName('marketplace') : v === 'boxes' ? T('Боксы', 'Бокси', 'Boxes') : v === 'catalog' ? T('Каталог', 'Каталог', 'Catalog') : v === 'conts' ? T('Контейнеры', 'Контейнери', 'Containers') : T('Мои заказы', 'Мої замовлення', 'My orders')),
  actions: {
    pcat: (v) => { M.cat = v; if (UI.view === 'catalog') rerender(); else switchTab('catalog'); },
    pview: (id, el) => {
      const kind = el.dataset.w;
      const x = kind === 'lot' ? lotFeed().deals.find((d) => d.id === id) : storeFeed().items.find((y) => y.id === id);
      if (!x || x.sold) return toast(T('Уже раскупили', 'Вже розкупили', 'Sold out'), 'r');
      sheet(productSheet(x, kind));
    },
    pbuy: (id, el) => {
      const r = el.dataset.w === 'lot' ? buyLot(id) : buyStore(id);
      if (!r.ok) return toast(r.msg || T('Уже раскупили', 'Вже розкупили', 'Sold out'), 'r');
      closeSheet(); sfx('cash');
      toast(T('Заказ оформлен — смотрите в «Заказах»', 'Замовлення оформлено — дивіться в «Замовленнях»', 'Ordered — see Orders'), 'g');
      rerender();
    },
    pbox: async (id) => {
      const b = specialBox(id); if (!b) return;
      if (id !== 'gift' && !(await confirmBox(L(b.n), T(`Открыть за ${fmt(b.price)}?`, `Відкрити за ${fmt(b.price)}?`, `Open for ${fmt(b.price)}?`), T('Открыть', 'Відкрити', 'Open')))) return;
      if (!paySpecial(b)) return toast(b.left <= 0 || b.taken ? T('Лимит исчерпан', 'Ліміт вичерпано', 'Limit reached') : T('Не хватает денег', 'Не вистачає грошей', 'Not enough money'), 'r');
      await openBox(b);
      rerender();
    },
    contbuy: async (id) => {
      const o = [...containerOffers(), ...specialContainers()].find((x) => x.id === id); if (!o || o.sold) return;
      const c = cdef(o.def);
      if (!(await confirmBox(`${c.ic} ${L(c.n)}`, T(`${fmt(o.price)} · внутри ${c.cnt[0]}–${c.cnt[1]} вещей, что именно — неизвестно. Привезут через ${dur(c.eta)}.`, `${fmt(o.price)} · усередині ${c.cnt[0]}–${c.cnt[1]} речей, що саме — невідомо. Привезуть через ${dur(c.eta)}.`, `${fmt(o.price)} · ${c.cnt[0]}–${c.cnt[1]} unknown items inside. Arrives in ${dur(c.eta)}.`), T('Купить', 'Купити', 'Buy')))) return;
      const r = buyContainer(id);
      if (r.ok) { sfx('cash'); toast(T('Контейнер ваш — уже везут', 'Контейнер ваш — уже везуть', 'It’s yours — on its way'), 'g'); } else toast(r.msg || '—', 'r');
      rerender();
    },
    contopen: async (id) => { const r = openContainer(id); if (!r.ok) return toast(r.msg || '—', 'r'); sfx(r.total > r.own.price * 1.3 ? 'win' : 'ok'); rerender(); await revealContainer(r); rerender(); },
    pret: async (id) => {
      const o = orderById(id); if (!o) return;
      const bad = isBad(o);
      if (!(await confirmBox(T('Вернуть заказ?', 'Повернути замовлення?', 'Return the order?'), bad ? T(`Товар не соответствует описанию — вернут всё: ${fmt(o.paid)}.`, `Товар не відповідає опису — повернуть усе: ${fmt(o.paid)}.`, `Not as described — full refund: ${fmt(o.paid)}.`) : T(`Вернут цену товара ${fmt(o.price)}; доставка и комиссия не возвращаются.`, `Повернуть ціну товару ${fmt(o.price)}; доставка й комісія не повертаються.`, `You get ${fmt(o.price)} back; delivery and fees are not refunded.`), T('Вернуть', 'Повернути', 'Return')))) return;
      const r = returnOrder(id);
      if (r.ok) { sfx('cash'); toast(`+${fmt(r.back)}`, 'g'); } else toast(r.msg, 'r');
      rerender();
    },
    pdisc: (id) => {
      const r = askDiscount(id);
      if (!r.ok) return;
      if (r.refused) toast(T('Продавец отказал в компенсации', 'Продавець відмовив у компенсації', 'The seller refused'), 'r');
      else { sfx('cash'); toast(T(`Компенсация +${fmt(r.amt)}`, `Компенсація +${fmt(r.amt)}`, `Compensation +${fmt(r.amt)}`), 'g'); }
      rerender();
    },
  },
};
