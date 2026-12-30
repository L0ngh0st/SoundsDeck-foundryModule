/**
 * Putting a playlist on the deck from a screen (the Composer, 2026-12-30: the deck must work for any game world),
 * instead of learning the naming rule. It writes the rule for the gamemaster: the name places the playlist, its mode
 * says what a press does (classify.mjs).
 *
 * PURE: what a playlist is now, and what to write to make it something else.
 */
import { classify, MODES } from './classify.mjs';

export const ROLES = Object.freeze(['music', 'effects', 'loops', 'events']);

const KINDS = {
  effects: { mark: '💥', mode: MODES.DISABLED },
  loops: { mark: '🔁', mode: MODES.SIMULTANEOUS },
  events: { mark: '🎞️', mode: MODES.SEQUENTIAL },
};

const NUMBER = /^\s*\d+\s*·\s*/u;
const EMOJI =
  /^\s*(?:[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*)\s*/u;

/** The name without what places it on the deck. */
export function plainName(name) {
  const n = String(name ?? '');
  const plain = n.replace(EMOJI.test(n) ? EMOJI : NUMBER, '').trim();
  return plain || n.trim();
}

/** @returns {'music' | 'effects' | 'loops' | 'events' | null} null: not on the deck, or a bank with no press */
export function roleOf(name, mode) {
  const c = classify(name, mode);
  if (!c) return null;
  if (c.role === 'bed') return 'music';
  return Object.keys(KINDS).find((k) => KINDS[k].mode === mode) ?? null;
}

/**
 * @param {{ name: string, mode: number, before: number | null }} playlist  before: its mode before the deck changed it
 * @param {'music' | 'effects' | 'loops' | 'events' | null} role  null: take it off the deck
 * @param {string[]} names  every playlist's name, to number a new music after the last
 * @returns {{ name: string, mode: number, before: number | null }}
 */
export function planRole({ name, mode, before }, role, names = []) {
  const plain = plainName(name);
  if (!role) return { name: plain, mode: before ?? mode, before: null };
  const was = before ?? mode;
  if (role === 'music') {
    if (classify(name, mode)?.role === 'bed') return { name, mode, before };
    const last = Math.max(0, ...names.map((n) => Number(/^\s*(\d+)\s*·/u.exec(n)?.[1] ?? 0)));
    // Music plays one track after another: a soundboard or a stack of loops would not.
    const plays = mode === MODES.SEQUENTIAL || mode === MODES.SHUFFLE;
    return { name: `${last + 1} · ${plain}`, mode: plays ? mode : MODES.SHUFFLE, before: was };
  }
  const kind = KINDS[role];
  // A bank keeps the emoji its gamemaster chose.
  const marked = classify(name, mode)?.role === 'bank' ? name : `${kind.mark} ${plain}`;
  return { name: marked, mode: kind.mode, before: was };
}
