// Licences at the Government building (Map → Government): a car (cat. B), a forklift, a boat.
// The exam: pay the fee → read one of the 25 study sheets (data/licence_sheets.js) → a 4‑question theory test from
// that very sheet (3 of 4 to pass) → a practical mini‑game. Passed → the licence is issued in a few minutes.
// Failed → a retake in 10 minutes (and the fee again). Without a car licence you can't drive your car; jobs that
// drive (taxi, car courier, forklift operator, boat skipper) need the matching licence.
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { RNG } from '../core/rng.js';
import { uid } from '../core/util.js';
import { countryOf } from '../data/world.js';
import { nicePrice } from '../core/money.js';
import { spend, notify, stat, addXP } from './player.js';
import { DOCS, docState } from './jobs.js';
import { SHEETS } from '../data/licence_sheets.js';

export const LICENCES = {
  car: { doc: 'license', ic: '🚗', n: ['Права на машину (кат. B)', 'Права на авто (кат. B)', 'Car licence (cat. B)'], fee: 60, game: 'taxi', gameOpts: { time: 22 }, pass: 0.6, prac: ['Практика: проедьте маршрут без аварий', 'Практика: проїдьте маршрут без аварій', 'Practical: drive the route without crashing'] },
  forklift: { doc: 'forklift', ic: '🏗', n: ['Удостоверение водителя погрузчика', 'Посвідчення водія навантажувача', 'Forklift operator licence'], fee: 35, game: 'align', gameOpts: { time: 12, label: '' }, pass: 0.6, prac: ['Практика: точно поставьте поддон', 'Практика: точно поставте піддон', 'Practical: set the pallet down precisely'] },
  boat: { doc: 'boat', ic: '🚤', n: ['Права на маломерное судно', 'Права на маломірне судно', 'Small boat licence'], fee: 50, game: 'timing', gameOpts: { rounds: 3 }, pass: 0.6, prac: ['Практика: причальте в зелёной зоне', 'Практика: причальте в зеленій зоні', 'Practical: dock in the green zone'] },
};
const tri = (str) => { const [ru, uk, en] = String(str).split('|'); return T(ru, uk || ru, en || ru); };
export const sheetTitle = (sh) => tri(sh.title);
export const examFee = (k) => nicePrice(LICENCES[k].fee * Math.max(0.4, countryOf(G.s.player.city).wage), countryOf(G.s.player.city).cur);
const ex = () => (G.s.exams ||= {});
export const hasLicence = (k) => docState(LICENCES[k].doc) === 'ready';
export const licState = (k) => docState(LICENCES[k].doc); // none | pending | ready
export const retakeIn = (k) => Math.max(0, (ex()[k]?.retry || 0) - G.s.t);

// start: pay and draw a sheet of that licence type
export function startExam(k) {
  const L0 = LICENCES[k]; if (!L0) return { ok: false };
  if (licState(k) !== 'none') return { ok: false, msg: T('Эти права уже есть или оформляются', 'Ці права вже є або оформлюються', 'You already have or are getting this licence') };
  if (retakeIn(k) > 0) return { ok: false, msg: T(`Пересдача через ${retakeIn(k)} мин`, `Перескладання через ${retakeIn(k)} хв`, `Retake in ${retakeIn(k)} min`) };
  if (!spend(examFee(k), 'gov', T(`Экзамен: ${L(L0.n)}`, `Іспит: ${L(L0.n)}`, `Exam: ${L(L0.n)}`))) return { ok: false, msg: T('Не хватает денег на экзамен', 'Не вистачає грошей на іспит', 'Not enough for the exam fee') };
  const r = new RNG(uid('ex'));
  const pool = SHEETS.map((s, i) => ({ s, i })).filter((x) => x.s.lic === k);
  const pick = r.pick(pool);
  const shuffle = (a) => a.map((v) => [r.f(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const questions = pick.s.qs.map(([q, a, w1, w2]) => ({ q: tri(q), a: tri(a), opts: shuffle([tri(a), tri(w1), tri(w2)]) }));
  return { ok: true, sheet: pick.s, no: pick.i + 1, rules: pick.s.qs.map(([q, a]) => ({ q: tri(q), a: tri(a) })), questions };
}
export function examFailed(k) { ex()[k] = { retry: G.s.t + 10 }; stat('examsFailed'); emit('jobs'); }
export function examPassed(k) {
  const L0 = LICENCES[k], d = DOCS[L0.doc];
  (G.s.docs ||= {})[L0.doc] = { at: G.s.t, ready: G.s.t + Math.max(2, d?.mins || 5) };
  delete ex()[k];
  stat('licences'); addXP(40);
  notify('gov', T('Экзамен сдан!', 'Іспит складено!', 'Exam passed!'), T(`${L(L0.n)}: выдадут через несколько минут.`, `${L(L0.n)}: видадуть за кілька хвилин.`, `${L(L0.n)}: issued in a few minutes.`), { go: ['map'] });
  emit('jobs');
}
