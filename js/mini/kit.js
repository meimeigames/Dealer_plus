// Small UI kit for minigames in the shared look: status chips above the stage, big "hold" keys, secondary keys.
import { T } from '../core/i18n.js';

export const chip = (html, cls = '') => `<span class="sg-chip ${cls}">${html}</span>`;
export const hud = (...chips) => `<div class="sg-hud">${chips.filter(Boolean).join('')}</div>`;
// a big accent key you keep pressed: "✋ HOLD — 🔥 Heat"
export const holdKey = (text, cls = '') => `<button class="sg-hold ${cls}">✋ ${T('Зажать', 'Затиснути', 'Hold')} — ${text}</button>`;
// a big accent key you tap
export const tapKey = (text, cls = '') => `<button class="sg-hold ${cls}">${text}</button>`;
// a secondary glass key
export const sideKey = (text, cls = '') => `<button class="sg-btn block ${cls}">${text}</button>`;
// press-and-hold wiring for any element (pointer + capture); on(true|false)
export function pressHold(el, on) {
  const down = (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* gone */ } el.classList.add('on'); on(true); };
  const up = () => { if (!el.classList.contains('on')) return; el.classList.remove('on'); on(false); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
