/**
 * Silence, in the shell. The rules are core/hush.mjs; the fading is the mix's own (ducking.mjs), in every browser.
 */
import { playingKeys, stillHushed } from '../core/hush.mjs';
import { snapshot } from './snapshot.mjs';

const MODULE_ID = 'sounds-deck';

/** @returns {string[] | null} the sounds held silent; null when there is no silence */
export function hushed() {
  try {
    return game.settings.get(MODULE_ID, 'hush') ?? null;
  } catch {
    return null; // a page that has not registered the setting has no silence
  }
}

/** Silence what plays, or bring it back. @returns {Promise<boolean>} is there a silence now */
export async function toggleHush() {
  const keys = hushed() ? null : playingKeys(snapshot(game.playlists.contents));
  if (keys?.length === 0) return false;
  await game.settings.set(MODULE_ID, 'hush', keys);
  return Boolean(keys);
}

export async function endHush() {
  if (hushed()) await game.settings.set(MODULE_ID, 'hush', null);
}

/** The gamemaster's page keeps the list true as sounds stop. @returns {{ uninstall: () => void }} */
export function installHush() {
  const prune = () =>
    setTimeout(async () => {
      const now = hushed();
      if (!now || game.users.activeGM?.id !== game.user.id) return;
      const left = stillHushed(now, snapshot(game.playlists.contents));
      if (left?.length !== now.length) await game.settings.set(MODULE_ID, 'hush', left);
    }, 0);
  const ids = ['updatePlaylistSound', 'updatePlaylist'].map((h) => [h, Hooks.on(h, prune)]);
  return {
    uninstall() {
      for (const [h, id] of ids) Hooks.off(h, id);
    },
  };
}
