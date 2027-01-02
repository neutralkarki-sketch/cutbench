// Exercise the event handlers without requiring browser packages on CI.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

class Element {
  children = []
  value = ''
  append(...items) {this.children.push(...items)}
  replaceChildren(...items) {this.children=items}
  setAttribute(key,value) {this[key]=value}
  focus() {}
  scrollIntoView() {}
  select() {}
}

test('sample, independent checklist progress, copy, input reset and duplicate confirmation',async t=>{
  const html=readFileSync(new URL('index.html',import.meta.url),'utf8')
  const elements=new Map([...html.matchAll(/id="(.*?)"/g)].map(m=>[m[1],new Element()]))
  const get=id=>elements.get(id)
  globalThis.document={createElement:()=>new Element(),getElementById:get}
  t.after(()=>{delete globalThis.document})
  await import('./app.js')
  get('sample').onclick()
  const cards = ()=>get('lists').children
  assert.equal(cards()[0].children.length,3)
  const tick=cards()[0].children[0].children[0]
  tick.checked=true
  tick.onchange()
  assert.equal(get('progress').textContent,'1 of 3 lines picked')
  get('pack').onclick()
  assert.equal(cards().length,3)
  assert.equal(get('progress').textContent,'0 of 6 lines packed')
  await get('copy').onclick()
  assert.ok(get('manual').value.includes('A-101\tBlue pen\t3'))
  get('pick').onclick()
  assert.equal(cards()[0].children[0].children[0].checked,true)
  get('input').value='123|Pen|2\n123|Pen|३'
  get('input').oninput()
  assert.equal(get('result').hidden,true)
  get('build').onclick()
  assert.equal(get('warning').hidden,false)
  assert.equal(get('result').hidden,true)
  get('accept').onclick()
  assert.equal(get('warning').hidden,true)
  assert.equal(get('progress').textContent,'0 of 1 lines picked')
  assert.equal(cards()[0].children[0].children[2].textContent,'× 5')
  get('input').value='B|item|-1'
  get('input').oninput()
  get('build').onclick()
  assert.match(get('error').textContent,/Row 1/)
  assert.equal(cards().length,0)
})
