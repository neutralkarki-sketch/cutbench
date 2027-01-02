import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,rows,spreadsheet,sample} from './batch.js'

test('six mixed rows become three picks and three correct slips',()=>{
  const batch = plan(sample)
  assert.equal(batch.units,13)
  assert.deepEqual(rows(batch,false).slice(1),[['A4 folder',3,2],['Blue pen',7,2],['Grid notebook',3,2]])
  assert.deepEqual(rows(batch,true).slice(1),[
    ['A-101','Grid notebook',2],['A-101','Blue pen',3],
    ['A-102','Blue pen',4],['A-102','A4 folder',1],
    ['A-103','Grid notebook',1],['A-103','A4 folder',2]
  ])
  assert.equal(batch.repeats.length,0)
})
test('same order and item get one warning with every source row',()=>{
  const b=plan('Order|SKU|Quantity\r\n01|X|१\n\n01|X|2\n01|X|3\n02|X|1')
  assert.deepEqual(b.repeats,[{id:'01',entry:{item:'X',qty:6,rows:[2,4,5]}}])
  assert.deepEqual(b.stock,[{item:'X',qty:7,orders:2}])
})
test('leading zeros, case and size variants never silently merge',()=>{
  const b=plan('01|S|1\n1|s|2\n१|S large|3')
  assert.equal(b.orders.length,3)
  assert.equal(b.stock.length,3)
})
test('invalid fields stop the whole batch with source line',()=>{
  for (const row of ['1|x|0','1|x|2.4','1|x|४,०००','1|x|-2','1|x|1e5','1|x|1000000','|x|3','2||3','2|x|3|4','A\u200B|x|1','one column']) {
    assert.throws(()=>plan('A|Item|1\n\n'+row),/Row 3/)
  }
  assert.throws(()=>plan('order id|item|qty'),/at least/)
})
test('copy and CSV keep groups, escape quotes and prefix formula triggers',()=>{
  const b=plan('=4|+Tag, "B"|२\n02|＠tag|1')
  assert.equal(spreadsheet(b,true,true),'"Order ID","Item","Qty"\r\n"\'=4","\'+Tag, ""B""","2"\r\n"02","\'＠tag","1"')
  assert.ok(spreadsheet(b,false).includes("'+Tag, \"B\"\t2\t1"))
})
test('maximum batch size preserves counts and enforces caps',()=>{
  const text=Array.from({length:3000},(_,i)=>i+'|Pen|999999').join('\n')
  assert.equal(plan(text).units,2999997000)
  assert.throws(()=>plan(text+'\nA|X|1'),/3,000/)
  assert.throws(()=>plan('a'.repeat(500001)),/500,000/)
})
test('a large mixed batch balances both ways',()=>{
  const b=plan(Array.from({length:1000},(_,i)=>(i%21)+'|Item '+(i%13)+'|'+(1+i%8)).join('\n'))
  const packed=rows(b,true).slice(1)
  for (const pick of b.stock) {
    const lines=packed.filter(line=>line[1]===pick.item)
    assert.equal(lines.length,pick.orders)
    assert.equal(lines.reduce((n,line)=>n+line[2],0),pick.qty)
  }
})
