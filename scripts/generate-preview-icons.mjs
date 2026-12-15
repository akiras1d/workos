import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const root=new URL('../public/',import.meta.url);
const source=new URL('preview-icon.svg',root);
const destination=new URL('icons/',root);
fs.mkdirSync(destination,{recursive:true});
for(const [name,size] of [['preview-icon-192.png',192],['preview-icon-512.png',512],['preview-apple-touch-icon.png',180]]){
 execFileSync('inkscape',[source.pathname,'-o',new URL(name,destination).pathname,'-w',String(size),'-h',String(size)]);
}
const artwork=fs.readFileSync(source,'utf8').replace('<rect width="64" height="64" rx="15" fill="#321e16"/>','<rect width="64" height="64" fill="#321e16"/><g transform="translate(6.4 6.4) scale(.8)"><rect width="64" height="64" rx="15" fill="#321e16"/>').replace('</svg>','</g></svg>');
const temporary=new URL('preview-icon-maskable-source.svg',destination);
try{fs.writeFileSync(temporary,artwork);execFileSync('inkscape',[temporary.pathname,'-o',new URL('preview-icon-maskable-512.png',destination).pathname,'-w','512','-h','512'])}finally{fs.rmSync(temporary,{force:true})}
