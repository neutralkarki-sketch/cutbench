export const sample = [
  'Order ID\tItem\tQty',
  'A-101\tGrid notebook\t2',
  'A-102\tBlue pen\t४',
  'A-103\tGrid notebook\t1',
  'A-101\tBlue pen\t3',
  'A-103\tA4 folder\t2',
  'A-102\tA4 folder\t1'
].join('\n')

// Keep order numbers and variants exact. Only quantities use digit conversion.
export function plan(raw) {
  if (raw.length > 500000) throw Error('Limit the input to 500,000 characters.')
  const orders = new Map(), stock = new Map(), repeats = []
  let count = 0, units = 0, first = true
  for (const [index, line] of raw.split(/\r\n?|\n/).entries()) {
    if (!line.trim()) continue
    const fail = message => { throw Error('Row ' + (index + 1) + ' — ' + message) }
    const fields = line.split(line.includes('\t') ? '\t' : '|').map(v=>v.trim())
    if (fields.length !== 3) fail('use three spreadsheet cells or Order ID | Item | Qty.')
    const [id, item, amount] = fields
    const header = first && /^(order|order id)$/i.test(id) && /^(item|sku)$/i.test(item) && /^(qty|quantity)$/i.test(amount)
    first = false
    if (header) continue
    if (!id || !item) fail('fill in both order ID and item.')
    if (id.length > 60 || item.length > 120) fail('use up to 60 characters for IDs and 120 for items.')
    if (/[\p{Cc}\u202A-\u202E\u2066-\u2069\u200B\uFEFF]/u.test(id + item)) fail('remove hidden control characters.')
    const digits = amount.replace(/[०-९]/g, c => c.charCodeAt(0) - 2406)
    if (!/^\d+$/.test(digits) || +digits < 1 || +digits > 999999) fail('enter a whole quantity from 1 to 999999, without commas.')
    if (++count > 3000) fail('split the batch into at most 3,000 lines.')
    const qty = Number(digits)
    if (!orders.has(id)) orders.set(id, new Map())
    const basket = orders.get(id)
    if (!basket.has(item)) basket.set(item, {item,qty:0,rows:[]})
    const entry = basket.get(item)
    entry.qty += qty
    entry.rows.push(index + 1)
    if (entry.rows.length === 2) repeats.push({id,entry})
    if (!stock.has(item)) stock.set(item,{item,qty:0,orders:0})
    const pick = stock.get(item)
    pick.qty += qty
    if (entry.rows.length === 1) pick.orders++
    units += qty
  }
  if (!count) throw Error('Add at least one order line or try the sample.')
  return {
    orders:Array.from(orders,([id,entries])=>({id,lines:[...entries.values()]})),
    stock:[...stock.values()].sort((a,b)=>a.item.localeCompare(b.item,'en',{numeric:true})),
    repeats,units
  }
}

export function rows(batch, packing) {
  return packing
    ? [['Order ID','Item','Qty'], ...batch.orders.flatMap(o=>o.lines.map(l=>[o.id,l.item,l.qty]))]
    : [['Item','Qty','Orders'], ...batch.stock.map(s=>[s.item,s.qty,s.orders])]
}

export function spreadsheet(batch, packing, csv=false) {
  function cell(value) {
    let s = String(value)
    if (/^[=+@\-＝＋＠－]/u.test(s.normalize('NFKC').trim())) s = "'" + s
    return csv ? '"' + s.replaceAll('"','""') + '"' : s
  }
  return rows(batch,packing).map(row=>row.map(cell).join(csv?',':'\t')).join('\r\n')
}
