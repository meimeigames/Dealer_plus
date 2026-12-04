// Local classifieds app (Авитон / ОЛІКС / CraigBoard …): feed, listing, chats & haggling, my listings, seller profile.
import { G, emit, on } from '../core/state.js';
import { T, L, clockDur } from '../core/i18n.js';
import { esc, clamp } from '../core/util.js';
import { CATS, CAT_LIST } from '../data/catalog.js';
import { fmt, nicePrice } from '../core/money.js';
import { countryOf } from '../data/world.js';
import { shadeOf, shownRisk } from '../game/hot.js';
import { icon } from '../ui/icons.js';
import { go, rerender, toast, askPrice, choose, confirmBox, openApp, ago, UI, replace, sheet, resolveSheet } from '../ui/shell.js';
import { img, tile, tags, specs, defectList, empty, avatar, stars, gallery } from '../ui/comp.js';
import { listingViews } from '../data/views.js';
import { hashStr } from '../core/rng.js';
import { feedFor, feedTimeLeft, findListing, isBelowMarket, marketEstimate, listingDesc, openBuyChat, sellerRespond, DISTRICTS, pickupInfo } from '../game/market.js';
import { charisma } from '../game/sell.js';
import { chatGreet, chatPersuade, chatCounter, chatAccept, chatDecline, chatAnswer, completeSale, scamClick, scamReport, linkOpen, linkReport, linkIgnore, officialSite, resolveClaim, myListing, unlist, PLATFORMS } from '../game/sell.js';
import { answerOptions, sellerTopics, sellerAnswer } from '../game/talk.js';
import { TYPES, isBanned, banLeft, appealReview, appealBan, askQuestion, sellerDisputeInfo, disputeSeller, BAN_STRIKES, openTickets } from '../game/support.js';
import { RNG } from '../core/rng.js';
import { itemTitle, itemSub, isVehicle } from '../game/items.js';
import { getItem, repScore, getStat } from '../game/player.js';
import { traitName, TRAITS } from '../game/npc.js';
import { playMini } from '../mini/engine.js';
import { regName, regColors, cityName, buyFlow, inspectFlow, legitFlow, sellFlow, region } from './common.js';
import { sfx } from '../ui/sfx.js';
import { useEnergy, hasEnergy } from '../game/needs.js';
import { bargainQuote, bargainAfterInspect, quickDiscount, showPoints, applyShow } from '../game/viewing.js';
import { DEFECTS } from '../data/catalog.js';
import { defectName } from '../game/items.js';
import { cityState, addMeet } from '../game/city.js';

const F = { q: '', cat: 'all', sort: 'new' };
const SORTS = { new: ['Сначала новые', 'Спочатку нові', 'Newest first'], cheap: ['Дешевле', 'Дешевше', 'Cheapest'], exp: ['Дороже', 'Дорожче', 'Most expensive'], deal: ['Выгодные', 'Вигідні', 'Best deals'] };
const gal = { id: null, i: 0, n: 1 };
const unreadChats = () => G.s.chats.filter((c) => c.unread && c.st !== 'closed').length;

function feedView() {
  const s = G.s;
  const f = feedFor();
  let items = f.items.filter((l) => !(l.sold && l.buyer === 'me'));
  if (F.cat === 'fav') items = items.filter((l) => s.favs.includes(l.id));
  else if (F.cat !== 'all') items = items.filter((l) => l.item.cat === F.cat);
  if (F.q) { const q = F.q.toLowerCase(); items = items.filter((l) => itemTitle(l.item).toLowerCase().includes(q)); }
  const est = (l) => marketEstimate(l.item, l.city);
  if (F.sort === 'new') items.sort((a, b) => b.posted - a.posted);
  if (F.sort === 'cheap') items.sort((a, b) => a.price - b.price);
  if (F.sort === 'exp') items.sort((a, b) => b.price - a.price);
  if (F.sort === 'deal') items.sort((a, b) => a.price / est(a) - b.price / est(b));
  const cats = ['all', 'fav', ...CAT_LIST.filter((c) => f.items.some((l) => l.item.cat === c))];
  const chips = cats.map((c) => `<button class="chip${F.cat === c ? ' on' : ''}" data-a="cat" data-v="${c}">${c === 'all' ? T('Все', 'Усі', 'All') : c === 'fav' ? T('Избранное', 'Обране', 'Favourites') : `${CATS[c].icon} ${esc(L(CATS[c].name))}`}</button>`).join('');
  return `<div class="search"><label class="box">${icon('search')}<input placeholder="${T('Поиск по объявлениям', 'Пошук оголошень', 'Search listings')}" value="${esc(F.q)}" data-in="q"></label><div class="tmr">${icon('clock')}<span data-cd="${f.refreshAt}">${clockDur(feedTimeLeft())}</span></div></div>
    <div class="chips">${chips}</div>
    <div class="row between mb"><span class="small m">${T('Найдено', 'Знайдено', 'Found')}: ${items.length} · ${esc(cityName())}</span><button class="b bold" data-a="sort" style="font-size:16px">${esc(L(SORTS[F.sort]))} ⇅</button></div>
    ${items.length ? `<div class="tiles">${items.map((l) => tile(l.item, { id: l.id, price: l.price, subHTML: `${esc(L(DISTRICTS[l.dist]))} · ${ago(l.posted)}`, below: !l.sold && isBelowMarket(l), fav: s.favs.includes(l.id), sold: l.sold ? T('ПРОДАНО', 'ПРОДАНО', 'SOLD') : '' })).join('')}</div>` : empty('search', T('Ничего не найдено', 'Нічого не знайдено', 'Nothing found'), T('Лента обновится по таймеру.', 'Стрічка оновиться за таймером.', 'The feed refreshes on a timer.'))}`;
}

