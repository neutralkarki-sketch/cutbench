import {readFile,writeFile} from 'node:fs/promises';
const read = name => readFile(new URL(name,import.meta.url),'utf8');
const template = await read('src/page.html');
const planner = await read('src/planner.js');
const ui = await read('src/ui.js');
const html = template.replace('/* APP */', () => planner + '\n' + ui);
await writeFile(new URL('index.html', import.meta.url), html);
