// Amounts are integer paisa. Multiply a three-decimal quantity by a unit rate,
// then round each line to the nearest paisa with halves rounded up.
function scaled(input, places, label) {
  const s=String(input).trim().replace(/[०-९]/g,d=>'०१२३४५६७८९'.indexOf(d));
  if (!/^\d{1,10}(?:\.\d+)?$/.test(s) || (s.split('.')[1]||'').length>places)
    throw new RangeError(label+' needs a non-negative number without commas, up to '+places+' decimal places.');
  const [whole,decimal='']=s.split('.');
  return BigInt(whole+decimal.padEnd(places,'0'));
}

export function amount(paisa) {
  return (paisa/100n).toLocaleString('en-IN')+'.'+String(paisa%100n).padStart(2,'0');
}

export function calculate(rows, discount='0') {
  if (!rows.length || rows.length>50) throw new RangeError('Use 1 to 50 rows.');
  const lines=rows.map((r,i)=>{
    const label='Row '+(i+1);
    const description=r.description.trim();
    if (!description || description.length>120 || /[\r\n\t]/.test(description))
      throw new RangeError(label+' needs a short description (up to 120 characters).');
    const qty=scaled(r.qty,3,label+' quantity');
    if (!qty) throw new RangeError(label+' quantity must be above zero.');
    const rate=scaled(r.rate,2,label+' rate');
    return {description,qty:r.qty.trim(),rate,total:(qty*rate+500n)/1000n};
  });
  const subtotal=lines.reduce((a,b)=>a+b.total,0n);
  const reduction=scaled(String(discount).trim()||'0',2,'Discount');
  if(reduction>subtotal) throw new RangeError('Discount exceeds the subtotal.');
  return {lines,subtotal,discount:reduction,total:subtotal-reduction};
}

export function parseList(input) {
  const data=input.split(/\r?\n/).filter(s=>s.trim());
  if (/^(description|item)\t(qty|quantity)\t(rate|price)$/i.test(data[0])) data.shift();
  const rows=data.map((line,i)=>{
    const values=line.split('\t').map(s=>s.trim());
    if (values.length!==3) throw new RangeError('Row '+(i+1)+' needs three tab-separated cells. Copy the three columns together.');
    const [description,qty,rate]=values;
    return {description,qty,rate};
  });
  calculate(rows);
  return rows;
}
