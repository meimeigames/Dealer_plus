// Things you sort out at a bank branch in person (Map → Bank):
//  • the card lock: you can freeze your card in the app yourself (thieves can't spend it, you can't pay either) and
//    unfreeze it any time; after a theft the bank blocks it — unblocking only at the branch, answering a few security
//    questions (a wrong answer: try again in 10 seconds)
//  • a tax interview: when your income looks odd (big money without registration, or a sudden jump) the tax office
//    asks you to come and explain within a day. Honest answers close it; lies are often caught (tax ×2–3 for a few
//    days, or a fine); not coming at all costs the same.
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { RNG } from '../core/rng.js';
import { uid } from '../core/util.js';
import { fmt } from '../core/money.js';
import { CITY, CITIES, countryOf } from '../data/world.js';
import { notify, charge } from './player.js';
import { primaryCard } from './cards.js';

// ---------------------------------------------------------------- the card lock
export const cardLock = () => G.s.bank?.lock || null; // { kind: 'frozen' | 'blocked', at }
export function freezeCard(on) {
  const b = G.s.bank;
  if (b.lock?.kind === 'blocked') return { ok: false, msg: T('Карта заблокирована банком — разблокировка только в отделении', 'Картку заблоковано банком — розблокування лише у відділенні', 'The bank blocked the card — unblock at a branch') };
  b.lock = on ? { kind: 'frozen', at: G.s.t } : null;
  emit('bank');
  return { ok: true };
}
export function blockCard() { G.s.bank.lock = { kind: 'blocked', at: G.s.t }; emit('bank'); notify('bank', T('Карта заблокирована', 'Картку заблоковано', 'Card blocked'), T('После кражи карту заблокировали. Разблокировать — в отделении банка (Карта → Банк).', 'Після крадіжки картку заблоковано. Розблокувати — у відділенні банку (Мапа → Банк).', 'After the theft the card is blocked. Unblock it at a branch (Map → Bank).')); }

