(function () {
 const root=document.documentElement;
 function apply(theme){
  const dark=theme==='dark';root.dataset.theme=dark?'dark':'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#081b30':'#082d50');
  document.querySelectorAll('[data-theme-toggle]').forEach(button=>{
   button.textContent=dark?'☀ Tema claro':'☾ Tema escuro';
   button.setAttribute('aria-pressed',String(dark));
   button.setAttribute('aria-label',dark?'Ativar tema claro':'Ativar tema azul escuro');
  });
 }
 apply(root.dataset.theme);
 document.querySelectorAll('[data-theme-toggle]').forEach(button=>button.addEventListener('click',()=>{
  const theme=root.dataset.theme==='dark'?'light':'dark';apply(theme);
  try{localStorage.setItem('workos-theme',theme);}catch{}
 }));
 window.addEventListener('storage',event=>{if(event.key==='workos-theme')apply(event.newValue);});
})();
