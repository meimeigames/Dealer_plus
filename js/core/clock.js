// Game clock: one game day = 24 real hours for every player (1 game minute = 1 real minute).
// Waiting is not real‑life long, though: wt() (core/wait.js) squeezes a designed wait ("2 hours delivery",
// "3 days of renovation") to what it was on the old 2‑hour day, at most 20 real minutes.
// Things that happen at random (buyers, new listings, bids) keep their old lively pace: the simulation runs its
// "activity" step ACT_K times per game minute (see sim.js).
import { G } from './state.js';
import { setTimeK } from './i18n.js';

export const DEFAULT_SPEED = 1;
export const ACT_K = 12; // activity steps per game minute (= the old default pace of 12 game minutes per real minute)
export const speed = () => 1;
// game minutes that pass during `realMin` real minutes
export const rt = (realMin) => Math.max(1, Math.round(realMin * speed()));
export { wt } from './wait.js';
// keeps the duration formatter (real time on screen) in step with the clock
export const syncClock = () => setTimeK(60 / speed());
