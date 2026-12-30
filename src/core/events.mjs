/**
 * Game-event sounds (the next program's note 2; the Composer's design, 2026-09-25): a pad can play on a Delta Green
 * roll - a critical success, a critical failure, a Sanity loss, a weapon's damage or Lethality roll. It is chosen in
 * the pad's own settings ("Plays on"); several pads on one event are a random pick among them; a weapon can have its
 * own pad by name, and falls back to the pads for any weapon. Everyone hears it, and a roll the players cannot see
 * plays nothing.
 *
 * Delta Green's rolls say it themselves (read from the system 2.0.1 in the live page): a d100 roll knows isCritical and
 * isSuccess (01, 100 and matching digits are critical; 100 always fails), SAN damage and weapon damage and Lethality
 * are their own roll classes, and a weapon roll keeps its item's name through the chat message.
 *
 * PURE: which events a message's rolls are, and which pad answers one.
 */

export const GAME_EVENTS = Object.freeze([
  'critSuccess',
  'critFailure',
  'skillSuccess',
  'skillFailure',
  'sanityFailure',
  'sanityLoss',
  'weapon',
]);
/** The events a pad can narrow by name: a weapon's, or a skill's. */
export const NAMED_EVENTS = Object.freeze(['weapon', 'skillSuccess', 'skillFailure']);

/**
 * @param {Array<{ kind: 'percentile', critical: boolean, success: boolean, type?: string, skill?: string[] }
 *   | { kind: 'sanity' } | { kind: 'weapon', weapon: string | null } | { kind: 'other' }>} rolls
 * @returns {Array<{ event: string, weapon?: string | null, skill?: string[] }>} in order, no repeats
 */
export function eventsOf(rolls) {
  const out = [];
  const add = (e) => {
    const same = (x) => x.event === e.event && x.weapon === e.weapon && String(x.skill) === String(e.skill);
    if (!out.some(same)) out.push(e);
  };
  for (const r of rolls) {
    if (r.kind === 'percentile') {
      if (r.critical) add({ event: r.success ? 'critSuccess' : 'critFailure' });
      if (r.type === 'skill') add({ event: r.success ? 'skillSuccess' : 'skillFailure', skill: r.skill ?? [] });
      if (r.type === 'sanity' && !r.success) add({ event: 'sanityFailure' });
    } else if (r.kind === 'sanity') add({ event: 'sanityLoss' });
    else if (r.kind === 'weapon') add({ event: 'weapon', weapon: r.weapon ?? null });
  }
  return out;
}

/** "Glock 17, shotgun" -> ['glock 17', 'shotgun'] - how a pad names the weapons it answers. */
export function weaponNames(text) {
  return typeof text === 'string'
    ? text
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [];
}

/**
 * @param {Array<{ playlistId: string, soundId: string, event: unknown, weapons?: string[] }>} pads
 * @param {{ event: string, weapon?: string | null }} happened
 * @param {() => number} [random]
 * @returns {{ playlistId: string, soundId: string } | null}
 */
export function padFor(pads, happened, random = Math.random) {
  let candidates = pads.filter((p) => p.event === happened.event);
  if (NAMED_EVENTS.includes(happened.event)) {
    // A skill answers to its key or its name in the table's language.
    const names = [happened.weapon, ...(happened.skill ?? [])]
      .map((n) => (n ?? '').trim().toLowerCase())
      .filter(Boolean);
    const own = candidates.filter((p) => (p.weapons ?? []).some((w) => names.includes(w)));
    candidates = own.length ? own : candidates.filter((p) => !(p.weapons ?? []).length);
  }
  if (!candidates.length) return null;
  const { playlistId, soundId } = candidates[Math.floor(random() * candidates.length) % candidates.length];
  return { playlistId, soundId };
}