// security questions: built from what only you would know
export function unblockQuiz() {
  const s = G.s, r = new RNG(uid('q'));
  const pan = String(primaryCard()?.pan || '4417').slice(-4);
  const fake4 = () => String(r.int(1000, 9999));
  const cities = CITIES.filter((c) => c.id !== s.player.city).map((c) => c.id);
  const cityOpts = [s.player.city, ...r.sample(cities, 3)];
  const last = (s.bank.hist || []).find((h) => Math.abs(h.amt) > 0.5);
  const amt = last ? Math.abs(last.amt) : 10;
  const shuffle = (a) => a.map((v) => [r.f(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  return [
    { q: T('Последние 4 цифры вашей карты?', 'Останні 4 цифри вашої картки?', 'Last 4 digits of your card?'), a: pan, opts: shuffle([pan, fake4(), fake4(), fake4()]).map((v) => ({ v, label: '•• ' + v })) },
    { q: T('В каком городе вы живёте?', 'У якому місті ви живете?', 'Which city do you live in?'), a: s.player.city, opts: shuffle(cityOpts).map((v) => ({ v, label: L(CITY[v].name) })) },
    { q: T('Сумма вашей последней операции?', 'Сума вашої останньої операції?', 'The amount of your last transaction?'), a: 'x', opts: shuffle([{ v: 'x', a: amt }, { v: 'y', a: amt * r.float(1.3, 2.2) }, { v: 'z', a: amt * r.float(0.3, 0.7) }, { v: 'w', a: amt * r.float(2.5, 4) }]).map((o) => ({ v: o.v, label: fmt(o.a) })) },
  ];
}
export const unblockWait = () => Math.max(0, Math.ceil(((G.s.bank.unblockR || 0) - Date.now()) / 1000));
export function unblockResult(ok) {
  const b = G.s.bank;
  if (ok) { b.lock = null; b.unblockR = 0; emit('bank'); return true; }
  b.unblockR = Date.now() + 10000; emit('bank'); return false;
}

// ---------------------------------------------------------------- the tax interview
export const taxAudit = () => (G.s.tax.audit && !G.s.tax.audit.done ? G.s.tax.audit : null);
export const taxMult = () => (G.s.tax.mult && G.s.tax.mult.until > G.s.t ? G.s.tax.mult.k : 1);
export function callAudit(why, income) {
  const s = G.s;
  if (taxAudit()) return;
  s.tax.audit = { id: uid('au'), why, income, at: s.t, due: s.t + 1440, done: false };
  notify('gov', T('Налоговая: нужно объяснение', 'Податкова: потрібне пояснення', 'Tax office: explain yourself'), T(`Поступления ${fmt(income)} выглядят подозрительно. Придите в отделение банка в течение суток (Карта → Банк).`, `Надходження ${fmt(income)} виглядають підозріло. Прийдіть до відділення банку протягом доби (Мапа → Банк).`, `Income of ${fmt(income)} looks suspicious. Come to a bank branch within a day (Map → Bank).`), { go: ['map'] });
  emit('tax');
}
// the questions; honest answers depend on how you are registered
export function auditQuiz() {
  const s = G.s, a = taxAudit(); if (!a) return [];
  const reg = s.tax.regime !== 'none';
  const daily = Math.max(1, a.income);
  return [
    { q: T('Откуда поступления на ваш счёт?', 'Звідки надходження на ваш рахунок?', 'Where does the money on your account come from?'), opts: [
      { v: 'resale', label: T('Перепродажа вещей', 'Перепродаж речей', 'Reselling things'), honest: true },
      { v: 'own', label: T('Продаю свои личные вещи', 'Продаю свої особисті речі', 'Selling my own belongings'), honest: false },
      { v: 'gift', label: T('Подарки от родственников', 'Подарунки від родичів', 'Gifts from relatives'), honest: false },
      { v: 'salary', label: T('Это зарплата', 'Це зарплата', 'It is my salary'), honest: false },
    ] },
    { q: T('Сколько вы обычно зарабатываете в день?', 'Скільки ви зазвичай заробляєте на день?', 'How much do you usually make a day?'), opts: [
      { v: 'low', label: `~${fmt(daily * 0.2)}`, honest: false },
      { v: 'real', label: `~${fmt(daily)}`, honest: true },
      { v: 'high', label: `~${fmt(daily * 3)}`, honest: false },
    ].sort(() => Math.random() - 0.5) },
    { q: T('Вы зарегистрированы как предприниматель?', 'Ви зареєстровані як підприємець?', 'Are you registered as a business?'), opts: [
      { v: 'yes', label: T('Да', 'Так', 'Yes'), honest: reg },
      { v: 'no', label: T('Нет', 'Ні', 'No'), honest: !reg },
    ] },
  ];
}
// answers: array of the chosen options' honesty. Returns what happened.
export function auditResult(honest) {
  const s = G.s, a = taxAudit(); if (!a) return null;
  a.done = true;
  const lies = honest.filter((h) => !h).length;
  const reg = s.tax.regime !== 'none';
  const caught = lies > 0 && Math.random() < 0.35 + lies * 0.2;
  let res;
  if (!lies && reg) res = { kind: 'clean', text: T('Всё сходится. Вопросов нет.', 'Усе сходиться. Питань немає.', 'Everything checks out. No questions.') };
  else if (!lies) { const fine = Math.round(a.income * 0.15); charge(fine, 'fine', T('Налоговая: работа без регистрации', 'Податкова: робота без реєстрації', 'Tax office: trading unregistered')); res = { kind: 'fine', fine, text: T(`Честно, но без регистрации: штраф ${fmt(fine)}. Оформите режим в «Госуслугах».`, `Чесно, але без реєстрації: штраф ${fmt(fine)}. Оформіть режим у «Держпослугах».`, `Honest, but unregistered: fine ${fmt(fine)}. Register in Gov services.`) }; }
  else if (!caught) res = { kind: 'ok', text: T('Инспектор поверил. Пронесло…', 'Інспектор повірив. Пронесло…', 'The inspector bought it. Phew…') };
  else if (reg) { const k = lies >= 2 ? 3 : 2; s.tax.mult = { k, until: s.t + 3 * 1440 }; res = { kind: 'mult', k, text: T(`Инспектор не поверил: налог ×${k} на 3 дня — «раз зарабатываете больше, чем говорите».`, `Інспектор не повірив: податок ×${k} на 3 дні — «раз заробляєте більше, ніж кажете».`, `Not believed: tax ×${k} for 3 days — “you earn more than you say”.`) }; }
  else { const fine = Math.round(a.income * (0.25 + lies * 0.1)); charge(fine, 'fine', T('Налоговая: ложные сведения', 'Податкова: неправдиві відомості', 'Tax office: false statements')); res = { kind: 'fine', fine, text: T(`Инспектор не поверил: штраф ${fmt(fine)}.`, `Інспектор не повірив: штраф ${fmt(fine)}.`, `Not believed: fine ${fmt(fine)}.`) }; }
  emit('tax');
  return res;
}
// every game minute: a missed interview is treated as the worst answer
export function auditTick() {
  const s = G.s, a = taxAudit();
  if (!a || s.t < a.due) return;
  a.done = true;
  if (s.tax.regime !== 'none') { s.tax.mult = { k: 3, until: s.t + 3 * 1440 }; notify('gov', T('Вы не пришли в налоговую', 'Ви не прийшли до податкової', 'You skipped the tax interview'), T('Налог ×3 на 3 дня.', 'Податок ×3 на 3 дні.', 'Tax ×3 for 3 days.')); }
  else { const fine = Math.round(a.income * 0.35); charge(fine, 'fine', T('Налоговая: неявка', 'Податкова: неявка', 'Tax office: no‑show')); notify('gov', T('Вы не пришли в налоговую', 'Ви не прийшли до податкової', 'You skipped the tax interview'), T(`Штраф ${fmt(fine)}.`, `Штраф ${fmt(fine)}.`, `Fine ${fmt(fine)}.`)); }
  emit('tax');
}
