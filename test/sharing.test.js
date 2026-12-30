import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const project=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).name.replace('-planner','');
const home='https://neutralkarki-sketch.github.io/'+project+'/';
const snippet=html.split('// Only share the public home page')[1].split('\n').slice(1).join('\n').split('</script>')[0];
function setup(device) {
  const controls={shareTool:{},shareNote:{}};
  const doc={getElementById:id=>controls[id]};
  new Function('document','navigator',snippet)(doc,device);
  return controls;
}

test('native share uses only the project name and clean public address', async()=>{
  let payload;
  const controls=setup({share:async value=>{payload=value;}});
  await controls.shareTool.onclick();
  assert.deepEqual(Object.keys(payload).sort(),['title','url']);
  assert.equal(payload.url,home);
  assert.equal(payload.title, project==='cutbench'?'CutBench':'AnkaBridge');
});
test('cancelling a share leaves the clipboard alone',async()=>{
  let wrote=false;
  const controls=setup({share:async()=>{throw {name:'AbortError'};},clipboard:{writeText:()=>{wrote=true;}}});
  await controls.shareTool.onclick();
  assert.equal(wrote,false);
});
test('copy fallback and manual fallback show only the public URL',async()=>{
  let copied;
  const controls=setup({clipboard:{writeText:async url=>{copied=url;}}});
  await controls.shareTool.onclick();
  assert.equal(copied,home);
  const manual=setup({});
  await manual.shareTool.onclick();
  assert.ok(manual.shareNote.textContent.endsWith(home));
});
