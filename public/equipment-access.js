export const eyeIcon=visible=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>'+(!visible?'<path d="M3 21 21 3"/>':'')+'</svg>';
const E=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};

export function createEquipmentAccess(verify){
 const grantKey='workos-equipment-unlock';let toastTimer=0,notice=null,toastHost=null;
 const toast=(message,kind='info',duration=5000)=>{
  clearTimeout(toastTimer);notice?.remove();notice=E('div',message,'equipment-toast equipment-toast--'+kind);
  notice.setAttribute('role','status');(toastHost||document.body).append(notice);
  toastTimer=setTimeout(()=>{notice?.remove();notice=null},duration);
 };
 const confirmPassword=()=>new Promise(resolve=>{
  const dialog=E('dialog',null,'equipment-confirm');
  toastHost=dialog;if(notice)dialog.append(notice);
  const form=E('form',null,'equipment-confirm-form');form.method='dialog';
  const title=E('h2','Confirmar identidade'),help=E('p','Digite sua senha de login para consultar as credenciais deste equipamento.');
  const label=E('label','Senha de login');const field=E('div',null,'equipment-password-field'),input=E('input'),eye=E('button',null,'equipment-password-eye');eye.innerHTML=eyeIcon(false);
  input.type='password';input.required=true;input.autocomplete='current-password';label.htmlFor='equipment-confirm-password';input.id=label.htmlFor;
  eye.type='button';eye.setAttribute('aria-label','Mostrar senha');eye.onclick=()=>{const shown=input.type==='password';input.type=shown?'text':'password';eye.innerHTML=eyeIcon(shown);eye.setAttribute('aria-label',shown?'Ocultar senha':'Mostrar senha')};
  field.append(input,eye);
  const rememberLabel=E('label',null,'equipment-remember'),remember=E('input');remember.type='checkbox';rememberLabel.append(remember,E('span','Manter acesso nesta sessão'));
  const actions=E('div',null,'equipment-confirm-actions'),cancel=E('button','Cancelar'),submit=E('button','Confirmar','primary');cancel.type='button';submit.type='submit';
  actions.append(cancel,submit);form.append(title,help,label,field,rememberLabel,actions);dialog.append(form);document.body.append(dialog);
  const finish=value=>{toastHost=null;if(notice)document.body.append(notice);dialog.close();dialog.remove();resolve(value)};
  cancel.onclick=()=>finish(null);dialog.oncancel=event=>{event.preventDefault();finish(null)};
  form.onsubmit=event=>{event.preventDefault();finish({password:input.value,remember:remember.checked});input.value=''};
  dialog.showModal();input.focus();
 });
 return {
  clear(){sessionStorage.removeItem(grantKey);clearTimeout(toastTimer);notice?.remove();notice=null},
  async reveal(equipmentId){
   const grant=sessionStorage.getItem(grantKey);
   if(grant){try{const data=await verify({unlockToken:grant,equipmentId});return data.credentials.find(item=>item.id===equipmentId)||null}catch{sessionStorage.removeItem(grantKey)}}
   toast('Confirme sua senha para ver credenciais sensíveis.','info',5000);
   await new Promise(resolve=>setTimeout(resolve,950));
   const confirmation=await confirmPassword();if(!confirmation)return null;
   try{
    const result=await verify({...confirmation,equipmentId});
    if(confirmation.remember&&result.unlockToken)sessionStorage.setItem(grantKey,result.unlockToken);
    const credential=result.credentials.find(item=>item.id===equipmentId);
    if(!credential)throw Error('Credenciais indisponíveis para este equipamento.');
    toast(confirmation.remember?'Identidade confirmada. Acesso liberado nesta sessão. Ao entrar novamente, confirme sua senha.':'Identidade confirmada. Acesso liberado para esta consulta.','success',5000);
    return credential;
   }catch(error){toast(error.message||'Não foi possível confirmar sua identidade.','error',5000);return null}
   finally{confirmation.password=''}
  }
 };
}
