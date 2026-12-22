import http from 'node:http';
import {readFile} from 'node:fs/promises';
const files=new Set(['index.html','app.js','rtc.js','benchmark.js','style.css','ui.js','quality.js','peer-check.js','vendor/peerjs.min.js']);
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  const file=['/','/host','/viewer','/test'].includes(u.pathname)?'index.html':u.pathname.slice(1);
  if(!files.has(file)){res.writeHead(404);res.end();return;}
  const body=await readFile(new URL('./public/'+file,import.meta.url));
  res.writeHead(200,{'Content-Type':types[file.split('.').pop()]});res.end(body);
 }catch{res.writeHead(500);res.end();}
}).listen(8082,'127.0.0.1',()=>console.log('http://localhost:8082'));
