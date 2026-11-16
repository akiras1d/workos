(()=>{
 const key='workos-theme',accentKey='workos-interface-accent';
 const palettes={red:{name:'Vermelho',hue:0,lightness:44},blue:{name:'Azul',hue:235,lightness:55},green:{name:'Verde',hue:145,lightness:28},yellow:{name:'Amarelo',hue:45,lightness:48},purple:{name:'Roxo',hue:270,lightness:45},orange:{name:'Laranja',hue:25,lightness:39},pink:{name:'Rosa',hue:330,lightness:43},cream:{name:'Creme',hue:42,lightness:90}};
 let accent='blue';
 try{const saved=localStorage.getItem(accentKey);if(Object.hasOwn(palettes,saved))accent=saved}catch{}
 let selected='light';
 try{selected=['dark','navy'].includes(localStorage.getItem(key))?'dark':'light'}catch{}
 const apply=value=>{selected=value;document.documentElement.dataset.theme=value;document.documentElement.style.colorScheme=value==='dark'?'dark':'light';document.querySelector('meta[name="theme-color"]')?.setAttribute('content',value==='dark'?'#070e1a':'#454238');try{localStorage.setItem(key,value)}catch{}document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===value)))};
 const applyAccent=value=>{
  if(!Object.hasOwn(palettes,value))return;
  accent=value;const palette=palettes[value],root=document.documentElement;
  root.dataset.accent=value;root.style.setProperty('--identity-hue',String(palette.hue));root.style.setProperty('--identity-level',palette.lightness+'%');root.style.setProperty('--identity-hover-level',(palette.lightness-5)+'%');root.style.setProperty('--identity-on',['yellow','cream'].includes(value)?'#111b32':'#ffffff');
  try{localStorage.setItem(accentKey,value)}catch{}
  document.querySelectorAll('[data-accent-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.accentChoice===value)));
  const toggle=document.getElementById('identity-toggle');if(toggle)toggle.setAttribute('aria-label','Cor da identidade visual: '+palette.name+'. Escolher outra cor');
  const status=document.getElementById('identity-status');if(status)status.textContent='Cor '+palette.name+' selecionada';
 };
 apply(selected);applyAccent(accent);
 document.addEventListener('DOMContentLoaded',()=>{
  const group=document.createElement('div');group.className='theme-control';group.setAttribute('role','group');group.setAttribute('aria-label','Aparência da interface');
  group.innerHTML='<button type="button" data-theme-choice="light" aria-label="Usar tema claro"><span aria-hidden="true">☀</span> Claro</button><button type="button" data-theme-choice="dark" aria-label="Usar tema escuro"><span aria-hidden="true">☾</span> Escuro</button><button type="button" id="identity-toggle" aria-expanded="false" aria-controls="identity-panel" title="Cor da identidade visual"><span class="identity-current" aria-hidden="true"></span><span class="identity-toggle-label">Cores</span></button><div id="identity-panel" class="identity-panel" hidden><h3>Cor da identidade visual</h3><p>Escolha a cor dos botões e destaques.</p><div class="identity-swatches" role="group" aria-label="Cores disponíveis">'+Object.entries(palettes).map(([id,palette])=>'<button type="button" data-accent-choice="'+id+'" aria-label="Usar identidade '+palette.name.toLowerCase()+'"><span class="identity-swatch" style="--swatch-hue:'+palette.hue+';--swatch-level:'+palette.lightness+'%" aria-hidden="true"></span><span class="palette-label">'+palette.name+'</span></button>').join('')+'</div></div><span id="identity-status" class="appearance-sr" aria-live="polite"></span>';
  document.body.append(group);
  const panel=document.getElementById('identity-panel'),toggle=document.getElementById('identity-toggle');
  const close=()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false')};
  group.addEventListener('click',event=>{
   const theme=event.target.closest('[data-theme-choice]');if(theme){apply(theme.dataset.themeChoice);return}
   const color=event.target.closest('[data-accent-choice]');if(color){applyAccent(color.dataset.accentChoice);close();toggle.focus();return}
   if(event.target.closest('#identity-toggle')){panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))}
  });
  document.addEventListener('click',event=>{if(!group.contains(event.target))close()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){close();toggle.focus()}});
  window.addEventListener('storage',event=>{if(event.key===key)apply(event.newValue==='dark'?'dark':'light');if(event.key===accentKey)applyAccent(Object.hasOwn(palettes,event.newValue)?event.newValue:'blue')});
  apply(selected);applyAccent(accent);
 });
})();