function itemView(p) {
  const l = findListing(p.id);
  if (!l) return empty('box', T('Объявление снято', 'Оголошення знято', 'Listing removed'));
  const it = l.item;
  if (gal.id !== l.id) { gal.id = l.id; gal.i = 0; }
  const photos = listingViews(it, hashStr(String(l.id)));
  gal.n = photos.length;
  const est = marketEstimate(it, l.city);
  const pi = pickupInfo(l);
  const sel = l.seller;
  const chat = G.s.chats.find((c) => c.kind === 'buy' && c.ref === l.id);
  const price = chat?.st === 'deal' ? chat.deal : l.price;
  return `${gallery(it, photos, gal.i)}
    <div class="price-big">${fmt(price)}${price !== l.price ? ` <s class="small m">${fmt(l.price)}</s>` : ''}</div>
    <div style="font-size:18px;margin:4px 0">${esc(itemTitle(it))}</div>
    <div class="small m">${esc(itemSub(it))} · ${esc(L(DISTRICTS[l.dist]))} · ${ago(l.posted)} · 👁 ${l.views}</div>
    ${tags(it, { below: isBelowMarket(l) })}
    <div class="card mt"><div class="row between"><span class="m">${T('Рыночная оценка', 'Ринкова оцінка', 'Market estimate')}</span><b>≈ ${fmt(est)}</b></div><div class="small ${price < est ? 'g' : 'r'}">${price < est ? T(`Потенциальная выгода ≈ ${fmt(est - price)}`, `Потенційна вигода ≈ ${fmt(est - price)}`, `Potential margin ≈ ${fmt(est - price)}`) : T('Дороже рынка', 'Дорожче ринку', 'Above market')}</div></div>
    ${l.sold ? `<div class="card warn"><b>${T('Продано', 'Продано', 'Sold')}</b> <span class="m">${esc(l.buyer === 'me' ? T('вам', 'вам', 'to you') : l.buyer)}</span></div>` : `
    <div class="btns"><button class="btn ghost" data-a="chat" data-v="${l.id}">${icon('chat')} ${T('Написать', 'Написати', 'Message')}</button><button class="btn" data-a="buy" data-v="${l.id}">${T('Купить', 'Купити', 'Buy')}</button></div>
    <div class="btns"><button class="btn dark" data-a="inspect" data-v="${l.id}">🔍 ${it.inspected ? T('Осмотрено', 'Оглянуто', 'Inspected') : T('Осмотреть', 'Оглянути', 'Inspect')} <span class="small m">${fmt(pi.fare)}</span></button>${['bags', 'watches', 'sneakers', 'jewelry', 'clothing', 'perfume', 'cards', 'accessories', 'art', 'antiques', 'toys', 'collectibles'].includes(it.cat) && G.s.level >= 2 ? `<button class="btn dark" data-a="legit" data-v="${l.id}">🔎 ${T('Легит‑чек', 'Легіт‑чек', 'Legit')}</button>` : ''}</div>`}
    <h3 class="sub">${T('Продавец', 'Продавець', 'Seller')}</h3>
    <div class="card row">${avatar(sel.name, sel.hue)}<div class="grow"><b>${esc(sel.name)}</b><div class="small m">${esc(traitName(sel.trait))} · ★ ${sel.rating} · ${sel.deals} ${T('сделок', 'угод', 'deals')}</div></div></div>
    <h3 class="sub">${T('Описание', 'Опис', 'Description')}</h3><div class="card">${esc(listingDesc(l))}</div>
    <h3 class="sub">${T('Состояние', 'Стан', 'Condition')}</h3>${defectList(it)}
    <h3 class="sub">${T('Характеристики', 'Характеристики', 'Specs')}</h3><div class="card">${specs(it)}</div>`;
}

function chatsView() {
  const list = G.s.chats.slice().sort((a, b) => (b.msgs[b.msgs.length - 1]?.t || b.t) - (a.msgs[a.msgs.length - 1]?.t || a.t));
  if (!list.length) return `<h2 class="sec">${T('Сообщения', 'Повідомлення', 'Messages')}</h2><p class="p">${T('Здесь и продавцы, у которых вы покупаете, и покупатели ваших вещей. Переписка с продавцами пропадает, когда лента обновляется.', 'Тут і продавці, у яких ви купуєте, і покупці ваших речей. Листування з продавцями зникає після оновлення стрічки.', 'Sellers you buy from and buyers of your items. Seller chats vanish when the feed refreshes.')}</p>` + empty('chat', T('Пока пусто', 'Поки порожньо', 'Nothing yet'), T('Выставьте вещь на продажу — покупатели напишут.', 'Виставте річ на продаж — покупці напишуть.', 'List an item and buyers will write.'));
  return `<h2 class="sec">${T('Сообщения', 'Повідомлення', 'Messages')}</h2>` + list.map((c) => {
    const last = c.msgs[c.msgs.length - 1];
    const role = c.kind === 'buy' ? T('продаёт', 'продає', 'selling') : c.kind === 'claim' ? (c.st === 'dispute' ? T('спор в поддержке', 'спір у підтримці', 'dispute') : T('претензия', 'претензія', 'complaint')) : T('покупает', 'купує', 'buying');
    const tr = c.npc.trait ? ` · ${traitName(c.npc.trait)}` : '';
    return `<div class="list-item" data-a="go" data-v="chat" data-id="${c.id}" style="${c.st === 'closed' ? 'opacity:.55' : ''}">${avatar(c.npc.name, c.npc.hue)}<div class="grow"><div class="t">${esc(c.npc.name)} <span class="${c.kind === 'claim' ? 'r' : 'g'} small">${role}${esc(tr)}</span></div><div class="s">${esc(c.title)}</div><div class="s" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(last?.tx || '')}</div></div>${c.unread ? '<span class="tag r">●</span>' : ''}</div>`;
  }).join('');
}

