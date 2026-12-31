// Public inputs use millimetres. Work in integer tenths to keep fits exact.
function ticks(value, label, allowZero = false) {
  if (!['string', 'number'].includes(typeof value) ||
      !/^\d{1,7}(?:\.\d)?$/.test(String(value).trim())) {
    throw new RangeError(label + ' must be in mm with at most one decimal place.');
  }
  const n = Math.round(Number(value) * 10);
  if ((!allowZero && n === 0) || n > 10000000) {
    throw new RangeError(label + ' must be between ' + (allowZero ? '0' : '0.1') + ' and 1,000,000 mm.');
  }
  return n;
}

// Each piece is charged one kerf. The virtual extra kerf in the capacity
// refunds the final cut if the last piece ends at the factory edge.
// Residual values strictly between zero and one kerf cannot pay for a cut.
function fits(space, size, k) {
  const after = space - size;
  return after === 0 || after >= k;
}

function greedy(items, cap, k, bestFit) {
  const bins = [];
  for (const item of items) {
    let target;
    for (const bin of bins) {
      if (fits(bin.space, item.size, k) && (!target || bin.space < target.space)) {
        target = bin;
        if (!bestFit) break;
      }
    }
    if (!target) {
      target = {space:cap, items:[]};
      bins.push(target);
    }
    target.items.push(item);
    target.space -= item.size;
  }
  return bins;
}

function pack(items, cap, k) {
  const lower = Math.max(Math.ceil(items.reduce((n, x) => n + x.size, 0) / cap),
    items.filter(x => x.size * 2 > cap).length);
  let best = greedy(items, cap, k, true);
  const first = greedy(items, cap, k, false);
  if (first.length < best.length) best = first;
  if (best.length === lower) return {bins:best, proven:true};
  if (items.length > 32) return {bins:best, proven:false};

  // Search for a strictly smaller solution. Equivalent free spaces are symmetric.
  const bins = [];
  let remaining = 50000;
  function visit(i) {
    if (best.length === lower || bins.length >= best.length || remaining <= 0) return;
    remaining--;
    if (i === items.length) {
      best = bins.map(bin => ({space:bin.space, items:bin.items.slice()}));
      return;
    }
    const item = items[i];
    const tried = new Set();
    for (const bin of bins) {
      if (tried.has(bin.space) || !fits(bin.space, item.size, k)) continue;
      tried.add(bin.space);
      bin.items.push(item);
      bin.space -= item.size;
      visit(i + 1);
      bin.space += item.size;
      bin.items.pop();
    }
    if (bins.length + 1 < best.length) {
      bins.push({space:cap - item.size, items:[item]});
      visit(i + 1);
      bins.pop();
    }
  }
  visit(0);
  return {bins:best, proven:best.length === lower || remaining > 0};
}

export function plan(stock, kerf, rows) {
  const s = ticks(stock, 'Stock length');
  const k = ticks(kerf, 'Blade width', true);
  if (k >= s) throw new RangeError('Blade width must be smaller than stock length.');
  if (!Array.isArray(rows) || !rows.length) throw new RangeError('Add a part to start.');
  const items = [];
  rows.forEach(({length, qty}, i) => {
    const label = 'Row ' + (i + 1);
    const size = ticks(length, label);
    if (!['string','number'].includes(typeof qty) || !/^\d+$/.test(String(qty).trim()) || +qty < 1) {
      throw new RangeError(label + ' needs a positive whole quantity.');
    }
    if (items.length + Number(qty) > 500) throw new RangeError('Use 500 pieces or fewer per plan.');
    if (size > s) throw new RangeError(label + ' is longer than the stock.');
    if (!fits(s + k, size + k, k)) throw new RangeError(label + ' leaves less than one full blade width.');
    const item = {part:i+1, length:size/10, size:size+k};
    for (let j=0; j<Number(qty); j++) items.push(item);
  });
  items.sort((a,b) => b.size - a.size || a.part - b.part);
  const {bins, proven} = pack(items, s+k, k);
  const bars = bins.map(bin => {
    const cuts = bin.items.length - (bin.space === 0 ? 1 : 0);
    return {
      pieces:bin.items.map(({part,length}) => ({part,length})),
      cuts, loss:cuts*k/10, offcut:Math.max(0,bin.space-k)/10
    };
  });
  const used = items.reduce((n,p) => n + p.size - k, 0);
  const cuts = bars.reduce((n,b) => n + b.cuts, 0);
  const total = s*bars.length;
  return {stock:s/10, kerf:k/10, bars, proven, cuts, count:items.length,
    total:total/10, used:used/10, loss:cuts*k/10,
    offcut:(total-used-cuts*k)/10, yieldPercent:100*used/total};
}

// Only numeric values from the computed plan enter the CSV.
export function toCsv(result) {
  const lines = ['bar,stock_mm,piece,part,length_mm,cut_after_mm,remaining_mm'];
  result.bars.forEach((bar,b) => {
    let left = Math.round(result.stock*10);
    bar.pieces.forEach((p,i) => {
      const loss = i < bar.cuts ? result.kerf : 0;
      left -= Math.round(p.length*10) + Math.round(loss*10);
      lines.push([b+1,result.stock,i+1,p.part,p.length,loss,left/10].join(','));
    });
  });
  return lines.join('\r\n') + '\r\n';
}

export function ascii(value) {
  return String(value).replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d));
}

// Two columns only. Reject ambiguous text rather than silently dropping a row.
export function parseTable(text) {
  const lines=ascii(text).trim().split(/\r?\n/).filter(line=>line.trim());
  if (/^length(?:\s*\(mm\)|\s+mm)?[\s,;]+(?:quantity|qty)$/i.test(lines[0]?.trim())) lines.shift();
  if (!lines.length || lines.length > 50) throw new RangeError('Paste between 1 and 50 part rows.');
  return lines.map((line,i)=>{
    const m=line.trim().match(/^(\d+(?:\.\d)?)\s*(?:[xX×,;]|\s)\s*(\d+)$/);
    if (!m || +m[1]<=0 || +m[2]<=0) throw new RangeError('Check row ' + (i+1) + '. Use length and quantity, e.g. 2200 × 4.');
    return {length:m[1],qty:m[2]};
  });
}

export function costInPaisa(price, count) {
  if (!String(price).trim()) return null;
  const rate=ascii(price).trim();
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(rate)) throw new RangeError('Use a price per bar in NPR without commas.');
  return Math.round(Number(rate)*100)*count;
}

// Avoid suggesting that material loss is zero when it is merely small.
export function yieldLabel(p) {
  if (p.used===p.total) return '100%';
  if (p.yieldPercent>=99.995) return '>99.99%';
  if (p.yieldPercent<0.005) return '<0.01%';
  return p.yieldPercent.toFixed(p.yieldPercent>=99.9 || p.yieldPercent<0.1 ? 2 : 1)+'%';
}

// A single TSV row for QuoteSheet, without job data in any shared URL.
export function quoteLine(p,profile,price) {
  const name=profile.replace(/[\t\r\n]/g,' ').trim() || 'Stock bar';
  const rate=costInPaisa(price,1);
  if (rate===null) throw new RangeError('Enter a price per bar first.');
  return [name+' · '+p.stock+' mm',p.bars.length,(rate/100).toFixed(2)].join('\t');
}
