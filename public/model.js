export const SOURCE='3b5bc668-4d85-80ec-8fd0-000baad4f5f8';
const TECHNICAL_DOCUMENTATION_ID='3b8bc6684d858026b691fd4d29250ba5';
export const idKey=id=>String(id??'').replaceAll('-','').toLowerCase();
export const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function hierarchy(pages){
 const nodes=pages.map(p=>({...p,id:idKey(p.notion_id),children:[],parent:null}));
 const map=new Map(nodes.map(p=>[p.id,p]));
 for(const p of nodes){
  const parents=(p.parent_ids??[]).map(idKey).filter(id=>id!==p.id&&map.has(id));
  // Technical documentation is the only direct child of Documentation. Sector
  // modules live below it, regardless of stale or missing Notion relations.
  const documentationRoot=nodes.find(n=>n.id!==p.id&&n.title==='Documentação'&&n.area==='COP');
  const technicalDocumentation=map.get(TECHNICAL_DOCUMENTATION_ID);
  if(p.id===TECHNICAL_DOCUMENTATION_ID&&documentationRoot)p.parent=documentationRoot;
  else if(p.area==='Documentação'&&technicalDocumentation&&p.id!==technicalDocumentation.id)p.parent=technicalDocumentation;
  else if(parents.length)p.parent=map.get(parents[0]);
  else if(p.area&&p.area!=='COP'){
   const candidates=nodes.filter(n=>n.id!==p.id&&n.title===p.area);
   const roots=candidates.filter(n=>n.area==='COP');
   if(roots.length===1)p.parent=roots[0];else if(candidates.length===1)p.parent=candidates[0];
  }
 }
 // A broken relation must never trap navigation in a cycle.
 for(const p of nodes){let a=p.parent,seen=new Set([p.id]);while(a){if(seen.has(a.id)){p.parent=null;break;}seen.add(a.id);a=a.parent;}}
 for(const p of nodes)if(p.parent)p.parent.children.push(p);
 const sort=xs=>xs.sort((a,b)=>(a.sort_order??1e9)-(b.sort_order??1e9)||(a.title??'').localeCompare(b.title??'','pt-BR')||a.id.localeCompare(b.id));
 nodes.forEach(n=>sort(n.children));return {nodes,map,roots:sort(nodes.filter(n=>!n.parent))};
}
export function ancestors(node){const path=[],seen=new Set();while(node&&!seen.has(node.id)){seen.add(node.id);path.unshift(node);node=node.parent;}return path;}
export function safeUrl(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}}
export const richText=xs=>(xs??[]).map(t=>t.plain_text??t.text?.content??'').join('');
export function totalDescendants(node){return node.children.reduce((n,c)=>n+1+totalDescendants(c),0);}
