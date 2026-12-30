import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,toCsv} from '../src/planner.js';

const rows = lengths => lengths.map(length => ({length,qty:1}));
function check(p, lengths) {
  const sort = a => a.sort((x,y) => x-y);
  assert.deepEqual(sort(p.bars.flatMap(b => b.pieces.map(x=>x.length))),sort([...lengths]));
  for (const bar of p.bars) {
    const used = bar.pieces.reduce((a,x) => a+Math.round(10*x.length),0);
    assert.equal(used + Math.round(10*bar.loss) + Math.round(10*bar.offcut), Math.round(p.stock*10));
    assert.ok(bar.offcut >= 0);
    assert.equal(Math.round(bar.loss*10),bar.cuts*Math.round(p.kerf*10));
  }
  assert.equal(Math.round(p.total*10),Math.round(10*(p.used+p.loss+p.offcut)));
}

test('example job balances exactly', () => {
  const p = plan(6000,3,[{length:2200,qty:4},{length:1450,qty:4},{length:800,qty:3}]);
  assert.deepEqual([p.bars.length,p.used,p.loss,p.offcut,p.count,p.proven],[3,17000,33,967,11,true]);
});
test('a full bar needs no cuts', () => {
  const p = plan(100,3,rows([100]));
  assert.deepEqual([p.cuts,p.offcut,p.loss],[0,0,0]);
});
test('last piece ends at the factory edge', () => {
  const p=plan(100,3,rows([50,47]));
  assert.deepEqual([p.cuts,p.offcut,p.loss],[1,0,3]);
});
test('blade width can require a second bar', () => {
  assert.equal(plan(100,3,rows([50,50])).bars.length,2);
  assert.equal(plan(100,0,rows([50,50])).bars.length,1);
});
test('full final cut can leave zero offcut', () => {
  const p=plan(100,3,rows([97]));
  assert.equal(p.cuts,1);
  assert.equal(p.offcut,0);
});
test('rejects a partial terminal kerf', () => {
  assert.throws(()=>plan(100,3,rows([99])), /blade width/);
  assert.equal(plan(100,3,rows([50,46])).bars.length,2);
});
test('tenth-millimetre arithmetic preserves an exact fit', () => {
  const p=plan('10.3','0.1',rows([5.1,5.1]));
  check(p,[5.1,5.1]);
  assert.equal(p.cuts,1);
});
test('search improves greedy packing', () => {
  const p=plan(10,0,rows([6,5,3,2,2,2]));
  assert.equal(p.bars.length,2);
  assert.ok(p.proven);
});
test('separate rows with equal dimensions keep part identifiers', () => {
  assert.deepEqual(plan(100,2,rows([30,30])).bars[0].pieces.map(x=>x.part),[1,2]);
});
test('rejects invalid dimensions and quantities', () => {
  for(const x of [0,-1,'','1e3','1.23',null,Infinity,1000001,101]) {
    assert.throws(()=>plan(100,1,rows([x])),RangeError);
  }
  for(const qty of [0,-1,1.1,'',501,'1e1',true]) {
    assert.throws(()=>plan(100,1,[{length:25,qty}]),RangeError);
  }
  assert.throws(()=>plan(100,1,[]));
  assert.throws(()=>plan(0,1,rows([1])));
  assert.throws(()=>plan(100,100,rows([1])));
});
test('500 items stay balanced, large uncertain plans are labeled', () => {
  const p=plan(100,1,[{length:33,qty:500}]);
  check(p,Array(500).fill(33));
  assert.equal(p.proven,false);
});
test('CSV tracks the remaining length after each piece', () => {
  const csv=toCsv(plan(100,3,rows([47,50])));
  assert.ok(csv.endsWith('1,100,1,2,50,3,47\r\n1,100,2,1,47,0,0\r\n'));
});

// Independent reference: enumerate subsets, using physical cut counts.
function minimum(stock,kerf,parts) {
  const n=1<<parts.length;
  const cost=Array(n).fill(Infinity);
  cost[0]=0;
  for(let mask=1;mask<n;mask++) {
    for(let group=mask;group;group=(group-1)&mask) {
      if(!(group & (mask & -mask))) continue;
      let sum=0,count=0;
      for(let j=0;j<parts.length;j++) if(group & (1<<j)) { sum+=parts[j]; count++; }
      if(sum+kerf*(count-1)===stock || sum+kerf*count<=stock) {
        cost[mask]=Math.min(cost[mask],cost[mask^group]+1);
      }
    }
  }
  return cost[n-1];
}
test('compare 300 deterministic small jobs with exhaustive partitions', () => {
  let seed=31;
  const next = n => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n;};
  for(let i=0;i<300;i++) {
    const k=next(6);
    const lengths=Array.from({length:1+next(8)},()=>1+next(40-k));
    const p=plan(40,k,rows(lengths));
    check(p,lengths);
    assert.ok(p.proven);
    assert.equal(p.bars.length,minimum(40,k,lengths));
  }
});

import {parseTable,costInPaisa} from '../src/planner.js';
test('pastes spreadsheet rows and Nepali digits',()=>{
  assert.deepEqual(parseTable('Length (mm)\tQty\r\n२२००\t४\n1450.5 × 2\n800,3'),
    [{length:'2200',qty:'4'},{length:'1450.5',qty:'2'},{length:'800',qty:'3'}]);
});
test('bad paste is rejected as a whole',()=>{
  for(const text of ['', '1,200,4','800,3\n560','800 0','A 12 3','2.55 1','800,3,4']) {
    assert.throws(()=>parseTable(text),RangeError);
  }
});
test('price per bar is optional and uses integer paisa',()=>{
  assert.equal(costInPaisa('',2),null);
  assert.equal(costInPaisa('१२.३४',3),3702);
  assert.equal(costInPaisa('0.10',3),30);
  assert.throws(()=>costInPaisa('-5',3));
});

import {yieldLabel} from '../src/planner.js';
test('yield distinguishes a full bar from tiny losses',()=>{
  assert.equal(yieldLabel(plan(6000,3,rows([2997,3000]))),'99.95%');
  assert.equal(yieldLabel(plan(6000,0,rows([3000,3000]))),'100%');
  assert.equal(yieldLabel(plan(6000,0.1,rows([5999.9]))),'>99.99%');
  assert.equal(yieldLabel(plan(6000,3,rows([0.1]))),'<0.01%');
});