function chatView(p) {
  const c = G.s.chats.find((x) => x.id === p.id);
  if (!c) return empty('chat', T('Чат не найден', 'Чат не знайдено', 'Chat not found'));
  c.unread = 0;
  const l = c.kind === 'buy' ? findListing(c.ref) : null;
  const it = c.kind === 'sell' ? getItem(c.itemId) : c.kind === 'buy' ? l?.item || c.itemSnap : c.sale?.itemSnap;
  const top = it ? `<div class="chat-top"><div class="th">${img(it)}</div><div class="grow"><b style="font-size:18px">${c.kind === 'sell' ? T('Ваша цена', 'Ваша ціна', 'Your price') : T('Цена', 'Ціна', 'Price')}: ${fmt(c.kind === 'sell' ? c.ask : c.kind === 'buy' ? (c.deal || c.ask) : c.sale.price)}</b><div class="small m">${esc(c.title)}</div></div></div>` : '';
  const msgs = c.msgs.map((m) => `<div class="msg ${m.f}">${m.link ? esc(m.tx).replace(esc(m.link), `<a class="link">${esc(m.link)}</a>`) : esc(m.tx)}<span class="tm">${new Date(0, 0, 0, Math.floor((m.t % 1440) / 60), m.t % 60).toTimeString().slice(0, 5)}</span></div>`).join('');
  let opts = '';
  const O = (a, label, cls = '') => `<button class="opt ${cls}" data-a="${a}" data-v="${c.id}">${label}</button>`;
  if (c.kind === 'sell' && c.st === 'open' && c.q && it) {
    const TAG = { honest: '✅', vague: '🤷', lie: '🤥', social: '💬' };
    answerOptions(it, c.q).forEach((a, i) => { opts += `<button class="opt ${a.k === 'honest' || a.k === 'social' ? 'solid' : a.k === 'lie' ? 'red' : ''}" data-a="answer" data-v="${c.id}" data-k="${a.k}" data-i="${i}">${TAG[a.k]} ${esc(a.label)}${a.k === 'lie' ? `<small style="display:block;opacity:.75;font-weight:500;font-size:12px">${T('ложь сохранится в переписке — покупатель может пойти в поддержку', 'брехня збережеться в листуванні — покупець може піти до підтримки', 'the lie stays in the chat — the buyer may go to support')}</small>` : ''}</button>`; });
    opts += O('decline', T('Нет, спасибо', 'Ні, дякую', 'No, thanks'));
  } else if (c.kind === 'sell' && c.st === 'open') {
    if (!c.greeted) opts += O('greet', T('Здравствуйте! Да, ещё продаётся.', 'Добрий день! Так, ще продається.', 'Hello! Yes, still available.'));
    opts += O('accept', T(`Согласен, продам за ${fmt(c.offer)}`, `Згоден, продам за ${fmt(c.offer)}`, `Deal, I’ll sell for ${fmt(c.offer)}`), 'solid');
    opts += O('counter', T('Предложить свою цену', 'Запропонувати свою ціну', 'Counter‑offer'));
    if (c.persuaded < 2) opts += O('persuade', `🎯 ${T('Убедить (торг)', 'Переконати (торг)', 'Persuade (haggle)')} <small style="opacity:.7">· ${T('харизма', 'харизма', 'charisma')} ${Math.round(charisma())}</small>`);
    if (it && c.ask > c.maxPay * 1.02 && c.persuaded >= 2) opts += `<div class="link-hint">💬 ${T('Покупатели смотрят на рыночную цену. Дороже рынка продают харизма и хороший торг — прокачивайте «Мастер торга» и убеждайте.', 'Покупці дивляться на ринкову ціну. Дорожче за ринок продають харизма й добрий торг — прокачуйте «Майстер торгу» й переконуйте.', 'Buyers go by the market price. Charisma and good haggling sell above it — level up “Haggling” and persuade.')}</div>`;
    opts += O('decline', T('Нет, спасибо', 'Ні, дякую', 'No, thanks'));
  } else if (c.kind === 'sell' && c.st === 'agreed') {
    if (it && shadeOf(it)) { const R = shownRisk(it); opts += `<div class="link-hint">🕶 ${T(`Вещь из Тени. На сделке может прийти полиция: ~${Math.round(R.deal * 100)}%${R.deal > R.floor + 0.001 ? ` (уберите следы — будет ${Math.round(R.floor * 100)}%)` : ''}. После закрытия сделки ещё 3–7 минут покупатель может пожаловаться — ~${Math.round(R.complain * 100)}%.`, `Річ із Тіні. На угоду може прийти поліція: ~${Math.round(R.deal * 100)}%${R.deal > R.floor + 0.001 ? ` (приберіть сліди — буде ${Math.round(R.floor * 100)}%)` : ''}. Після закриття угоди ще 3–7 хвилин покупець може поскаржитися — ~${Math.round(R.complain * 100)}%.`, `A Shade item. Police may show up at the deal: ~${Math.round(R.deal * 100)}%${R.deal > R.floor + 0.001 ? ` (wipe the traces — ${Math.round(R.floor * 100)}%)` : ''}. For 3–7 minutes after the deal closes the buyer may complain — ~${Math.round(R.complain * 100)}%.`)}</div>`; }
    opts += O('ship', `📦 ${T('Упаковать и отправить', 'Запакувати й відправити', 'Pack & ship')}`, 'solid');
    if (it && (it.loc || G.s.player.city) === G.s.player.city) opts += O('meet', `🤝 ${T('Встретиться лично (деньги сразу)', 'Зустрітися особисто (гроші одразу)', 'Meet in person (cash now)')}`);
  } else if (c.st === 'link') {
    const site = officialSite(), app = PLATFORMS.classifieds.n(countryOf(G.s.player.city));
    opts += `<div class="link-hint">🔎 ${T(`Настоящие ссылки ${esc(app)} — только <b>${site}/…</b>: сразу после «${site}» идёт «/». Лишние слова, другая зона, буквы‑двойники (0 вместо o, I вместо l) или «${site}.что‑то‑ещё» — развод. Но иногда покупатели и правда присылают настоящую «Безопасную сделку».`, `Справжні посилання ${esc(app)} — лише <b>${site}/…</b>: одразу після «${site}» йде «/». Зайві слова, інша зона, літери‑двійники (0 замість o, I замість l) чи «${site}.щось‑ще» — розвод. Але іноді покупці й справді надсилають справжню «Безпечну угоду».`, `Real ${esc(app)} links are only <b>${site}/…</b>: a “/” right after “${site}”. Extra words, another zone, look‑alike letters (0 for o, I for l) or “${site}.something‑else” mean a scam. But now and then a buyer really sends the genuine safe‑deal page.`)}</div>`;
    opts += O('linkopen', T('🔗 Перейти по ссылке', '🔗 Перейти за посиланням', '🔗 Open the link'));
    opts += O('linkreport', `🛡 ${T('Это развод — пожаловаться', 'Це розвод — поскаржитися', 'It’s a scam — report')}`);
    opts += O('linkignore', `✋ ${T('Не открывать — обычная отправка или встреча', 'Не відкривати — звичайна відправка чи зустріч', 'Don’t open — normal shipping or meeting')}`);
  } else if (c.st === 'scam') {
    const SCL = { link: T('🔗 Перейти по ссылке', '🔗 Перейти за посиланням', '🔗 Open the link'), code: T('🔢 Отправить код из СМС', '🔢 Надіслати код з СМС', '🔢 Send the SMS code'), shot: T('📦 Поверить скрину и отправить', '📦 Повірити скріну й відправити', '📦 Trust the screenshot and ship'), over: T('💸 Вернуть «лишнее»', '💸 Повернути «зайве»', '💸 Send back the “extra”') };
    opts += O('scamclick', SCL[c.scamKind] || SCL.link, 'red');
    opts += O('scamreport', `🛡 ${T('Это развод — пожаловаться', 'Це розвод — поскаржитися', 'It’s a scam — report')}`, 'solid');
  } else if (c.kind === 'claim' && c.st === 'dispute') {
    opts += `<button class="opt" data-a="go" data-v="ticket" data-id="${c.ticket}">🛡 ${T('Открыть спор в поддержке', 'Відкрити спір у підтримці', 'Open the dispute')}</button>`;
  } else if (c.kind === 'claim' && c.st === 'claim') {
    opts += O('refund', T('Вернуть деньги (вещь вернётся)', 'Повернути гроші (річ повернеться)', 'Refund (item comes back)'), 'solid');
    opts += O('partial', T('Предложить компенсацию', 'Запропонувати компенсацію', 'Offer partial compensation'));
    opts += O('refuse', T('Отказать', 'Відмовити', 'Refuse'), 'red');
  } else if (c.kind === 'buy' && (c.st === 'open' || c.st === 'deal') && l && !l.sold) {
    if (!c.msgs.length) opts += O('bhello', T('Здравствуйте! Ещё актуально?', 'Добрий день! Ще актуально?', 'Hi! Still available?'));
    if ((c.askedSeller || []).length < 3) opts += O('bask', `❓ ${T('Спросить продавца', 'Запитати продавця', 'Ask the seller')}`);
    if (c.st === 'deal') opts += O('bbuy', T(`Беру за ${fmt(c.deal)}`, `Беру за ${fmt(c.deal)}`, `I’ll take it for ${fmt(c.deal)}`), 'solid');
    else { opts += O('boffer', T('Предложить цену', 'Запропонувати ціну', 'Make an offer')); opts += O('bbuy', T(`Купить за ${fmt(c.ask)}`, `Купити за ${fmt(c.ask)}`, `Buy for ${fmt(c.ask)}`), 'solid'); }
  }
  return `${top}<div class="msgs">${msgs || `<div class="msg sys">${T('Начните диалог', 'Почніть діалог', 'Start the conversation')}</div>`}</div>${opts ? `<div class="opts">${opts}</div>` : `<div class="msg sys" style="margin:10px auto">${T('Диалог завершён', 'Діалог завершено', 'Conversation closed')}</div>`}`;
}

