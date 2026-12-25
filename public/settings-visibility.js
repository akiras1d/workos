import {idKey,hierarchy,ancestors,fold} from './model.js';
const SETTINGS_ID='3b5bc6684d85801f977dd14d2be5eb63';
const OWNER_EMAIL='nickeduardo2007@gmail.com';
export const isSettingsRoot=node=>idKey(node?.notion_id??node?.id)===SETTINGS_ID;
// Presentation rules only. Data authorization remains enforced by Supabase RLS.
export function visiblePages(rows,verifiedEmail,canManage=false){
 if(canManage||String(verifiedEmail??'').trim().toLowerCase()===OWNER_EMAIL)return rows;
 const tree=hierarchy(rows),hidden=new Set(tree.nodes.filter(node=>ancestors(node).some(n=>isSettingsRoot(n)||fold(n.area)==='configuracoes'||(n.parent_ids??[]).some(id=>idKey(id)===SETTINGS_ID))).map(n=>n.id));
 return rows.filter(row=>!hidden.has(idKey(row.notion_id)));
}
export const homeModules=nodes=>nodes.filter(n=>!isSettingsRoot(n));
