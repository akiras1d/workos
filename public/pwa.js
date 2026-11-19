(()=>{
 let installPrompt=null;
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const applyMode=()=>document.documentElement.classList.toggle('pwa-mode',standalone());
 const setup=()=>{
  applyMode();
  const button=document.createElement('button');button.type='button';button.className='pwa-install-trigger';button.hidden=standalone();button.innerHTML='<span aria-hidden="true">↓</span> Instalar aplicativo';button.setAttribute('aria-label','Instalar WorkOS');
  const dialog=document.createElement('dialog');dialog.id='pwa-install-dialog';dialog.innerHTML='<h2>WorkOS sempre à mão.</h2><p>Instale o centro de operações para abri-lo como um aplicativo.</p><div class="pwa-instructions"><h3>Android</h3><p>No Chrome, abra o menu ⋮ e escolha <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</p><h3>iPhone ou iPad</h3><p>No Safari, toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.</p><h3>Computador</h3><p>No Chrome ou Edge, use a opção de instalação na barra de endereços ou no menu.</p></div><p>O conteúdo e a autenticação continuam dependendo de conexão com a internet. Nenhum dado da conta é armazenado no cache offline.</p><button type="button" class="primary" id="pwa-close">Entendi</button>';
  document.body.append(button,dialog);document.getElementById('pwa-close').onclick=()=>dialog.close();
  button.onclick=async()=>{if(!installPrompt){dialog.showModal();return}const prompt=installPrompt;installPrompt=null;try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')button.hidden=true}catch{dialog.showModal()}};
  window.addEventListener('appinstalled',()=>{installPrompt=null;button.hidden=true;dialog.close()});
  matchMedia('(display-mode: standalone)').addEventListener?.('change',applyMode);
 };
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;document.querySelector('.pwa-install-trigger')?.removeAttribute('hidden')});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
 if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(()=>{}));
})();
