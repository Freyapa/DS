export function createPeer({send,onTrack,onState}) {
 const pc = new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 const pending = [];
 pc.onicecandidate = e => { if(e.candidate) send('ice',e.candidate.toJSON()); };
 pc.ontrack = e => onTrack?.(e.streams[0] || new MediaStream([e.track]));
 pc.onconnectionstatechange = () => onState?.(pc.connectionState);
 return {
  pc,
  async ice(data) { if(pc.remoteDescription) await pc.addIceCandidate(data); else pending.push(data); },
  async remote(data) {
   await pc.setRemoteDescription(data);
   for(const item of pending.splice(0)) await pc.addIceCandidate(item);
  },
  async offer() { await pc.setLocalDescription(await pc.createOffer()); send('offer',pc.localDescription); },
  async answer() { await pc.setLocalDescription(await pc.createAnswer()); send('answer',pc.localDescription); },
  close() { pc.onicecandidate=null; pc.onconnectionstatechange=null; pc.close(); }
 };
}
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
