import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {signalRequest} from './lib/store.js';
const memory=new Map();
async function store(commands){return commands.map(([op,key,...args])=>{
 if(op==='RPUSH'){const a=memory.get(key)||[];a.push(args[0]);memory.set(key,a);return a.length;}
 if(op==='LRANGE')return (memory.get(key)||[]).slice(Number(args[0]),Number(args[1])+1);
 return 1;
});}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const files=new Set(['index.html','app.js','rtc.js','benchmark.js','style.css','ui.js']);
http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  if(u.pathname==='/api/signal'){
   let input=Object.fromEntries(u.searchParams);
   if(req.method==='POST'){let body='';for await(const part of req){body+=part;if(body.length>65000)throw new Error();}input=JSON.parse(body);}
   const [status,data]=await signalRequest(req.method,input,store);
   res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));return;
  }
  const file=['/','/host','/viewer','/test'].includes(u.pathname)?'index.html':u.pathname.slice(1);
  if(!files.has(file)){res.writeHead(404);res.end();return;}
  const body=await readFile(new URL('./public/'+file,import.meta.url));
  res.writeHead(200,{'Content-Type':types[file.slice(file.lastIndexOf('.'))]});res.end(body);
 }catch{res.writeHead(500);res.end();}
}).listen(8082,'127.0.0.1',()=>console.log('http://localhost:8082'));
