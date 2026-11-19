import {fold,idKey,ancestors} from './model.js';

export const INDICATORS = [
 ['all', 'Total de colaboradores'], ['Ativo', 'Ativos'], ['Férias', 'Em férias'],
 ['Licença', 'Em licença'], ['Afastado', 'Afastados'],
 ['Em treinamento', 'Em treinamento'], ['Desligado', 'Desligados'],
 ['birthday', 'Aniversariantes do trimestre']
];

const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const BIRTHDAY_INTENT = /\b(?:aniversariantes?|aniversarios?|(?:faz|fazem)\s+aniversario)\b/;
const BIRTHDAY_QUERY = new RegExp(
 BIRTHDAY_INTENT.source + '\\s+(?:(?:do|no)\\s+mes(?:\\s+de)?\\s+|mes(?:\\s+de)?\\s+|(?:de|em)\\s+)?' +
 '(' + MONTH_NAMES.map(fold).join('|') + '|\\d{1,2})\\b(?![\\d/]|[.,]\\d)'
);

const MONTH_QUERY = new RegExp('\\b(?:mes(?:\\s+de)?\\s+)?(' + MONTH_NAMES.map(fold).join('|') + ')\\b|\\bmes\\s+(\\d{1,2})\\b(?![\\d/]|[.,]\\d)');

export function isCollaboratorsPage(node) {
 return fold(node?.title ?? '').trim() === 'colaboradores' && ancestors(node).some(
  parent => idKey(parent.notion_id ?? parent.id) === '3b5bc6684d85801d96a2cb1d4355ad8a'
 );
}

export function collaboratorsFromDirectory(data) {
 if (!Array.isArray(data?.rows) || !Array.isArray(data?.readyTypes)) throw Error('Resposta inválida do diretório.');
 const sectors = new Map(data.rows.filter(row => row.kind === 'setor').map(row => [idKey(row.notion_id), row.name]));
 const names = ids => (ids ?? []).map(id => sectors.get(idKey(id))).filter(Boolean).join(' · ');
 return data.rows.filter(row => row.kind === 'colaborador').map(row => {
  const profile = row.profile ?? {};
  return {
   id: row.notion_id, name: row.name, role: row.subtitle ?? '', status: row.status ?? '',
   registration: profile.registration, birthday: profile.birthday ?? '', phone: profile.phone ?? '',
   sector: names(profile.sector_ids), managed: names(profile.managed_sector_ids),
   isManager: Boolean(profile.managed_sector_ids?.length),
   workplace: profile.workplace ?? '', residence: profile.residence ?? '',
   profileReady: profile.version === 1,
   relationsPending: [...(profile.sector_ids ?? []), ...(profile.managed_sector_ids ?? [])].some(id => !sectors.has(idKey(id)))
  };
 }).sort((a,b) => a.name.localeCompare(b.name, 'pt-BR') || a.id.localeCompare(b.id));
}

export function birthdayMonth(value) {
 const match = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(value ?? '');
 if (!match) return null;
 const month = Number(match[2]), day = Number(match[3]);
 const date = new Date(Date.UTC(2000, month - 1, day));
 return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? month : null;
}

export function indicatorRows(people, key, month) {
 if (key === 'all') return people;
 if (key === 'birthday') return people.filter(person => {
  const birthMonth = birthdayMonth(person.birthday);
  return birthMonth !== null && Math.floor((birthMonth - 1) / 3) === Math.floor((month - 1) / 3);
 });
 return people.filter(person => person.status === key);
}

// Local intent interpretation. Criteria remain inspectable and independently removable.
export function interpretQuery(query, people) {
 let remaining = fold(query).trim();
 const criteria = [];
 if (/\b(nao|exceto|menos|ou)\b/.test(remaining)) {
  throw Error('Nesta versão, faça uma busca afirmativa com critérios combinados. Você pode remover cada critério abaixo.');
 }
 function take(pattern, key, label, matches) {
  if (!pattern.test(remaining)) return;
  remaining = remaining.replace(pattern, ' ');
  criteria.push({key, label, matches});
 }
 const birthdayPattern = BIRTHDAY_INTENT.test(remaining) ? BIRTHDAY_QUERY : MONTH_QUERY;
 const birthdayQuery = birthdayPattern.exec(remaining);
 if (birthdayQuery || BIRTHDAY_INTENT.test(remaining) || /\bmes\b/.test(remaining)) {
  const month = birthdayQuery && (MONTH_NAMES.map(fold).indexOf(birthdayQuery[1]) + 1 || Number(birthdayQuery[1] || birthdayQuery[2]));
  if (!month || month < 1 || month > 12) {
   throw Error('Informe o mês do aniversário de 1 a 12 ou pelo nome, como “aniversariantes de setembro”.');
  }
  take(birthdayPattern, 'birthday-month-' + month, 'Aniversário · ' + MONTH_NAMES[month - 1],
   person => birthdayMonth(person.birthday) === month);
 }
 take(/\b(?:gerentes?|gestor(?:a|es|as)?|gestao|gerencia(?:m|r)?)\b/g, 'management', 'Gestão',
  person => person.isManager || /\b(gerente|gestor|diretor)\b/.test(fold(person.role)));
 const workplaces = [...new Set(people.map(person => person.workplace).filter(Boolean))];
 for (const workplace of workplaces) {
  const value = fold(workplace);
  const aliases = value === 'home office' ? ['home office', 'remoto', 'remotos', 'remota', 'remotas'] : [value];
  take(phrasePattern(aliases), 'workplace-' + value, 'Local de trabalho em ' + workplace,
   person => fold(person.workplace) === value);
 }
 for (const [key,label] of INDICATORS.slice(1,7)) {
  const aliases = [...new Set([fold(key), fold(label), fold(label).replace(/^em /, '')])];
  take(phrasePattern(aliases), 'status-' + key, label, person => person.status === key);
 }
 for (const field of ['residence', 'sector', 'managed', 'role']) {
  const values = [...new Set(people.flatMap(person => person[field].split(' · ')).filter(Boolean))].sort((a,b) => b.length - a.length);
  for (const value of values) {
   const key = (field === 'managed' ? 'sector' : field) + '-' + fold(value);
   if (criteria.some(item => item.key === key)) continue;
   const label = {residence:'Residência', sector:'Setor', managed:'Setor', role:'Cargo'}[field];
   take(phrasePattern([fold(value)]), key, label + ' · ' + value,
    person => (field === 'sector' || field === 'managed' ? person.sector + ' · ' + person.managed : person[field]).split(' · ').some(part => fold(part) === fold(value)));
  }
 }
 remaining = remaining.replace(/\b(?:colaboradores?|pessoas?|funcionarios?|que|trabalham?|trabalhando|moram?|residem?|com|em|no|na|nos|nas|de|do|da|dos|das|e|os|as|o|a|todos|todas)\b/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
 if (remaining) {
  const terms = remaining.split(/\s+/);
  criteria.push({key:'text', label:'Texto · ' + remaining, matches:person => {
   const haystack = fold([person.name, person.registration, person.role, person.sector, person.managed, person.workplace, person.residence, person.status].join(' '));
   return terms.every(term => haystack.includes(term));
  }});
 }
 return criteria;
}

function phrasePattern(values) {
 const escaped = values.sort((a,b) => b.length - a.length).map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
 return new RegExp('\\b(?:' + escaped.join('|') + ')\\b', 'g');
}

export function filterCollaborators(people, criteria) {
 return people.filter(person => criteria.every(criterion => criterion.matches(person)));
}
