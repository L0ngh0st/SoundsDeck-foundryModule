import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { beatGap, HEART_RISE_MS } from '../../src/core/heart.mjs';

describe('the heartbeat', () => {
  it('starts calm, speeds up while held, and stops speeding at the top', () => {
    assert.equal(beatGap(0), 968);
    assert.ok(beatGap(HEART_RISE_MS / 2) < beatGap(0));
    assert.equal(beatGap(HEART_RISE_MS), 400);
    assert.equal(beatGap(HEART_RISE_MS * 3), 400);
    assert.equal(beatGap(-50), 968);
  });
});
