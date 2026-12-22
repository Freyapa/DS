export async function redis(commands) {
 const url = process.env.UPSTASH_REDIS_REST_URL;
 const token = process.env.UPSTASH_REDIS_REST_TOKEN;
 if (!url || !token) throw new Error('Shared store is not configured');
 const response = await fetch(url.replace(/\/$/,'') + '/pipeline', {
  method:'POST', headers:{Authorization:'Bearer ' + token,'Content-Type':'application/json'},
  body:JSON.stringify(commands)
 });
 if (!response.ok) throw new Error('Shared store unavailable');
 const results = await response.json();
 if (results.some(x => x.error)) throw new Error('Shared store command failed');
 return results.map(x => x.result);
}
export async function signalRequest(method, input, store = redis) {
 const room = input.room;
 if (typeof room !== 'string' || !/^[a-f0-9-]{36}$/.test(room)) return [400,{error:'Invalid room'}];
 const key = 'display:' + room;
 if (method === 'GET') {
  const after = Number(input.after || 0);
  if (!Number.isSafeInteger(after) || after < 0 || after > 100000) return [400,{error:'Invalid cursor'}];
  const [items] = await store([['LRANGE',key,after,after+99]]);
  return [200,{messages:items.map(x => JSON.parse(x)),next:after+items.length}];
 }
 if (method !== 'POST') return [405,{error:'Method not allowed'}];
 const {from,to,type,data} = input;
 if (typeof from !== 'string' || from.length > 64 || (to && (typeof to !== 'string' || to.length > 64)) ||
     !['join','offer','answer','ice','end','leave'].includes(type)) return [400,{error:'Invalid message'}];
 const message = JSON.stringify({from,to,type,data});
 if (message.length > 60000) return [400,{error:'Message too large'}];
 await store([['RPUSH',key,message],['EXPIRE',key,28800]]);
 return [200,{ok:true}];
}
