import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,amount,parseList} from '../src/math.js';
const row=(qty='3',rate='1200')=>({qty,rate,description:'Tube'});
test('workshop example',()=>{
  const r=calculate([row(),row('2.5','600')],'100');
  assert.equal(r.subtotal,510000n);
  assert.equal(r.total,500000n);
});
test('Nepali digits and mixed script',()=>assert.equal(calculate([row('३','१२0०.५०')],'१').total,360050n));
test('half paisa rounds up per line',()=>assert.equal(calculate([row('0.5','0.01'),row('0.5','0.01')]).total,2n));
test('round below half down',()=>assert.equal(calculate([row('0.499','0.01')]).total,0n));
test('large totals stay exact',()=>assert.equal(calculate([row('9999999999','9999999999')]).total,9999999998000000000100n));
test('lakh grouping and paisa',()=>assert.equal(amount(123456701n),'12,34,567.01'));
test('a blank discount means zero',()=>assert.equal(calculate([row()],'').total,360000n));
test('prevent over-discount and negative amounts',()=>{
  for(const d of ['3600.01','-1','1.000'])assert.throws(()=>calculate([row()],d),RangeError);
});
test('invalid inputs cannot produce a quote',()=>{
  for(const r of [row('0'),row('-1'),row('1.0001'),row('1','1.234'),row('1','1,000'),row('1e6'),row('1',''),{...row(),description:' '}])assert.throws(()=>calculate([r]),RangeError);
  assert.throws(()=>calculate(Array(51).fill(row())),RangeError);
});
test('paste a spreadsheet with headers and Nepali quantity',()=>{
  const r=parseList('Item\tQty\tRate\r\nTube\t३\t1200\nLabor\t1\t800');
  assert.equal(calculate(r).total,440000n);
});
test('pasted data is validated as a unit',()=>{
  for(const s of ['','Pipe\t2\t500\nBad\t1','Pipe\t2\t','Pipe\t2\t5\t6'])assert.throws(()=>parseList(s),RangeError);
});
