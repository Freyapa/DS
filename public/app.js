import {BroadcastSessions} from './broadcast.js';
import {FrameMeter} from './rtc.js';
import {qualityProfile,applyVideoQuality,RateMeter,limitationLabel} from './quality.js';
const $=id=>document.getElementById(id);
const route=['host','viewer','test'].includes(location.pathname.slice(1))?location.pathname.slice(1):'home';
$(route).hidden=false;
let stream=null, peer=null, call=null, channel=null, active=false, deadline=null, quality=null;
const meter=new FrameMeter(),rates=new RateMeter();
const hostRates=new WeakMap();
const sessions=new BroadcastSessions(count=>{if(route==='host'&&active)label(count ? 'กำลังแชร์ · ผู้ชม '+count+' คน' : 'รอผู้ชม');});
const iceServers=[{urls:'stun:stun.l.google.com:19302'}];
function label(text){if(route==='host')$('status').textContent=text;else if(route==='viewer')$('viewerStatus').textContent=text;}
function closeMedia(){
 const c=call,d=channel;call=null;channel=null;
 c?.close();d?.close();meter.reset();rates.reset();
 if(route==='viewer'){$('remote').srcObject=null;$('placeholder').hidden=false;$('stats').textContent='';}
}
function closePeer(){
 clearTimeout(deadline);
 sessions.closeAll();
 closeMedia();
 const p=peer;peer=null;
 if(p&&!p.destroyed)p.destroy();
}
function stopHost(){
 active=false;closePeer();
 if(stream){for(const t of stream.getTracks()){t.onended=null;t.stop();}stream=null;}
 $('preview').srcObject=null;$('preview').hidden=true;$('invite').hidden=true;
 $('start').disabled=false;$('stop').disabled=true;$('hostStats').textContent='';
 label('หยุดแชร์แล้ว');
}
function viewerFailed(text){
 active=false;closePeer();label(text);$('retryViewer').hidden=false;
}
function watchCall(c){
 c.on('close',()=>{
  if(call!==c)return;
  if(route==='viewer')viewerFailed('การแชร์สิ้นสุดแล้ว');
  else {closeMedia();if(active)label('ผู้ชมออกแล้ว รอผู้ชม');}
 });
 c.on('error',()=>{
  if(call!==c)return;
  if(route==='viewer')viewerFailed('รับภาพไม่สำเร็จ กรุณาลองใหม่');
  else {closeMedia();label('เชื่อมต่อผู้ชมไม่สำเร็จ');}
 });
}
function makePeer(){
 const p=new window.Peer({config:{iceServers}});
 peer=p;
 p.on('error',err=>{
  if(peer!==p)return;
  if(route==='host'&&err?.type==='peer-unavailable')return;
  if(route==='viewer')viewerFailed('เชื่อมต่อไม่สำเร็จ กรุณาลองใหม่');
  else {stopHost();label('บริการเชื่อมต่อไม่พร้อม กรุณาลองใหม่');}
 });
 p.on('disconnected',()=>{
  if(peer!==p||!active)return;
  label('ขาดการเชื่อมต่อบริการประสาน กรุณาเริ่มใหม่');
  if(route==='viewer')$('retryViewer').hidden=false;
 });
 return p;
}
function tuneVideo(c){
 const pc=c.peerConnection;
 if(!pc||!quality)return;
 let applying=false;
 const apply=async()=>{
  if((route==='host'?!sessions.hasCall(c):call!==c)||applying)return;
  applying=true;
  try{await applyVideoQuality(pc,quality);}finally{applying=false;}
 };
 pc.addEventListener('signalingstatechange',()=>{if(pc.signalingState==='stable')apply();});
 pc.addEventListener('connectionstatechange',()=>{if(pc.connectionState==='connected')apply();});
 for(const delay of [0,800,2500,6000])setTimeout(apply,delay);
}
if(route==='host'){
 $('start').onclick=async()=>{
  if(!navigator.mediaDevices?.getDisplayMedia){label('ต้องเปิดผ่าน HTTPS หรือ localhost');return;}
  if(!window.Peer){label('โหลดส่วนเชื่อมต่อไม่สำเร็จ');return;}
  $('start').disabled=true;
  try{
   const h=Number($('resolution').value),fps=Number($('fps').value);
   quality=qualityProfile($('qualityMode').value,h,fps);
   stream=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:Math.round(h*16/9)},height:{ideal:h},frameRate:{ideal:fps,max:fps}},audio:$('audio').checked});
   stream.getVideoTracks()[0].contentHint=quality.hint;
   stream.getVideoTracks()[0].onended=stopHost;
   $('preview').srcObject=stream;$('preview').hidden=false;$('stop').disabled=false;
   active=true;label('กำลังเชื่อมต่อบริการ');
   const p=makePeer();
   deadline=setTimeout(()=>{if(active&&peer===p&&!p.open){stopHost();label('บริการเชื่อมต่อไม่ตอบสนอง กรุณาลองใหม่');}},20000);
   p.on('open',id=>{
    if(peer!==p||!active)return;
    clearTimeout(deadline);
    const url=location.origin+'/viewer?peer='+encodeURIComponent(id);
    $('viewerLink').href=url;$('viewerLink').textContent=url;$('invite').hidden=false;label('รอผู้ชม');
   });
   p.on('connection',c=>{
    if(!active||!stream){c.close();return;}
    sessions.add(c,id=>{
     const media=p.call(id,stream);
     if(media)tuneVideo(media);
     return media;
    });
   });
  }catch{stopHost();label('เริ่มแชร์ไม่ได้หรือยกเลิกการเลือกจอ');}
 };
 $('stop').onclick=stopHost;
}
function startViewer(){
 closePeer();$('retryViewer').hidden=true;
 const target=new URLSearchParams(location.search).get('peer');
 if(!target){label('กรุณาเปิดลิงก์ใหม่จากผู้แชร์');return;}
 if(!window.Peer){viewerFailed('โหลดส่วนเชื่อมต่อไม่สำเร็จ');return;}
 active=true;label('กำลังเชื่อมต่อผู้แชร์');
 const p=makePeer();
 deadline=setTimeout(()=>{if(active&&peer===p) viewerFailed('เชื่อมต่อไม่สำเร็จ กรุณาลองใหม่');},25000);
 p.on('open',()=>{
  if(peer!==p||!active)return;
  const c=p.connect(target,{reliable:true});channel=c;
  c.on('close',()=>{if(channel===c)channel=null;});
  c.on('error',()=>{if(channel===c)channel=null;});
 });
 p.on('call',c=>{
  if(!active||c.peer!==target||call){c.close();return;}
  call=c;watchCall(c);
  c.on('stream',s=>{
   if(call!==c)return;
   clearTimeout(deadline);$('remote').srcObject=s;$('placeholder').hidden=true;
   $('remote').play().catch(()=>{});label('กำลังรับชมสด');
  });
  c.answer();
 });
}
if(route==='viewer'){
 startViewer();$('retryViewer').onclick=startViewer;
 $('mute').onclick=()=>{const v=$('remote');v.muted=!v.muted;if(!v.muted)v.play().catch(()=>{});$('mute').querySelector('span').textContent=v.muted?'เปิดเสียง':'ปิดเสียง';};
 $('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if($('viewerPlayer').requestFullscreen)$('viewerPlayer').requestFullscreen().catch(()=>{});else $('remote').webkitEnterFullscreen?.();};
}
setInterval(async()=>{
 if(route==='host'){
  let total=0,hasRate=false,video=null;
  for(const c of sessions.calls()){
   try{
    const report=await c.peerConnection?.getStats();
    if(!report)continue;
    let rate=hostRates.get(c);if(!rate){rate=new RateMeter();hostRates.set(c,rate);}
    report.forEach(v=>{if(v.type==='outbound-rtp'&&(v.kind||v.mediaType)==='video'){
     video=video||v;const n=rate.sample(v,'bytesSent');if(n!==null){total+=n;hasRate=true;}
    }});
   }catch{}
  }
  const capture=stream?.getVideoTracks()[0]?.getSettings()||{};
  if($('hostStats'))$('hostStats').textContent=active ? 'ต้นทาง '+(capture.width||'–')+' × '+(capture.height||'–')+' · '+(capture.frameRate??'–')+' FPS · ' + 'ผู้ชม '+sessions.calls().length+' คน'+(video?' · '+(video.frameWidth||'–')+' × '+(video.frameHeight||'–')+' · '+(video.framesPerSecond??'–')+' FPS':'')+(hasRate?' · '+total.toFixed(1)+' Mbps':'') : '';
  return;
 }
 const pc=call?.peerConnection;
 if(!pc)return;
 try{
  if(pc.connectionState==='connected'&&route==='host')label('ผู้ชมเชื่อมต่อแล้ว');
  if(pc.connectionState==='failed'&&route==='viewer'){viewerFailed('การเชื่อมต่อภาพไม่สำเร็จ');return;}
  const report=await pc.getStats();
  if(route==='viewer'){
   const s=meter.sample(report);
   if(s){let mbps=null;report.forEach(v=>{if(v.type==='inbound-rtp'&&(v.kind||v.mediaType)==='video')mbps=rates.sample(v,'bytesReceived');});$('stats').textContent=Math.round(s.fps)+' FPS เฉลี่ย · '+(s.width||'–')+' × '+(s.height||'–')+' · '+(mbps===null?'–':mbps.toFixed(1))+' Mbps · เฟรมที่ทิ้ง '+s.dropped;}
  }else if(route==='host'){
   report.forEach(s=>{if(s.type==='outbound-rtp'&&(s.kind||s.mediaType)==='video'){const capture=stream?.getVideoTracks()[0]?.getSettings()||{},mbps=rates.sample(s,'bytesSent');$('hostStats').textContent='ต้นทาง '+(capture.width||'–')+' × '+(capture.height||'–')+' · ส่ง '+(s.frameWidth||'–')+' × '+(s.frameHeight||'–')+' · '+(s.framesPerSecond??'–')+' FPS · '+(mbps===null?'–':mbps.toFixed(1))+' Mbps · จำกัดโดย '+limitationLabel(s.qualityLimitationReason);}});
  }
 }catch{}
},2000);
window.addEventListener('pagehide',()=>{
 active=false;closePeer();
 stream?.getTracks().forEach(t=>t.stop());
});
if(route==='test'){import('./benchmark.js');import('./peer-check.js');}
