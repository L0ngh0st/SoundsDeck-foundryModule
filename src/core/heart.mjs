/**
 * A heartbeat held under a roll (the Composer, 2026-12-30): it starts calm and speeds up for as long as the gamemaster
 * holds it.
 *
 * PURE: how long until the next beat, given how long it has been held.
 */
export const HEART_CALM_BPM = 62;
export const HEART_RACING_BPM = 150;
export const HEART_RISE_MS = 8000;
/** No hold lasts longer: a page closed with the button down must not leave a table's hearts beating. */
export const HEART_MAX_MS = 30000;

/** @returns {number} milliseconds */
export function beatGap(heldMs) {
  const part = Math.min(1, Math.max(0, heldMs / HEART_RISE_MS));
  return Math.round(60000 / (HEART_CALM_BPM + (HEART_RACING_BPM - HEART_CALM_BPM) * part));
}
