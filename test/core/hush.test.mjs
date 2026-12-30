import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MODES } from '../../src/core/classify.mjs';
import { playingKeys, stillHushed } from '../../src/core/hush.mjs';

const list = (id, name, mode, on) => ({ id, name, mode, sounds: on.map((playing, i) => ({ id: `s${i}`, playing })) });
const table = (one, two) => [
  list('bed', '1 · Bureau', MODES.SHUFFLE, one),
  list('loops', '🌧️ Loops', MODES.SIMULTANEOUS, two),
  list('other', 'Not on the deck', MODES.SEQUENTIAL, [true]),
];

describe('silence', () => {
  it('takes what the deck shows and plays, nothing else', () => {
    assert.deepEqual(playingKeys(table([true], [false, true])), ['bed/s0', 'loops/s1']);
  });

  it('a sound that stops leaves the silence; a sound started during it never joins', () => {
    assert.deepEqual(stillHushed(['bed/s0', 'loops/s1'], table([true], [true, false])), ['bed/s0']);
  });

  it('with nothing left, or none asked, there is no silence', () => {
    assert.equal(stillHushed(['bed/s0'], table([false], [false])), null);
    assert.equal(stillHushed(null, table([true], [true])), null);
  });
});
