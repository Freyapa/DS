export class BroadcastSessions {
 constructor(onChange=()=>{}){this.onChange=onChange;this.sessions=new Map();}
 add(channel,createCall){
  const id=channel.peer;
  if(this.sessions.has(id)){channel.close();return;}
  const session={channel,call:null};this.sessions.set(id,session);
  const remove=()=>{if(this.sessions.get(id)!==session)return;this.sessions.delete(id);
   session.call?.close();channel.close();this.notify();};
  channel.on('close',remove);channel.on('error',remove);
  channel.on('open',()=>{
   if(this.sessions.get(id)!==session)return;
   try{session.call=createCall(id);if(!session.call){remove();return;}
    session.call.on('close',remove);session.call.on('error',remove);this.notify();
   }catch{remove();}
  });
 }
 calls(){return [...this.sessions.values()].map(s=>s.call).filter(Boolean);}
 hasCall(call){return this.calls().includes(call);}
 notify(){this.onChange(this.calls().length);}
 closeAll(){const entries=[...this.sessions.values()];this.sessions.clear();
  for(const s of entries){s.call?.close();s.channel.close();}this.notify();}
}
