// Shared app-level flows: buying a listing, putting an item up for sale, region-aware app names.
import { G, emit } from '../core/state.js';
import { T, L, dur } from '../core/i18n.js';
import { esc } from '../core/util.js';
import { countryOf, CITY } from '../data/world.js';
import { fmt, nicePrice } from '../core/money.js';
import { sheet, choose, askPrice, toast, confirmBox, rerender, resolveSheet, openApp, go } from '../ui/shell.js';
import { playMini } from '../mini/engine.js';
import { buyListing, pickupInfo, deliveryFee, deliveryTime, marketEstimate } from '../game/market.js';
import { listItem, PLATFORMS, pawnSell, glut } from '../game/sell.js';
import { startOwnAuction } from '../game/sources.js';
import { itemValue, itemTitle, isVehicle, knownDefects } from '../game/items.js';
import { getItem, canStore, stat, upLevel } from '../game/player.js';
import { LUXURY_CATS } from '../data/catalog.js';
import { sfx } from '../ui/sfx.js';
import { DISGUISES, boxInfo } from '../game/banned.js';
import { useEnergy, hasEnergy, tiredMsg } from '../game/needs.js';
import { atHome, isAt } from '../game/city.js';

export const region = () => countryOf(G.s.player.city);
export const regApp = (k) => region().apps[k];
export const regName = (k) => regApp(k)[0];
export const regColors = (k) => [regApp(k)[1], regApp(k)[2]];
export const cityName = (id = G.s.player.city) => L(CITY[id].name);

export async function buyFlow(l, price = l.price) {
  const pi = pickupInfo(l);
  const fee = deliveryFee(l);
  const eta = deliveryTime(l.city, G.s.player.city, isVehicle(l.item));
  const v = await choose(T('Как забрать?', 'Як забрати?', 'How to get it?'), [
    { v: 'pickup', label: T(`Встреча: ${fmt(price + pi.fare)}`, `Зустріч: ${fmt(price + pi.fare)}`, `Meet up: ${fmt(price + pi.fare)}`), sub: T(`дорога ${fmt(pi.fare)}, −${pi.energy} энергии`, `дорога ${fmt(pi.fare)}, −${pi.energy} енергії`, `fare ${fmt(pi.fare)}, −${pi.energy} energy`), cls: '' },
    { v: 'delivery', label: T(`Доставка: ${fmt(price + fee)}`, `Доставка: ${fmt(price + fee)}`, `Delivery: ${fmt(price + fee)}`), sub: `≈ ${dur(eta)}`, cls: 'dark' },
  ], `${esc(itemTitle(l.item))}`);
  if (!v) return false;
  if (v === 'pickup' && !hasEnergy(pi.energy)) { toast(tiredMsg(pi.energy), 'r'); return false; }
  const r = buyListing(l, v, price);
  if (!r.ok) { toast(r.msg, 'r'); sfx('err'); return false; }
  sfx('cash');
  toast(v === 'pickup' ? T('Куплено! Вещь на складе', 'Куплено! Річ на складі', 'Bought! It’s in storage') : T('Заказ оформлен — ждите доставку', 'Замовлення оформлено — чекайте доставку', 'Ordered — wait for delivery'), 'g');
  emit('inv');
  return true;
}