function supportView() {
  const s = G.s;
  const st = s.support || { tickets: [], strikes: 0, banUntil: 0 };
  const banned = isBanned();
  const eligible = s.inv.filter((it) => it.bought && sellerDisputeInfo(it).ok);
  return `<h2 class="sec">${T('Служба поддержки', 'Служба підтримки', 'Support')}</h2>
    <div class="card ${banned ? 'warn' : ''}"><div class="row between"><b>${T('Статус аккаунта', 'Статус акаунта', 'Account status')}</b><span class="${banned ? 'r' : st.strikes ? 'o' : 'g'} bold">${banned ? T('Объявления заморожены', 'Оголошення заморожено', 'Listings frozen') : st.strikes ? T(`Предупреждений: ${st.strikes}/${BAN_STRIKES}`, `Попереджень: ${st.strikes}/${BAN_STRIKES}`, `Warnings: ${st.strikes}/${BAN_STRIKES}`) : T('Без нарушений', 'Без порушень', 'In good standing')}</span></div>
      ${banned ? `<div class="small m">${T('Осталось', 'Залишилося', 'Time left')}: ${clockDur(banLeft())}</div><button class="btn block mt" data-a="banappeal">${T('Подать апелляцию', 'Подати апеляцію', 'Appeal')}</button>` : `<div class="small m">${T('Ложь в переписке и продажа подделок дают предупреждения. Три предупреждения — заморозка объявлений на 2 дня.', 'Брехня в листуванні та продаж підробок дають попередження. Три попередження — заморожування оголошень на 2 дні.', 'Lying in chats and selling fakes earn warnings. Three warnings freeze your listings for 2 days.')}</div>`}</div>
    <h3 class="sub">${T('Новое обращение', 'Нове звернення', 'New request')}</h3>
    <div class="opt-grid">
      <button data-a="sdispute">🧾 ${esc(L(TYPES.seller))}<small>${eligible.length ? T(`Можно по ${eligible.length} покупкам`, `Можна за ${eligible.length} покупками`, `${eligible.length} purchases eligible`) : T('Покупки с доставкой, 3 дня', 'Покупки з доставкою, 3 дні', 'Delivered purchases, 3 days')}</small></button>
      <button data-a="go" data-v="profile">⭐ ${esc(L(TYPES.review))}<small>${T('Из профиля, у отзыва', 'З профілю, біля відгуку', 'From your profile')}</small></button>
      <button data-a="go" data-v="chats">🚨 ${esc(L(TYPES.scam))}<small>${T('Кнопка в чате с мошенником', 'Кнопка в чаті з шахраєм', 'Button in the scam chat')}</small></button>
      <button data-a="squestion">💬 ${esc(L(TYPES.question))}<small>${T('Советы и правила', 'Поради та правила', 'Tips and rules')}</small></button>
    </div>
    <h3 class="sub">${T('Мои обращения', 'Мої звернення', 'My tickets')}</h3>
    ${st.tickets.length ? st.tickets.map((t) => `<div class="list-item" data-a="go" data-v="ticket" data-id="${t.id}"><div class="avatar" style="background:#1d2a44;color:#7fb0ff">🛡</div><div class="grow"><div class="t">${esc(t.title)}</div><div class="s">${t.st === 'done' ? (t.outcome === 'win' ? `<span class="g">${T('Решено в вашу пользу', 'Вирішено на вашу користь', 'Resolved in your favour')}</span>` : `<span class="r">${T('Отказано / не в вашу пользу', 'Відмовлено / не на вашу користь', 'Not in your favour')}</span>`) : t.st === 'review' ? T('На рассмотрении', 'На розгляді', 'Under review') : T('Принято', 'Прийнято', 'Received')} · ${ago(t.at)}</div></div>${t.unread ? '<span class="tag r">●</span>' : ''}</div>`).join('') : empty('shield', T('Обращений нет', 'Звернень немає', 'No tickets'), T('Надеемся, и не понадобятся 🙂', 'Сподіваємося, і не знадобляться 🙂', 'Hopefully you won’t need any 🙂'))}`;
}
function ticketView(p) {
  const t = (G.s.support?.tickets || []).find((x) => x.id === p.id);
  if (!t) return empty('shield', T('Обращение не найдено', 'Звернення не знайдено', 'Ticket not found'));
  t.unread = 0;
  const msgs = t.msgs.map((m) => `<div class="msg ${m.f === 'me' ? 'me' : m.f === 'sys' ? 'sys' : 'them'}">${m.f === 'agent' ? `<b class="small" style="display:block;color:#7fb0ff">${esc(t.agent)} · ${T('поддержка', 'підтримка', 'support')}</b>` : ''}${esc(m.tx)}<span class="tm">${new Date(0, 0, 0, Math.floor((m.t % 1440) / 60), m.t % 60).toTimeString().slice(0, 5)}</span></div>`).join('');
  const status = t.st === 'done' ? '' : `<div class="msg sys" style="margin:10px auto">${t.st === 'review' ? T('Специалист изучает материалы…', 'Фахівець вивчає матеріали…', 'An agent is reviewing…') : T('Обращение в очереди…', 'Звернення в черзі…', 'Ticket queued…')} ⏳ ${clockDur(Math.max(0, t.eta - G.s.t))}</div>`;
  return `<div class="card"><b>${esc(t.title)}</b><div class="small m">№ ${esc(t.id.slice(-6).toUpperCase())} · ${ago(t.at)}</div></div><div class="msgs">${msgs}</div>${status}`;
}

