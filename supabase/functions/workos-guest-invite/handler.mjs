const cors={
 'Access-Control-Allow-Origin':'*',
 'Access-Control-Allow-Headers':'apikey,content-type',
 'Access-Control-Allow-Methods':'POST,OPTIONS',
 'Cache-Control':'no-store'
};
const reply=(body,status=200)=>Response.json(body,{status,headers:cors});
const validEmail=value=>typeof value==='string'&&value.length<=254&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

export const createGuestInviteHandler=({url,serviceKey,fetchImpl=fetch})=>async request=>{
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(request.method!=='POST')return reply({error:'method_not_allowed'},405);
 if(!url||!serviceKey)return reply({error:'not_configured'},503);
 let body;
 try{body=await request.json()}catch{return reply({error:'invalid_request'},400)}
 const email=typeof body?.email==='string'?body.email.trim().toLowerCase():'';
 if(!validEmail(email))return reply({error:'invalid_email'},400);
 const headers={apikey:serviceKey,'Content-Type':'application/json'};
 try{
  if(body.action==='send'){
   const sent=await fetchImpl(url+'/auth/v1/otp',{method:'POST',headers,body:JSON.stringify({email,create_user:true})});
   if(sent.status===429)return reply({error:'rate_limited'},429);
   if(!sent.ok)return reply({error:'email_unavailable'},503);
   return reply({status:'sent'});
  }
  if(body.action!=='issue'||typeof body.token!=='string'||!/^[0-9]{6,8}$/.test(body.token))return reply({error:'invalid_request'},400);
  const verified=await fetchImpl(url+'/auth/v1/verify',{method:'POST',headers,body:JSON.stringify({type:'email',email,token:body.token})});
  if(verified.status===429)return reply({error:'rate_limited'},429);
  if(!verified.ok)return reply({error:'invalid_otp'},403);
  const identity=await verified.json();
  if(identity?.user?.email?.toLowerCase()!==email)return reply({error:'invalid_otp'},403);
  const issued=await fetchImpl(url+'/rest/v1/rpc/workos_issue_guest_invite_for_email',{
   method:'POST',headers:{...headers,Authorization:'Bearer '+serviceKey},body:JSON.stringify({p_email:email})
  });
  if(!issued.ok){
   const detail=await issued.json().catch(()=>({}));
   return reply({error:detail.message?.includes('daily_limit')?'daily_limit':'issue_failed'},detail.message?.includes('daily_limit')?429:502);
  }
  const [invite]=await issued.json();
  if(!invite?.invite_code||!invite?.invite_expires_at)return reply({error:'issue_failed'},502);
  return reply({code:invite.invite_code,expires_at:invite.invite_expires_at});
 }catch{return reply({error:'service_unavailable'},502)}
};
