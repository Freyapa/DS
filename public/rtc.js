export class FrameMeter {
 constructor(){this.reset();}
 reset(){this.first=null;this.last=null;this.frames=0;this.dropped=0;}
 sample(report){
  let video;
  report.forEach(s=>{if(s.type==='inbound-rtp' && (s.kind||s.mediaType)==='video' && s.framesDecoded!==undefined) video=s;});
  if(!video) return null;
  if(!this.first || video.framesDecoded < this.last.framesDecoded) this.first=video;
  this.last=video;
  const seconds=(video.timestamp-this.first.timestamp)/1000;
  const frames=video.framesDecoded-this.first.framesDecoded;
  const dropped=(video.framesDropped||0)-(this.first.framesDropped||0);
  return {seconds,frames,dropped:Math.max(0,dropped),fps:seconds>0?frames/seconds:0,
   width:video.frameWidth,height:video.frameHeight};
 }
}
