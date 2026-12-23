import {fold} from './model.js';
import {isCollaboratorsPage} from './collaborators-model.js';
import {organizationKind} from './organization-model.js';
import {isEquipmentPage} from './equipment.js';
import {operationPageKind} from './operations-model.js';
import {isPlansPage} from './commercial-model.js';
import {isWalletsPage} from './finance-model.js';
import {isTechnicalDocumentationPage} from './documentation-model.js';

export function notionSyncTarget(node){
 if(!node?.notion_id)return null;
 const type=isCollaboratorsPage(node)?'colaborador':organizationKind(node)||
  (isEquipmentPage(node)?'equipamento':null)||operationPageKind(node)||
  (isPlansPage(node)?'plano':null)||(isWalletsPage(node)?'carteira':null)||
  (isTechnicalDocumentationPage(node)?'documento':null)||
  (fold(node.title)==='dicas uteis'?'dica':null);
 return type?{label:node.title,endpoint:'workos-directory-sync',type}:
  {label:node.title,endpoint:'workos-sync',pageId:node.notion_id};
}
