import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { afterPress, changes, EVERYONE, lockWho, nextWho, sentOf } from '../../src/core/aparte.mjs';

describe('whom the gamemaster speaks to', () => {
  it('one click: one sound; a second: locked; a third: everyone', () => {
    const once = nextWho(EVERYONE, 'ghost');
    assert.deepEqual(once, { user: 'ghost', locked: false });
    const locked = nextWho(once, 'ghost');
    assert.deepEqual(locked, { user: 'ghost', locked: true });
    assert.equal(nextWho(locked, 'ghost'), EVERYONE);
    assert.equal(nextWho(locked, ''), EVERYONE);
    assert.deepEqual(nextWho(locked, 'mara'), { user: 'mara', locked: false });
  });
  it('the padlock locks at once, moves to another name, and releases', () => {
    const locked = lockWho(EVERYONE, 'ghost');
    assert.deepEqual(locked, { user: 'ghost', locked: true });
    assert.deepEqual(lockWho({ user: 'ghost', locked: false }, 'ghost'), locked);
    assert.deepEqual(lockWho(locked, 'mara'), { user: 'mara', locked: true });
    assert.equal(lockWho(locked, 'ghost'), EVERYONE);
  });
  it('a press spends a single sound and keeps a lock', () => {
    assert.equal(afterPress({ user: 'ghost', locked: false }), EVERYONE);
    const locked = { user: 'ghost', locked: true };
    assert.equal(afterPress(locked), locked);
  });
});

describe('what is sent to one player', () => {
  const list = [
    { id: '1', to: 'ghost', playlistId: 'p', soundId: 'a' },
    { id: '2', to: 'mara', playlistId: 'p', soundId: 'b' },
  ];
  it('a pad finds what it is already sending, by any of its variants', () => {
    assert.deepEqual(sentOf(list, 'p', ['a', 'z']), [list[0]]);
    assert.deepEqual(sentOf(list, 'q', ['a']), []);
    assert.deepEqual(sentOf(null, 'p', ['a']), []);
  });
  it('a player plays only their own; the gamemaster hears all; what left the list stops', () => {
    assert.deepEqual(changes([], list, 'ghost', false).start, [list[0]]);
    assert.deepEqual(changes([], list, 'gm', true).start, list);
    assert.deepEqual(changes(['1', 'old'], list, 'ghost', false), { start: [], stop: ['old'], mine: [list[0]] });
  });
});
