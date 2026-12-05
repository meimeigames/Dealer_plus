// Life sim: energy, food, sleeping, housing & rent, taxes and the daily rollover.
import { G, emit } from '../core/state.js';
import { dv } from './difficulty.js';
import { marksCount, recordMult } from './crime.js';
import { T, L } from '../core/i18n.js';
import { uid, clamp, chance, pickR } from '../core/util.js';
import { countryOf, CITY } from '../data/world.js';
import { earn, spend, charge, stat, addXP, notify, log, houseDef, HOUSING, snapshotWorth, getItem, removeItem, repScore } from './player.js';
import { fmt } from '../core/money.js';
import { itemTitle, isVehicle } from './items.js';
import { day } from './economy.js';
import { noNeeds } from './needs.js';
import { wt } from '../core/wait.js';
import { callAudit, taxMult } from './bankdesk.js';
import { perk } from './perks.js';

export const FOOD = [
  { id: 'shawarma', n: ['Шаурма у метро', 'Шаурма біля метро', 'Street shawarma'], price: 3, food: 30, energy: 0, icon: '🌯', junk: 1, risk: 0.04 },
  { id: 'burger', n: ['Бургер и картошка фри', 'Бургер і картопля фрі', 'Burger & fries'], price: 5, food: 45, energy: 2, icon: '🍔', junk: 1 },
  { id: 'noodles', n: ['Лапша быстрого приготовления', 'Локшина швидкого приготування', 'Instant noodles'], price: 1, food: 20, energy: 0, icon: '🍜', junk: 0.7 },
  { id: 'canteen', n: ['Столовая', 'Їдальня', 'Canteen meal'], price: 6, food: 50, energy: 3, icon: '🍲', junk: 0.2 },
  { id: 'groceries', n: ['Продукты домой', 'Продукти додому', 'Groceries'], price: 12, food: 75, energy: 2, icon: '🛒', home: true, healthy: 1 },
  { id: 'cafe', n: ['Кафе', 'Кафе', 'Café'], price: 14, food: 60, energy: 8, icon: '🍝', healthy: 0.5 },
  { id: 'energy', n: ['Энергетик', 'Енергетик', 'Energy drink'], price: 2, food: 5, energy: 15, icon: '⚡', limit: true, junk: 0.5 },
  { id: 'rest', n: ['Ресторан', 'Ресторан', 'Restaurant'], price: 55, food: 100, energy: 15, icon: '🍷', healthy: 1 },
  { id: 'meds', n: ['Аптека: таблетки от желудка', 'Аптека: пігулки від шлунка', 'Pharmacy: stomach pills'], price: 4, food: 0, energy: 0, icon: '💊', meds: true },
];
export const isSick = () => !!(G.s?.sick && G.s.sick.until > G.s.t);
export const foodPrice = (f) => (f.price * countryOf(G.s.player.city).wage * 0.9 + f.price * 0.1) * (f.meds ? 1 : 1 - perk('food')); // staff discount at food jobs
export function eat(f) {
  const s = G.s;
  if (f.home && s.house.type === 'none') return { ok: false, msg: T('Негде готовить — нужно жильё', 'Ніде готувати — потрібне житло', 'Nowhere to cook — get a home') };
  if (f.limit && (s.daily.energyDrinks || 0) >= 3) return { ok: false, msg: T('Хватит энергетиков на сегодня', 'Досить енергетиків на сьогодні', 'Enough energy drinks for today') };
  if (f.meds && !isSick()) return { ok: false, msg: T('Вы здоровы — таблетки не нужны', 'Ви здорові — пігулки не потрібні', 'You’re fine — no pills needed') };
  if (!spend(foodPrice(f), f.meds ? 'service' : 'food', L(f.n))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  if (f.meds) { s.sick.until = Math.max(s.t + wt(45), s.sick.until - wt(360)); emit('needs'); return { ok: true, meds: true }; }
  // junk food piles up; enough of it and the stomach gives up
  s.junk = clamp((s.junk || 0) + (f.junk || 0) - (f.healthy || 0) * 1.5, 0, 12);
  if (f.junk) {
    const p = (f.risk || 0.015) + Math.max(0, s.junk - 2) * 0.07;
    if (!isSick() && chance(Math.min(0.75, p * dv().crime))) {
      s.sick = { until: s.t + wt(Math.round((240 + Math.random() * 360) * (dv().id === 'hard' ? 1.4 : dv().id === 'relaxed' ? 0.7 : 1))), at: s.t };
      notify('profile', T('Расстройство желудка', 'Розлад шлунка', 'Upset stomach'), T('Кажется, это было лишним… Энергия тает быстрее, еда усваивается хуже, на смену не выйти. Купите таблетки в аптеке или переждите.', 'Здається, це було зайве… Енергія тане швидше, їжа засвоюється гірше, на зміну не вийти. Купіть пігулки в аптеці або перечекайте.', 'That was one too many… Energy drains faster, food does less, no shifts. Get pills at the pharmacy or wait it out.'));
      stat('poisoned');
    }
  }
  const absorb = isSick() ? 0.5 : 1;
  s.food = clamp(s.food + f.food * absorb, 0, 100);
  s.energy = clamp(s.energy + f.energy, 0, 100);
  if (f.limit) s.daily.energyDrinks = (s.daily.energyDrinks || 0) + 1;
  emit('needs');
  return { ok: true };
}
// Hotels are needed when away from your own home
export const awayFromHome = () => G.s.house.type !== 'none' && G.s.house.city !== G.s.player.city;
export const hotelPrice = () => 22 * countryOf(G.s.player.city).rent + 8;

// passive drain every 10 game minutes
export function needsTick() {
  const s = G.s;
  if (noNeeds()) { s.food = 100; s.energy = 100; s.junk = 0; return; } // food & energy switched off in Settings
  const k = dv().needs, sick = isSick();
  s.food = clamp(s.food - 0.55 * k * (sick ? 1.5 : 1), 0, 100);
  s.energy = clamp(s.energy - ((s.food < 12 ? 0.8 : 0.22) + (sick ? 0.45 : 0)) * k, 0, 100);
  if (s.junk) s.junk = Math.max(0, s.junk - 0.028);
  emit('needs');
}

export function rentFor(h = houseDef(), cityId = G.s.house.city || G.s.player.city) { return h.rent * countryOf(cityId).rent * (CITY[cityId]?.idx || 1); }
export function housePrice(h, cityId = G.s.player.city) { return h.price * countryOf(cityId).rent * (CITY[cityId]?.idx || 1) * 1.2; }
export function rentHouse(id) {
  const s = G.s;
  const h = HOUSING.find((x) => x.id === id);
  const first = rentFor(h, s.player.city);
  if (!spend(first, 'rent', L(h.n))) return { ok: false, msg: T('Не хватает на первый день аренды', 'Не вистачає на перший день оренди', 'Can’t afford the first day') };
  if (s.house.own) sellHouseSilently();
  s.house = { type: id, own: false, city: s.player.city, since: s.t };
  log('house', L(h.n));
  emit('house');
  return { ok: true };
}
export function buyHouse(id) {
  const s = G.s;
  const h = HOUSING.find((x) => x.id === id);
  const p = housePrice(h);
  if (!spend(p, 'realty', L(h.n))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  if (s.house.own) sellHouseSilently();
  s.house = { v: 2, type: id, own: true, city: s.player.city, since: s.t, paid: p };
  stat('housesBought'); addXP(40);
  emit('house');
  return { ok: true };
}
function sellHouseSilently() {
  const s = G.s;
  const h = houseDef();
  const v = housePrice(h, s.house.city) * 0.9;
  earn(v, 'realty', L(h.n));
}
export function leaveHouse() {
  const s = G.s;
  if (s.house.own) sellHouseSilently();
  s.house = { v: 2, type: 'none', own: false, city: s.player.city };
  emit('house');
}

// Sleep: skips game time (handled by sim.advance) and restores energy depending on housing
export function sleepGain(hours = 8) {
  const s = G.s;
  const h = houseDef();
  const home = s.house.type !== 'none' && s.house.city === s.player.city;
  const k = home ? h.energy + ({ shabby: -0.08, meh: -0.03, cheap: -0.05, euro: 0.03, lux: 0.06 }[s.house.tier] || 0) : awayFromHome() || s.house.type === 'none' ? (s.hotelNight ? 0.85 : 0.45) : 0.45;
  return clamp(hours * 12 * k, 10, 100);
}
export function afterSleep(hours) {
  const s = G.s;
  s.energy = clamp(s.energy + sleepGain(hours), 0, 100);
  s.food = clamp(s.food - hours * 1.2, 0, 100);
  // homeless: chance of losing a small item at night
  if (s.house.type === 'none' && !s.hotelNight && chance(0.18)) {
    const small = s.inv.filter((i) => !isVehicle(i) && !i.shop && !i.listed);
    if (small.length) {
      const it = pickR(small);
      removeItem(it.id);
      notify('profile', T('Ночью обокрали', 'Вночі обікрали', 'Robbed at night'), itemTitle(it));
    }
  }
  s.hotelNight = false;
  emit('needs');
}

// ---------------------------------------------------------------- taxes
export const REGIMES = {
  none: { n: ['Без регистрации', 'Без реєстрації', 'Unregistered'], base: 0, rate: 0, reg: 0, d: ['Налоги не платишь, но налоговая может оштрафовать при больших доходах.', 'Податки не платиш, але податкова може оштрафувати за великі доходи.', 'No taxes, but big earnings can trigger audits and fines.'] },
  self: { n: ['Самозанятый', 'ФОП 1 група', 'Sole trader'], base: 1, rate: 0.5, reg: 10, d: ['Низкий налог, доход легальный — налоговая не штрафует.', 'Низький податок, дохід легальний — податкова не штрафує.', 'Low tax, legal income — no tax fines.'] },
  ip: { n: ['ИП', 'ФОП 3 група', 'Business (LLP)'], base: 6, rate: 0.85, reg: 60, d: ['Магазины и заведения, кредитный лимит ×1,6.', 'Магазини й заклади, кредитний ліміт ×1,6.', 'Shops and venues, credit limit ×1.6.'] },
  company: { n: ['ООО / Компания', 'ТОВ / Компанія', 'Company (Ltd)'], base: 30, rate: 1.05, reg: 600, d: ['Магазины и заведения, кредитный лимит ×3 — для крупных кредитов.', 'Магазини й заклади, кредитний ліміт ×3 — для великих кредитів.', 'Shops and venues, credit limit ×3 for big loans.'] },
};
export const taxRate = () => { const r = REGIMES[G.s.tax.regime]; return r.rate * Math.max(0.06, countryOf(G.s.player.city).tax) * taxMult(); };
export const taxBase = () => REGIMES[G.s.tax.regime].base * countryOf(G.s.player.city).wage;
// income taxed under the current regime today (after a switch only what was earned since then)
export const taxable = () => { const t = G.s.tax; return Math.max(0, t.income - (t.from || 0)); };
export function taxDue() {
  const t = G.s.tax;
  if (t.regime === 'none') return 0;
  return Math.max(0, taxBase() + taxable() * taxRate() - t.paid);
}
export function payTax() {
  const s = G.s;
  const due = taxDue() + s.tax.debt;
  if (due <= 0) return true;
  if (!spend(due, 'tax', T('Налоги', 'Податки', 'Taxes'))) return false;
  s.tax.paid += due - s.tax.debt; s.tax.debt = 0; s.tax.daysLate = 0;
  stat('taxPaid', due);
  emit('tax');
  return true;
}
// any regime, any time, up or down. Registering costs the state fee (+25 % per mark on your record);
// deregistering is free. Today's tax under the old regime is settled first (paid now, or it becomes debt).
export const regFee = (regime) => (regime === 'none' ? 0 : REGIMES[regime].reg * countryOf(G.s.player.city).wage * (1 + marksCount() * 0.25));
export const bizNeedsRegime = (regime) => !['ip', 'company'].includes(regime) && ((G.s.biz?.shops || []).length > 0 || (G.s.venues || []).length > 0);
export function register(regime) {
  const s = G.s, t = s.tax, r = REGIMES[regime];
  if (!r || t.regime === regime) return { ok: false };
  const fee = regFee(regime);
  if (fee > 0 && !spend(fee, 'gov', L(r.n))) return { ok: false, msg: 'money' };
  const due = taxDue();
  let settled = 0, toDebt = 0;
  if (due > 0) { if (s.money >= due) { spend(due, 'tax', T('Налог при смене режима', 'Податок під час зміни режиму', 'Tax on changing regime')); settled = due; stat('taxPaid', due); } else { t.debt += due; toDebt = due; } }
  t.regime = regime; t.paid = 0; t.from = t.income;
  if (regime !== 'none') addXP(20);
  emit('tax'); emit('biz');
  return { ok: true, fee, settled, toDebt };
}

// ---------------------------------------------------------------- tax reminders (Госуслуги / Дія pings you)
// Registered: at 18:00 and 22:00 if today's tax isn't paid (and no auto‑pay), a last call at 23:30.
// In debt: every 6 hours, with the days left before forced collection. Unregistered with a growing income:
// a warning at noon that the tax office may come asking. Can be switched off in the tax screen.
export function taxRemindTick() {
  const s = G.s, t = s.tax;
  if (!t || s.settings?.taxRemind === false || G.catchup) return;
  const m = s.t % 1440;
  const go = { go: ['gov'] };
  if (t.debt > 0 && m % 360 === 120) {
    const left = Math.max(0, 4 - (t.daysLate || 0));
    notify('gov', T('Налоговый долг', 'Податковий борг', 'Tax debt'), left ? T(`Долг ${fmt(t.debt)}. Через ${left} дн. спишут со счёта принудительно, а кредитный рейтинг уже падает.`, `Борг ${fmt(t.debt)}. Через ${left} дн. спишуть із рахунку примусово, а кредитний рейтинг уже падає.`, `Debt ${fmt(t.debt)}. In ${left} day(s) it’s collected from your account by force, and your credit score is already dropping.`) : T(`Долг ${fmt(t.debt)} — списывают принудительно. Погасите, чтобы не было пени.`, `Борг ${fmt(t.debt)} — стягують примусово. Погасіть, щоб не було пені.`, `Debt ${fmt(t.debt)} is being collected. Pay it to stop the penalties.`), go);
    return;
  }
  if (t.regime !== 'none') {
    if (s.settings.autoTax) return;
    const due = taxDue();
    if (due <= 0) return;
    if (m === 18 * 60 || m === 22 * 60) notify('gov', T('Напоминание о налоге', 'Нагадування про податок', 'Tax reminder'), T(`Сегодня к оплате ${fmt(due)}. Не заплатите до полуночи — долг +10% и минус к кредитному рейтингу.`, `Сьогодні до сплати ${fmt(due)}. Не сплатите до опівночі — борг +10% і мінус до кредитного рейтингу.`, `${fmt(due)} due today. Unpaid by midnight: +10% debt and a hit to your credit score.`), go);
    else if (m === 23 * 60 + 30) notify('gov', T('Последний шанс', 'Останній шанс', 'Last call'), T(`Через 30 минут налог ${fmt(due)} станет долгом.`, `За 30 хвилин податок ${fmt(due)} стане боргом.`, `In 30 minutes the ${fmt(due)} tax turns into debt.`), go);
    return;
  }
  const lim = 250 * countryOf(s.player.city).wage;
  if (m === 12 * 60 && taxable() > lim * 0.5) notify('gov', T('Налоговая может заинтересоваться', 'Податкова може зацікавитися', 'The tax office may take an interest'), T(`Вы заработали ${fmt(t.income)} без регистрации. При больших доходах бывают проверки и штраф 20%. Самозанятость оформляется за пару минут.`, `Ви заробили ${fmt(t.income)} без реєстрації. За великих доходів бувають перевірки і штраф 20%. ФОП оформлюється за пару хвилин.`, `You’ve earned ${fmt(t.income)} unregistered. Big earnings bring audits and a 20% fine. Registering takes a couple of minutes.`), go);
}

// ---------------------------------------------------------------- daily rollover (called by sim at midnight)
export function dailyLife(prevDay) {
  const s = G.s;
  const out = [];
  // taxes for the day that just ended
  if (s.tax.regime !== 'none') {
    const due = taxDue();
    if (due > 0) {
      if (s.settings.autoTax && s.money >= due) { payTax(); out.push(T(`Налог списан: ${fmt(due)}`, `Податок списано: ${fmt(due)}`, `Tax auto‑paid: ${fmt(due)}`)); }
      else { s.tax.debt += due * (1 + 0.1 * recordMult()); s.tax.daysLate++; s.bank.credit = clamp(s.bank.credit - 15, 300, 850); notify('gov', T('Налоговый долг', 'Податковий борг', 'Tax debt'), `${fmt(s.tax.debt)}`); }
    }
  }
  // odd income → the tax office wants an explanation at a bank branch (game/bankdesk.js)
  const w = countryOf(s.player.city).wage;
  if (s.tax.regime === 'none' && taxable() > 250 * w && chance(0.3)) callAudit('unreg', taxable());
  else if (s.tax.regime !== 'none' && taxable() > 160 * w && taxable() > 3 * (s.tax.lastIncome || 0) && chance(0.25)) callAudit('jump', taxable());
  if (false) {
    const fine = 0;
    s.tax.debt += fine;
    notify('gov', T('Проверка налоговой', 'Перевірка податкової', 'Tax audit'), T(`Незаконная предпринимательская деятельность. Штраф ${fmt(fine)}`, `Незаконна підприємницька діяльність. Штраф ${fmt(fine)}`, `Unregistered trading. Fine ${fmt(fine)}`));
  }
  if (s.tax.debt > 0 && s.tax.daysLate > 3 && s.money > 0) {
    const take = Math.min(s.money, s.tax.debt);
    charge(take, 'tax', T('Принудительное взыскание', 'Примусове стягнення', 'Forced collection'));
    s.tax.debt -= take;
  }
  s.tax.lastIncome = s.tax.income;
  s.tax.income = 0; s.tax.paid = 0; s.tax.from = 0; s.tax.day = day();
  // rent is paid up front by the day / week / month (game/housing.js)
  s.daily = {};
  snapshotWorth();
  return out;
}
