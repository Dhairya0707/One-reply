import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canApplyEnhancement, EDIT_ACTIONS, ENHANCEMENT_ACTIONS, TONE_ACTIONS, resolveSteerMode } from '../core/composer-enhance.js';

test('enhancement applies only to the connected unchanged originating draft', () => {
  const composer = { isConnected: true, innerText: 'My draft' };
  assert.equal(canApplyEnhancement(composer, 'My draft', 2, 2), true);
  assert.equal(canApplyEnhancement(composer, 'My draft', 2, 3), false);
  assert.equal(canApplyEnhancement({ ...composer, innerText: 'Changed' }, 'My draft', 2, 2), false);
  assert.equal(canApplyEnhancement({ ...composer, isConnected: false }, 'My draft', 2, 2), false);
});
test('typed instruction enhances an existing draft, otherwise generates from post context', () => {
  assert.equal(resolveSteerMode('My draft', 'A post'), 'enhance');
  assert.equal(resolveSteerMode('My draft', null), 'enhance');
  assert.equal(resolveSteerMode('', 'A post'), 'generate');
  assert.equal(resolveSteerMode('   ', 'A post'), 'generate');
  assert.equal(resolveSteerMode('', null), 'none');
  assert.equal(resolveSteerMode(null, null), 'none');
});
test('offers eight distinct editing actions in edit and tone groups', () => {
  assert.deepEqual(EDIT_ACTIONS.map(([id]) => id), ['grammar', 'shorter', 'longer', 'rephrase']);
  assert.deepEqual(TONE_ACTIONS.map(([id]) => id), ['casual', 'witty', 'professional', 'bolder']);
  assert.equal(ENHANCEMENT_ACTIONS.length, 8);
  assert.equal(new Set(ENHANCEMENT_ACTIONS.map(([id]) => id)).size, 8);
});
