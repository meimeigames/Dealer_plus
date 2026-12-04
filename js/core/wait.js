// How long a designed wait really lasts. Waits in the game are written in "story" minutes ("delivery 2–12 hours",
// "documents in half a day", "3 days of renovation"); with a real 24‑hour day that would mean waiting for real hours.
// wt() gives the wait the length it had on the old 2‑hour game day (1/12), but never more than 20 real minutes
// and never less than 1. No imports: data modules can use it too.
export function wt(m) {
  m = Math.max(0, +m || 0);
  return Math.max(1, Math.min(20, Math.round(m / 12)));
}
