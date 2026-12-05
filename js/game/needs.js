// Energy as a cost. Normally actions burn energy (and you eat and sleep to get it back). With "Food & energy"
// switched off in Settings there is no hunger and no sleeping — but you still can't do everything at once:
// actions spend "strength" that comes back on its own in real time (a point every few seconds, full in ~7 min).
// So you have to actually wait a little between big things, without managing food or sleep.
import { G, emit } from '../core/state.js';
import { clamp } from '../core/util.js';
import { T } from '../core/i18n.js';

export const noNeeds = () => !!G.s?.settings?.noNeeds;
export const REST_MS = 4000; // one point of strength per 4 real seconds
const rest = () => { const s = G.s; return (s.rest ||= { pts: 100, at: Date.now() }); };
// strength left in "needs off" mode (0–100), recovering in real time
export function restPts() {
  const r = rest();
  return clamp(r.pts + (Date.now() - r.at) / REST_MS, 0, 100);
}
// seconds until n points are back
export const restWait = (n) => Math.max(0, Math.ceil(((n - restPts()) * REST_MS) / 1000));
export const hasEnergy = (n) => (noNeeds() ? restPts() >= n : (G.s?.energy ?? 0) >= n);
export function useEnergy(n) {
  const s = G.s;
  if (!noNeeds()) { s.energy = clamp(s.energy - n, 0, 100); return 0; }
  const r = rest();
  r.pts = clamp(restPts() - n, 0, 100); r.at = Date.now();
  emit('needs');
  return 0;
}
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
// the "too tired" line for the current mode
export function tiredMsg(n) {
  if (!noNeeds()) return T('Нет сил — поешьте или поспите', 'Немає сил — поїжте або поспіть', 'Too tired — eat or sleep');
  const w = restWait(n);
  return T(`Нужно перевести дух: ещё ${mmss(w)}`, `Треба перевести подих: ще ${mmss(w)}`, `Catch your breath first: ${mmss(w)} more`);
}
