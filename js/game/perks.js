// Job perks: the reasons to keep a job besides the pay. Each job gives one or two lasting bonuses that grow with rank.
// The module only reads the save, so prices, storage and shipping can ask it without import cycles.
import { G } from '../core/state.js';
import { T } from '../core/i18n.js';

// k: what the perk changes, v: value at trainee rank (fractions are discounts / bonuses)
export const JOB_PERKS = {
  flyers: [{ k: 'xp', v: 0.08 }],
  courier: [{ k: 'ship', v: 0.25 }],
  carcourier: [{ k: 'ship', v: 0.4 }],
  loader: [{ k: 'store', v: 20 }],
  forkop: [{ k: 'store', v: 50 }],
  picker: [{ k: 'store', v: 30 }, { k: 'pmx', v: 0.05 }],
  cashier: [{ k: 'food', v: 0.2 }],
  barista: [{ k: 'food', v: 0.1 }, { k: 'energy', v: 8 }],
  pizza: [{ k: 'food', v: 0.25 }, { k: 'meal', v: 18 }],
  waiter: [{ k: 'tips', v: 0.22 }, { k: 'food', v: 0.1 }],
  sorter: [{ k: 'pmx', v: 0.1 }],
  guard: [{ k: 'fine', v: 0.3 }],
  tech: [{ k: 'parts', v: 0.25 }, { k: 'rxp', v: 2 }],
  appraiser: [{ k: 'pawn', v: 0.15 }],
  taxi: [{ k: 'tips', v: 0.15 }],
  skipper: [{ k: 'tips', v: 0.25 }],
  carwash: [{ k: 'tips', v: 0.18 }],
  cleaner: [{ k: 'loot', v: 0.15 }],
  dev: [{ k: 'code', v: 0.6 }],
  photographer: [{ k: 'design', v: 0.6 }, { k: 'loot', v: 0.05 }],
  legit: [{ k: 'ai', v: 1 }],
  auctioneer: [{ k: 'loot', v: 0.12 }],
  manager: [{ k: 'loot', v: 0.1 }, { k: 'xp', v: 0.05 }],
};
// caps so a head of unit doesn't get free everything
const CAP = { ship: 0.7, pmx: 0.25, food: 0.5, fine: 0.6, parts: 0.5, pawn: 0.35, tips: 0.5, xp: 0.25, loot: 0.35 };
export const rankScale = (rank) => 1 + rank * 0.2; // trainee ×1 … head of unit ×1.8
export function perkVal(p, rank) {
  if (p.k === 'ai') return 1;
  const v = p.v * rankScale(rank);
  return CAP[p.k] != null ? Math.min(CAP[p.k], v) : p.k === 'store' ? Math.round(v) : v;
}
// current value of a perk kind from the job you hold (0 when unemployed)
export function perk(k) {
  const j = G.s?.job;
  if (!j?.cur) return 0;
  const p = (JOB_PERKS[j.cur] || []).find((x) => x.k === k);
  return p ? perkVal(p, j.rank || 0) : 0;
}
const pct = (v) => `${Math.round(v * 100)}%`;
// [icon, text] of a perk at a given rank, for job cards and vacancies
export function perkLabel(p, rank = 0) {
  const v = perkVal(p, rank);
  switch (p.k) {
    case 'ship': return ['🚚', T(`Доставка −${pct(v)}`, `Доставка −${pct(v)}`, `Shipping −${pct(v)}`)];
    case 'store': return ['📦', T(`+${v} мест на складе`, `+${v} місць на складі`, `+${v} storage`)];
    case 'pmx': return ['🛍', T(`Маркетплейс −${pct(v)}`, `Маркетплейс −${pct(v)}`, `Marketplace −${pct(v)}`)];
    case 'food': return ['🍔', T(`Еда −${pct(v)}`, `Їжа −${pct(v)}`, `Food −${pct(v)}`)];
    case 'energy': return ['☕', T(`Кофе после смены +${Math.round(v)}⚡`, `Кава після зміни +${Math.round(v)}⚡`, `Coffee after shift +${Math.round(v)}⚡`)];
    case 'meal': return ['🍕', T(`Обед на смене +${Math.round(v)} сытости`, `Обід на зміні +${Math.round(v)} ситості`, `Staff meal +${Math.round(v)} food`)];
    case 'tips': return ['💵', T(`Чаевые до +${pct(v)}`, `Чайові до +${pct(v)}`, `Tips up to +${pct(v)}`)];
    case 'fine': return ['🚔', T(`Штрафы −${pct(v)}`, `Штрафи −${pct(v)}`, `Fines −${pct(v)}`)];
    case 'parts': return ['🔩', T(`Запчасти −${pct(v)}`, `Запчастини −${pct(v)}`, `Parts −${pct(v)}`)];
    case 'rxp': return ['🛠', T(`+${v.toFixed(1)} опыта ремонта за смену`, `+${v.toFixed(1)} досвіду ремонту за зміну`, `+${v.toFixed(1)} repair XP per shift`)];
    case 'pawn': return ['💍', T(`Ломбард −${pct(v)}`, `Ломбард −${pct(v)}`, `Pawn shop −${pct(v)}`)];
    case 'xp': return ['⭐', T(`+${pct(v)} опыта за всё`, `+${pct(v)} досвіду за все`, `+${pct(v)} XP for everything`)];
    case 'loot': return ['🎁', T(`Чаще выкуп вещей +${pct(v)}`, `Частіше викуп речей +${pct(v)}`, `More staff deals +${pct(v)}`)];
    case 'code': return ['💻', T(`Навык кода +${v.toFixed(1)} за смену`, `Навичка коду +${v.toFixed(1)} за зміну`, `Coding +${v.toFixed(1)} per shift`)];
    case 'design': return ['🎨', T(`Навык дизайна +${v.toFixed(1)} за смену`, `Навичка дизайну +${v.toFixed(1)} за зміну`, `Design +${v.toFixed(1)} per shift`)];
    case 'ai': return ['🔍', T('LegitAI бесплатно', 'LegitAI безкоштовно', 'Free LegitAI')];
    default: return ['✨', p.k];
  }
}
export const perksOf = (jobId) => JOB_PERKS[jobId] || [];
