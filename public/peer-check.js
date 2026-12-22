import {qualityProfile,applyVideoQuality} from './quality.js';
export async function checkConnection(){
 if(!window.Peer) throw new Error('โหลดส่วนเชื่อมต่อไม่สำเร็จ');
 const a=new window.Peer(),b=new window.Peer();
 const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;
 const ctx=canvas.getContext('2d');let n=0,stage='รอ PeerJS Cloud';
 const draw=()=>{ctx.fillStyle='#574e92';ctx.fillRect(0,0,1920,1080);ctx.fillStyle='#7de1cd';ctx.fillRect((n++*17)%1800,440,120,120);};
 draw();const interval=setInterval(draw,16),stream=canvas.captureStream(60);
 const video=document.getElementById('testVideo');let media=null,link=null,timeout;
 try{
  return await new Promise((resolve,reject)=>{
   timeout=setTimeout(()=>reject(new Error('หมดเวลาที่ขั้นตอน '+stage)),25000);
   const fail=e=>{clearTimeout(timeout);reject(new Error('เชื่อมต่อไม่สำเร็จที่ '+stage+' ('+(e?.type||'unknown')+')'));};
   let aid=null,bid=null;
   const connect=()=>{
    if(!aid||!bid)return;
    stage='เชื่อมต่อผู้ชม';
    const c=b.connect(aid,{reliable:true});c.on('error',fail);
   };
   a.on('error',fail);b.on('error',fail);
   a.on('open',id=>{aid=id;connect();});
   b.on('open',id=>{bid=id;connect();});
   a.on('connection',c=>{
    link=c;
    c.on('open',()=>{stage='ส่งภาพ WebRTC';stream.getVideoTracks()[0].contentHint='detail';media=a.call(c.peer,stream);media?.on('error',fail);
     const pc=media?.peerConnection;
     if(pc){const tune=()=>applyVideoQuality(pc,qualityProfile('sharp',1080,60)).catch(()=>{});pc.addEventListener('connectionstatechange',()=>{if(pc.connectionState==='connected')tune();});setTimeout(tune,800);}});
   });
   b.on('call',c=>{
    c.on('error',fail);c.answer();
    c.on('stream',async s=>{
     stage='อ่านเฟรมภาพ';video.srcObject=s;await video.play().catch(()=>{});
     try{
      await new Promise(r=>setTimeout(r,6000));
      const report=await c.peerConnection.getStats();let frames=0,width=0,height=0;
      report.forEach(v=>{if(v.type==='inbound-rtp'&&(v.kind||v.mediaType)==='video'){frames=v.framesDecoded||0;width=v.frameWidth||0;height=v.frameHeight||0;}});
      clearTimeout(timeout);
      if(frames>0)resolve('เชื่อมต่อสำเร็จ รับภาพจำลองได้ '+frames+' เฟรม · '+width+' × '+height);
      else reject(new Error('เชื่อมต่อแล้วแต่ยังไม่พบเฟรมภาพ'));
     }catch{fail();}
    });
   });
  });
 }finally{
  clearTimeout(timeout);clearInterval(interval);stream.getTracks().forEach(t=>t.stop());
  video.srcObject=null;media?.close();link?.close();a.destroy();b.destroy();
 }
}
const button=document.getElementById('checkPeer');
if(button)button.onclick=async()=>{
 button.disabled=true;const out=document.getElementById('peerResult');out.textContent='กำลังทดสอบการเชื่อมต่อ';
 try{out.textContent=await checkConnection();}catch(e){out.textContent=e.message;}
 finally{button.disabled=false;}
};
