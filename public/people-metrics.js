const kinds=[['colaborador','Colaboradores'],['departamento','Departamentos'],['setor','Setores']];
const E=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};

export function directoryTotals(data){
 if(!Array.isArray(data?.rows)||!Array.isArray(data?.readyTypes))throw Error('Invalid directory totals');
 return Object.fromEntries(kinds.map(([kind])=>[kind,data.readyTypes.includes(kind)?data.rows.filter(row=>row.kind===kind).length:null]));
}

export function renderPeopleMetrics(loadDirectory){
 const section=E('section',null,'people-metrics');section.setAttribute('aria-label','Totais de pessoas cadastradas');
 const grid=E('div',null,'people-metrics-grid'),fields=new Map();
 for(const [kind,label]of kinds){
  const card=E('div',null,'people-metric'),value=E('strong','—'),hint=E('small','Carregando…');
  card.append(E('span',label),value,hint);grid.append(card);fields.set(kind,{value,hint});
 }
 const note=E('p','Todos os registros cadastrados, independentemente do status.','people-metrics-note');
 const retry=E('button','Verificar novamente','people-metrics-retry');retry.type='button';retry.hidden=true;
 section.append(grid,note,retry);
 async function refresh(){
  section.setAttribute('aria-busy','true');retry.hidden=true;retry.disabled=true;
  for(const field of fields.values()){field.value.textContent='—';field.hint.textContent='Carregando…';}
  try{
   const totals=directoryTotals(await loadDirectory());let pending=false;
   for(const [kind,field]of fields){const total=totals[kind];field.value.textContent=total===null?'—':total.toLocaleString('pt-BR');field.hint.textContent=total===null?'Aguardando sincronização':'Total cadastrado';if(total===null)pending=true;}
   retry.hidden=!pending;
  }catch{
   for(const field of fields.values())field.hint.textContent='Indisponível no momento';
   retry.hidden=false;
  }finally{section.setAttribute('aria-busy','false');retry.disabled=false;}
 }
 retry.onclick=refresh;void refresh();return section;
}
