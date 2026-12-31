const el = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US',{maximumFractionDigits:1});
const palette = ['#9dc4ff','#80dcc9','#ffd18e','#d2c2ff','#ffa99f','#cae799'];
const color = part => palette[(part-1)%palette.length];
const pieceId = n => n<=26 ? String.fromCharCode(64+n) : 'A'+String.fromCharCode(38+n);
let current;
let revision = 0;

function element(tag,cls,text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function readRows() {
  return Array.from(el('rows').children, row => ({
    length:ascii(row.children[1].value.trim()),qty:ascii(row.children[2].value.trim())
  }));
}

function showRows(rows) {
  const container = el('rows');
  container.replaceChildren();
  rows.forEach((data,i) => {
    const row = element('div','item');
    const tag = element('span','tag',pieceId(i+1));
    tag.style.backgroundColor=color(i+1);
    row.append(tag);
    for (const key of ['length','qty']) {
      const input=element('input');
      input.inputMode=key==='length'?'decimal':'numeric';
      input.value=data[key];
      input.setAttribute('aria-label','Part '+pieceId(i+1)+(key==='length'?' length in mm':' quantity'));
      row.append(input);
    }
    const remove=element('button','','×');
    remove.setAttribute('aria-label','Remove part '+pieceId(i+1));
    remove.onclick=()=>{
      const data=readRows();
      data.splice(i,1);
      showRows(data);
    };
    row.append(remove);
    container.append(row);
  });
  el('add').disabled=rows.length>=50;
  updatePlan();
}

function layout(result,rows) {
  el('legend').replaceChildren();
  function key(text,bg) {
    const span=element('span');
    const chip=element('i',bg?'':'waste');
    if (bg) chip.style.background=bg;
    span.append(chip,text);
    el('legend').append(span);
  }
  rows.forEach(({length,qty},i)=>key(pieceId(i+1)+' · '+fmt(+length)+' × '+Number(qty),color(i+1)));
  key('Offcut');
  el('ruler').replaceChildren(...[0,0.25,0.5,0.75,1].map(n=>
    element('span','',fmt(result.stock*n)+(n===1?' mm':''))));
  const groups=new Map();
  result.bars.forEach((bar,i)=>{
    const id=bar.pieces.map(p=>p.part).join(',');
    if (!groups.has(id)) groups.set(id,{bar,ids:[]});
    groups.get(id).ids.push(i+1);
  });
  el('layout').replaceChildren();
  for (const {bar,ids} of groups.values()) {
    const box=element('section','bar');
    const heading=element('div','flex');
    const label=ids.length===1 ? 'Bar '+ids[0] :
      'Bars '+(ids.at(-1)-ids[0]===ids.length-1?ids[0]+'–'+ids.at(-1):ids.join(', '));
    heading.append(element('h3','',label),
      element('small','',fmt(bar.offcut)+' mm left'+(ids.length>1?' per bar':'')));
    const track=element('div','track');
    track.setAttribute('aria-hidden','true');
    const sequence=[];
    function segment(mm,cls,text,bg) {
      const seg=element('span',cls,text);
      seg.style.width=(mm/result.stock*100)+'%';
      if (bg) seg.style.backgroundColor=bg;
      track.append(seg);
    }
    bar.pieces.forEach((p,i)=>{
      const fraction=p.length/result.stock;
      const id=pieceId(p.part);
      segment(p.length,'seg',fraction>=.2 && p.length<10000?fmt(p.length):fraction>=.06?id:'',color(p.part));
      if(i<bar.cuts && result.kerf) segment(result.kerf,'loss');
      if (sequence.at(-1)?.id===id) sequence.at(-1).n++;
      else sequence.push({id,length:p.length,n:1});
    });
    if (bar.offcut) segment(bar.offcut,'waste');
    const steps=sequence.map(p=>p.id+' '+fmt(p.length)+' mm'+(p.n>1?' × '+p.n:'')).join('  +  ');
    box.append(heading,track,element('p','',(ids.length>1?'Per bar · ':'')+steps),
      element('small','',bar.cuts+(bar.cuts===1?' cut':' cuts')+' · '+fmt(bar.loss)+' mm kerf loss'));
    el('layout').append(box);
  }
}

function updatePlan() {
  current=null;
  revision++;
  el('copyStatus').textContent='';
  el('manualRow').hidden=true;
  el('manualRow').value='';
  const rows=readRows();
  try {
    const p=plan(ascii(el('stock').value),ascii(el('kerf').value),rows);
    const cost=costInPaisa(el('price').value,p.bars.length);
    const profile=el('profile').value.trim();
    el('toQuote').disabled=cost===null;
    el('handoff').textContent=cost===null?'Enter a price per bar to copy a material line.':'Paste this material line into QuoteSheet, then add labor and other costs.';
    el('bars').textContent=p.bars.length;
    el('yield').textContent=yieldLabel(p);
    el('cost').textContent=cost===null?'—':(cost/100).toLocaleString('en-US',{maximumFractionDigits:2});
    el('offcut').textContent=fmt(p.offcut);
    el('proof').textContent=p.proven?'Minimum bars':'Estimated plan';
    el('proof').className=p.proven?'badge':'badge estimate';
    el('summary').textContent=fmt(p.stock)+' mm stock · '+p.count+' pcs · '+p.cuts+' cuts · '+fmt(p.loss)+' mm total kerf loss';
    el('printTitle').textContent=(profile||'Cutting sheet')+' · '+fmt(p.kerf)+' mm kerf';
    el('receipt').textContent='Please quote '+p.bars.length+' full-length '+(p.bars.length===1?'bar':'bars')+
      (profile?' of '+profile:'')+', '+fmt(p.stock)+' mm each ('+Number((p.total/1000).toFixed(4))+
      ' m total). Please confirm availability, price per bar and delivery time.';
    layout(p,rows);
    current=p;
    el('error').hidden=true;
  } catch(e) {
    if (!(e instanceof RangeError)) throw e;
    el('error').textContent=e.message;
    el('error').hidden=false;
  }
  el('results').hidden=!current;
  el('print').disabled=el('csv').disabled=!current;
}

function pasteMode(on) {
  el('pastebox').hidden=!on;
  el('paste').setAttribute('aria-expanded',String(on));
  el('pasteError').textContent='';
  if (on) el('pasted').focus();
}
el('paste').onclick=()=>pasteMode(el('pastebox').hidden);
el('cancel').onclick=()=>pasteMode(false);
el('apply').onclick=()=>{
  try {
    const data=parseTable(el('pasted').value);
    plan(ascii(el('stock').value),ascii(el('kerf').value),data);
    showRows(data);
    pasteMode(false);
    el('pasted').value='';
  } catch(e) {el('pasteError').textContent=e.message;}
};
el('rows').oninput=updatePlan;
for (const id of ['profile','stock','kerf','price']) el(id).oninput=updatePlan;
el('add').onclick=()=>{
  showRows([...readRows(),{length:'',qty:'1'}]);
  el('rows').lastElementChild.children[1].focus();
};
el('csv').onclick=()=>{
  if (!current) return;
  const blob=new Blob([toCsv(current)],{type:'text/csv;charset=utf-8'});
  const a=element('a');
  a.href=URL.createObjectURL(blob);
  a.download='cutbench-plan.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
el('print').onclick=()=>{if(current) window.print();};
el('copy').onclick=async()=>{
  const version=revision;
  try {
    await navigator.clipboard.writeText(el('receipt').textContent);
    if (revision===version) el('copyStatus').textContent='Copied. Paste it into your message to the supplier.';
  } catch {
    if(revision!==version) return;
    const range=document.createRange();
    range.selectNodeContents(el('receipt'));
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    el('copyStatus').textContent='Text selected. Use Copy on your device.';
  }
};
function example() {
  el('stock').value='6000';
  el('kerf').value='3';
  el('profile').value='';
  el('price').value='';
  pasteMode(false);
  showRows([{length:2200,qty:4},{length:1450,qty:4},{length:800,qty:3}]);
}
el('sample').onclick=()=>{if (confirm('Replace this job with the example?')) example();};
example();

el('toQuote').onclick=async()=>{
  if(!current || !el('price').value.trim()) return;
  const version=revision;
  const line=quoteLine(current,el('profile').value,el('price').value);
  try {
    await navigator.clipboard.writeText(line);
    if(version===revision) el('copyStatus').textContent='Material line copied. Open QuoteSheet and paste it into the items list.';
  } catch {
    if(version!==revision) return;
    el('manualRow').hidden=false;
    el('manualRow').value=line;
    el('manualRow').select();
    el('copyStatus').textContent='Select Copy, then paste the material line into QuoteSheet.';
  }
};
