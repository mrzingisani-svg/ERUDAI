import test from 'node:test';
import assert from 'node:assert/strict';
import { planRisk, zarSpread } from '../js/services/market-tools.js';
test('sizes risk and targets',()=>{const p=planRisk(10000,1,100,95,[105,110,115],2); assert.equal(p.quantity,20); assert.equal(p.margin,1000); assert.equal(p.rewards[2].ratio,3);});
test('rejects invalid inputs',()=>{assert.equal(planRisk(100,1,10,10,[12]),null); assert.equal(planRisk(100,1,10,9,[8]),null); assert.equal(zarSpread(0,18,20,1),null);});
test('calculates ZAR spread',()=>{assert.deepEqual(zarSpread(100,18,1980,1),{fair:1800,gross:10,net:9});});
