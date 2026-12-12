import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const root=new URL('../public/',import.meta.url);
const source=new URL('favicon-dark.svg',root);
const destination=new URL('icons/',root);
fs.mkdirSync(destination,{recursive:true});
for(const [name,size] of [['icon-192.png',192],['icon-512.png',512],['apple-touch-icon.png',180]]){
 execFileSync('inkscape',[source.pathname,'-o',new URL(name,destination).pathname,'-w',String(size),'-h',String(size)]);
}
// Keep the entire mark inside the central 80% safe area of maskable icons.
const artwork=fs.readFileSync(source,'utf8').replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#09162d"/><g transform="translate(6.4 6.4) scale(.8)">').replace('</svg>','</g></svg>');
const temporary=new URL('icon-maskable-source.svg',destination);
try{fs.writeFileSync(temporary,artwork);execFileSync('inkscape',[temporary.pathname,'-o',new URL('icon-maskable-512.png',destination).pathname,'-w','512','-h','512'])}finally{fs.rmSync(temporary,{force:true})}
