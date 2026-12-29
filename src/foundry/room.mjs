/**
 * Room effects, in the shell. The rules are core/room.mjs.
 *
 * ONE BUS PER AUDIO CONTEXT. A sound that takes the room is given the bus as its destination just before it plays
 * (Sound#_connectPipeline ends with gainNode.connect(this.destination), read from the live page, 14.371); the bus then
 * goes through the room's chain to where the sound would have gone. Changing room rewires the bus only, so sounds
 * already playing change with it. Foundry's own Sound#applyEffects is not used: it unschedules everything the sound has
 * planned, which would lose a trim's end and a fade-out.
 *
 * EVERY CLIENT runs this: each browser plays its own copy of a sound, so the room is a world setting and each one
 * rewires its own buses.
 */
import { layerOf } from '../core/cues.mjs';
import { CHAINS, roomOf, takesRoom } from '../core/room.mjs';
import { ownerOf } from './trim.mjs';

const MODULE_ID = 'sounds-deck';

/** Noise dying away: the tail of a room, made here so that no file is shipped or fetched. */
function impulse(context, seconds) {
  const length = Math.ceil(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  return buffer;
}

function driveCurve(amount) {
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = Math.tanh(amount * x) / Math.tanh(amount);
  }
  return curve;
}

/**
 * Wire `input` through a room to `output`.
 * @returns {() => void} undo it: everything made here is disconnected, and `input` with it
 */
export function buildRoom(context, room, input, output) {
  const made = [];
  const running = [];
  const node = (n) => {
    made.push(n);
    return n;
  };
  let tail = input;
  for (const step of CHAINS[roomOf(room)]) {
    if (step.type === 'reverb') {
      const out = node(context.createGain());
      const dry = node(context.createGain());
      const wet = node(context.createGain());
      const convolver = node(context.createConvolver());
      convolver.buffer = impulse(context, step.seconds);
      dry.gain.value = step.dry;
      wet.gain.value = step.wet;
      tail.connect(dry).connect(out);
      tail.connect(convolver).connect(wet).connect(out);
      tail = out;
    } else if (step.type === 'drive') {
      const shaper = node(context.createWaveShaper());
      shaper.curve = driveCurve(step.amount);
      tail.connect(shaper);
      tail = shaper;
    } else {
      const filter = node(context.createBiquadFilter());
      filter.type = step.type;
      filter.frequency.value = step.frequency;
      if (step.q) filter.Q.value = step.q;
      if (step.wobble) {
        const lfo = node(context.createOscillator());
        const depth = node(context.createGain());
        lfo.frequency.value = step.wobble.rate;
        depth.gain.value = step.wobble.depth;
        lfo.connect(depth).connect(filter.frequency);
        lfo.start();
        running.push(lfo);
      }
      tail.connect(filter);
      tail = filter;
    }
  }
  tail.connect(output);
  return () => {
    for (const o of running) o.stop();
    input.disconnect();
    for (const n of made) n.disconnect();
  };
}

/** context -> { input, undo } */
const buses = new Map();
let current = 'normal';

const outputOf = (context) => context.gainNode ?? context.destination;

function busFor(context) {
  let bus = buses.get(context);
  if (!bus) {
    const input = context.createGain();
    bus = { input, undo: buildRoom(context, current, input, outputOf(context)) };
    buses.set(context, bus);
  }
  return bus;
}

/** Put every bus of this browser in a room. */
export function setRoom(room) {
  const next = roomOf(room);
  if (next === current) return;
  current = next;
  for (const [context, bus] of buses) {
    bus.undo();
    bus.undo = buildRoom(context, current, bus.input, outputOf(context));
  }
}

export const currentRoom = () => current;

/** Plug a Sound that no playlist owns (the GM's preview) into the room, before it plays. */
export function plugIn(sound, layer) {
  if (takesRoom(layer)) sound.destination = busFor(sound.context).input;
}

/** Is this Sound plugged into the room? */
export const inRoom = (sound) => buses.get(sound?.context)?.input === sound?.destination;

/**
 * @param {typeof foundry.audio.Sound} Sound
 * @returns {{ installed: boolean, reason?: string, uninstall: () => void }}
 */
export function installRoom(Sound) {
  const proto = Sound.prototype;
  const original = proto.play;
  if (typeof original !== 'function') return { installed: false, reason: 'no Sound#play', uninstall() {} };
  const wrapped = function (options, ...rest) {
    try {
      const ps = ownerOf(this);
      if (ps) plugIn(this, layerOf(ps.parent.name, ps.parent.mode));
    } catch (error) {
      console.error(`${MODULE_ID} | could not put a sound in the room; it plays without:`, error);
    }
    return original.call(this, options, ...rest);
  };
  proto.play = wrapped;
  return {
    installed: true,
    uninstall() {
      if (proto.play === wrapped) proto.play = original;
      setRoom('normal');
    },
  };
}
