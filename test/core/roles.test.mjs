import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classify, MODES } from '../../src/core/classify.mjs';
import { plainName, planRole, ROLES, roleOf } from '../../src/core/roles.mjs';

const plain = { name: 'Tavern', mode: MODES.SEQUENTIAL, before: null };

describe('putting a playlist on the deck from a screen', () => {
  it('each role is read back from what it writes', () => {
    for (const role of ROLES) {
      const made = planRole(plain, role, []);
      assert.equal(roleOf(made.name, made.mode), role, role);
      assert.ok(classify(made.name, made.mode), role);
      assert.equal(plainName(made.name), 'Tavern');
    }
  });
  it('new music is numbered after the last, and plays as music', () => {
    const made = planRole({ ...plain, mode: MODES.DISABLED }, 'music', ['2 · Road', '7 · Fight', '💥 Hits']);
    assert.deepEqual(made, { name: '8 · Tavern', mode: MODES.SHUFFLE, before: MODES.DISABLED });
    assert.equal(planRole(made, 'music', ['8 · Tavern']).name, '8 · Tavern');
  });
  it('a bank keeps its own emoji when its kind changes', () => {
    const gun = { name: '🔫 Guns', mode: MODES.DISABLED, before: null };
    assert.deepEqual(planRole(gun, 'loops'), { name: '🔫 Guns', mode: MODES.SIMULTANEOUS, before: MODES.DISABLED });
  });
  it('taken off the deck, it gets its name and its mode back', () => {
    const made = planRole(plain, 'effects', []);
    assert.deepEqual(planRole(made, null), { name: 'Tavern', mode: MODES.SEQUENTIAL, before: null });
    assert.equal(roleOf('Tavern', MODES.SEQUENTIAL), null);
  });
  it('a name that is only a mark stays as it is', () => {
    assert.equal(plainName('🔫'), '🔫');
    assert.equal(plainName('1️⃣ Doors'), 'Doors');
  });
});
