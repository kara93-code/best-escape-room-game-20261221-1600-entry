// tide.js — the rising water: a five-minute tide that fills the vault.
export const TIDE_SECONDS = 300;

export function tideAt(state, now, frozen) {
  if (frozen) return frozen;
  const elapsed = (now - state.startedAt) / 1000;
  const left = Math.max(0, TIDE_SECONDS - elapsed);
  return { left, water: Math.min(1, elapsed / TIDE_SECONDS) };
}

export function formatClock(seconds) {
  const s = Math.ceil(seconds);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

export function stalled(state, now) {
  return !state.escaped && now - state.lastProgressAt > 45000;
}