function mineView() {
  const s = G.s;
  const list = s.listings.map((l) => ({ l, it: getItem(l.itemId) })).filter((x) => x.it);
  const auc = s.inv.filter((i) => i.auction);
  return `<h2 class="sec">${T('Мои объявления', 'Мої оголошення', 'My listings')}</h2><p class="p">${T('Склад', 'Склад', 'Storage')}: ${s.inv.filter((i) => !i.shop).length} ${T('вещей', 'речей', 'items')}. ${T('Выставить новую вещь можно из «Склада».', 'Виставити нову річ можна зі «Складу».', 'List new items from Storage.')}</p>
    <button class="btn block mb" data-a="open" data-v="inventory">${icon('archive')} ${T('Открыть склад', 'Відкрити склад', 'Open storage')}</button>
    ${list.length ? list.map(({ l, it }) => `<div class="list-item" data-a="open" data-v="inventory" data-w="item" data-p='${JSON.stringify({ id: it.id })}'><div class="th">${img(it)}</div><div class="grow"><div class="t">${esc(itemTitle(it))}</div><div class="s">${fmt(l.price)} · ${esc(PLATFORMS[l.platform]?.n(region()) || '')} · 👁 ${l.views} · 💬 ${l.offers}</div><div class="s">${l.disclose ? T('дефекты указаны', 'дефекти вказано', 'issues disclosed') : `<span class="o">${T('дефекты скрыты', 'дефекти приховано', 'issues hidden')}</span>`}</div></div><button class="btn xs dark" data-a="unlist" data-v="${it.id}">✕</button></div>`).join('') : empty('tag', T('Нет активных объявлений', 'Немає активних оголошень', 'No active listings'))}
    ${auc.length ? `<h3 class="sub">${T('На аукционе', 'На аукціоні', 'At auction')}</h3>` + auc.map((it) => `<div class="list-item"><div class="th">${img(it)}</div><div class="grow"><div class="t">${esc(itemTitle(it))}</div><div class="s">${T('Ставка', 'Ставка', 'Bid')}: ${it.auction.bid ? fmt(it.auction.bid) : '—'} · ${it.auction.bids} · <span data-cd="${it.auction.end}"></span></div></div></div>`).join('') : ''}`;
}

function profileView() {
  const s = G.s;
  const r = s.rep;
  const sc = repScore();
  return `<div class="card center"><div class="avatar" style="width:72px;height:72px;font-size:30px;margin:0 auto 8px;background:hsl(${s.player.avatar} 40% 20%);color:hsl(${s.player.avatar} 80% 70%)">${esc(s.player.name[0])}</div><h3>${esc(s.player.name)}</h3><div class="y" style="font-size:22px">${r.n ? stars(sc) : '☆☆☆☆☆'}</div><div class="small m">${r.n ? `${sc.toFixed(2)} · ${r.n} ${T('отзывов', 'відгуків', 'reviews')}` : T('Пока нет отзывов', 'Поки немає відгуків', 'No reviews yet')}</div></div>
    <div class="stats"><div class="stat"><small>${T('Продано', 'Продано', 'Sold')}</small><b>${getStat('sold')}</b></div><div class="stat"><small>${T('Куплено', 'Куплено', 'Bought')}</small><b>${getStat('bought')}</b></div><div class="stat"><small>${T('Прибыль', 'Прибуток', 'Profit')}</small><b class="g">${fmt(getStat('profit'))}</b></div><div class="stat"><small>${T('Лучшая сделка', 'Найкраща угода', 'Best flip')}</small><b>${fmt(s.stats.bestFlip || 0)}</b></div></div>
    <h3 class="sub">${T('Отзывы', 'Відгуки', 'Reviews')}</h3>${(r.reviews || []).map((x) => `<div class="card"><div class="row between"><span class="y">${stars(x.stars)}</span>${x.stars <= 3 && x.id ? (x.appealed ? `<span class="tiny m">${T('на проверке/проверен', 'на перевірці/перевірено', 'appealed')}</span>` : `<button class="btn xs dark" data-a="appeal" data-v="${x.id}">🛡 ${T('Оспорить', 'Оскаржити', 'Appeal')}</button>`) : ''}</div><div>${esc(x.text)}</div><div class="tiny m">${x.buyer ? esc(x.buyer) + ' · ' : ''}${ago(x.t)}</div></div>`).join('') || `<p class="p">${T('Продавайте честно — и отзывы будут хорошими.', 'Продавайте чесно — і відгуки будуть добрими.', 'Sell honestly to earn good reviews.')}</p>`}`;
}

