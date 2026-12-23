export const WORKOS_SYNC_SOURCES=Object.freeze([
 {label:'Navegação',endpoint:'workos-sync'},
 ...[
  ['colaborador','Colaboradores'],['setor','Setores'],['departamento','Departamentos'],
  ['equipamento','Equipamentos'],['pop','POPs e pontos'],['ocorrencia','Ocorrências'],
  ['tarefa','Tarefas'],['plano','Planos'],['carteira','Carteiras'],
  ['documento','Documentação'],['dica','Dicas']
 ].map(([type,label])=>({type,label,endpoint:'workos-directory-sync'}))
]);

export async function syncWorkosSource(source,call,onProgress=()=>{},sourceIndex=0,total=1){
  for(let batch=0;batch<1000;batch++){
   onProgress({source,sourceIndex,total,batch});
   const result=await call(source);
   onProgress({source,sourceIndex,total,batch,result});
   if(result?.status==='success'&&result.snapshot_published===true)return result;
   if(result?.status!=='in_progress'||result.needs_next_call!==true)throw Error('A sincronização de '+source.label+' retornou uma resposta inesperada.');
   if(batch===999)throw Error('A sincronização de '+source.label+' excedeu o limite de lotes.');
  }
}

export async function syncWorkosSources(call,onProgress=()=>{}){
 for(let sourceIndex=0;sourceIndex<WORKOS_SYNC_SOURCES.length;sourceIndex++){
  await syncWorkosSource(WORKOS_SYNC_SOURCES[sourceIndex],call,onProgress,sourceIndex,WORKOS_SYNC_SOURCES.length);
 }
 return {status:'success',sources:WORKOS_SYNC_SOURCES.length};
}
