
import {deflateSync} from 'node:zlib';
import {mkdirSync,writeFileSync} from 'node:fs';
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function chunk(type,data){
 const name=Buffer.from(type),body=Buffer.concat([name,data]);let crc=0xffffffff;
 for(const b of body)crc=table[(crc^b)&255]^(crc>>>8);
 const size=Buffer.alloc(4),end=Buffer.alloc(4);size.writeUInt32BE(data.length);end.writeUInt32BE((crc^0xffffffff)>>>0);
 return Buffer.concat([size,body,end]);
}
function rounded(x,y,l,t,r,b,rad){
 const dx=Math.max(l+rad-x,0,x-(r-rad)),dy=Math.max(t+rad-y,0,y-(b-rad));
 return x>=l&&x<=r&&y>=t&&y<=b&&dx*dx+dy*dy<=rad*rad;
}
function icon(n){
 const raw=Buffer.alloc(n*(1+n*4));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/n,v=(y+.5)/n,i=y*(1+n*4)+1+x*4;
  let color=[20+Math.round(15*(1-v)),22+Math.round(12*(1-v)),43+Math.round(25*(1-v))];
  if(rounded(u,v,.23,.27,.77,.65,.045))color=[181,166,255];
  if(rounded(u,v,.255,.295,.745,.615,.025))color=[62,54,112];
  if(rounded(u,v,.475,.64,.525,.71,.012)||rounded(u,v,.39,.695,.61,.725,.014))color=[181,166,255];
  raw[i]=color[0];raw[i+1]=color[1];raw[i+2]=color[2];raw[i+3]=255;
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(n,0);h.writeUInt32BE(n,4);h[8]=8;h[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
const dir=new URL('../public/icons/',import.meta.url);mkdirSync(dir,{recursive:true});
for(const n of [192,512])writeFileSync(new URL('app-'+n+'.png',dir),icon(n));
