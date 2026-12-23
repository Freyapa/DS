import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
test('install manifest has correctly sized PNG icons',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.display,'standalone');
 for(const icon of manifest.icons){
  const png=read(icon.src.slice(1)),size=Number(icon.sizes.split('x')[0]);
  assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16),size);
  assert.equal(png.readUInt32BE(20),size);
 }
});
test('viewer has mini player and install controls',()=>{
 const html=read('index.html').toString();
 for(const id of ['mini','miniSpacer','installApp'])assert.ok(html.includes('id="'+id+'"'));
 assert.ok(html.includes('rel="manifest"'));
});

test('viewer controls sit outside the video stage and launches preserve target URLs',()=>{
 const html=read('index.html').toString();
 const stage=html.indexOf('id="stage"'),controls=html.indexOf('<div class="stage-controls"',stage);
 assert.ok(stage>=0&&controls>stage);
 assert.ok(html.slice(stage,controls).trimEnd().endsWith('</div>'));
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.scope,'/');
 assert.equal(manifest.launch_handler.client_mode,'navigate-new');
});
