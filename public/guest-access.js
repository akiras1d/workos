const E=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};

export function createGuestAccess(verify,onLogin){
 const askCode=kind=>new Promise(resolve=>{
  const dialog=E('dialog',null,'equipment-confirm guest-confirm');
  const title=E('h2','Confirmar acesso');
  const help=E('p',kind==='equipamento'?'Os dados protegidos deste equipamento exigem uma conta pessoal ou um código de convite.':kind==='pagina'?'O conteúdo desta página exige uma conta pessoal ou um código de convite.':'Os dados pessoais deste colaborador exigem uma conta pessoal ou um código de convite.');
  const choices=E('div',null,'guest-confirm-choices');
  const personal=E('button','Entrar com conta pessoal','primary');personal.type='button';
  const continueWithout=E('button','Continuar sem uma conta','guest-confirm-continue');continueWithout.type='button';
  const cancel=E('button','Cancelar','guest-confirm-cancel');cancel.type='button';
  choices.append(personal,continueWithout,cancel);
  const form=E('form',null,'guest-confirm-code');form.hidden=true;
  const label=E('label','Código de convite');label.htmlFor='guest-invite-code';
  const input=E('input');input.id=label.htmlFor;input.type='text';input.required=true;input.maxLength=64;input.autocomplete='off';input.spellcheck=false;input.placeholder='Código recebido do responsável';
  const submit=E('button','Consultar uma vez','primary');submit.type='submit';
  form.append(label,input,submit);
  dialog.append(title,help,choices,form);document.body.append(dialog);
  const finish=(code=null)=>{input.value='';dialog.close();dialog.remove();resolve(code)};
  personal.onclick=()=>{finish();onLogin()};
  continueWithout.onclick=()=>{choices.hidden=true;form.hidden=false;input.focus()};
  cancel.onclick=()=>finish();
  dialog.oncancel=event=>{event.preventDefault();finish()};
  form.onsubmit=event=>{event.preventDefault();finish(input.value.trim())};
  dialog.showModal();personal.focus();
 });
 return {async reveal(kind,id){
  const code=await askCode(kind);if(!code)return null;
  try{return (await verify({kind,id,code})).record??null}
  catch(error){
   const toast=E('div',error.message||'Não foi possível confirmar o convite.','equipment-toast equipment-toast--error');
   toast.setAttribute('role','status');document.body.append(toast);setTimeout(()=>toast.remove(),5000);return null;
  }
 }};
}
