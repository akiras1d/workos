const originHeaders={
 'Access-Control-Allow-Origin':'*',
 'Access-Control-Allow-Headers':'authorization,apikey,content-type',
 'Access-Control-Allow-Methods':'POST,OPTIONS',
 'Cache-Control':'no-store'
};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...originHeaders,'Content-Type':'application/json; charset=utf-8'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),char=>char.charCodeAt(0));
const sessionId=token=>{try{return JSON.parse(new TextDecoder().decode(decode(token.split('.')[1]))).session_id||null}catch{return null}};

export const createHandler=({url,serviceKey,anonKey,fetchImpl=fetch,cryptoImpl=crypto})=>async request=>{
 if(request.method==='OPTIONS')return new Response(null,{headers:originHeaders});
 if(request.method!=='POST')return reply({error:'method_not_allowed'},405);
 if(!url||!serviceKey||!anonKey)return reply({error:'not_configured'},503);
 const token=request.headers.get('Authorization')?.replace(/^Bearer\s+/i,'');
 if(!token)return reply({error:'unauthorized'},401);
 let body;
 try{body=await request.json()}catch{return reply({error:'invalid_request'},400)}
 if(typeof body.equipmentId!=='string'||!uuid.test(body.equipmentId))return reply({error:'invalid_request'},400);
 const byPassword=typeof body.password==='string'&&!!body.password&&typeof body.remember==='boolean';
 const byGrant=typeof body.unlockToken==='string'&&!!body.unlockToken;
 if(byPassword===byGrant)return reply({error:'invalid_request'},400);
 try{
  const userResponse=await fetchImpl(url+'/auth/v1/user',{headers:{apikey:anonKey,Authorization:'Bearer '+token}});
  if(!userResponse.ok)return reply({error:'unauthorized'},401);
  const user=await userResponse.json();
  if(typeof user.id!=='string'||typeof user.email!=='string')return reply({error:'unauthorized'},401);
  const serviceHeaders={apikey:serviceKey,Authorization:'Bearer '+serviceKey};
  const memberResponse=await fetchImpl(url+'/rest/v1/workos_members?user_id=eq.'+encodeURIComponent(user.id)+'&select=user_id&limit=1',{headers:serviceHeaders});
  if(!memberResponse.ok)return reply({error:'member_check_failed'},502);
  if(!(await memberResponse.json()).length)return reply({error:'forbidden'},403);
  const session=sessionId(token);
  const key=await cryptoImpl.subtle.importKey('raw',new TextEncoder().encode(serviceKey),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  let unlockToken=null;
  if(byGrant){
   try{
    const [payload,signature,...extra]=body.unlockToken.split('.');
    if(extra.length||!payload||!signature||!session)return reply({error:'unlock_expired'},403);
    const valid=await cryptoImpl.subtle.verify('HMAC',key,decode(signature),new TextEncoder().encode(payload));
    const grant=JSON.parse(new TextDecoder().decode(decode(payload)));
    if(!valid||grant.userId!==user.id||grant.sessionId!==session)return reply({error:'unlock_expired'},403);
   }catch{return reply({error:'unlock_expired'},403)}
  }else{
   const confirmation=await fetchImpl(url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:anonKey,'Content-Type':'application/json'},body:JSON.stringify({email:user.email,password:body.password})});
   if(!confirmation.ok)return reply({error:'invalid_password'},403);
   const validated=await confirmation.json();
   if(validated.user?.id!==user.id)return reply({error:'invalid_password'},403);
   if(body.remember){
    if(!session)return reply({error:'session_unavailable'},400);
    const payload=encode(new TextEncoder().encode(JSON.stringify({userId:user.id,sessionId:session})));
    const signature=encode(new Uint8Array(await cryptoImpl.subtle.sign('HMAC',key,new TextEncoder().encode(payload))));
    unlockToken=payload+'.'+signature;
   }
  }
  const params=new URLSearchParams({kind:'eq.equipamento',notion_id:'eq.'+body.equipmentId,select:'notion_id,profile',limit:'1'});
  const response=await fetchImpl(url+'/rest/v1/workos_directory?'+params,{headers:serviceHeaders});
  if(!response.ok)return reply({error:'directory_unavailable'},502);
  const rows=await response.json();
  const credentials=rows.map(row=>({id:row.notion_id,login:String(row.profile?.login??''),password:String(row.profile?.password??'')}));
  return reply({credentials,unlockToken});
 }catch{return reply({error:'unavailable'},502)}
};
