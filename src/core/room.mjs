/**
 * Room effects (the Composer's ruling, 2026-12-29): the pads sound as if heard in a great hall, through a wall, on a
 * radio or under water. Everything the deck plays but the music.
 *
 * PURE: which sounds take the room, and what each room is made of. The audio nodes are built in foundry/room.mjs.
 */
export const ROOMS = ['normal', 'hall', 'wall', 'radio', 'water'];

/** A stored or unknown value, as a room. */
export const roomOf = (value) => (ROOMS.includes(value) ? value : 'normal');

/** Does a sound of this layer take the room? Music never does, nor does a sound the deck does not show. */
export const takesRoom = (layer) => Boolean(layer) && layer !== 'bed';

/** Each room as a chain, in the order the sound goes through it. */
export const CHAINS = {
  normal: [],
  // Longer and louder than the first try (2.8 s, 0.7): he listened and asked for more echo (2026-12-29).
  hall: [{ type: 'reverb', seconds: 4.5, dry: 0.7, wet: 1.2 }],
  // Twice the same low-pass: one alone lets too much of the voice of a sound through to read as a wall.
  wall: [
    { type: 'lowpass', frequency: 450 },
    { type: 'lowpass', frequency: 450 },
  ],
  radio: [
    { type: 'highpass', frequency: 500 },
    { type: 'highpass', frequency: 500 },
    { type: 'lowpass', frequency: 2800 },
    { type: 'lowpass', frequency: 2800 },
    { type: 'drive', amount: 6 },
  ],
  water: [
    { type: 'lowpass', frequency: 500, q: 8, wobble: { rate: 0.7, depth: 220 } },
    { type: 'reverb', seconds: 1.2, dry: 0.8, wet: 0.45 },
  ],
};

/**
 * The room one browser is in (the Composer, 2026-12-30: "one player hears it wrong"): a room given to that player
 * alone wins over the table's, Normal included.
 *
 * @param {Record<string, string> | null | undefined} ears  user id -> room, only for those given one
 */
export const roomFor = (ears, userId, table) => roomOf(ears?.[userId] ?? table);

/** The list with one player's room given, or - with no room - taken back. */
export function giveEars(ears, userId, room) {
  const out = { ...(ears ?? {}) };
  if (room) out[userId] = roomOf(room);
  else delete out[userId];
  return out;
}
