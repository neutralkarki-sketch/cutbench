import test from 'node:test'
import assert from 'node:assert/strict'
import {compare,csv,ids} from './compare.js'

test('class roster comparison with repeated and unknown IDs',()=>{
  const r = compare('001\tAsha\n002\tBina\n003\tDev\n004\tKiran\n005\tTara','००१\tAsha\n003\n003\n004\tKiran\n009')
  assert.equal(ids(r.missing),'002\n005')
  assert.equal(ids(r.matched),'001\n004')
  assert.equal(ids(r.unknown),'009')
  assert.equal(r.review[0].submissions,'2, 3')
  assert.equal(csv(r).split('\r\n').length,7)
})
test('zeros and case matter by default',()=>{
  assert.equal(ids(compare('A01\nA1','A१\na01').missing),'A01')
  assert.equal(ids(compare('A01','a०१',{ignoreCase:true}).matched),'A01')
})
test('conflicting names require review',()=>{
  assert.equal(compare('1\tSky','1\tSkye').review[0].note,'Different names')
  assert.equal(compare('1\tSky','1\tSKY').matched.length,1)
})
test('duplicate roster is held even without a response',()=>{
  const r=compare('1\r\n\r\n१','2\n2')
  assert.equal(r.review[0].roster,'1, 3')
  assert.equal(r.missing.length,0)
  assert.equal(r.unknown[0].note,'Repeated submission')
})
test('require explicit confirmation for empty submissions',()=>{
  assert.throws(()=>compare('1',' '),/confirm/)
  assert.equal(compare('1','',{emptyOK:true}).missing.length,1)
  assert.throws(()=>compare('','2'),/roster/)
})
test('malformed rows explain the location',()=>{
  for (const bad of ['\tName','2,Name','2\tx\ty','A B','A\u200bB','1'.repeat(121)]) {
    assert.throws(()=>compare('1','2\n'+bad),/Submissions, row 2/)
  }
})
test('escape formula prefixes and quoted names in CSV',()=>{
  const r = compare('=1\t+Test\n3\tDoe, "A"','3')
  assert.equal(ids(r.missing),"'=1")
  assert.ok(csv(r).includes('"\'=1","\'+Test"'))
  assert.ok(csv(r).includes('"Doe, ""A"""'))
})
test('bulk input and cap',()=>{
  const all = Array.from({length:10000},(_,i)=>String(i)).join('\n')
  assert.equal(compare(all,all).matched.length,10000)
  assert.throws(()=>compare(all+'\n10000','2'),/10,000/)
})
