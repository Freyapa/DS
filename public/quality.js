export function qualityProfile(mode,height,fps){
 const sharp=mode!=='motion',rate=Number(fps)||30;
 const base=sharp?(height>=1080?20000000:10000000):(height>=1080?12000000:6000000);
 const scale=Math.max(1,(height/1080)**2)*Math.max(1,rate/60);
 return {hint:sharp?'detail':'motion',preference:sharp?'maintain-resolution':'maintain-framerate',
  maxBitrate:Math.min(120000000,Math.round(base*scale)),fps:rate};
}
export async function applyVideoQuality(pc,profile){
 if(!pc||!profile||pc.signalingState!=='stable')return false;
 let applied=false;
 for(const sender of pc.getSenders()){
  if(sender.track?.kind!=='video')continue;
  const p=sender.getParameters();
  if(!p.encodings?.length)continue;
  p.degradationPreference=profile.preference;
  for(const e of p.encodings){
   e.maxBitrate=profile.maxBitrate;e.scaleResolutionDownBy=1;e.maxFramerate=profile.fps;
  }
  try{await sender.setParameters(p);applied=true;}
  catch{
   const fallback=sender.getParameters();
   if(!fallback.encodings?.length)continue;
   for(const e of fallback.encodings){e.maxBitrate=profile.maxBitrate;e.scaleResolutionDownBy=1;e.maxFramerate=profile.fps;}
   try{await sender.setParameters(fallback);applied=true;}catch{
    const basic=sender.getParameters();if(!basic.encodings?.length)continue;
    for(const e of basic.encodings){e.maxBitrate=profile.maxBitrate;e.scaleResolutionDownBy=1;}
    try{await sender.setParameters(basic);applied=true;}catch{}
   }
  }
 }
 return applied;
}
export class RateMeter{
 constructor(){this.reset();}
 reset(){this.last=new Map();}
 sample(stat,field){
  if(!stat||typeof stat[field]!=='number')return null;
  const key=stat.id+':'+field,prev=this.last.get(key);
  this.last.set(key,{bytes:stat[field],time:stat.timestamp});
  if(!prev||stat.timestamp<=prev.time||stat[field]<prev.bytes)return null;
  return (stat[field]-prev.bytes)*8/(stat.timestamp-prev.time)/1000;
 }
}
export function limitationLabel(reason){
 return ({bandwidth:'แบนด์วิดท์',cpu:'CPU',other:'ข้อจำกัดอื่น',none:'ปกติ'})[reason]||'ไม่ทราบ';
}
