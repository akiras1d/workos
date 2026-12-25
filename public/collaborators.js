import {INDICATORS, collaboratorsFromDirectory, birthdayMonth, indicatorRows, interpretQuery, filterCollaborators} from './collaborators-model.js';

const element = (tag, text, className) => {
 const node = document.createElement(tag);
 if (text != null) node.textContent = text;
 if (className) node.className = className;
 return node;
};

function fitInsetFieldText(gallery) {
 if (document.documentElement?.classList.contains('pwa-mode')) return;
 for (const text of gallery.querySelectorAll('.collaborator-profile-field dt, .collaborator-profile-field dd')) {
  text.style.fontSize = '';
  text.style.width = '';
  text.style.transform = '';
  const available = text.clientWidth;
  if (!available || text.scrollWidth <= available) continue;
  const natural = text.scrollWidth;
  const base = Number.parseFloat(getComputedStyle(text).fontSize);
  text.style.fontSize = Math.max(7, base * available / natural).toFixed(2) + 'px';
  if (text.scrollWidth > text.clientWidth) {
   const width = text.scrollWidth + 1;
   text.style.width = width + 'px';
   text.style.transform = 'scaleX(' + available / width + ')';
  }
 }
}

function legacyPersonCard(person) {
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

function personCard(person,{revealPersonal}={}) {
 const card = element('article', null, 'collaborator-card collaborator-profile-card');
 const header = element('div', null, 'collaborator-profile-header');
 if (person.status) {
  const status = element('span', person.status, 'collaborator-status');
  status.setAttribute('data-status', person.status);
  header.append(status);
 }
 if (person.registration != null) header.append(element('span', 'ID ' + person.registration, 'collaborator-id'));
 const identity = element('div', null, 'collaborator-profile-identity');
 const firstName = (person.name || 'Sem nome').trim().split(/\s+/)[0];
 const monogram = element('div', null, 'collaborator-profile-monogram');
 monogram.append(element('span', firstName, 'collaborator-profile-block-name'), element('span', firstName, 'collaborator-profile-script-name'));
 identity.append(monogram, element('h3', person.name || 'Sem nome'));
 if (person.role) identity.append(element('p', person.role, 'collaborator-profile-role'));
 const details = element('div', null, 'collaborator-profile-details');
 const birthday = birthdayMonth(person.birthday) ? person.birthday.slice(8,10) + '/' + person.birthday.slice(5,7) : '';
 const groups = [
  ['01', 'TRABALHO', [[person.isManager ? 'Gerencia' : 'Setor', person.isManager ? person.managed : person.sector], ['Local de trabalho', person.workplace]]],
  ['02', 'BASE', [['Residência', person.residence]]],
  ['03', 'CONTATO E DATA', [['Telefone', person.phone], ['Aniversário', birthday]]]
 ];
 for (const [number,title,items] of groups) {
  const group = element('section', null, 'collaborator-profile-group');
  const marker = element('span', number, 'collaborator-profile-marker'); marker.setAttribute('aria-hidden','true');
  const content = element('div', null, 'collaborator-profile-group-content');
  content.append(element('h4', title));
  const fields = element('dl', null, 'collaborator-profile-fields');
  if (items.length === 1) fields.className += ' collaborator-profile-fields-single';
  for (const [label,value] of items) {
   if (!value) continue;
   const field = element('div', null, 'collaborator-profile-field');
   field.append(element('dt', label), element('dd', value));
   fields.append(field);
  }
  content.append(fields); group.append(marker,content); details.append(group);
 }
 const body = element('div', null, 'collaborator-profile-body'); body.append(identity,details);
 const legacy = legacyPersonCard(person); legacy.className += ' collaborator-profile-legacy';
 card.append(header,body,legacy);
 if(revealPersonal){
  const reveal=element('button','Ver dados pessoais','collaborator-guest-reveal');reveal.type='button';
  reveal.onclick=async()=>{reveal.disabled=true;const details=await revealPersonal(person.id);reveal.disabled=false;if(details&&card.isConnected){const next=personCard({...person,...details});card.replaceWith(next);if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{if(next.isConnected)fitInsetFieldText(next)})}};
  card.append(reveal);
 }
 return card;
}

