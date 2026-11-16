import {safeUrl,richText,idKey} from './model.js';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
export function rich(parent,items){for(const t of items??[]){let n=el('span',t.plain_text??t.text?.content??'');const a=t.annotations??{};for(const [flag,tag] of [['bold','strong'],['italic','em'],['strikethrough','s'],['underline','u'],['code','code']])if(a[flag]){const wrap=el(tag);wrap.append(n);n=wrap;}const href=safeUrl(t.href??t.text?.link?.url);if(href){const link=el('a');link.href=href;link.target='_blank';link.rel='noopener noreferrer';link.append(n);n=link;}parent.append(n);}}
export function renderBlocks(blocks,{map,onPage,original,toc}){
 const fragment=document.createDocumentFragment();let list=null,listType=null;
 for(const b of blocks??[]){const type=b.type,d=b[type]??{};let node;const rt=d.rich_text??[];
  if(['bulleted_list_item','numbered_list_item','to_do'].includes(type)){
   const kind=type==='numbered_list_item'?'ol':'ul';if(!list||kind!==listType){list=el(kind);listType=kind;fragment.append(list);}node=el('li');if(type==='to_do')node.append(el('span',d.checked?'☑ ':'☐ '));rich(node,rt);list.append(node);
  }else{list=null;listType=null;
   if(type==='paragraph'){node=el('p');rich(node,rt);}
   else if(/^heading_[123]$/.test(type)){node=el('h'+(Number(type.slice(-1))+1));node.id='block-'+idKey(b.id);rich(node,rt);if(type==='heading_1')toc.push({id:node.id,title:richText(rt)});}
   else if(type==='quote'||type==='callout'){node=el(type==='quote'?'blockquote':'div');if(type==='callout')node.className='callout';rich(node,rt);}
   else if(type==='toggle'){node=el('details');const summary=el('summary');rich(summary,rt);node.append(summary);}
   else if(type==='image'){
    node=el('figure');const url=safeUrl(d.file?.url??d.external?.url);const caption=richText(d.caption);if(url){const img=el('img');img.src=url;img.alt=caption||'Imagem da documentação';img.loading='lazy';img.referrerPolicy='no-referrer';img.addEventListener('click',()=>window.open(url,'_blank','noopener,noreferrer'));img.addEventListener('error',()=>{const hint=el('p','Esta imagem está indisponível. Consulte a página original no Notion.');hint.className='notice';img.replaceWith(hint);},{once:true});node.append(img);}else node.append(el('p','Imagem disponível na página original.'));if(caption)node.append(el('figcaption',caption));
   }else if(type==='code'){node=el('pre');node.append(el('code',richText(rt)));}
   else if(type==='divider')node=el('hr');
   else if(type==='table'){node=el('table');for(const row of b.children??[]){const tr=el('tr');for(const cell of row.table_row?.cells??[]){const td=el('td');rich(td,cell);tr.append(td);}node.append(tr);}}
   else if(type==='child_page'||type==='link_to_page'){
    const id=idKey(type==='child_page'?b.id:d.page_id),target=map.get(id);node=el('p');if(target){const link=el('a',target.title||'Página sem título');link.href='#page/'+id;link.addEventListener('click',e=>{e.preventDefault();onPage(id);});node.append(link);}else node.append(el('span',d.title||'Página relacionada disponível no Notion.'));
   }else if(['bookmark','link_preview','embed','video','file','pdf','audio'].includes(type)){
    node=el('p');const url=safeUrl(d.url??d.file?.url??d.external?.url);if(url){const a=el('a',richText(d.caption)||d.name||'Abrir conteúdo relacionado');a.href=url;a.target='_blank';a.rel='noopener noreferrer';node.append(a);}else node.textContent='Conteúdo relacionado disponível no Notion.';
   }else if(type==='column_list'||type==='column'||type==='synced_block'){node=el('div');}
   else if(type==='table_of_contents'){continue;}
   else{node=el('p',type==='child_database'?'Base relacionada: '+(d.title||'consultar no Notion'):'Conteúdo adicional disponível na página original.');node.className='muted';}
   fragment.append(node);
  }
  if(b.children?.length&&type!=='table'){const children=el('div');children.className='block-children';children.append(renderBlocks(b.children,{map,onPage,original,toc}));node.append(children);}
 }
 return fragment;
}
