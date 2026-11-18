import {fold,idKey,ancestors} from './model.js';

export const ORGANIZATIONS = {
 departamento: {title:'Departamentos', manager:'Gestor', related:'Setores'},
 setor: {title:'Setores', manager:'Responsável', related:'Departamento'}
};
export function organizationKind(node) {
 if (!ancestors(node).some(parent => idKey(parent.notion_id ?? parent.id) === '3b5bc6684d85801d96a2cb1d4355ad8a')) return null;
 return Object.keys(ORGANIZATIONS).find(kind => fold(ORGANIZATIONS[kind].title) === fold(node?.title ?? '').trim()) ?? null;
}
export function organizationRows(data,kind) {
 if (!ORGANIZATIONS[kind] || !Array.isArray(data?.rows) || !Array.isArray(data?.readyTypes)) throw Error('Resposta inválida do diretório.');
 const byId = new Map(data.rows.map(row => [idKey(row.notion_id),row]));
 const resolve = (ids,type) => (ids ?? []).map(id => byId.get(idKey(id))).filter(row => row?.kind === type);
 return data.rows.filter(row => row.kind === kind).map(row => {
  const p = row.profile ?? {}, relatedIds = kind === 'departamento' ? p.sector_ids : p.department_ids;
  const related = resolve(relatedIds,kind === 'departamento' ? 'setor' : 'departamento');
  const managers = resolve(p.manager_ids,'colaborador'), collaborators = resolve(p.collaborator_ids,'colaborador');
  const refs = [...(relatedIds ?? []),...(p.manager_ids ?? []),...(p.collaborator_ids ?? [])];
  return {id:row.notion_id,name:row.name || 'Sem nome',code:row.code ?? '',status:row.status ?? '',
   description:kind === 'departamento' ? row.subtitle ?? '' : related.map(item => item.subtitle).filter(Boolean).join(' · '),
   manager:managers.map(item => item.name),related:related.map(item => item.name),collaborators:collaborators.map(item => item.name),
   profileReady:p.version === 1,relationsPending:refs.some(id => !byId.has(idKey(id)))};
 }).sort((a,b) => a.name.localeCompare(b.name,'pt-BR') || a.id.localeCompare(b.id));
}
export function organizationCriteria(query,rows,kind) {
 let remaining = fold(query).trim();
 const criteria = [], conf = ORGANIZATIONS[kind];
 if (/\b(?:nao|exceto|menos|ou)\b/.test(remaining)) throw Error('Faça uma busca afirmativa com critérios combinados. Você pode remover cada critério abaixo.');
 function take(pattern,key,label,matches) {
  if (!pattern.test(remaining)) return;
  remaining = remaining.replace(pattern,' '); criteria.push({key,label,matches});
 }
 for (const [status,label] of [['Ativo','Ativos'],['Inativo','Inativos']]) {
  take(new RegExp('\\b'+fold(status)+'s?\\b','g'),'status-'+status,label,row => row.status === status);
 }
 for (const field of ['manager','related','collaborators']) {
  const label = {manager:conf.manager,related:conf.related,collaborators:'Colaborador'}[field];
  const values = [...new Set(rows.flatMap(row => row[field]))].sort((a,b) => b.length-a.length);
  for (const value of values) {
   const escaped = fold(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   take(new RegExp('\\b'+escaped+'\\b','g'),field+'-'+fold(value),label+' · '+value,row => row[field].some(item => fold(item) === fold(value)));
  }
 }
 remaining = remaining.replace(/\b(?:departamentos?|setores?|setor|gestor(?:es)?|responsave(?:l|is)|colaboradores?|gerenciados?|por|que|com|em|no|na|nos|nas|de|do|da|dos|das|e|os|as|o|a|todos|todas)\b/g,' ').replace(/\s+/g,' ').trim();
 if (remaining) {
  const terms = remaining.split(' ');
  criteria.push({key:'text',label:'Texto · '+remaining,matches:row => {
   const haystack = fold([row.name,row.code,row.status,row.description,...row.manager,...row.related,...row.collaborators].join(' '));
   return terms.every(term => haystack.includes(term));
  }});
 }
 return criteria;
}
export const filterOrganizations = (rows,criteria) => rows.filter(row => criteria.every(criterion => criterion.matches(row)));
