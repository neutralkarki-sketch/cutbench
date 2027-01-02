import {plan, sample, spreadsheet} from './batch.js'

const $ = id => document.getElementById(id)
function el(tag, text) {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  return node
}
let batch, packing, total
const checked = [new Set(),new Set()]
const marks = () => checked[Number(packing)]

function reset() {
  batch = null
  checked.forEach(s=>s.clear())
  $('result').hidden = $('warning').hidden = $('manual').hidden = true
  $('status').textContent = $('error').textContent = $('manual').value = ''
  $('lists').replaceChildren()
  $('repeats').replaceChildren()
}
$('input').oninput = reset
$('clear').onclick = () => {
  if ($('input').value && !confirm('Clear the order lines and both checklists?')) return
  $('input').value = ''
  reset()
  $('input').focus()
}
$('sample').onclick = () => {
  if ($('input').value && !confirm('Replace your current lines and checks with the sample?')) return
  $('input').value = sample
  reset()
  build()
}
function build() {
  if (batch && !$('result').hidden) return focusReport()
  reset()
  try { batch = plan($('input').value) }
  catch (e) {
    $('error').textContent = e.message
    $('input').focus()
    return
  }
  if (batch.repeats.length) {
    for (const {id,entry} of batch.repeats) {
      $('repeats').append(el('li',id+' · '+entry.item+' — rows '+entry.rows.join(', ')+' → '+entry.qty+' units'))
    }
    $('warning').hidden = false
    $('warning').scrollIntoView({block:'nearest'})
    return
  }
  launch()
}
function focusReport() {
  $('summary').focus({preventScroll:true})
  $('result').scrollIntoView({block:'start'})
}
function launch() {
  $('result').hidden = false
  $('warning').hidden = true
  const stats = [[batch.orders.length,'Orders'],[batch.stock.length,'Products'],[batch.units,'Total units']]
  $('summary').replaceChildren(...stats.map(([n,label])=>{
    const box = el('div')
    box.append(el('strong',String(n)),el('span',label))
    return box
  }))
  render(false)
  focusReport()
}
function progress() {
  $('progress').textContent = marks().size+' of '+total+' lines '+(packing?'packed':'picked')
}
function card(title, lines) {
  const box = el('article')
  if (title) box.append(el('h3','Order '+title))
  for (const line of lines) {
    const key = total++
    const label = el('label')
    const tick = el('input')
    tick.type = 'checkbox'
    tick.checked = marks().has(key)
    tick.onchange = () => {
      if (tick.checked) marks().add(key)
      else marks().delete(key)
      progress()
    }
    const name = el('span',line.item)
    if (!packing) name.append(el('small',line.orders+(line.orders===1?' order':' orders')))
    label.append(tick,name,el('b','× '+line.qty))
    box.append(label)
  }
  $('lists').append(box)
}
function render(mode) {
  packing = mode
  total = 0
  $('manual').hidden = true
  $('manual').value = $('status').textContent = ''
  $('pick').setAttribute('aria-pressed',String(!mode))
  $('pack').setAttribute('aria-pressed',String(mode))
  $('title').textContent = mode?'Packing slips':'Stock to collect'
  $('lists').replaceChildren()
  $('lists').className = mode?'slips':''
  if (mode) for (const order of batch.orders) card(order.id, order.lines)
  else card(null,batch.stock)
  progress()
}
$('build').onclick = build
$('accept').onclick = launch
$('pick').onclick = () => render(false)
$('pack').onclick = () => render(true)
$('print').onclick = () => window.print()
$('copy').onclick = async () => {
  const current = batch, mode = packing
  const text = spreadsheet(current,mode)
  try {
    await navigator.clipboard.writeText(text)
    if (current===batch && mode===packing) $('status').textContent = 'Copied. Paste into a spreadsheet.'
  } catch {
    if (current!==batch || mode!==packing) return
    $('manual').hidden = false
    $('manual').value = text
    $('manual').select()
    $('status').textContent = 'Copy the selected table manually.'
  }
}
$('save').onclick = () => {
  const link = el('a')
  link.href = URL.createObjectURL(new Blob(['\uFEFF',spreadsheet(batch,packing,true)],{type:'text/csv;charset=utf-8'}))
  link.download = packing?'packing-slips.csv':'pick-list.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
