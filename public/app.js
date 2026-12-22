import {createPeer,FrameMeter} from './rtc.js';
const $=id=>document.getElementById(id);
const route=['host','viewer','test'].includes(location.pathname.slice(1))?location.pathname.slice(1):'home';
$(route).hidden=false;
let stream=null, peer=null, room=null, client=crypto.randomUUID(), partner=null, cursor=0, active=false, timer=null;
let sending=Promise.resolve(); const earlyIce=new Map();
const meter=new FrameMeter();
function post(type,data,to=partner) {
 const body={room,from:client,to,type,data};
 sending=sending.catch(()=>{}).then(async()=>{
  const r=await fetch('/api/signal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok) throw new Error('ส่งสถานะไม่สำเร็จ');
 });
 return sending;
}
function resetPeer(){peer?.close();peer=null;meter.reset();if(route==='viewer'){$('remote').srcObject=null;$('placeholder').hidden=false;$('stats').textContent='';}}
function makePeer(){
 resetPeer();
 peer=createPeer({
  send:(type,data)=>post(type,data).catch(()=>{}),
  onTrack:s=>{if(route==='viewer'){$('remote').srcObject=s;$('placeholder').hidden=true;$('remote').play().catch(()=>{});}},
  onState:s=>{
   const label=route==='host'?$('status'):$('viewerStatus');
   label.textContent=s==='connected'?(route==='host'?'ผู้ชมเชื่อมต่อแล้ว':'กำลังรับชมสด'):s==='failed'||s==='disconnected'?'การเชื่อมต่อขาดหาย กรุณาเริ่มใหม่':'กำลังเชื่อมต่อ';
  }
 });
}
async function receive(m) {
 if(m.from===client || (m.to && m.to!==client)) return;
 if(route==='host' && m.type==='join' && !partner && stream){
  partner=m.from;makePeer();
  for(const track of stream.getTracks()){
   if(track.kind==='video') track.contentHint='motion';
   const sender=peer.pc.addTrack(track,stream);
   if(track.kind==='video'){
    const p=sender.getParameters();
    if(p.encodings?.length){p.degradationPreference='maintain-framerate';p.encodings[0].maxBitrate=12000000;p.encodings[0].scaleResolutionDownBy=1;try{await sender.setParameters(p);}catch{}}
   }
  }
  await peer.offer();return;
 }
 if(route==='viewer' && m.type==='offer' && !partner){
  partner=m.from;makePeer();await peer.remote(m.data);for(const c of earlyIce.get(partner)||[])await peer.ice(c);earlyIce.clear();await peer.answer();return;
 }
 if(route==='viewer' && m.type==='ice' && !partner){const q=earlyIce.get(m.from)||[];q.push(m.data);earlyIce.set(m.from,q);return;}
 if(m.from!==partner) return;
 if(m.type==='ice' && peer) await peer.ice(m.data);
 if(m.type==='answer' && peer) await peer.remote(m.data);
 if(m.type==='end'||m.type==='leave'){
  resetPeer();partner=null;
  if(route==='viewer') $('viewerStatus').textContent='ผู้แชร์หยุดแชร์แล้ว';
  else $('status').textContent='ผู้ชมออกแล้ว รอผู้ชม';
 }
}
async function poll(){
 if(!active) return;
 try{
  const r=await fetch('/api/signal?room='+encodeURIComponent(room)+'&after='+cursor,{cache:'no-store'});
  if(!r.ok) throw new Error();
  const data=await r.json();
  for(const m of data.messages){await receive(m);cursor++;}
 }catch{
  if(route==='host') $('status').textContent='บริการประสานการเชื่อมต่อไม่พร้อม';
  else $('viewerStatus').textContent='บริการประสานการเชื่อมต่อไม่พร้อม';
 }
 if(active) timer=setTimeout(poll,peer?.pc.connectionState==='connected'?3000:700);
}
function begin(){active=true;cursor=0;poll();}
async function stop(){
 active=false;clearTimeout(timer);
 if(room) post(route==='host'?'end':'leave').catch(()=>{});
 resetPeer();partner=null;
 if(stream){for(const t of stream.getTracks()){t.onended=null;t.stop();}stream=null;}
 if(route==='host'){$('preview').srcObject=null;$('preview').hidden=true;$('start').disabled=false;$('stop').disabled=true;$('invite').hidden=true;$('status').textContent='หยุดแชร์แล้ว';$('hostStats').textContent='';}
}
if(route==='host'){
 $('start').onclick=async()=>{
  if(!navigator.mediaDevices?.getDisplayMedia){$('status').textContent='ต้องเปิดผ่าน HTTPS หรือ localhost';return;}
  $('start').disabled=true;
  try{
   const h=Number($('resolution').value), fps=Number($('fps').value);
   stream=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:h===1080?1920:1280},height:{ideal:h},frameRate:{ideal:fps,max:fps}},audio:$('audio').checked});
   room=crypto.randomUUID();partner=null;
   $('preview').srcObject=stream;$('preview').hidden=false;
   stream.getVideoTracks()[0].onended=stop;
   const url=location.origin+'/viewer?room='+room;
   $('viewerLink').href=url;$('viewerLink').textContent=url;$('invite').hidden=false;
   $('stop').disabled=false;$('status').textContent='รอผู้ชม';begin();
  }catch{$('start').disabled=false;$('status').textContent='เริ่มแชร์ไม่ได้หรือยกเลิกการเลือกจอ';}
 };
 $('stop').onclick=stop;
}
if(route==='viewer'){
 room=new URLSearchParams(location.search).get('room');
 if(!room) $('viewerStatus').textContent='กรุณาเปิดลิงก์จากผู้แชร์';
 else {post('join').then(begin).catch(()=>{$('viewerStatus').textContent='เชื่อมต่อบริการไม่ได้';});}
 $('mute').onclick=()=>{const v=$('remote');v.muted=!v.muted;if(!v.muted)v.play().catch(()=>{});$('mute').querySelector('span').textContent=v.muted?'เปิดเสียง':'ปิดเสียง';};
 $('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if($('stage').requestFullscreen)$('stage').requestFullscreen().catch(()=>{});else $('remote').webkitEnterFullscreen?.();};
}
setInterval(async()=>{
 if(!peer || peer.pc.connectionState!=='connected')return;
 try{
  const report=await peer.pc.getStats();
  if(route==='viewer'){
   const s=meter.sample(report);
   if(s)$('stats').textContent=Math.round(s.fps)+' FPS เฉลี่ย · '+(s.width||'–')+' × '+(s.height||'–')+' · เฟรมที่ทิ้ง '+s.dropped;
  } else if(route==='host'){
   report.forEach(s=>{if(s.type==='outbound-rtp'&&(s.kind||s.mediaType)==='video')$('hostStats').textContent='ส่ง '+(s.framesPerSecond??'–')+' FPS · '+(s.frameWidth||'–')+' × '+(s.frameHeight||'–');});
  }
 }catch{}
},2000);
if(route==='test') import('./benchmark.js');

window.addEventListener('pagehide',()=>{
 if(!active||!room)return;
 const body=JSON.stringify({room,from:client,to:partner,type:route==='host'?'end':'leave'});
 navigator.sendBeacon('/api/signal',new Blob([body],{type:'application/json'}));
 stream?.getTracks().forEach(t=>t.stop());
 peer?.close();
});
