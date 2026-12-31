import {readFile,writeFile} from 'node:fs/promises';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const template=await read('src/template.html');
const script=(await read('src/math.js'))+'\n'+(await read('src/app.js'));
await writeFile(new URL('index.html',import.meta.url),template.replace('/* APP */',()=>script));
