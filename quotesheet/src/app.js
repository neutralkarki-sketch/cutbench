const $=id=>document.getElementById(id);
const value=id=>$(id).value.trim();
const set=(id,s)=>{$(id).textContent=s;};
const make=(tag,txt='')=>{const e=document.createElement(tag);e.textContent=txt;return e;};
let message='', dirty=false, version=0;
const blank=()=>({description:'',qty:'1',rate:''});
function read() {
  return Array.from($('rows').children,r=>({
    description:r.children[0].value, qty:r.children[1].value,rate:r.children[2].value
  }));
}
function render(rows) {
  $('rows').replaceChildren();
  rows.forEach((r,index)=>{
    const row=make('div');
    row.className='item';
    for(const key of ['description','qty','rate']) {
      const input=make('input');
      input.value=r[key];
      input.setAttribute('aria-label','Row '+(index+1)+' '+key);
      if(key==='description') {input.placeholder='Item or work';input.maxLength=120;}
      else input.inputMode='decimal';
      row.append(input);
    }
    const remove=make('button','×');
    remove.setAttribute('aria-label','Remove row '+(index+1));
    remove.onclick=()=>{const data=read();data.splice(index,1);render(data);};
    row.append(remove);
    $('rows').append(row);
  });
  $('add').disabled=rows.length>=50;
  update();
}
function update() {
  dirty=true;
  version++;
  message='';
  set('status','');
  $('manual').hidden=true;
  $('manual').value='';
  $('sample').hidden=true;
  try {
    const q=calculate(read(),value('discount'));
    const info=['Quotation '+value('ref'),value('date')];
    for (const key of ['seller','buyer','date','ref']) set(key+'Out',value(key)||'—');
    if (value('seller')) info.push('From '+value('seller'));
    if (value('buyer')) info.push('For '+value('buyer'));
    $('items').replaceChildren();
    info.push('');
    for (const line of q.lines) {
      const tr=make('tr');
      for (const x of [line.description,line.qty,amount(line.rate),amount(line.total)]) tr.append(make('td',x));
      $('items').append(tr);
      info.push(line.description+' · '+line.qty+' × '+amount(line.rate)+' = NPR '+amount(line.total));
    }
    set('subtotal',amount(q.subtotal));
    $('discountLine').hidden=q.discount===0n;
    set('discountOut','− '+amount(q.discount));
    if(q.discount) info.push('Subtotal NPR '+amount(q.subtotal),'Discount NPR '+amount(q.discount));
    set('total','NPR '+amount(q.total));
    set('noteOut',value('notes'));
    info.push('Total NPR '+amount(q.total),'',value('notes'));
    message=info.join('\n').trim();
    set('error','');
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    set('error',e.message);
  }
  $('paper').hidden=$('copy').disabled=$('print').disabled=!message;
}
function pasteMode(on) {
  $('pasteBox').hidden=!on;
  $('paste').setAttribute('aria-expanded',String(on));
  set('pasteError','');
  if(on) $('list').focus();
}
$('paste').onclick=()=>pasteMode($('pasteBox').hidden);
$('cancel').onclick=()=>pasteMode(false);
function importData(append) {
  try {
    const incoming=parseList($('list').value);
    const previous=append?read().filter(r=>r.description.trim()||r.rate.trim()):[];
    const combined=previous.concat(incoming);
    calculate(combined);
    render(combined);
    $('list').value='';
    pasteMode(false);
  } catch(e) {set('pasteError',e.message);}
}
$('replace').onclick=()=>importData(false);
$('append').onclick=()=>importData(true);
$('add').onclick=()=>{render([...read(),blank()]);$('rows').lastElementChild.children[0].focus();};
for(const key of ['rows','ref','date','seller','buyer','discount','notes']) $(key).oninput=update;
function reset(sample) {
  if(dirty&&!confirm('Replace the current quotation?')) return;
  const now=new Date();
  $('date').value=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  $('seller').value='';
  $('buyer').value='';
  $('ref').value='';
  $('discount').value='';
  $('notes').value='';
  $('list').value='';
  pasteMode(false);
  render(sample?[{description:'Square tube · 6 m',qty:'3',rate:'1200'},{description:'Labor · hours',qty:'2.5',rate:'600'}]:[blank()]);
  $('sample').hidden=!sample;
  dirty=false;
}
$('example').onclick=()=>reset(true);
$('clear').onclick=()=>reset(false);
$('print').onclick=()=>{if(message)window.print();};
async function copy(text,ok) {
  if(!text)return;
  const current=version;
  try {
    await navigator.clipboard.writeText(text);
    if(current===version) set('status',ok);
  } catch {
    if(current!==version)return;
    $('manual').hidden=false;
    $('manual').value=text;
    $('manual').select();
    set('status','Text selected. Use Copy on your device.');
  }
}
$('copy').onclick=()=>copy(message,'Quote copied. Review before sending.');
$('share').onclick=()=>copy('https://neutralkarki-sketch.github.io/cutbench/quotesheet/','Tool link copied without customer details.');
reset(true);
