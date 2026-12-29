import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CHAINS, ROOMS, roomOf, takesRoom } from '../../src/core/room.mjs';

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
