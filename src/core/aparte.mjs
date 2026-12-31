/**
 * Who hears what is played (the Composer, 2026-12-30): the table, or one player - for one sound, or locked for as long
 * as an aside lasts.
 *
 * PURE: the choice, and what is sent to one player.
 */
export const EVERYONE = Object.freeze({ user: '', locked: false });

/** A click on a name: one sound; again: locked; again: released. A click on "everyone" releases. */
export function nextWho(who, clicked) {
  if (!clicked) return EVERYONE;
  if (who.user !== clicked) return { user: clicked, locked: false };
  return who.locked ? EVERYONE : { user: clicked, locked: true };
}

/** The padlock beside a name: locked on that player at once; pressed again, everyone. */
export function lockWho(who, clicked) {
  return who.user === clicked && who.locked ? EVERYONE : { user: clicked, locked: true };
}

/** After a pad is pressed: a single sound is spent, a lock stays. */
export const afterPress = (who) => (who.locked ? who : EVERYONE);

/** What is sent for this pad (any of its variants): a press on a pad that already sounds in private stops it. */
export function sentOf(list, playlistId, soundIds) {
  return (Array.isArray(list) ? list : []).filter((e) => e.playlistId === playlistId && soundIds.includes(e.soundId));
}

/** What a browser must start and stop: it plays what is sent to it, and the gamemaster hears all of it. */
export function changes(playing, list, selfId, isGM) {
  const mine = (Array.isArray(list) ? list : []).filter((e) => isGM || e.to === selfId);
  const ids = new Set(mine.map((e) => e.id));
  const have = new Set(playing);
  return { start: mine.filter((e) => !have.has(e.id)), stop: [...have].filter((id) => !ids.has(id)), mine };
}
