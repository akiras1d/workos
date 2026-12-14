import test from 'node:test';
import assert from 'node:assert/strict';
import {hierarchy} from '../public/model.js';
import {moduleDefinition,descendants,moduleSummary,moduleResources,renderModule} from '../public/modules.js';
const ids=['3b5bc6684d85801d96a2cb1d4355ad8a','3b5bc6684d8580409414c7fd07db3d7f','3b5bc6684d8580b2a5a3e9a65896fd1a','3c0bc6684d8580239c84f64dd1383775','3c0bc6684d858095811ed33163b6c38d','3b5bc6684d85801f977dd14d2be5eb63','3b5bc6684d858028b8e3c48ff0f0f076'];
const rt=text=>[{plain_text:text}];
test('all seven modules use stable IDs, documentation names do not become dashboards',()=>{for(const id of ids)assert.ok(moduleDefinition({notion_id:id}));assert.equal(moduleDefinition({notion_id:'other',title:'Comercial',area:'Documentação'}),null);assert.ok(moduleDefinition({notion_id:'3b5bc668-4d85-801d-96a2-cb1d4355ad8a',title:'Renamed'}));});
test('module summary follows synchronized text and excludes embedded legacy panels',()=>{assert.equal(moduleSummary([{type:'embed',embed:{url:'https://legacy.test'}},{type:'quote',quote:{rich_text:rt('Resumo atualizado no Notion')}}],'Fallback'),'Resumo atualizado no Notion');assert.equal(moduleSummary([{type:'paragraph',paragraph:{rich_text:rt('.')}}],'Descrição'),'Descrição');});
test('quick references preserve plain labels and reject unsafe URLs and old indicators',()=>{assert.deepEqual(moduleResources([{type:'toggle',children:[{type:'paragraph',paragraph:{rich_text:rt('Indicadores antigos')}}]},{type:'heading_2',heading_2:{rich_text:rt('Acesso Rápido')}},{type:'paragraph',paragraph:{rich_text:[{plain_text:'Manuais',href:'javascript:alert(1)'}]}},{type:'bulleted_list_item',bulleted_list_item:{rich_text:[{plain_text:'Portal',href:'https://example.org'}]}}]),[{label:'Manuais',url:null},{label:'Portal',url:'https://example.org/'}]);});
class Node {
 constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.className='';this.text='';this.classList={add:n=>{this.className+=' '+n;}};}
 set textContent(s){this.text=s;} get textContent(){return this.text+this.children.map(c=>c.textContent).join('');}
 append(...xs){this.children.push(...xs);} replaceChildren(...xs){this.children=xs;this.text='';} setAttribute(k,v){this.attributes[k]=v;}
}
function setup(){globalThis.document={createElement:tag=>new Node(tag),createElementNS:(ns,tag)=>Object.assign(new Node(tag),{namespaceURI:ns})};}
function find(root,predicate){if(predicate(root))return root;for(const c of root.children){const r=find(c,predicate);if(r)return r;}return null;}
test('People module shows real destinations and directory metrics without a page search',()=>{
 setup();
 const tree=hierarchy([
  {notion_id:ids[0],title:'Pessoas',area:'COP',synced_at:'2026-11-14'},
  {notion_id:'a',title:'Colaboradores',area:'Pessoas',notion_edited_at:'2026-11-14'},
  {notion_id:'b',title:'Departamentos',area:'Pessoas',notion_edited_at:'2026-11-13'},
  {notion_id:'c',title:'Equipamentos',area:'Infraestrutura'}
 ]);
 let selected;
 const root=renderModule(tree.map.get(ids[0]),{
  tree,page:{blocks:[{type:'quote',quote:{rich_text:rt('A estrutura da nossa equipe.')}}]},
  onPage:id=>selected=id,formatDate:d=>d,loadDirectory:async()=>({rows:[],readyTypes:[]})
 });
 assert.ok(root.textContent.includes('A estrutura da nossa equipe.'));
 assert.ok(root.textContent.includes('independentemente do status'));
 assert.ok(!root.textContent.includes('Páginas relacionadas'));
 assert.ok(!root.textContent.includes('Páginas atualizadas'));
 assert.ok(!root.textContent.includes('Total de colaboradores'));
 assert.equal(find(root,n=>n.tag==='input'&&n.type==='search'),null);
 find(root,n=>n.className.includes('module-destination')&&n.tag==='button').onclick();
 assert.equal(selected,'a');
});

test('Documentation search stays scoped to its own pages',()=>{
 setup();
 const tree=hierarchy([
  {notion_id:ids[6],title:'Documentação',area:'COP',synced_at:'2026-11-14'},
  {notion_id:'d',title:'Manual de colaboradores',area:'Documentação'},
  {notion_id:'e',title:'Procedimentos',area:'Documentação'},
  {notion_id:ids[2],title:'Infraestrutura',area:'COP'},
  {notion_id:'f',title:'Equipamentos',area:'Infraestrutura'}
 ]);
 const root=renderModule(tree.map.get(ids[6]),{tree,page:{blocks:[]},onPage:()=>{},formatDate:d=>d,loadDirectory:async()=>({rows:[],readyTypes:[]})});
 const input=find(root,n=>n.tag==='input'&&n.type==='search');assert.ok(input);
 const result=find(root,n=>n.className==='module-search-results');
 input.value='colab';input.oninput();
 assert.ok(result.textContent.includes('Manual de colaboradores'));
 assert.ok(!result.textContent.includes('Equipamentos'));
 input.value='equipamentos';input.oninput();
 assert.ok(result.textContent.includes('Nenhuma página'));
});
test('updated-pages footer is absent from every module',()=>{setup();for(const id of ids){const tree=hierarchy([{notion_id:id,title:moduleDefinition({notion_id:id}).name,area:'COP',synced_at:'2026-11-14'},{notion_id:'child-'+id,title:'Página recente',parent_id:id,notion_edited_at:'2026-11-19'}]);const root=renderModule(tree.map.get(id),{tree,page:{blocks:[]},onPage:()=>{},formatDate:d=>d,loadDirectory:async()=>({rows:[],readyTypes:[]})});assert.ok(!root.textContent.includes('Páginas atualizadas'));assert.equal(find(root,n=>n.className==='module-recent'),null);}});
test('infrastructure hides module references while other modules keep them',()=>{setup();const blocks=[{type:'heading_2',heading_2:{rich_text:rt('Acesso Rápido')}},{type:'paragraph',paragraph:{rich_text:[{plain_text:'Portal de rede',href:'https://example.org'}]}}];const render=id=>{const name=moduleDefinition({notion_id:id}).name,tree=hierarchy([{notion_id:id,title:name,area:'COP',synced_at:'2026-11-14'}]);return renderModule(tree.map.get(id),{tree,page:{blocks},onPage:()=>{},formatDate:d=>d,loadDirectory:async()=>({rows:[],readyTypes:[]})});};assert.ok(!render(ids[2]).textContent.includes('Referências do módulo'));assert.ok(render(ids[1]).textContent.includes('Referências do módulo'));});
