import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { switchBed } from '../../src/foundry/crossfade.mjs';

// Just enough of a playlist for the switch: whether it plays, and whether its sound is heard in this browser.
const playlist = (name, { heard }) => {
  const sound = { playing: false, sound: null };
  const p = {
    name,
    playing: false,
    sounds: [sound],
    async playAll() {
      p.playing = sound.playing = true;
      // heard: PLAYING (4); 'starting': STARTING (3), which Sound#playing also calls playing; otherwise LOADING (1)
      sound.sound = {
        _state: heard === true ? 4 : heard === 'starting' ? 3 : 1,
        playing: Boolean(heard),
        currentTime: 0,
      };
    },
    async stopAll() {
      p.playing = sound.playing = false;
    },
  };
  return p;
};

describe('switching the music', () => {
  let old;
  let warned;
  beforeEach(() => {
    old = playlist('old', { heard: true });
    old.playing = true;
    warned = [];
    globalThis.game = { playlists: { get: () => old }, i18n: { format: (key, data) => `${key}:${data.name}` } };
    globalThis.foundry = { audio: { Sound: { STATES: { STARTING: 3, PLAYING: 4 } } } };
    globalThis.ui = { notifications: { warn: (m) => warned.push(m) } };
  });

  it('once the new music is heard, the old one stops', async () => {
    const next = playlist('next', { heard: true });
    assert.equal(await switchBed(next, ['old']), true);
    assert.deepEqual([next.playing, old.playing, warned], [true, false, []]);
  });

  it('music that never starts is stopped, the old one plays on, and the gamemaster is told', async () => {
    const next = playlist('next', { heard: false });
    assert.equal(await switchBed(next, ['old'], { waitMs: 200 }), false);
    assert.deepEqual([next.playing, old.playing, warned], [false, true, ['SOUNDS_DECK.BedNotHeard:next']]);
  });

  it('music that is only starting is not heard yet: the old one plays on', async () => {
    const next = playlist('next', { heard: 'starting' });
    assert.equal(await switchBed(next, ['old'], { waitMs: 200 }), false);
    assert.equal(old.playing, true);
  });

  it('music stopped while it loads changes nothing else and says nothing', async () => {
    const next = playlist('next', { heard: false });
    setTimeout(() => next.stopAll(), 50);
    assert.equal(await switchBed(next, ['old'], { waitMs: 2000 }), false);
    assert.deepEqual([old.playing, warned], [true, []]);
  });
});