export default {
  id: 'market', glyph: 'tag', lvl: 1,
  name: () => regName('classifieds'), colors: () => regColors('classifieds'), accent: '#4b8dff',
  dark: () => true,
  tabs: [
    { v: 'main', label: ['Объявления', 'Оголошення', 'Listings'], icon: 'grid' },
    { v: 'chats', label: ['Сообщения', 'Повідомлення', 'Messages'], icon: 'chat', badge: unreadChats },
    { v: 'mine', label: ['Мои', 'Мої', 'Mine'], icon: 'tag' },
    { v: 'support', label: ['Поддержка', 'Підтримка', 'Support'], icon: 'shield', badge: () => (G.s.support?.tickets || []).filter((t) => t.unread).length },
    { v: 'profile', label: ['Профиль', 'Профіль', 'Profile'], icon: 'user' },
  ],
  tabOf: (v) => (v === 'item' ? 'main' : v === 'chat' ? 'chats' : v === 'ticket' ? 'support' : v),
  badge: unreadChats,
  title: (v) => (v === 'chat' ? (G.s.chats.find((c) => c.id === UI.params.id)?.npc.name || '') : regName('classifieds')),
  sub: (v) => { if (v !== 'chat') return ''; const c = G.s.chats.find((x) => x.id === UI.params.id); return c ? `${c.kind === 'buy' ? T('Продавец', 'Продавець', 'Seller') : T('Покупатель', 'Покупець', 'Buyer')}${c.npc.trait ? ' · ' + esc(traitName(c.npc.trait)) : ''}` : ''; },
  views: { main: feedView, item: itemView, chats: chatsView, chat: chatView, mine: mineView, profile: profileView, support: supportView, ticket: ticketView },
  inputs: { q: (v) => { F.q = v; clearTimeout(F._t); F._t = setTimeout(() => { const el = document.activeElement; rerender(); setTimeout(() => { const i = document.querySelector('[data-in="q"]'); if (i && el?.dataset?.in === 'q') { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 30); }, 350); } },
  actions: {
    cat: (v) => { F.cat = v; rerender(); },
    sort: async () => { const v = await choose(T('Сортировка', 'Сортування', 'Sort'), Object.entries(SORTS).map(([k, n]) => ({ v: k, label: L(n), cls: k === F.sort ? '' : 'dark' }))); if (v) { F.sort = v; rerender(); } },
    fav: (v, el, ev) => { ev.stopPropagation(); const f = G.s.favs; const i = f.indexOf(v); if (i >= 0) f.splice(i, 1); else f.push(v); sfx('tap'); rerender(); },
    gal: (v) => { gal.i = (gal.i + +v + gal.n) % gal.n; rerender(); },
    buy: async (v) => { const l = findListing(v); if (!l) return; const c = G.s.chats.find((x) => x.kind === 'buy' && x.ref === l.id && x.st === 'deal'); if (await buyFlow(l, c ? c.deal : l.price)) { if (c) c.st = 'closed'; rerender(); } },
    chat: (v) => { const l = findListing(v); if (!l) return; const c = openBuyChat(l); go('chat', { id: c.id }); },
    inspect: async (v) => {
      const l = findListing(v); if (!l || l.sold) return;
      const pi = pickupInfo(l);
      if (!l.item.inspected) {
        if (!hasEnergy(pi.energy)) return toast(T('Нет сил — отдохните', 'Немає сил — відпочиньте', 'Too tired — rest first'), 'r');
        const { spend } = await import('../game/player.js');
        if (!spend(pi.fare, 'travel', T('Дорога на осмотр', 'Дорога на огляд', 'Trip to inspect'))) return toast(T('Не хватает на дорогу', 'Не вистачає на дорогу', 'Can’t afford the fare'), 'r');
        useEnergy(pi.energy);
      }
      // what the ad already told you doesn't count; what you find now is your argument
      const before = new Set(l.item.defects.filter((d) => d.known).map((d) => d.c));
      const r = await inspectFlow(l.item, itemTitle(l.item));
      if (!r || r.quit || l.sold) return;
      const fresh = l.item.defects.filter((d) => d.known && !before.has(d.c)).map((d) => d.c);
      const chatNow = G.s.chats.find((x) => x.kind === 'buy' && x.ref === l.id);
      if (chatNow?.st === 'deal' && chatNow.deal < l.price && !fresh.length) return;
      if (fresh.length) {
        const q = bargainQuote(l, fresh);
        const v = await sheet(`<h2>🔍 ${T('Найдено на осмотре', 'Знайдено під час огляду', 'Found at the inspection')}</h2><p class="small m">${T('Этого не было в объявлении — можно сбить цену.', 'Цього не було в оголошенні — можна збити ціну.', 'None of this was in the ad — use it to bring the price down.')}</p>${fresh.map((c) => `<div class="kv"><span>⚠ ${esc(defectName(c))}</span><b class="r">−${Math.round((DEFECTS[c]?.sev || 0.05) * 100)}%</b></div>`).join('')}<div class="kv mt"><span>${T('Цена в объявлении', 'Ціна в оголошенні', 'Asking price')}</span><b>${fmt(l.price)}</b></div><div class="kv"><span>${T('Предложить', 'Запропонувати', 'Offer')}</span><b class="g">${fmt(q.price)} (−${Math.round(q.pct * 100)}%)</b></div><div class="fv-btns"><button class="btn block" data-r="haggle">🤝 ${T('Сбить цену', 'Збити ціну', 'Haggle it down')}</button><button class="btn dark block" data-r="no">${T('Не торговаться', 'Не торгуватися', 'Don’t haggle')}</button></div>`, { after(el) { el.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => resolveSheet(b.dataset.r); }); } });
        if (v !== 'haggle') return;
        const res = bargainAfterInspect(l, fresh);
        sfx('cash'); toast(T(`Договорились: ${fmt(res.deal)} вместо ${fmt(res.from)}`, `Домовилися: ${fmt(res.deal)} замість ${fmt(res.from)}`, `Deal: ${fmt(res.deal)} instead of ${fmt(res.from)}`), 'g');
        rerender();
      } else {
        const v = await choose(T('Всё как в объявлении', 'Усе як в оголошенні', 'Just as described'), [{ v: 'ask', label: T('Попросить скидку за быструю покупку', 'Попросити знижку за швидку покупку', 'Ask a little off for buying now') }, { v: 'ok', label: T('Ок', 'Ок', 'OK'), cls: 'dark' }]);
        if (v !== 'ask') return;
        const res = quickDiscount(l);
        toast(res.ok ? T(`Скинули: ${fmt(res.deal)}`, `Скинули: ${fmt(res.deal)}`, `Down to ${fmt(res.deal)}`) : T('Продавец не уступил', 'Продавець не поступився', 'The seller won’t budge'), res.ok ? 'g' : '');
        rerender();
      }
    },
    legit: async (v) => { const l = findListing(v); if (l) await legitFlow(l.item, itemTitle(l.item)); },
    unlist: (v, el, ev) => { ev.stopPropagation(); unlist(v); toast(T('Снято с продажи', 'Знято з продажу', 'Unlisted')); rerender(); },
    // sell-side chat
    greet: (id) => { chatGreet(chat(id)); sfx('tap'); rerender(); },
    answer: (id, el) => { const c = chat(id); const it = getItem(c.itemId); if (!it || !c.q) return; const a = answerOptions(it, c.q)[+el.dataset.i]; if (a) { chatAnswer(c, a.k, a.label); sfx('tap'); rerender(); } },
    appeal: (id) => { if (appealReview(id)) { toast(T('Обращение отправлено в поддержку', 'Звернення надіслано до підтримки', 'Sent to support'), 'g'); rerender(); } },
    banappeal: () => { const t = appealBan(); if (t) go('ticket', { id: t.id }); },
    squestion: async () => { const v = await choose(T('Вопрос в поддержку', 'Питання до підтримки', 'Question for support'), [T('Как не нарваться на мошенников?', 'Як не натрапити на шахраїв?', 'How do I avoid scammers?'), T('Как работает гарантия сделки?', 'Як працює гарантія угоди?', 'How does deal protection work?'), T('Почему мне дали предупреждение?', 'Чому мені дали попередження?', 'Why did I get a warning?')].map((x) => ({ v: x, label: x, cls: 'dark' }))); if (v) { const t = askQuestion(v); go('ticket', { id: t.id }); } },
    sdispute: async () => {
      const list = G.s.inv.filter((it) => it.bought && sellerDisputeInfo(it).ok);
      if (!list.length) return toast(T('Нет покупок с доставкой за последние 3 дня', 'Немає покупок із доставкою за останні 3 дні', 'No delivered purchases in the last 3 days'), 'r');
      const v = await choose(L(TYPES.seller), list.map((it) => { const inf = sellerDisputeInfo(it); return { v: it.id, label: `${itemTitle(it)}${inf.hidden.length || inf.fake ? ` — ${T('найдено скрытое', 'знайдено приховане', 'hidden issues found')}` : ''}`, cls: 'dark' }; }));
      if (!v) return;
      const t = disputeSeller(getItem(v)); if (t) go('ticket', { id: t.id });
    },
    bask: async (id) => {
      const c = chat(id); const l = findListing(c.ref); if (!l || l.sold) return;
      const topics = sellerTopics(l.item, new RNG(`${c.id}:topics`)).filter((q) => !(c.askedSeller || []).includes(q.topic));
      const v = await choose(T('Спросить продавца', 'Запитати продавця', 'Ask the seller'), topics.map((q) => ({ v: q.topic, label: q.tx, cls: 'dark' })));
      if (!v) return;
      const q = topics.find((x) => x.topic === v);
      (c.askedSeller ||= []).push(v);
      c.msgs.push({ f: 'me', tx: q.tx, t: G.s.t });
      const a = sellerAnswer(c, l.item, v);
      c.msgs.push({ f: 'them', tx: a.tx, t: G.s.t });
      if (a.lie && a.codes?.length) (c.sellerLies ||= []).push({ topic: v, codes: a.codes });
      sfx('tap'); rerender();
    },
    accept: (id) => { chatAccept(chat(id)); rerender(); },
    decline: (id) => { chatDecline(chat(id)); rerender(); },
    counter: async (id) => { const c = chat(id); const p = await askPrice({ title: T('Ваша цена', 'Ваша ціна', 'Your price'), value: nicePrice((c.offer + c.ask) / 2), min: 1, max: c.ask * 1.5 }); if (p) { chatCounter(c, p); sfx('tap'); rerender(); } },
    persuade: async (id) => { const c = chat(id); const r = await playMini('timing', { title: T('Торг: убеждение', 'Торг: переконання', 'Haggle: persuade'), rounds: 2, label: T('Попадите в зелёную зону — аргумент сработает', 'Влучте в зелену зону — аргумент спрацює', 'Hit the green zone to land your argument') }); if (!r.quit) chatPersuade(c, r.score); rerender(); },
    ship: async (id) => { const c = chat(id); const r = await playMini('pack', { title: T('Упаковка', 'Пакування', 'Packing'), pass: 0.5 }); if (completeSale(c, 'ship', r.quit ? 0.3 : r.score) === 'busted') { sfx('lose'); toast(T('🚔 Посылку задержала полиция', '🚔 Посилку затримала поліція', '🚔 The police stopped the parcel'), 'r'); rerender(); return; } sfx('ok'); toast(T('Отправлено! Деньги придут после доставки', 'Відправлено! Гроші прийдуть після доставки', 'Shipped! Paid on delivery'), 'g'); rerender(); },
    meet: (id) => {
      const c = chat(id); const it = getItem(c?.itemId); if (!c || !it) return;
      const ex = cityState().meets.find((m) => m.chat === id);
      if (ex) { toast(T('Встреча уже на карте — дойдите до точки 📍', 'Зустріч уже на мапі — дійдіть до точки 📍', 'The meeting is on the map — walk to the 📍 dot')); openApp('map'); return; }
      const m = addMeet({ chat: id, who: c.npc?.name || T('Покупатель', 'Покупець', 'Buyer'), title: `${itemTitle(it)} · ${fmt(c.offer)}` });
      c.msgs.push({ f: 'them', tx: T('Договорились, жду на месте. Скинул точку на карте 📍', 'Домовились, чекаю на місці. Скинув точку на мапі 📍', 'Deal, I’ll wait there. Dropped a pin on the map 📍') });
      sfx('note'); toast(T(`Точка встречи на карте — покупатель ждёт ~1,5 часа`, `Точка зустрічі на мапі — покупець чекає ~1,5 години`, `Meeting pin on the map — the buyer waits ~1.5 h`), 'g');
      openApp('map'); void m;
    },
    // the meeting itself — when you have walked to the buyer's dot (city map)
    meetNow: async (id) => {
      const c = chat(id); const it = getItem(c?.itemId); if (!c || !it) return;
      // the viewing: show off the item's strong points to push the price up
      const pts = showPoints(it);
      const v = await sheet(`<h2>🤝 ${T('Показ покупателю', 'Показ покупцеві', 'Showing it to the buyer')}</h2><p class="small m">${T(`Договорились на ${fmt(c.offer)}. Покажите сильные стороны — цена вырастет. Неправда (🤥) рискованна: покупатель может проверить.`, `Домовилися на ${fmt(c.offer)}. Покажіть сильні сторони — ціна зросте. Неправда (🤥) ризикована: покупець може перевірити.`, `Agreed at ${fmt(c.offer)}. Show its strong points and the price goes up. Untrue claims (🤥) are risky: the buyer may check.`)}</p>
        <div class="show-list">${pts.map((p) => `<label class="show-pt ${p.can ? '' : 'off'}"><input type="checkbox" value="${p.k}" ${p.can ? '' : 'disabled'} ${p.can && !p.warn && p.k !== 'test' ? 'checked' : ''}><span>${p.ic} ${esc(p.n)}${p.warn ? ' <b class="o">🤥</b>' : ''}</span><b class="${p.can ? 'g' : 'm'}">${p.can ? '+' + +(p.up * 100).toFixed(1) + '%' : T('нечего показать', 'нічого показати', 'nothing to show')}</b></label>`).join('')}
        <label class="show-pt"><input type="checkbox" value="pitch"><span>🗣 ${T('Расхвалить вещь (мини‑игра)', 'Розхвалити річ (міні‑гра)', 'Talk it up (mini‑game)')}</span><b class="g">+3%</b></label></div>
        <div class="fv-btns"><button class="btn block" data-r="go">${T('Показать и продать', 'Показати й продати', 'Show and sell')}</button><button class="btn dark block" data-r="plain">${T('Просто продать', 'Просто продати', 'Just sell')} · ${fmt(c.offer)}</button></div>`, { after(el) { el.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => resolveSheet(b.dataset.r === 'go' ? JSON.stringify([...el.querySelectorAll('input:checked')].map((x) => x.value)) : b.dataset.r); }); } });
      if (!v) return;
      if (v !== 'plain') {
        const chosen = JSON.parse(v);
        let pitch = null;
        if (chosen.includes('pitch')) { const r = await playMini('timing', { title: T('Расхваливаем', 'Розхвалюємо', 'Talking it up'), rounds: 2, label: T('Попадите в зелёную зону — аргумент сработает', 'Влучте в зелену зону — аргумент спрацює', 'Hit the green zone to land your argument') }); pitch = r.quit ? null : r.score; }
        const res = applyShow(c, it, chosen, pitch);
        if (!res.ok) { sfx('lose'); toast(T('Покупатель ушёл — поймал на неправде', 'Покупець пішов — спіймав на неправді', 'The buyer walked — caught you lying'), 'r'); rerender(); return; }
        toast(res.caught ? T(`Поймали на приукрашивании: ${fmt(res.after)}`, `Спіймали на прикрашанні: ${fmt(res.after)}`, `Caught overselling: ${fmt(res.after)}`) : res.after > res.before ? T(`Цена выросла: ${fmt(res.before)} → ${fmt(res.after)}`, `Ціна зросла: ${fmt(res.before)} → ${fmt(res.after)}`, `Price up: ${fmt(res.before)} → ${fmt(res.after)}`) : T(`Итог: ${fmt(res.after)}`, `Підсумок: ${fmt(res.after)}`, `Final: ${fmt(res.after)}`), res.after >= res.before ? 'g' : 'r');
      }
      if (completeSale(c, 'meet') === 'busted') { sfx('lose'); toast(T('🚔 На встречу пришли оперативники', '🚔 На зустріч прийшли оперативники', '🚔 The police came to the meeting'), 'r'); rerender(); return; }
      sfx('cash'); rerender();
    },
    scamclick: (id) => { const loss = scamClick(chat(id)); toast(`−${fmt(loss)}`, 'r'); sfx('lose'); rerender(); },
    scamreport: (id) => { scamReport(chat(id)); sfx('win'); rerender(); },
    linkopen: (id) => { const r = linkOpen(chat(id)); if (r.real) { toast(T('Настоящая «Безопасная сделка» ✅', 'Справжня «Безпечна угода» ✅', 'A genuine safe deal ✅'), 'g'); sfx('win'); } else { toast(`−${fmt(r.loss)}`, 'r'); sfx('lose'); } rerender(); },
    linkreport: (id) => { const r = linkReport(chat(id)); if (r.real) { toast(T('Ссылка была настоящей — покупатель ушёл', 'Посилання було справжнім — покупець пішов', 'The link was real — the buyer left'), 'r'); sfx('lose'); } else sfx('win'); rerender(); },
    linkignore: (id) => { linkIgnore(chat(id)); rerender(); },
    refund: (id) => { resolveClaim(chat(id), 'refund'); rerender(); },
    partial: (id) => { resolveClaim(chat(id), 'partial'); rerender(); },
    refuse: async (id) => { if (await confirmBox(T('Отказать в возврате?', 'Відмовити в поверненні?', 'Refuse the refund?'), T('Покупатель оставит плохой отзыв, а за подделки может прийти штраф.', 'Покупець залишить поганий відгук, а за підробки може бути штраф.', 'Expect a bad review; fakes can bring fines.'), T('Отказать', 'Відмовити', 'Refuse'), undefined, true)) { resolveClaim(chat(id), 'refuse'); rerender(); } },
    // buy-side chat
    bhello: (id) => { const c = chat(id); const l = findListing(c.ref); c.msgs.push({ f: 'me', tx: T('Здравствуйте! Ещё актуально?', 'Добрий день! Ще актуально?', 'Hi! Still available?'), t: G.s.t }); if (l) c.msgs.push({ f: 'them', tx: l.sold ? T('Уже продано', 'Вже продано', 'Already sold') : T(`Да, актуально. ${fmt(c.ask)}.`, `Так, актуально. ${fmt(c.ask)}.`, `Yes. ${fmt(c.ask)}.`), t: G.s.t }); rerender(); },
    boffer: async (id) => { const c = chat(id); const l = findListing(c.ref); if (!l) return; const p = await askPrice({ title: T('Ваше предложение', 'Ваша пропозиція', 'Your offer'), value: nicePrice(c.ask * 0.85), min: 1, max: c.ask }); if (!p) return; c.msgs.push({ f: 'me', tx: T(`Отдадите за ${fmt(p)}?`, `Віддасте за ${fmt(p)}?`, `Would you take ${fmt(p)}?`), t: G.s.t }); const r = sellerRespond(c, l, p); sfx(r === 'yes' ? 'ok' : 'tap'); rerender(); },
    bbuy: async (id) => { const c = chat(id); const l = findListing(c.ref); if (!l) return; if (await buyFlow(l, c.st === 'deal' ? c.deal : c.ask)) { c.st = 'closed'; c.msgs.push({ f: 'sys', tx: T('Сделка состоялась', 'Угода відбулася', 'Deal done'), t: G.s.t }); rerender(); } },
  },
};
const chat = (id) => G.s.chats.find((c) => c.id === id);
