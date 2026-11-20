(()=>{
 const key='workos-theme',accentKey='workos-interface-accent',overridesKey='workos-module-accents';
 const palettes={white:{name:'Branco',hue:45,lightness:96,saturation:10,ink:'#242424'},black:{name:'Preto',hue:220,lightness:16,saturation:8,ink:'#ffffff'},pink:{name:'Rosa',hue:330,lightness:52,saturation:68,ink:'#ffffff'},cyan:{name:'Ciano',hue:190,lightness:48,saturation:75,ink:'#ffffff'},turquoise:{name:'Turquesa',hue:168,lightness:30,saturation:62,ink:'#ffffff'}};
 const legacyAccent=value=>({red:'pink',blue:'cyan',green:'turquoise',yellow:'white',purple:'pink',orange:'pink',pink:'pink',cream:'white',brown:'black',gray:'black'})[value]??null;
 let accent='cyan',context=null,overrides=Object.create(null);
 const valid=value=>typeof value==='string'&&Object.hasOwn(palettes,value);
 try{const saved=JSON.parse(localStorage.getItem(overridesKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))for(const [id,value]of Object.entries(saved)){const migrated=valid(value)?value:legacyAccent(value);if(migrated)overrides[id]=migrated}}catch{}
 const saveOverrides=()=>{try{localStorage.setItem(overridesKey,JSON.stringify(overrides))}catch{}};
 try{const saved=localStorage.getItem(accentKey);accent=valid(saved)?saved:(legacyAccent(saved)||accent)}catch{}
 let selected='light';
 try{selected=['dark','navy'].includes(localStorage.getItem(key))?'dark':'light'}catch{}
 const apply=value=>{selected=value;document.documentElement.dataset.theme=value;document.documentElement.style.colorScheme=value==='dark'?'dark':'light';document.querySelector('meta[name="theme-color"]')?.setAttribute('content',value==='dark'?'#070e1a':'#f5f4f0');try{localStorage.setItem(key,value)}catch{}document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===value)))};
 const applyAccent=value=>{
  if(!Object.hasOwn(palettes,value))return;
  const palette=palettes[value],root=document.documentElement;
  root.dataset.accent=value;root.style.setProperty('--identity-hue',String(palette.hue));root.style.setProperty('--identity-saturation',palette.saturation+'%');root.style.setProperty('--identity-level',palette.lightness+'%');root.style.setProperty('--identity-hover-level',(palette.lightness-5)+'%');root.style.setProperty('--identity-on',palette.ink);
  document.querySelectorAll('[data-accent-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.accentChoice===value)));
  const toggle=document.getElementById('identity-toggle');if(toggle)toggle.setAttribute('aria-label','Cor da identidade visual: '+palette.name+'. Escolher outra cor');
  const changed=!!context&&value!==(legacyAccent(context.color)||accent);
  root.dataset.moduleColorOverride=String(changed);
  const restore=document.getElementById('identity-restore');if(restore){restore.hidden=!changed;restore.setAttribute('aria-label',context?'Restaurar cor padrão de '+context.label:'Restaurar cor do módulo');restore.setAttribute('title',context?'Restaurar cor padrão de '+context.label:'Restaurar cor do módulo')}
  const status=document.getElementById('identity-status');if(status)status.textContent='Cor '+palette.name+' selecionada'+(context?' em '+context.label:'');
 };
 const moduleBaseAccent=module=>legacyAccent(module.color)||accent;
 const moduleAccent=module=>overrides[module.id]??moduleBaseAccent(module);
 const moduleHues={red:0,blue:235,green:145,yellow:45,purple:270,orange:25,pink:330,cream:42,brown:28,gray:220};
 const currentAccent=()=>context?moduleAccent(context):accent;
 const chooseAccent=value=>{
  if(!valid(value))return;
  if(context){overrides[context.id]=value;saveOverrides()}
  else{accent=value;try{localStorage.setItem(accentKey,value)}catch{}}
  applyAccent(currentAccent());
 };
 const restoreAccent=()=>{if(context){delete overrides[context.id];saveOverrides();applyAccent(moduleBaseAccent(context))}};
 window.WorkOSAppearance={
  setModuleHover(element,module){
   if(!module)return;
   const accent=moduleAccent(module);
   const palette=palettes[accent];
   const hue=palette?.hue??moduleHues[accent];
   const lightness=palette?.lightness??({yellow:48,cream:90,gray:35,green:28,brown:32,orange:39,red:44,blue:55,purple:45,pink:43}[accent]??52);
   if(hue==null)return;
   element.dataset.moduleHover=accent;
   element.style.setProperty('--module-hover-hue',String(hue));
   element.style.setProperty('--module-hover-level',lightness+'%');
   if(palette)element.style.setProperty('--module-hover-saturation',palette.saturation+'%');
  },
  setContext(value){context=value&&typeof value.id==='string'&&typeof value.color==='string'?{id:value.id,color:value.color,label:String(value.label||'Módulo')}:null;applyAccent(currentAccent())}};
 apply(selected);applyAccent(currentAccent());
 document.addEventListener('DOMContentLoaded',()=>{
  const group=document.createElement('div');group.className='theme-control';group.setAttribute('role','group');group.setAttribute('aria-label','Aparência da interface');
  group.innerHTML='<button type="button" id="identity-restore" hidden aria-label="Restaurar cor do módulo" title="Restaurar cor do módulo"><span aria-hidden="true">↶</span></button><button type="button" data-theme-choice="light" aria-label="Usar tema claro"><span aria-hidden="true">☀</span> Claro</button><button type="button" data-theme-choice="dark" aria-label="Usar tema escuro"><span aria-hidden="true">☾</span> Escuro</button><button type="button" id="identity-toggle" aria-expanded="false" aria-controls="identity-panel" title="Cor da identidade visual"><span class="identity-current" aria-hidden="true"></span><span class="identity-toggle-label">Cores</span></button><div id="identity-panel" class="identity-panel" hidden><h3>Cor da identidade visual</h3><p>Escolha a cor dos botões e destaques.</p><div class="identity-swatches" role="group" aria-label="Cores disponíveis">'+Object.entries(palettes).map(([id,palette])=>'<button type="button" data-accent-choice="'+id+'" aria-label="Usar identidade '+palette.name.toLowerCase()+'"><span class="identity-swatch" style="--swatch-hue:'+palette.hue+';--swatch-level:'+palette.lightness+'%;--swatch-saturation:'+palette.saturation+'%" aria-hidden="true"></span><span class="palette-label">'+palette.name+'</span></button>').join('')+'</div></div><span id="identity-status" class="appearance-sr" aria-live="polite"></span>';
  document.body.append(group);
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
  window.addEventListener('storage',event=>{if(event.key===key)apply(event.newValue==='dark'?'dark':'light');if(event.key===accentKey){accent=valid(event.newValue)?event.newValue:(legacyAccent(event.newValue)||'cyan');applyAccent(currentAccent())}if(event.key===overridesKey){overrides=Object.create(null);try{const saved=JSON.parse(event.newValue||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))for(const [id,value]of Object.entries(saved))if(valid(value))overrides[id]=value;else{const migrated=legacyAccent(value);if(migrated)overrides[id]=migrated}}catch{}applyAccent(currentAccent())}});
  apply(selected);applyAccent(currentAccent());
 });
})();
