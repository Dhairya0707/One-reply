import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canApplyEnhancement, ENHANCEMENT_ACTIONS } from '../core/composer-enhance.js';

test('enhancement applies only to the connected unchanged originating draft', () => {
  const composer = { isConnected: true, innerText: 'My draft' };
  assert.equal(canApplyEnhancement(composer, 'My draft', 2, 2), true);
  assert.equal(canApplyEnhancement(composer, 'My draft', 2, 3), false);
  assert.equal(canApplyEnhancement({ ...composer, innerText: 'Changed' }, 'My draft', 2, 2), false);
  assert.equal(canApplyEnhancement({ ...composer, isConnected: false }, 'My draft', 2, 2), false);
});
test('offers eight distinct editing actions', () => {
  assert.equal(ENHANCEMENT_ACTIONS.length, 8);
  assert.equal(new Set(ENHANCEMENT_ACTIONS.map(([id]) => id)).size, 8);
});
