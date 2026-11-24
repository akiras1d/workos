(()=>{
 const key='workos-theme',accentKey='workos-interface-accent',overridesKey='workos-module-accents';
 const palettes={red:{name:'Vermelho',hue:0,lightness:44},blue:{name:'Azul',hue:235,lightness:55},green:{name:'Verde',hue:145,lightness:28},yellow:{name:'Amarelo',hue:45,lightness:48},purple:{name:'Roxo',hue:270,lightness:45},orange:{name:'Laranja',hue:25,lightness:39},pink:{name:'Rosa',hue:330,lightness:43},cream:{name:'Creme',hue:42,lightness:90},brown:{name:'Marrom',hue:28,lightness:32},gray:{name:'Cinza',hue:220,lightness:35}};
 let accent='blue',context=null,overrides=Object.create(null),syncButton=null,syncStatus=null,syncAction=()=>{},syncAvailable=false;
 const valid=value=>typeof value==='string'&&Object.hasOwn(palettes,value);
 try{const saved=JSON.parse(localStorage.getItem(overridesKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))for(const [id,value]of Object.entries(saved))if(valid(value))overrides[id]=value}catch{}
 const saveOverrides=()=>{try{localStorage.setItem(overridesKey,JSON.stringify(overrides))}catch{}};
 try{const saved=localStorage.getItem(accentKey);if(Object.hasOwn(palettes,saved))accent=saved}catch{}
 let selected='light';
 try{selected=['dark','navy'].includes(localStorage.getItem(key))?'dark':'light'}catch{}
 const apply=value=>{selected=value;document.documentElement.dataset.theme=value;document.documentElement.style.colorScheme=value==='dark'?'dark':'light';document.querySelector('meta[name="theme-color"]')?.setAttribute('content',value==='dark'?'#070e1a':'#f5f4f0');try{localStorage.setItem(key,value)}catch{}document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===value)))};
 const applyAccent=value=>{
  if(!Object.hasOwn(palettes,value))return;
  const palette=palettes[value],root=document.documentElement;
  root.dataset.accent=value;root.style.setProperty('--identity-hue',String(palette.hue));root.style.setProperty('--identity-level',palette.lightness+'%');root.style.setProperty('--identity-hover-level',(palette.lightness-5)+'%');root.style.setProperty('--identity-on',['yellow','cream'].includes(value)?'#111b32':'#ffffff');
  document.querySelectorAll('[data-accent-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.accentChoice===value)));
  const toggle=document.getElementById('identity-toggle');if(toggle)toggle.setAttribute('aria-label','Cor da identidade visual: '+palette.name+'. Escolher outra cor');
  const changed=!!context&&value!==context.color;
  root.dataset.moduleColorOverride=String(changed);
  const restore=document.getElementById('identity-restore');if(restore){restore.hidden=!changed;restore.setAttribute('aria-label',context?'Restaurar cor padrão de '+context.label:'Restaurar cor do módulo');restore.setAttribute('title',context?'Restaurar cor padrão de '+context.label:'Restaurar cor do módulo')}
  const status=document.getElementById('identity-status');if(status)status.textContent='Cor '+palette.name+' selecionada'+(context?' em '+context.label:'');
 };
 const moduleAccent=module=>overrides[module.id]??module.color;
 const currentAccent=()=>context?moduleAccent(context):accent;
 const chooseAccent=value=>{
  if(!valid(value))return;
  if(context){if(value===context.color)delete overrides[context.id];else overrides[context.id]=value;saveOverrides()}
  else{accent=value;try{localStorage.setItem(accentKey,value)}catch{}}
  applyAccent(currentAccent());
 };
 const restoreAccent=()=>{if(context){delete overrides[context.id];saveOverrides();applyAccent(context.color)}};
 window.WorkOSAppearance={
  setSyncAction(action){syncAction=typeof action==='function'?action:()=>{}},
  setSyncAvailable(value){syncAvailable=!!value;if(syncButton)syncButton.hidden=!syncAvailable},
  setSyncStatus(value){if(syncStatus)syncStatus.textContent=String(value||'')},
  setModuleHover(element,module){
   if(!module)return;
   const value=moduleAccent(module);
   if(!valid(value))return;
   const {hue,lightness}=palettes[value];
   element.dataset.moduleHover=value;
   element.style.setProperty('--module-hover-hue',String(hue));
   element.style.setProperty('--module-hover-level',lightness+'%');
  },
  setContext(value){context=value&&typeof value.id==='string'&&valid(value.color)?{id:value.id,color:value.color,label:String(value.label||'Módulo')}:null;applyAccent(currentAccent())}};
 apply(selected);applyAccent(currentAccent());
 document.addEventListener('DOMContentLoaded',()=>{
  syncButton=document.createElement('button');syncButton.type='button';syncButton.className='notion-sync-control';syncButton.id='notion-sync';syncButton.hidden=!syncAvailable;syncButton.setAttribute('aria-label','Sincronizar com o Notion');syncButton.title='Sincronizar com o Notion';syncButton.innerHTML='<span class="notion-sync-mark" aria-hidden="true">N</span><span class="notion-sync-arrows" aria-hidden="true">↻</span>';syncButton.addEventListener('click',()=>syncAction(syncButton));
  syncStatus=document.createElement('span');syncStatus.id='notion-sync-status';syncStatus.className='appearance-sr';syncStatus.setAttribute('role','status');syncStatus.setAttribute('aria-live','polite');
  const group=document.createElement('div');group.className='theme-control';group.setAttribute('role','group');group.setAttribute('aria-label','Aparência da interface');
  group.innerHTML='<button type="button" id="identity-restore" hidden aria-label="Restaurar cor do módulo" title="Restaurar cor do módulo"><span aria-hidden="true">↶</span></button><button type="button" data-theme-choice="light" aria-label="Usar tema claro"><span aria-hidden="true">☀</span> Claro</button><button type="button" data-theme-choice="dark" aria-label="Usar tema escuro"><span aria-hidden="true">☾</span> Escuro</button><button type="button" id="identity-toggle" aria-expanded="false" aria-controls="identity-panel" title="Cor da identidade visual"><span class="identity-current" aria-hidden="true"></span><span class="identity-toggle-label">Cores</span></button><div id="identity-panel" class="identity-panel" hidden><h3>Cor da identidade visual</h3><p>Escolha a cor dos botões e destaques.</p><div class="identity-swatches" role="group" aria-label="Cores disponíveis">'+Object.entries(palettes).map(([id,palette])=>'<button type="button" data-accent-choice="'+id+'" aria-label="Usar identidade '+palette.name.toLowerCase()+'"><span class="identity-swatch" style="--swatch-hue:'+palette.hue+';--swatch-level:'+palette.lightness+'%" aria-hidden="true"></span><span class="palette-label">'+palette.name+'</span></button>').join('')+'</div></div><span id="identity-status" class="appearance-sr" aria-live="polite"></span>';
  document.body.append(syncButton,syncStatus,group);
  const panel=document.getElementById('identity-panel'),toggle=document.getElementById('identity-toggle');
  const close=()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false')};
  group.addEventListener('click',event=>{
   if(event.target.closest('#identity-restore')){restoreAccent();close();toggle.focus();return}
   const theme=event.target.closest('[data-theme-choice]');if(theme){apply(theme.dataset.themeChoice);return}
   const color=event.target.closest('[data-accent-choice]');if(color){chooseAccent(color.dataset.accentChoice);close();toggle.focus();return}
   if(event.target.closest('#identity-toggle')){panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))}
  });
  document.addEventListener('click',event=>{if(!group.contains(event.target))close()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){close();toggle.focus()}});
  window.addEventListener('storage',event=>{if(event.key===key)apply(event.newValue==='dark'?'dark':'light');if(event.key===accentKey){accent=valid(event.newValue)?event.newValue:'blue';applyAccent(currentAccent())}if(event.key===overridesKey){overrides=Object.create(null);try{const saved=JSON.parse(event.newValue||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))for(const [id,value]of Object.entries(saved))if(valid(value))overrides[id]=value}catch{}applyAccent(currentAccent())}});
  apply(selected);applyAccent(currentAccent());
 });
})();
