const cors={
 'Access-Control-Allow-Origin':'*',
 'Access-Control-Allow-Headers':'apikey,content-type',
 'Access-Control-Allow-Methods':'POST,OPTIONS',
 'Cache-Control':'no-store'
};
const reply=(body,status=200)=>Response.json(body,{status,headers:cors});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const codePattern=/^[0-9a-f]{64}$/i;

export const createGuestRevealHandler=({url,serviceKey,fetchImpl=fetch,cryptoImpl=crypto})=>async request=>{
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(request.method!=='POST')return reply({error:'method_not_allowed'},405);
 if(!url||!serviceKey)return reply({error:'not_configured'},503);
 let body;
 try{body=await request.json()}catch{return reply({error:'invalid_request'},400)}
 const kind=body?.kind,id=body?.id,code=body?.code;
 if(!['colaborador','equipamento'].includes(kind)||!uuid.test(id||'')||!codePattern.test(code||''))return reply({error:'invalid_request'},400);
 try{
  const hash=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',new TextEncoder().encode(code.toLowerCase()))),byte=>byte.toString(16).padStart(2,'0')).join('');
  const headers={apikey:serviceKey,Authorization:'Bearer '+serviceKey};
  const invite=await fetchImpl(url+'/rest/v1/workos_guest_invites?'+new URLSearchParams({code_hash:'eq.'+hash,select:'scopes,expires_at,revoked_at',limit:'1'}),{headers});
  if(!invite.ok)return reply({error:'invite_unavailable'},502);
  const [grant]=await invite.json();
  if(!grant||grant.revoked_at||Date.parse(grant.expires_at)<=Date.now()||!grant.scopes?.includes(kind))return reply({error:'invalid_invite'},403);
  const record=await fetchImpl(url+'/rest/v1/workos_directory?'+new URLSearchParams({notion_id:'eq.'+id,kind:'eq.'+kind,select:'notion_id,profile',limit:'1'}),{headers});
  if(!record.ok)return reply({error:'directory_unavailable'},502);
  const [row]=await record.json();
  if(!row)return reply({error:'not_found'},404);
  const profile=row.profile??{};
  return reply({record:kind==='equipamento'
   ?{id:row.notion_id,login:profile.login??'',password:profile.password??'',ip:profile.ip??'',mac:profile.mac??'',ssh:profile.ssh??'',accessPort:profile.accessPort??'',location:profile.location??'',link:profile.link??''}
   :{id:row.notion_id,registration:profile.registration??null,birthday:profile.birthday??null,phone:profile.phone??null,residence:profile.residence??null}});
 }catch{return reply({error:'lookup_failed'},502)}
};
