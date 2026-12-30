/**
 * Silence, and back (the Composer, 2026-12-30): one press fades everything that plays, a second brings it back.
 *
 * NOTHING IS STOPPED. The hush is the list of sounds that were playing when it was asked, and every browser holds those
 * at no volume. So they run on underneath, and a sound started during the silence is heard: a scream in the quiet.
 *
 * PURE: which sounds a hush takes, and which are still under it.
 */
import { layerOf } from './cues.mjs';

export const HUSH_FADE_MS = 1500;

export const hushKey = (playlistId, soundId) => `${playlistId}/${soundId}`;

/** @returns {string[]} every sound the deck shows that plays now */
export function playingKeys(playlists) {
  return playlists
    .filter((p) => layerOf(p.name, p.mode))
    .flatMap((p) => p.sounds.filter((s) => s.playing).map((s) => hushKey(p.id, s.id)));
}

/**
 * A sound that has stopped leaves the hush, so that its next start is heard. With none left the hush is over.
 * @returns {string[] | null}
 */
export function stillHushed(hush, playlists) {
  if (!hush) return null;
  const playing = new Set(playingKeys(playlists));
  const left = hush.filter((k) => playing.has(k));
  return left.length ? left : null;
}
