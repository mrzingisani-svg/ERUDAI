import test from 'node:test';
import assert from 'node:assert/strict';
import { computeEMA, computeSMA, computeBB } from '../js/services/market-overlays.js';
test('EMA and SMA preserve constant prices', () => { assert.deepEqual(computeEMA([5,5,5], 20), [5,5,5]); assert.deepEqual(computeSMA([5,5,5], 2), [5,5,5]); });
test('Bollinger bands surround the moving average', () => { const b = computeBB([1,2,3], 3, 2); assert.equal(b.mid[2], 2); assert.ok(b.up[2] > 2 && b.lo[2] < 2); });
