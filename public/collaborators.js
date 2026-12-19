import {INDICATORS, collaboratorsFromDirectory, birthdayMonth, indicatorRows, interpretQuery, filterCollaborators} from './collaborators-model.js';

const element = (tag, text, className) => {
 const node = document.createElement(tag);
 if (text != null) node.textContent = text;
 if (className) node.className = className;
 return node;
};

function personCard(person) {
 const card = element('article', null, 'collaborator-card');
 const top = element('div', null, 'collaborator-card-heading');
 top.append(element('h3', person.name || 'Sem nome'));
 if (person.registration != null) top.append(element('span', 'ID ' + person.registration, 'collaborator-id'));
 const fields = element('dl');
 const birthday = birthdayMonth(person.birthday) ? person.birthday.slice(8,10) + '/' + person.birthday.slice(5,7) : '';
 for (const [label,value] of [
  ['Aniversário', birthday], ['Telefone', person.phone], ['Cargo', person.role],
  [person.isManager ? 'Gerencia' : 'Setor', person.isManager ? person.managed : person.sector],
  ['Local de trabalho', person.workplace], ['Residência', person.residence]
 ]) {
  if (!value) continue;
  const line = element('div');
  line.append(element('dt', label), element('dd', value));
  fields.append(line);
 }
 card.append(top, fields);
 if (person.status) {
  const status = element('span', person.status, 'collaborator-status');
  status.setAttribute('data-status', person.status);
  card.append(status);
 }
 return card;
}

