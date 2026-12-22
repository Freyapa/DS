import test from 'node:test';
import assert from 'node:assert/strict';
import {signalRequest} from '../lib/store.js';
import {FrameMeter} from '../public/rtc.js';
test('signal messages are returned in order',async()=>{
 const items=[];
 const store=async commands=>commands.map(([op,key,a,b])=>{
  if(op==='RPUSH'){items.push(a);return items.length;}
  if(op==='LRANGE')return items.slice(a,b+1);
  return 1;
 });
 const room='12345678-1234-1234-1234-123456789abc';
 await signalRequest('POST',{room,from:'viewer',type:'join'},store);
 const [status,result]=await signalRequest('GET',{room,after:0},store);
 assert.equal(status,200);assert.equal(result.messages[0].type,'join');assert.equal(result.next,1);
});
test('frame average uses elapsed time and decoded frames',()=>{
 const meter=new FrameMeter();
 const report=(timestamp,framesDecoded,framesDropped)=>new Map([['v',{type:'inbound-rtp',kind:'video',timestamp,framesDecoded,framesDropped,frameWidth:1920,frameHeight:1080}]]);
 meter.sample(report(1000,10,0));
 const result=meter.sample(report(3000,110,3));
 assert.equal(result.fps,50);assert.equal(result.dropped,3);
});
