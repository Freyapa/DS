import {FrameMeter} from './rtc.js';
const $=id=>document.getElementById(id);
$('runTest').onclick=async()=>{
 const button=$('runTest'), canvas=$('canvas'), ctx=canvas.getContext('2d');
 button.disabled=true;$('testResult').textContent='กำลังทดสอบ กรุณาเปิดหน้านี้ไว้';
 let frame=0,raf=0,stream=null;
 const a=new RTCPeerConnection({iceServers:[]}),b=new RTCPeerConnection({iceServers:[]});
 const qa=[],qb=[];
 a.onicecandidate=e=>{if(e.candidate){if(b.remoteDescription)b.addIceCandidate(e.candidate).catch(()=>{});else qb.push(e.candidate);}};
 b.onicecandidate=e=>{if(e.candidate){if(a.remoteDescription)a.addIceCandidate(e.candidate).catch(()=>{});else qa.push(e.candidate);}};
 b.ontrack=e=>{$('testVideo').srcObject=e.streams[0]||new MediaStream([e.track]);};
 function draw(){
  frame++;ctx.fillStyle='#17283e';ctx.fillRect(0,0,1920,1080);
  for(let i=0;i<100;i++){ctx.fillStyle='hsl('+((i*37+frame*2)%360)+' 70% 55%)';ctx.fillRect((i*137+frame*9)%1920,(i*79+frame*4)%1080,70,55);}
  raf=requestAnimationFrame(draw);
 }
 try{
  draw();stream=canvas.captureStream(60);const track=stream.getVideoTracks()[0];track.contentHint='motion';const sender=a.addTrack(track,stream);const p=sender.getParameters();if(p.encodings?.length){p.degradationPreference='maintain-framerate';p.encodings[0].maxBitrate=12000000;p.encodings[0].scaleResolutionDownBy=1;try{await sender.setParameters(p);}catch{}}
  await a.setLocalDescription(await a.createOffer());await b.setRemoteDescription(a.localDescription);
  for(const c of qb.splice(0))await b.addIceCandidate(c);
  await b.setLocalDescription(await b.createAnswer());await a.setRemoteDescription(b.localDescription);
  for(const c of qa.splice(0))await a.addIceCandidate(c);
  const deadline=performance.now()+10000;
  while(b.connectionState!=='connected'&&performance.now()<deadline)await new Promise(r=>setTimeout(r,100));
  if(b.connectionState!=='connected')throw new Error('WebRTC ไม่เชื่อมต่อ');
  const meter=new FrameMeter();
  meter.sample(await b.getStats());
  for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,1000));meter.sample(await b.getStats());}
  const s=meter.last&&meter.first?await (async()=>{const r=await b.getStats();return meter.sample(r);})():null;
  if(!s||s.seconds<1)throw new Error('ไม่มีข้อมูลเฟรมเพียงพอ');
  $('testResult').textContent='เป้าหมาย 60 FPS\nเฉลี่ยรับได้ '+s.fps.toFixed(1)+' FPS\nต่ำกว่าเป้าหมาย '+Math.max(0,60-s.fps).toFixed(1)+' FPS\nเฟรมที่เบราว์เซอร์รายงานว่าทิ้ง '+s.dropped+'\nความละเอียด '+s.width+' × '+s.height+'\nเวลา '+s.seconds.toFixed(1)+' วินาที\nผลนี้เป็นภาพจำลองในเครื่องเดียว';
 }catch(e){$('testResult').textContent=String(e.message||e);}
 finally{cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());a.close();b.close();$('testVideo').srcObject=null;button.disabled=false;}
};
