import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
const read=path=>readFile(path,'utf8');
await mkdir('dist',{recursive:true});
const awaitedShapes=await read('assets/countries.svg.fragment');
const page=(await read('src/template.html')).replace('<!--SHAPES-->',()=>awaitedShapes);
await writeFile('dist/index.html',page);
await copyFile('src/style.css','dist/style.css');
await copyFile('assets/references.js','dist/references.js');
await copyFile('src/demo.js','dist/app.js');
