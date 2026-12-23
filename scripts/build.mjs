import {mkdir,copyFile} from 'node:fs/promises';
const dir=new URL('../public/vendor/',import.meta.url);
await mkdir(dir,{recursive:true});
await copyFile(new URL('../node_modules/peerjs/dist/peerjs.min.js',import.meta.url),new URL('peerjs.min.js',dir));

import './icons.mjs';
