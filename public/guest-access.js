const E=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};

const storageKey='workos-guest-invite';
export function createGuestAccess(verify,onLogin,{storage=globalThis.localStorage,now=()=>Date.now(),onExpire,inviteRequest}={}){
 let expiryTimer;
 const clear=()=>{clearTimeout(expiryTimer);try{storage?.removeItem(storageKey)}catch{}};
 const schedule=deadline=>{clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>{clear();onExpire?.()},Math.max(0,deadline-now()));expiryTimer.unref?.()};
 const active=()=>{
  try{const saved=JSON.parse(storage?.getItem(storageKey)||'null');if(saved&&/^[0-9a-f]{64}$/i.test(saved.code)&&Number.isFinite(saved.expiresAt)&&saved.expiresAt>now()){schedule(saved.expiresAt);return saved.code}}catch{}
  clear();return null;
 };
 const remember=(code,expiresAt)=>{
  let startedAt=now();
  try{const saved=JSON.parse(storage?.getItem(storageKey)||'null');if(saved?.code===code&&Number.isFinite(saved.startedAt))startedAt=saved.startedAt}catch{}
  const deadline=Math.min(Date.parse(expiresAt),startedAt+86400000);
  if(!Number.isFinite(deadline)||deadline<=now()){clear();return;}
  try{storage?.setItem(storageKey,JSON.stringify({code,startedAt,expiresAt:deadline}));schedule(deadline)}catch{}
 };
 const askCode=kind=>new Promise(resolve=>{
  const dialog=E('dialog',null,'equipment-confirm guest-confirm');
  const title=E('h2','Confirmar acesso');
  const help=E('p',kind==='equipamento'?'Os dados protegidos deste equipamento exigem uma conta pessoal ou um código de convite.':kind==='pagina'?'O conteúdo desta página exige uma conta pessoal ou um código de convite.':'Os dados pessoais deste colaborador exigem uma conta pessoal ou um código de convite.');
  const choices=E('div',null,'guest-confirm-choices');
  const personal=E('button','Entrar com conta pessoal','primary');personal.type='button';
  const continueWithout=E('button','Continuar sem uma conta','guest-confirm-continue');continueWithout.type='button';
  const generate=E('button','Gerar meu código diário','guest-confirm-continue');generate.type='button';generate.hidden=!inviteRequest;
  const cancel=E('button','Cancelar','guest-confirm-cancel');cancel.type='button';
  choices.append(personal,continueWithout,generate,cancel);
  const form=E('form',null,'guest-confirm-code');form.hidden=true;
  const label=E('label','Código de convite');label.htmlFor='guest-invite-code';
  const input=E('input');input.id=label.htmlFor;input.type='text';input.required=true;input.maxLength=64;input.autocomplete='off';input.spellcheck=false;input.placeholder='Código recebido do responsável';
  const submit=E('button','Manter acesso por até 24 horas','primary');submit.type='submit';
  form.append(label,input,submit);
  const emailForm=E('form',null,'guest-confirm-code');emailForm.hidden=true;
  const emailLabel=E('label','Seu e-mail');emailLabel.htmlFor='guest-daily-email';
  const emailInput=E('input');emailInput.id=emailLabel.htmlFor;emailInput.type='email';emailInput.required=true;emailInput.autocomplete='email';emailInput.placeholder='voce@exemplo.com';
  const send=E('button','Enviar código para o e-mail','primary');send.type='submit';
  const back=E('button','Voltar','guest-confirm-cancel');back.type='button';emailForm.append(emailLabel,emailInput,send,back);
  const otpForm=E('form',null,'guest-confirm-code');otpForm.hidden=true;
  const otpLabel=E('label','Código recebido por e-mail');otpLabel.htmlFor='guest-daily-otp';
  const otpInput=E('input');otpInput.id=otpLabel.htmlFor;otpInput.type='text';otpInput.inputMode='numeric';otpInput.pattern='[0-9]{6,8}';otpInput.minLength=6;otpInput.maxLength=8;otpInput.required=true;otpInput.autocomplete='one-time-code';otpInput.placeholder='Código de 6 dígitos';
  const issue=E('button','Gerar código diário','primary');issue.type='submit';
  const backToEmail=E('button','Voltar','guest-confirm-cancel');backToEmail.type='button';otpForm.append(otpLabel,otpInput,issue,backToEmail);
  const issued=E('div',null,'guest-issued');issued.hidden=true;
  const issuedTitle=E('p','Seu código diário está pronto. Guarde-o para usar em outro dispositivo.');
  const issuedCode=E('input');issuedCode.readOnly=true;issuedCode.setAttribute('aria-label','Código diário gerado');
  const copy=E('button','Copiar código','guest-confirm-continue');copy.type='button';
  const use=E('button','Usar código agora','primary');use.type='button';
  issued.append(issuedTitle,issuedCode,copy,use);
  const message=E('p',null,'guest-confirm-message');message.setAttribute('role','status');message.setAttribute('aria-live','polite');
  dialog.append(title,help,choices,form,emailForm,otpForm,issued,message);document.body.append(dialog);
  const finish=(code=null)=>{input.value='';dialog.close();dialog.remove();resolve(code)};
  personal.onclick=()=>{finish();onLogin()};
  continueWithout.onclick=()=>{choices.hidden=true;form.hidden=false;input.focus()};
  generate.onclick=()=>{choices.hidden=true;emailForm.hidden=false;emailInput.focus()};
  back.onclick=()=>{emailForm.hidden=true;choices.hidden=false;message.textContent='';generate.focus()};
  backToEmail.onclick=()=>{otpForm.hidden=true;emailForm.hidden=false;message.textContent='';emailInput.focus()};
  cancel.onclick=()=>finish();
  dialog.oncancel=event=>{event.preventDefault();finish()};
  form.onsubmit=event=>{event.preventDefault();finish(input.value.trim())};
  emailForm.onsubmit=async event=>{event.preventDefault();send.disabled=true;message.textContent='Enviando…';try{await inviteRequest({action:'send',email:emailInput.value.trim()});emailForm.hidden=true;otpForm.hidden=false;message.textContent='Confira sua caixa de entrada e informe o código recebido.';otpInput.focus()}catch(error){message.textContent=error.message}finally{send.disabled=false}};
  otpForm.onsubmit=async event=>{event.preventDefault();issue.disabled=true;message.textContent='Confirmando e-mail…';try{const grant=await inviteRequest({action:'issue',email:emailInput.value.trim(),token:otpInput.value.trim()});otpForm.hidden=true;issued.hidden=false;issuedCode.value=grant.code;message.textContent='Válido até '+new Date(grant.expires_at).toLocaleString('pt-BR')+'.'}catch(error){message.textContent=error.message}finally{issue.disabled=false}};
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(issuedCode.value);message.textContent='Código copiado.'}catch{issuedCode.select();message.textContent='Selecione e copie o código exibido.'}};
  use.onclick=()=>finish(issuedCode.value);
  dialog.showModal();personal.focus();
 });
 active();
 return {clear,async reveal(kind,id){
  let code=active(),reused=Boolean(code);
  if(!code)code=await askCode(kind);
  if(!code)return null;
  try{const result=await verify({kind,id,code});remember(code,result.access_expires_at);return result.record??null}
  catch(error){
   if(error.code==='invalid_invite'){clear();if(reused)return this.reveal(kind,id)}
   const toast=E('div',error.message||'Não foi possível confirmar o convite.','equipment-toast equipment-toast--error');
   toast.setAttribute('role','status');document.body.append(toast);setTimeout(()=>toast.remove(),5000);return null;
  }
 }};
}
