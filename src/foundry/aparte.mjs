/**
 * A sound for one player, in the shell. The rules are core/aparte.mjs.
 *
 * WHY NOT FOUNDRY'S OWN PRIVATE ROUTE: the socket event "playAudio" plays once and can neither loop nor stop, and an
 * aside needs both. So what is sent is a list in a world setting, and each browser plays the entries meant for it, in
 * its own room (so "one player's ears" apply to them too). The gamemaster's browser hears every entry, quietly.
 */
import { afterPress, changes, EVERYONE, lockWho, nextWho, sentOf } from '../core/aparte.mjs';
import { LEVELS_DEFAULT, layerOf, mixVolume } from '../core/cues.mjs';
import { plugIn } from './room.mjs';

const MODULE_ID = 'sounds-deck';
/** The gamemaster's own copy plays at this share of the player's level - heard, but under the table's sound. */
export const MONITOR_SHARE = 0.4;

const changed = () => Hooks.callAll('soundsDeckAparte');

/* ---- whom the gamemaster is speaking to: this seat's, never saved ------------------------------------------------ */
let who = EVERYONE;
export const speakingTo = () => who;

export function choose(userId) {
  who = nextWho(who, userId);
  changed();
  return who;
}

export function lock(userId) {
  who = lockWho(who, userId);
  changed();
  return who;
}

export function toEveryone() {
  if (who === EVERYONE) return;
  who = EVERYONE;
  changed();
}

/* ---- what is being sent ------------------------------------------------------------------------------------------ */
export function sent() {
  try {
    return game.settings.get(MODULE_ID, 'aparte') ?? [];
  } catch {
    return [];
  }
}

// Each write reads what the one before it left.
let writes = Promise.resolve();
function write(change) {
  writes = writes
    .then(() => game.settings.set(MODULE_ID, 'aparte', change(sent())))
    .catch((error) => console.error(`${MODULE_ID} | a private sound could not be changed:`, error));
  return writes;
}

/** @returns {Promise<boolean>} sent, or nobody there to hear it */
export async function send(sound, userId) {
  const user = game.users.get(userId);
  if (!user?.active || user.id === game.user.id) return false;
  const playlist = sound.parent;
  const entry = {
    id: foundry.utils.randomID(),
    to: userId,
    playlistId: playlist.id,
    soundId: sound.id,
    // A pad that loops at the table loops for the player, until it is pressed again.
    loop: playlist.mode === CONST.PLAYLIST_MODES.SIMULTANEOUS,
  };
  await write((list) => [...list, entry]);
  return true;
}

export const stopSent = (matches) =>
  write((list) => {
    const left = list.filter((e) => !matches(e));
    return left.length === list.length ? list : left;
  });

/** Silence: what is sent is held quiet, or brought back. */
export const hushSent = (quiet) => write((list) => list.map((e) => ({ ...e, quiet })));

/**
 * What a press on a pad does when it concerns one player.
 * @returns {Promise<boolean>} true: handled here, the table must not hear this press
 */
export async function pressForOne(playlist, sound, soundIds) {
  const playing = sentOf(sent(), playlist.id, soundIds);
  if (!who.user && !playing.length) return false;
  const spent = who;
  if (playing.length) {
    await stopSent((e) => playing.some((p) => p.id === e.id));
  } else if (!(await send(sound, spent.user))) {
    // Never fall back to the table: what was meant for one must not be heard by all.
    ui.notifications.warn('SOUNDS_DECK.Aparte.Offline', { localize: true });
    return true;
  }
  if (who === spent && who.user && afterPress(who) !== who) toEveryone();
  return true;
}

/* ---- every browser plays its share ------------------------------------------------------------------------------- */
/** entry id -> { sound: foundry.audio.Sound | null, volume: number } */
const live = new Map();

function levels() {
  try {
    return game.settings.get(MODULE_ID, 'levels') ?? LEVELS_DEFAULT;
  } catch {
    return LEVELS_DEFAULT;
  }
}

async function start(entry) {
  const slot = { sound: null, volume: 0 };
  live.set(entry.id, slot);
  const playlist = game.playlists.get(entry.playlistId);
  const doc = playlist?.sounds.get(entry.soundId);
  if (!doc) return;
  const layer = layerOf(playlist.name, playlist.mode) ?? 'oneshot';
  const share = game.user.isGM && entry.to !== game.user.id ? MONITOR_SHARE : 1;
  slot.volume = mixVolume(doc.volume, layer, levels(), false) * share;
  const context = game.audio[doc.channel || playlist.channel || 'environment'] ?? game.audio.environment;
  const sound = game.audio.create({ src: doc.path, context, singleton: false });
  await sound.load();
  if (live.get(entry.id) !== slot) return;
  plugIn(sound, layer);
  slot.sound = sound;
  const quiet = sent().find((e) => e.id === entry.id)?.quiet;
  await sound.play({ volume: quiet ? 0 : slot.volume, loop: entry.loop });
  if (live.get(entry.id) !== slot) return sound.stop();
  if (!entry.loop)
    sound.addEventListener('end', () => game.users.activeGM?.isSelf && stopSent((e) => e.id === entry.id), {
      once: true,
    });
}

/** What the setting says, carried out in this browser. */
export function followAparte(list) {
  const { start: toStart, stop, mine } = changes([...live.keys()], list, game.user.id, game.user.isGM);
  for (const id of stop) {
    live.get(id)?.sound?.stop({ fade: 300 });
    live.delete(id);
  }
  for (const entry of mine) {
    const slot = live.get(entry.id);
    if (slot?.sound) slot.sound.fade(entry.quiet ? 0 : slot.volume, { duration: 1500 })?.catch?.(() => {});
  }
  for (const entry of toStart)
    start(entry).catch((error) => console.error(`${MODULE_ID} | a private sound could not play:`, error));
  changed();
}

/** For the tests: the Sound this browser plays for an entry. */
export const sentSound = (id) => live.get(id)?.sound ?? null;
