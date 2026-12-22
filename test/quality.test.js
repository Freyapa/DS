import test from 'node:test';
import assert from 'node:assert/strict';
import {qualityProfile,applyVideoQuality,RateMeter,limitationLabel} from '../public/quality.js';
test('quality profiles prioritize sharpness or motion',()=>{
 const sharp=qualityProfile('sharp',1080,60),motion=qualityProfile('motion',720,30);
 assert.equal(sharp.preference,'maintain-resolution');assert.equal(sharp.maxBitrate,20000000);
 assert.equal(motion.preference,'maintain-framerate');assert.equal(motion.fps,30);
});
test('sender quality is applied only after signaling is stable',async()=>{
 let applied;
 const sender={track:{kind:'video'},getParameters:()=>({encodings:[{}]}),setParameters:async p=>{applied=p;}};
 const pc={signalingState:'stable',getSenders:()=>[sender]};
 assert.equal(await applyVideoQuality(pc,qualityProfile('sharp',1080,60)),true);
 assert.equal(applied.encodings[0].scaleResolutionDownBy,1);
 assert.equal(applied.degradationPreference,'maintain-resolution');
 pc.signalingState='have-local-offer';assert.equal(await applyVideoQuality(pc,qualityProfile('sharp',1080,60)),false);
});
test('bitrate uses elapsed milliseconds and byte differences',()=>{
 const m=new RateMeter();
 assert.equal(m.sample({id:'v',timestamp:1000,bytesReceived:1000},'bytesReceived'),null);
 assert.equal(m.sample({id:'v',timestamp:2000,bytesReceived:126000},'bytesReceived'),1);
 assert.equal(limitationLabel('bandwidth'),'แบนด์วิดท์');
});
