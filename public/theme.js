(()=>{
 const key='workos-theme';
 let selected='light';
 try{selected=['dark','navy'].includes(localStorage.getItem(key))?'dark':'light'}catch{}
 const apply=value=>{selected=value;document.documentElement.dataset.theme=value;document.documentElement.dataset.accent='neutral';document.documentElement.style.colorScheme=value==='dark'?'dark':'light';document.querySelector('meta[name="theme-color"]')?.setAttribute('content',value==='dark'?'#000000':'#ffffff');try{localStorage.setItem(key,value)}catch{}document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===value)))};
 const moduleHues={red:0,blue:235,green:145,yellow:45,purple:270,orange:25,pink:330,cream:42,brown:28,gray:220};
 window.WorkOSAppearance={
  setModuleHover(element,module){
   if(!module)return;
   const accent=module.color;
   const hue=moduleHues[accent];
   const lightness=({yellow:48,cream:90,gray:35,green:28,brown:32,orange:39,red:44,blue:55,purple:45,pink:43}[accent]??52);
   if(hue==null)return;
   element.dataset.moduleHover=accent;
   element.style.setProperty('--module-hover-hue',String(hue));
   element.style.setProperty('--module-hover-level',lightness+'%');
  },
 };
 apply(selected);
 document.addEventListener('DOMContentLoaded',()=>{
  const group=document.createElement('div');
  group.className='theme-control';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Aparência da interface');
  group.innerHTML='<button type="button" data-theme-choice="light" aria-label="Usar tema claro"><span aria-hidden="true">☀</span> Claro</button><button type="button" data-theme-choice="dark" aria-label="Usar tema escuro"><span aria-hidden="true">☾</span> Escuro</button>';
  document.body.append(group);
  group.addEventListener('click',event=>{
   const button=event.target.closest('[data-theme-choice]');
   if(button)apply(button.dataset.themeChoice);
  });
  apply(selected);
 });
 window.addEventListener('storage',event=>{
  if(event.key===key)apply(event.newValue==='dark'?'dark':'light');
 });
})();
