import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CHAINS, giveEars, ROOMS, roomFor, roomOf, takesRoom } from '../../src/core/room.mjs';

describe('room effects', () => {
  it('every room has a chain, and only Normal is empty', () => {
    for (const room of ROOMS) assert.equal(CHAINS[room].length === 0, room === 'normal', room);
  });

  it('an unknown or missing value is Normal', () => {
    assert.equal(roomOf('cave'), 'normal');
    assert.equal(roomOf(undefined), 'normal');
    assert.equal(roomOf('wall'), 'wall');
  });

  it('everything on the deck takes the room but the music', () => {
    for (const layer of ['toggle', 'cue', 'oneshot']) assert.equal(takesRoom(layer), true, layer);
    assert.equal(takesRoom('bed'), false);
    assert.equal(takesRoom(null), false);
  });
});

describe("one player's ears", () => {
  it("a player's own room wins over the table's, Normal included; the others keep the table's", () => {
    const ears = { sam: 'water', ana: 'normal' };
    assert.equal(roomFor(ears, 'sam', 'hall'), 'water');
    assert.equal(roomFor(ears, 'ana', 'hall'), 'normal');
    assert.equal(roomFor(ears, 'gm', 'hall'), 'hall');
    assert.equal(roomFor(null, 'sam', 'wall'), 'wall');
  });

  it('a room is given and taken back without touching the others', () => {
    const one = giveEars({}, 'sam', 'water');
    const two = giveEars(one, 'ana', 'radio');
    assert.deepEqual(two, { sam: 'water', ana: 'radio' });
    assert.deepEqual(giveEars(two, 'sam', null), { ana: 'radio' });
    assert.deepEqual(one, { sam: 'water' });
  });
});