// Put an item up for sale: choose platform, price and disclosure
export async function sellFlow(itemId) {
  if (!atHome()) { toast(T('Продавать можно только из дома — вернитесь домой (Карта → Дом)', 'Продавати можна лише з дому — поверніться додому (Мапа → Дім)', 'You can only sell from home — go back home (Map → Home)'), 'r'); return; }
  const it = getItem(itemId);
  if (!it) return;
  const s = G.s;
  const val = itemValue(it, s.player.city, 'known');
  const c = region();
  const lux = PLATFORMS.lux.cats.includes(it.cat);
  const opts = [
    { v: 'classifieds', label: `${c.apps.classifieds[0]} · ${T('без комиссии', 'без комісії', 'no fee')}`, sub: T('частные покупатели, торг', 'приватні покупці, торг', 'private buyers, haggling') },
    { v: 'marketplace', label: `${c.apps.marketplace[0]} · −12%`, sub: s.level < 3 ? T('с 3 уровня', 'з 3 рівня', 'level 3+') : T('больше покупателей', 'більше покупців', 'more buyers'), dis: s.level < 3 || s.tax.regime === 'none' && s.level >= 3 && false },
  ];
  if (lux) opts.push({ v: 'lux', label: `ReaLux · −20%`, sub: s.level < 4 ? T('с 4 уровня', 'з 4 рівня', 'level 4+') : T('коллекционеры платят больше', 'колекціонери платять більше', 'collectors pay more'), dis: s.level < 4 });
  opts.push({ v: 'auction', label: T('Аукцион · −8%', 'Аукціон · −8%', 'Auction · −8%'), sub: s.level < 3 ? T('с 3 уровня', 'з 3 рівня', 'level 3+') : T('ставки 4 минуты', 'ставки 4 хвилини', 'bids for 4 minutes'), dis: s.level < 3 });
  // the pawn shop buys only in person now (Map → Pawn shop)
  const p = await choose(T('Где продать?', 'Де продати?', 'Where to sell?'), opts.map((o) => ({ ...o, cls: o.cls || 'dark' })), `${esc(itemTitle(it))} · ${T('оценка', 'оцінка', 'estimate')} ≈ ${fmt(val)}`);
  if (!p) return false;
  if (p === 'pawn') {
    if (!(await confirmBox(T('Сдать в ломбард?', 'Здати в ломбард?', 'Pawn it?'), `${esc(itemTitle(it))} → ${fmt(val * 0.48)}`))) return false;
    const got = pawnSell(itemId);
    toast(`+${fmt(got)}`, 'g'); sfx('cash');
    return true;
  }
  if (p === 'auction') {
    const start = await askPrice({ title: T('Стартовая цена', 'Стартова ціна', 'Starting price'), value: nicePrice(val * 0.5), min: 1, max: val * 2, hint: T('Покупатели будут повышать ставки. Комиссия 8%.', 'Покупці підвищуватимуть ставки. Комісія 8%.', 'Buyers will bid up. 8% fee.') });
    if (!start) return false;
    startOwnAuction(itemId, start, 240);
    toast(T('Лот выставлен', 'Лот виставлено', 'Lot listed'), 'g');
    stat('listed');
    return true;
  }
  // the city is flooded with this model: buyers come slower and pay less
  const gl = glut(it);
  const rec = nicePrice(val * gl.valK * (p === 'lux' ? 1.12 : 1.05));
  const glNote = gl.valK < 0.97 ? ` · ⚠️ ${T(`рынок завален: ${gl.same} таких объявлений${gl.flood ? `, недавно продано ${gl.flood}` : ''} — платят на ${Math.round((1 - gl.valK) * 100)}% меньше`, `ринок завалений: ${gl.same} таких оголошень${gl.flood ? `, нещодавно продано ${gl.flood}` : ''} — платять на ${Math.round((1 - gl.valK) * 100)}% менше`, `market flooded: ${gl.same} such ads${gl.flood ? `, ${gl.flood} sold lately` : ''} — buyers pay ${Math.round((1 - gl.valK) * 100)}% less`)}` : '';
  const hasKnown = knownDefects(it).length || it.lock || (it.fake && it.fakeKnown);
  const price = await askPrice({ title: T('Цена продажи', 'Ціна продажу', 'Asking price'), sub: T(`Рекомендуем ≈ ${fmt(rec)}`, `Рекомендуємо ≈ ${fmt(rec)}`, `Suggested ≈ ${fmt(rec)}`) + glNote, value: rec, min: 1, max: Math.max(rec * 3, 10), hint: T('Чем выше цена — тем реже пишут и сильнее торгуются.', 'Що вища ціна — то рідше пишуть і сильніше торгуються.', 'Higher price = fewer buyers and harder haggling.') });
  if (!price) return false;
  let disclose = true;
  if (hasKnown || it.defects.some((d) => !d.known)) {
    const d = await choose(T('Описание', 'Опис', 'Description'), [
      { v: 'yes', label: T('Честно указать все известные дефекты', 'Чесно вказати всі відомі дефекти', 'Disclose all known issues'), sub: T('меньше претензий', 'менше претензій', 'fewer complaints'), cls: '' },
      { v: 'no', label: T('Промолчать о дефектах', 'Промовчати про дефекти', 'Stay quiet about issues'), sub: T('дороже, но риск возвратов и плохих отзывов', 'дорожче, але ризик повернень', 'pricier, but risk of returns'), cls: 'dark' },
    ]);
    if (!d) return false;
    disclose = d === 'yes';
  }
  // forbidden goods: openly (the moderators find it within hours) or disguised as something harmless
  let mask = null;
  if (it.banned) {
    const how = await choose(T('Как выставить запрещёнку?', 'Як виставити заборонене?', 'How to list forbidden goods?'), [
      ...DISGUISES.map((d, i) => ({ v: String(i), label: `🎭 ${T('Под видом', 'Під виглядом', 'Disguised as')}: ${L(d)}`, sub: T('модерация почти не замечает (3 %/ч), покупателей чуть меньше', 'модерація майже не помічає (3 %/год), покупців трохи менше', 'moderators rarely notice (3 %/h), slightly fewer buyers'), cls: 'dark' })),
      { v: 'open', label: T('Открыто, как есть', 'Відкрито, як є', 'Openly, as it is'), sub: T('удалят за пару часов (30 %/ч) + предупреждение, на сделке риск выше', 'видалять за пару годин (30 %/год) + попередження, на угоді ризик вищий', 'removed within hours (30 %/h) + a strike, riskier deal'), cls: 'red' },
    ], T('На Оликсе запрещённое удаляют. Замаскируйте объявление под безопасный товар — покупатели поймут из переписки.', 'На Оліксі заборонене видаляють. Замаскуйте оголошення під безпечний товар — покупці зрозуміють із листування.', 'Oliks removes forbidden goods. Disguise the ad as something harmless — buyers will get it from the chat.'));
    if (!how) return false;
    mask = how === 'open' ? null : DISGUISES[+how];
  }
  // optional: shoot photos and write the text yourself — a good listing draws more buyers
  const how = await choose(T('Оформление объявления', 'Оформлення оголошення', 'Listing setup'), [
    { v: 'pro', label: T('📸 Сфотографировать и написать текст', '📸 Сфотографувати й написати текст', '📸 Take photos and write the text'), sub: T('больше просмотров', 'більше переглядів', 'more views'), cls: '' },
    { v: 'quick', label: T('Быстро: одно фото с телефона', 'Швидко: одне фото з телефону', 'Quick: one phone snap'), cls: 'dark' },
  ]);
  if (!how) return false;
  let q = 0.35;
  if (how === 'pro') {
    const r1 = await playMini('photo', { title: T('Фото для объявления', 'Фото для оголошення', 'Listing photos'), item: it, pass: 0.6 });
    const r2 = r1.quit ? { score: 0 } : await playMini('compose', { title: T('Текст объявления', 'Текст оголошення', 'Listing text'), pass: 0.6, rounds: 1 });
    // sloppy work shows: blurry photos and a messy text make the ad worse than a quick snap (fewer buyers, lower offers)
    q = r1.quit ? 0.1 : (r1.score || 0) * 0.65 + (r2.quit ? 0 : r2.score || 0) * 0.35;
    if (q < 0.3) toast(T('Объявление вышло хуже быстрого: мутные фото и кривой текст — покупателей будет меньше', 'Оголошення вийшло гіршим за швидке: каламутні фото й кривий текст — покупців буде менше', 'The ad came out worse than a quick one: blurry photos and a messy text — fewer buyers'), 'r');
  }
  listItem(itemId, p, price, disclose, mask);
  const lst = G.s.listings.find((x) => x.itemId === itemId);
  if (lst) lst.photoQ = +q.toFixed(2);
  sfx('ok');
  toast(T('Объявление опубликовано', 'Оголошення опубліковано', 'Listing published'), 'g');
  return true;
}