export function renderCollaborators({loadDirectory, now = new Date()}) {
 const root = element('section', null, 'collaborators-page people-collaborators-page');
 const heading = element('div', null, 'collaborators-heading');
 const title = element('div');
 title.append(element('span', 'PESSOAS', 'eyebrow'), element('h1', 'Colaboradores'));
 const period = element('div', null, 'collaborators-period');
 const month = element('select'), year = element('input');
 const localDate = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo', year:'numeric', month:'numeric'}).formatToParts(now);
 let referenceMonth = Number(localDate.find(part => part.type === 'month').value);
 let referenceYear = Number(localDate.find(part => part.type === 'year').value);
 for (let index = 0; index < 12; index++) {
  const option = element('option', new Intl.DateTimeFormat('pt-BR', {month:'long', timeZone:'UTC'}).format(new Date(Date.UTC(2000,index,1))));
  option.value = String(index + 1);
  month.append(option);
 }
 month.value = String(referenceMonth);
 year.type = 'number'; year.min = '1900'; year.max = '2100'; year.step = '1'; year.required = true;
 year.value = String(referenceYear);
 for (const [label,control] of [['Mês', month], ['Ano', year]]) {
  const wrapper = element('label', label); wrapper.append(control); period.append(wrapper);
 }
 heading.append(title,period);
 const overview = element('section'), sectionTitle = element('div', null, 'collaborators-section-title');
 const quarterLabel = element('span');
 sectionTitle.append(element('h2', 'Visão geral'), quarterLabel);
 const metrics = element('div', null, 'collaborators-metrics');
 const indicatorNotice = element('p', '', 'collaborators-note');
 indicatorNotice.setAttribute('role', 'status');
 const values = new Map(), buttons = new Map();
 const birthdayNote = element('small', 'Aguardando sincronização', 'collaborators-birthday-note');
 const birthdayFill = element('span');
 const birthdayQuarter = element('span', '', 'collaborators-birthday-quarter');
 let people = [], criteria = [], selectedIndicator = 'all', ready = false, generation = 0, shown = 40;
 for (const [key,label] of INDICATORS) {
  const button = element('button', null, 'collaborators-metric');
  const value = element('strong', '—');
  button.type = 'button'; button.disabled = true;
  button.setAttribute('data-indicator', key);
  button.setAttribute('aria-pressed', String(key === 'all'));
  if (key !== 'all' && key !== 'birthday') button.setAttribute('data-status', key);
  const labelNode = element('span', label);
  button.append(labelNode, value);
  if (key === 'birthday') {
   button.className += ' collaborators-metric-birthday';
   labelNode.textContent = 'Aniversariantes';
   const calendar = document.createElementNS('http://www.w3.org/2000/svg','svg');calendar.setAttribute('viewBox','0 0 112 112');calendar.setAttribute('aria-hidden','true');calendar.classList.add('collaborators-birthday-calendar');
   const calendarArt = document.createElementNS('http://www.w3.org/2000/svg','use');calendarArt.setAttribute('href','icons/birthday-calendar.svg#calendar-art');calendar.append(calendarArt);
   const figure = element('div', null, 'collaborators-birthday-figure');figure.append(value,calendar);
   const track = element('div', null, 'collaborators-birthday-bar');
   track.setAttribute('aria-hidden', 'true');
   track.append(birthdayFill);
   const footer = element('div', null, 'collaborators-birthday-footer');footer.append(birthdayNote);
   button.replaceChildren(birthdayQuarter,labelNode,figure,track,footer);
  }
  button.onclick = () => {
   selectedIndicator = key;
   shown = 40;
   for (const [id,item] of buttons) item.setAttribute('aria-pressed', String(id === key));
   updateIndicatorNotice();
   renderGallery();
  };
  values.set(key, value); buttons.set(key, button); metrics.append(button);
 }
 overview.append(sectionTitle,metrics,indicatorNotice);
 const directory = element('section');
 const directoryTitle = element('div', null, 'collaborators-section-title'), resultCount = element('span');
 resultCount.setAttribute('role','status');
 directoryTitle.append(element('h2', 'Nossa equipe'),resultCount);
 const form = element('form', null, 'collaborators-search');
 form.setAttribute('role', 'search');
 const input = element('input'); input.type = 'search'; input.placeholder = 'Ex.: gerentes que trabalham em campo';
 input.setAttribute('aria-label','Buscar colaboradores por intenção');
 const submit = element('button','Buscar'); submit.type = 'submit';
 const clear = element('button','Limpar busca'); clear.type = 'button'; clear.hidden = true;
 form.append(input, submit, clear);
 const chips = element('div', null, 'collaborators-criteria');
 chips.setAttribute('aria-label','Critérios da busca');
 const searchMessage = element('p', '', 'collaborators-note'); searchMessage.setAttribute('role','status');
 const gallery = element('div', null, 'collaborators-gallery');
 const more = element('button', 'Mostrar mais', 'people-metrics-retry'); more.type = 'button'; more.hidden = true;
 const loadMessage = element('p','Carregando colaboradores…','collaborators-note'); loadMessage.setAttribute('role','status');
 const retry = element('button','Tentar novamente','people-metrics-retry'); retry.type = 'button'; retry.hidden = true;
 directory.append(directoryTitle,form,chips,searchMessage,gallery,more);
 root.append(heading,overview,loadMessage,retry,directory);

 function updateIndicatorNotice() {
  if (!selectedIndicator) return;
  const label = INDICATORS.find(([key]) => key === selectedIndicator)[1];
  const count = indicatorRows(people,selectedIndicator,referenceMonth).length;
  indicatorNotice.textContent = label + ' · ' + count + ' colaboradores. A posição e os campos desta lista serão definidos na próxima revisão.';
 }
 function updatePeriod() {
  const nextYear = Number(year.value);
  if (!Number.isInteger(nextYear) || nextYear < 1900 || nextYear > 2100) {
   year.setAttribute('aria-invalid','true');
   indicatorNotice.textContent = 'Informe um ano inteiro entre 1900 e 2100.';
   return;
  }
  year.setAttribute('aria-invalid','false');
  referenceMonth = Number(month.value); referenceYear = nextYear;
  const quarter = Math.floor((referenceMonth - 1) / 3) + 1;
  quarterLabel.textContent = quarter + 'º trimestre de ' + referenceYear;
  for (const [key,value] of values) {
   const available = ready && (key !== 'birthday' || people.every(person => person.profileReady));
   value.textContent = available ? String(indicatorRows(people,key,referenceMonth).length) : '—';
   buttons.get(key).disabled = !available;
   if (key === 'birthday') {
    const count = available ? indicatorRows(people,key,referenceMonth).length : 0;
    birthdayQuarter.textContent = quarter + 'º trimestre de ' + referenceYear;
    birthdayNote.textContent = available ? count + ' de ' + people.length + ' colaboradores' : 'Aguardando sincronização';
    birthdayFill.setAttribute('style', 'width:' + (people.length ? count / people.length * 100 : 0) + '%');
   }
  }
  indicatorNotice.textContent = '';
  updateIndicatorNotice();
  renderGallery();
 }
 function renderGallery() {
  const base = selectedIndicator === 'all' ? people : indicatorRows(people,selectedIndicator,referenceMonth);
  const matches = filterCollaborators(base,criteria);
  gallery.replaceChildren(...matches.slice(0,shown).map(personCard));
  if (ready && !matches.length) gallery.append(element('p',people.length ? 'Nenhum colaborador corresponde aos critérios.' : 'Ainda não há colaboradores cadastrados.','empty'));
  resultCount.textContent = ready ? matches.length + ' de ' + people.length + ' colaboradores' : '';
  more.hidden = matches.length <= shown;
  chips.replaceChildren();
  for (const criterion of criteria) {
   const chip = element('button',criterion.label + ' ×'); chip.type = 'button';
   chip.setAttribute('aria-label','Remover critério ' + criterion.label);
   chip.onclick = () => {
    criteria = criteria.filter(item => item !== criterion); shown = 40;
    input.value = ''; searchMessage.textContent = ''; renderGallery();
   };
   chips.append(chip);
  }
  clear.hidden = !criteria.length && !input.value;
 }
 function updateSearch() {
  try {
   criteria = interpretQuery(input.value,people); shown = 40;
   searchMessage.textContent = '';
   renderGallery();
  } catch (error) {
   criteria = []; chips.replaceChildren(); gallery.replaceChildren(); more.hidden = true;
   resultCount.textContent = ''; searchMessage.textContent = error.message;
  }
  clear.hidden = !input.value && !criteria.length;
 }
 form.onsubmit = event => {event.preventDefault(); updateSearch();};
 clear.onclick = () => {input.value = ''; criteria = []; shown = 40; searchMessage.textContent = ''; renderGallery(); input.focus();};
 input.oninput = updateSearch;
 more.onclick = () => {shown += 40; renderGallery();};
 month.onchange = updatePeriod; year.onchange = updatePeriod;
 async function load() {
  const turn = ++generation;
  root.setAttribute('aria-busy','true'); ready = false; retry.hidden = true;
  input.disabled = true; submit.disabled = true;
  loadMessage.textContent = 'Carregando colaboradores…';
  updatePeriod();
  try {
   const data = await loadDirectory();
   if (turn !== generation) return;
   people = collaboratorsFromDirectory(data);
   if (!data.readyTypes.includes('colaborador')) {
    loadMessage.textContent = 'Os colaboradores ainda aguardam a primeira sincronização.';
    retry.hidden = false;
    return;
   }
   ready = true;
   const pending = people.some(person => !person.profileReady);
   loadMessage.textContent = pending ? 'Os campos adicionais dos cards e os aniversários aguardam a atualização do importador.' : '';
   if (people.some(person => person.relationsPending)) loadMessage.textContent += ' Alguns setores vinculados ainda aguardam sincronização.';
   if (data.publishedAt?.colaborador) loadMessage.textContent += ' Última cópia em ' + new Date(data.publishedAt.colaborador).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
   input.disabled = false; submit.disabled = false;
   updatePeriod(); renderGallery();
  } catch (error) {
   loadMessage.textContent = error.message || 'Não foi possível carregar os colaboradores.';
   retry.hidden = false;
  } finally {
   if (turn === generation) root.setAttribute('aria-busy','false');
  }
 }
 retry.onclick = load;
 updatePeriod(); load();
 return root;
}
