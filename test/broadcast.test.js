
import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {BroadcastSessions} from '../public/broadcast.js';
class Connection extends EventEmitter {
 constructor(peer){super();this.peer=peer;this.closed=false;}
 close(){if(this.closed)return;this.closed=true;this.emit('close');}
}
test('viewers have independent calls and disconnect independently',()=>{
 const counts=[],sessions=new BroadcastSessions(n=>counts.push(n));
 const a=new Connection('a'),b=new Connection('b'),ca=new Connection('a'),cb=new Connection('b');
 sessions.add(a,()=>ca);sessions.add(b,()=>cb);
 assert.equal(sessions.calls().length,2);
 a.emit('open');b.emit('open');
 assert.equal(a.closed,true);assert.equal(b.closed,true);
 assert.equal(ca.closed,false);assert.equal(cb.closed,false);
 assert.equal(sessions.calls().length,2);
 ca.close();assert.equal(ca.closed,true);assert.equal(cb.closed,false);
 assert.equal(sessions.hasCall(cb),true);
 sessions.closeAll();assert.equal(b.closed,true);assert.equal(cb.closed,true);
 assert.equal(counts.at(-1),0);
});
test('failed calls and duplicate peers do not interrupt other viewers',()=>{
 const sessions=new BroadcastSessions(),a=new Connection('a'),call=new Connection('a');
 sessions.add(a,()=>call);a.emit('open');
 const duplicate=new Connection('a');sessions.add(duplicate,()=>null);
 assert.equal(duplicate.closed,true);
 const b=new Connection('b');sessions.add(b,()=>null);b.emit('open');
 assert.equal(b.closed,true);assert.equal(sessions.hasCall(call),true);
 call.emit('error',new Error('failed'));assert.equal(call.closed,true);
});
