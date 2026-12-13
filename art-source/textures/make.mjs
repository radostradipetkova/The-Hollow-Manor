/* Draws textures.html in Chrome and saves the pictures. Needs playwright-core and Chrome. */
import {createRequire} from 'node:module';import {readFileSync,writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {dirname,join} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url)),{chromium}=createRequire(process.env.PW_FROM||import.meta.url)('playwright-core');
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage();await p.setContent(readFileSync(join(here,'textures.html'),'utf8'),{waitUntil:'commit'});
for(const n of ['rug','paper','wear']){const d=await p.evaluate(n=>{window[n]();return document.getElementById('c').toDataURL('image/png')},n);writeFileSync(join(here,n+'.png'),Buffer.from(d.split(',')[1],'base64'))}
await b.close();