export function renderCollaborators({loadDirectory, now = new Date(),revealPersonal=null}) {
 const root = element('section', null, 'collaborators-page people-collaborators-page');
 const heading = element('div', null, 'collaborators-heading');
 const title = element('div');
 title.append(element('span', 'PESSOAS', 'eyebrow'), element('h1', 'Colaboradores'));
 const period = element('div', null, 'collaborators-period');
 const localDate = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo', year:'numeric', month:'numeric'}).formatToParts(now);
 let referenceMonth = Number(localDate.find(part => part.type === 'month').value);
 let referenceYear = Number(localDate.find(part => part.type === 'year').value);
 const monthNames = Array.from({length:12}, (_,index) => new Intl.DateTimeFormat('pt-BR', {month:'long', timeZone:'UTC'}).format(new Date(Date.UTC(2000,index,1))));
 const periodTrigger = element('button', null, 'collaborators-period-trigger'); periodTrigger.type = 'button';
 periodTrigger.setAttribute('aria-label','Selecionar mês e ano'); periodTrigger.setAttribute('aria-expanded','false');
 const periodIcon = element('span', null, 'collaborators-period-icon'); periodIcon.setAttribute('aria-hidden','true');
 const periodValue = element('span', null, 'collaborators-period-value');
 const periodChevron = element('span', null, 'collaborators-period-chevron'); periodChevron.setAttribute('aria-hidden','true');
 periodTrigger.append(periodIcon,periodValue,periodChevron);
 const dropdown = element('div', null, 'collaborators-period-dropdown'); dropdown.hidden = true;
 dropdown.id = 'collaborators-period-dropdown'; periodTrigger.setAttribute('aria-controls',dropdown.id);
 const yearRow = element('div', null, 'collaborators-period-year');
 const previousYear = element('button','‹','collaborators-period-year-step'); previousYear.type = 'button'; previousYear.setAttribute('aria-label','Ano anterior');
 const yearLabel = element('strong');
 const nextYear = element('button','›','collaborators-period-year-step'); nextYear.type = 'button'; nextYear.setAttribute('aria-label','Próximo ano');
 yearRow.append(previousYear,yearLabel,nextYear);
 const monthGrid = element('div', null, 'collaborators-period-months');
 const monthButtons = monthNames.map((name,index) => {
  const button = element('button',name); button.type = 'button'; button.dataset.month = String(index + 1);
  button.onclick = () => {referenceMonth = index + 1; updatePeriod(); closePeriod(); periodTrigger.focus();};
  monthGrid.append(button); return button;
 });
 const periodQuarter = element('span', null, 'collaborators-period-quarter');
 dropdown.append(yearRow,monthGrid,periodQuarter); period.append(periodTrigger,dropdown);
 const closePeriod = () => {dropdown.hidden = true; periodTrigger.setAttribute('aria-expanded','false');};
 periodTrigger.onclick = () => {dropdown.hidden = !dropdown.hidden; periodTrigger.setAttribute('aria-expanded',String(!dropdown.hidden));};
 previousYear.onclick = () => {if(referenceYear > 1900){referenceYear--; updatePeriod();}};
 nextYear.onclick = () => {if(referenceYear < 2100){referenceYear++; updatePeriod();}};
 const dismissPeriod = event => {if(!root.isConnected){document.removeEventListener('pointerdown',dismissPeriod);document.removeEventListener('keydown',dismissPeriod);return;}if(event.type === 'keydown'){if(event.key === 'Escape' && !dropdown.hidden){closePeriod();periodTrigger.focus();}}else if(!period.contains(event.target))closePeriod();};
 document.addEventListener('pointerdown',dismissPeriod); document.addEventListener('keydown',dismissPeriod);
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

 const scheduleFieldFit = () => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => {
   if (root.isConnected) fitInsetFieldText(gallery);
  });
 };
 queueMicrotask(() => {
  if (!root.isConnected || typeof ResizeObserver === 'undefined') return;
  let lastWidth = 0;
  const resize = new ResizeObserver(entries => {
   const width = entries[0]?.contentRect.width;
   if (width && width !== lastWidth) { lastWidth = width; scheduleFieldFit(); }
  });
  resize.observe(gallery);
  if (typeof MutationObserver !== 'undefined') {
   const removal = new MutationObserver(() => {
    if (!root.isConnected) { resize.disconnect(); removal.disconnect(); }
   });
   removal.observe(root.parentElement, {childList:true});
  }
  document.fonts?.ready.then(scheduleFieldFit);
  scheduleFieldFit();
 });

 function updateIndicatorNotice() {
  if (!selectedIndicator) return;
  const label = INDICATORS.find(([key]) => key === selectedIndicator)[1];
  const count = indicatorRows(people,selectedIndicator,referenceMonth).length;
  indicatorNotice.textContent = label + ' · ' + count + ' colaboradores. A posição e os campos desta lista serão definidos na próxima revisão.';
 }
 function updatePeriod() {
  const quarter = Math.floor((referenceMonth - 1) / 3) + 1;
  periodValue.textContent = monthNames[referenceMonth - 1].replace(/^./,letter=>letter.toLocaleUpperCase('pt-BR')) + ' ' + referenceYear;
  yearLabel.textContent = String(referenceYear);
  previousYear.disabled = referenceYear === 1900; nextYear.disabled = referenceYear === 2100;
  monthButtons.forEach((button,index) => button.setAttribute('aria-pressed',String(index + 1 === referenceMonth)));
  periodQuarter.textContent = quarter + 'º trimestre de ' + referenceYear;
  quarterLabel.textContent = quarter + 'º trimestre de ' + referenceYear;
  for (const [key,value] of values) {
   const available = ready && (key !== 'birthday' || people.every(person => person.profileReady));
   value.textContent = available ? String(indicatorRows(people,key,referenceMonth).length) : '—';
   buttons.get(key).disabled = !available;
   if (key === 'birthday') {
    const count = available ? indicatorRows(people,key,referenceMonth).length : 0;
    birthdayQuarter.textContent = quarter + 'º trimestre de ' + referenceYear;
    birthdayNote.textContent = available ? count + ' de ' + people.length + ' colaboradores' : revealPersonal?'Dados protegidos':'Aguardando sincronização';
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
  gallery.replaceChildren(...matches.slice(0,shown).map(person=>personCard(person,{revealPersonal})));
  scheduleFieldFit();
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
