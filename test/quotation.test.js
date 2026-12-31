import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,quoteLine} from '../src/planner.js';
import {calculate,parseList} from '../quotesheet/src/math.js';

test('send one material row to QuoteSheet with all full bars priced',()=>{
  const p=plan(6000,3,[{length:2200,qty:4},{length:1450,qty:4},{length:800,qty:3}]);
  const rows=parseList(quoteLine(p,'25 mm\ttube','१२००.५०'));
  assert.equal(rows.length,1);
  assert.equal(rows[0].description,'25 mm tube · 6000 mm');
  assert.equal(calculate(rows).total,360150n);
  assert.throws(()=>quoteLine(p,'tube',''));
});
