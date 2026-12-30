import {fold,ancestors,idKey} from './model.js';
import {moduleDefinition} from './modules.js';
import {isCollaboratorsPage} from './collaborators-model.js';
import {organizationKind} from './organization-model.js';
import {isEquipmentPage} from './equipment.js';
import {operationPageKind} from './operations-model.js';
import {isPlansPage} from './commercial-model.js';
import {isWalletsPage} from './finance-model.js';
import {isTechnicalDocumentationPage} from './documentation-model.js';

const MODULE_SOURCES=Object.freeze({
 Pessoas:[['colaborador','Colaboradores'],['departamento','Departamentos'],['setor','Setores']],
 Operações:[['ocorrencia','Ocorrências'],['tarefa','Tarefas']],
 Infraestrutura:[['equipamento','Equipamentos'],['pop','POPs e pontos']],
 Comercial:[['plano','Planos']],
 Financeiro:[['carteira','Carteiras']],
 Documentação:[['documento','Documentação técnica']]
});
const directorySource=([type,label])=>({label,endpoint:'workos-directory-sync',type});

export function notionSyncTarget(node){
 if(!node?.notion_id)return null;
 for(const page of ancestors(node)){
  const module=moduleDefinition(page),sources=module&&MODULE_SOURCES[module.name];
  if(sources)return {label:module.name,moduleId:idKey(page.notion_id??page.id),sources:sources.map(directorySource)};
 }
 const type=isCollaboratorsPage(node)?'colaborador':organizationKind(node)||
  (isEquipmentPage(node)?'equipamento':null)||operationPageKind(node)||
  (isPlansPage(node)?'plano':null)||(isWalletsPage(node)?'carteira':null)||
  (isTechnicalDocumentationPage(node)?'documento':null)||
  (fold(node.title)==='dicas uteis'?'dica':null);
 return type?{label:node.title,endpoint:'workos-directory-sync',type}:
  {label:node.title,endpoint:'workos-sync',pageId:node.notion_id};
}
