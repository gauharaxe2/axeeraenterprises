import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignGridRevealDirection,
  assignHeaderRevealDirection,
  assignSplitRevealDirection,
  computeStaggerDelayMs,
  estimateRowColumns,
  resolveEffectiveDirection
} from './scrollReveal';

test('assignHeaderRevealDirection alternates between down and up', () => {
  assert.equal(assignHeaderRevealDirection(0), 'down');
  assert.equal(assignHeaderRevealDirection(1), 'up');
  assert.equal(assignHeaderRevealDirection(2), 'down');
  assert.equal(assignHeaderRevealDirection(3), 'up');
});

test('assignSplitRevealDirection pairs left and right swipe directions', () => {
  assert.equal(assignSplitRevealDirection(0), 'left');
  assert.equal(assignSplitRevealDirection(1), 'right');
  assert.equal(assignSplitRevealDirection(2), 'left');
  assert.equal(assignSplitRevealDirection(3), 'right');
});

test('assignGridRevealDirection covers all four directions across 1, 2, and 3+ column grids', () => {
  // 1-column cycles through up, left, right, down
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => assignGridRevealDirection(i, 1)),
    ['up', 'left', 'right', 'down']
  );

  // 2-column alternates left and right
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => assignGridRevealDirection(i, 2)),
    ['left', 'right', 'left', 'right']
  );

  // 3-column uses left on outer-left, right on outer-right, and alternates up/down in center
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((i) => assignGridRevealDirection(i, 3)),
    ['left', 'up', 'right', 'left', 'down', 'right']
  );

  // 4-column covers left, up, down, right in a single row
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => assignGridRevealDirection(i, 4)),
    ['left', 'up', 'down', 'right']
  );
});

test('resolveEffectiveDirection flips vertical reveal to down when re-entering from top on upward scroll', () => {
  assert.equal(resolveEffectiveDirection('up', 'up', 'top'), 'down');
  assert.equal(resolveEffectiveDirection('down', 'up', 'top'), 'down');
  assert.equal(resolveEffectiveDirection('up', 'down', 'bottom'), 'up');
  assert.equal(resolveEffectiveDirection('down', 'down', 'bottom'), 'down');
  assert.equal(resolveEffectiveDirection('left', 'up', 'top'), 'left');
  assert.equal(resolveEffectiveDirection('right', 'up', 'top'), 'right');
});

test('computeStaggerDelayMs increases linearly and caps cleanly', () => {
  assert.equal(computeStaggerDelayMs(0), 0);
  assert.equal(computeStaggerDelayMs(1), 65);
  assert.equal(computeStaggerDelayMs(3), 195);
  assert.equal(computeStaggerDelayMs(10), 260);
  assert.equal(computeStaggerDelayMs(-2), 0);
});

test('estimateRowColumns detects column count from first-row top offsets', () => {
  assert.equal(estimateRowColumns([]), 1);
  assert.equal(estimateRowColumns([120]), 1);
  assert.equal(estimateRowColumns([120, 120, 122, 420, 420, 420]), 3);
  assert.equal(estimateRowColumns([100, 100, 350, 350]), 2);
  assert.equal(estimateRowColumns([100, 260, 420]), 1);
});
