import fs from 'node:fs';
import zlib from 'node:zlib';

const table=Array.from({length:256},(_,n)=>{let c=n;for(let bit=0;bit<8;bit++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc=buffer=>{let value=0xffffffff;for(const byte of buffer)value=table[(value^byte)&255]^(value>>>8);return (value^0xffffffff)>>>0;};
const chunk=(name,data)=>{const type=Buffer.from(name),length=Buffer.alloc(4),checksum=Buffer.alloc(4);length.writeUInt32BE(data.length);checksum.writeUInt32BE(crc(Buffer.concat([type,data])));return Buffer.concat([length,type,data,checksum]);};
const insideRounded=(x,y,left,top,width,height,radius)=>{const right=left+width-1,bottom=top+height-1,cx=Math.max(left+radius,Math.min(x,right-radius)),cy=Math.max(top+radius,Math.min(y,bottom-radius));return (x-cx)**2+(y-cy)**2<=radius**2;};
function icon(size,maskable=false){
 const pixels=Buffer.alloc(size*size*4),paint=(left,top,width,height,radius,color)=>{for(let y=Math.max(0,top);y<Math.min(size,top+height);y++)for(let x=Math.max(0,left);x<Math.min(size,left+width);x++)if(insideRounded(x,y,left,top,width,height,radius)){const i=(y*size+x)*4;pixels[i]=color[0];pixels[i+1]=color[1];pixels[i+2]=color[2];pixels[i+3]=255;}};
 paint(0,0,size,size,maskable?Math.round(size*.19):Math.round(size*.2),[16,21,27]);
 const scale=size/48,offset=maskable?0:0;
 for(const [x,y,w,h,color] of [[8,7,17,15,[91,102,232]],[29,7,15,15,[91,102,232]],[8,27,15,14,[157,165,255]],[29,26,16,15,[91,102,232]]])paint(Math.round(offset+x*scale),Math.round(offset+y*scale),Math.round(w*scale),Math.round(h*scale),Math.round(4*scale),color);
 const raw=Buffer.alloc((size*4+1)*size);for(let y=0;y<size;y++){const start=y*(size*4+1);raw[start]=0;pixels.copy(raw,start+1,y*size*4,(y+1)*size*4);}
 const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
fs.mkdirSync(new URL('../public/icons/',import.meta.url),{recursive:true});
for(const [name,size,maskable] of [['icon-192.png',192,false],['icon-512.png',512,false],['icon-maskable-512.png',512,true],['apple-touch-icon.png',180,false]])fs.writeFileSync(new URL('../public/icons/'+name,import.meta.url),icon(size,maskable));
