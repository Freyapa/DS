export class BroadcastSessions {
 constructor(onChange=()=>{}){this.onChange=onChange;this.sessions=new Map();}
 add(channel,createCall){
  const id=channel.peer;
  if(this.sessions.has(id)){channel.close();return;}
  const session={channel,call:null,timer:null};this.sessions.set(id,session);
  const remove=()=>{if(this.sessions.get(id)!==session)return;this.sessions.delete(id);
   clearTimeout(session.timer);session.call?.close();channel.close();this.notify();};
  channel.on("close",()=>{if(!session.call)remove();});
  channel.on("error",()=>{if(!session.call)remove();});
  channel.on("open",()=>channel.close());
  try{
   session.call=createCall(id);if(!session.call){remove();return;}
   session.call.on("close",remove);session.call.on("error",remove);
   const pc=session.call.peerConnection;
   if(pc){
    const state=()=>{if(pc.connectionState==="connected")clearTimeout(session.timer);
     else if(pc.connectionState==="failed"||pc.connectionState==="closed")remove();};
    session.timer=setTimeout(remove,30000);
    pc.addEventListener("connectionstatechange",state);state();
   }
   this.notify();
  }catch{remove();}
 }
 calls(){return [...this.sessions.values()].map(s=>s.call).filter(Boolean);}
 hasCall(call){return this.calls().includes(call);}
 notify(){this.onChange(this.calls().length);}
 closeAll(){const entries=[...this.sessions.values()];this.sessions.clear();
  for(const s of entries){clearTimeout(s.timer);s.call?.close();s.channel.close();}this.notify();}
}
