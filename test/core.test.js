import test from 'node:test';
import assert from 'node:assert/strict';
import {FrameMeter} from '../public/rtc.js';
test('frame average uses decoded frames and elapsed time',()=>{
 const meter=new FrameMeter();
 const report=(timestamp,framesDecoded,framesDropped)=>new Map([['v',{type:'inbound-rtp',kind:'video',timestamp,framesDecoded,framesDropped,frameWidth:1920,frameHeight:1080}]]);
 meter.sample(report(1000,10,0));
 const result=meter.sample(report(3000,110,3));
 assert.equal(result.fps,50);assert.equal(result.dropped,3);
});