// Run an inspection minigame on an item (listing or own)
export async function inspectFlow(item, title) {
  const r = await playMini('inspect', { title: `${T('Осмотр', 'Огляд', 'Inspect')}: ${title}`, item, time: 30 });
  item.inspected = true;
  emit('inv'); rerender();
  return r;
}
// Legit check: photograph the category's check points, then (self) compare with the reference, or send the
// photos to LegitAI / an expert. mode: 'self' | 'ai' | 'expert'
export async function legitFlow(item, title, mode = 'self') {
  const LG = await import('../game/legit.js');
  const pts = LG.checkPoints(item);
  if (mode === 'self' && !(await confirmBox(T('Проверить самому', 'Перевірити самому', 'Check it yourself'), `${T(`Сфотографируйте ${pts.length} точек и сравните каждую с эталоном:`, `Сфотографуйте ${pts.length} точок і порівняйте кожну з еталоном:`, `Photograph ${pts.length} points and compare each with the reference:`)}<br>${pts.map((p) => esc(LG.pointName(p))).join('<br>')}<br><br><span class="small m">${T('Мутное фото может скрыть отличие, а реплика 1:1 отличается в одной‑двух мелочах — ваш вердикт не гарантия.', 'Каламутне фото може приховати відмінність, а репліка 1:1 відрізняється в одній‑двох дрібницях — ваш вердикт не гарантія.', 'A blurry photo can hide a difference, and a 1:1 replica differs in one or two details — your verdict is no guarantee.')}</span>`, T('Начать', 'Почати', 'Start')))) return null;
  const sh = await playMini('lshoot', { title: `📸 ${title}`, item, pts });
  if (sh.quit) return null;
  const quals = (sh.quals || []).map((q) => Math.min(1, q + upLevel('expert') * 0.05));
  const avgQ = quals.reduce((a, b) => a + b, 0) / Math.max(1, quals.length);
  if (mode === 'ai') {
    const r = LG.aiCheck(item, avgQ);
    if (!r.ok) { toast(r.msg, 'r'); return null; }
    sfx(r.v === 'fake' ? 'lose' : 'win');
    toast(`🤖 LegitAI: ${LG.verdictText(r.v)} · ${r.conf}%`, r.v === 'fake' ? 'r' : 'g');
    rerender(); return r.v;
  }
  if (mode === 'expert') {
    const r = LG.expertCheck(item, avgQ);
    if (!r.ok) { toast(r.msg, 'r'); sfx('err'); return null; }
    sfx('ok'); toast(T(`Фото у эксперта. Ответ через ${r.mins} мин`, `Фото в експерта. Відповідь за ${r.mins} хв`, `Photos sent. The expert answers in ${r.mins} min`), 'g');
    rerender(); return 'wait';
  }
  const cmp = await playMini('lcomp', { title: `🔎 ${title}`, item, pts, quals, noResult: true });
  if (cmp.quit) return null;
  const res = LG.applySelf(item, pts, cmp.answers || [], quals);
  const head = { fake: T('Похоже на подделку', 'Схоже на підробку', 'Looks fake'), orig: T('Похоже на оригинал', 'Схоже на оригінал', 'Looks authentic'), issues: T('Нашлись проблемы', 'Знайшлися проблеми', 'Problems found'), clean: T('Проблем не видно', 'Проблем не видно', 'No problems seen') }[res.v];
  const st = (q) => (q >= 0.75 ? '★★★' : q >= 0.45 ? '★★☆' : '★☆☆');
  sfx(res.v === 'fake' || res.v === 'issues' ? 'err' : 'ok');
  sheet(`<h2>${res.v === 'fake' || res.v === 'issues' ? '⚠️' : '✅'} ${head}</h2><p class="p">${T('Ваша уверенность', 'Ваша впевненість', 'Your confidence')}: <b>~${res.conf}%</b></p>
    <div class="lg-res">${pts.map((p, i) => `<div><span>${esc(LG.pointName(p))}</span><b class="${cmp.answers?.[i] ? 'r' : 'g'}">${cmp.answers?.[i] ? '✕ ' + T('отличается', 'відрізняється', 'differs') : '✓ ' + T('совпадает', 'збігається', 'matches')}</b><small>${st(quals[i] ?? 0)}</small></div>`).join('')}</div>
    ${res.found.length ? `<p class="p">🔍 ${T('Нашли', 'Знайшли', 'Found')}: <b>${esc(LG.foundText(res.found))}</b></p>` : ''}
    <p class="small m">${T('Это ваше мнение, а не экспертиза — можно ошибиться. Точный ответ и сертификат даёт эксперт.', 'Це ваша думка, а не експертиза — можна помилитися. Точну відповідь і сертифікат дає експерт.', 'This is your opinion, not an authentication — you can be wrong. An expert gives a certain answer and a certificate.')}</p>
    <button class="btn block mt" data-a="closeSheet">OK</button>`);
  rerender();
  return res.v;
}
