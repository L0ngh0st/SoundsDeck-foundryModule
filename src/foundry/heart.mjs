/**
 * The heartbeat, in the shell. The rule is core/heart.mjs.
 *
 * The sound is made here, two low thumps, so there is no file to ship or load. Holding writes a world setting; every
 * browser beats its own heart while it is on, at the table's Effects level, and stops by itself after HEART_MAX_MS.
 */
import { LEVELS_DEFAULT } from '../core/cues.mjs';
import { beatGap, HEART_MAX_MS } from '../core/heart.mjs';

const MODULE_ID = 'sounds-deck';

let timer = null;
let since = 0;
let beats = 0;

export const beating = () => timer !== null;
/** How many beats this browser has made since the last start. */
export const beatCount = () => beats;

function level() {
  try {
    return (game.settings.get(MODULE_ID, 'levels') ?? LEVELS_DEFAULT).oneshot ?? 1;
  } catch {
    return 1;
  }
}

function thump(context, at, peak) {
  if (peak <= 0) return;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
  gain.connect(context.gainNode ?? context.destination);
  // The low note carries it on a subwoofer, the one above it on a laptop's speakers.
  for (const [from, share] of [
    [62, 1],
    [124, 0.35],
  ]) {
    const tone = context.createOscillator();
    const part = context.createGain();
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.exponentialRampToValueAtTime(from * 0.6, at + 0.18);
    part.gain.value = share;
    tone.connect(part).connect(gain);
    tone.start(at);
    tone.stop(at + 0.22);
  }
}

function beat() {
  const held = performance.now() - since;
  if (held > HEART_MAX_MS) return stop();
  const context = game.audio.environment ?? game.audio.music;
  if (context) {
    const peak = 0.9 * level();
    thump(context, context.currentTime + 0.02, peak);
    thump(context, context.currentTime + 0.02 + beatGap(held) / 3200, peak * 0.65);
    beats += 1;
  }
  timer = setTimeout(beat, beatGap(held));
}

function start() {
  if (timer !== null) return;
  since = performance.now();
  beats = 0;
  timer = 0;
  beat();
}

function stop() {
  clearTimeout(timer);
  timer = null;
}

/** What the setting says, carried out in this browser. */
export function followHeart(on) {
  if (on) start();
  else stop();
}

// A quick tap writes twice: each write waits for the one before it, so the release is never overtaken by the press.
let writes = Promise.resolve();

/** The gamemaster holds or lets go. */
export function holdHeart(on) {
  writes = writes
    .then(() => game.settings.set(MODULE_ID, 'heart', on))
    .catch((error) => console.error(`${MODULE_ID} | the heartbeat could not be changed:`, error));
  return writes;
}
