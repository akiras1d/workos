-- Keep every newly issued visitor invite within one day of issuance.
create or replace function public.workos_issue_guest_invite(
 p_label text, p_expires_at timestamptz default now()+interval '24 hours'
) returns text language plpgsql security definer set search_path='' as $$
declare code text;
begin
 if length(trim(p_label)) < 2 or p_expires_at <= now() or p_expires_at > now()+interval '24 hours' then
  raise exception 'Invalid label or expiry';
 end if;
 code := encode(extensions.gen_random_bytes(32),'hex');
 insert into public.workos_guest_invites(label,code_hash,expires_at)
 values(trim(p_label),encode(extensions.digest(code,'sha256'),'hex'),p_expires_at);
 return code;
end $$;
revoke all on function public.workos_issue_guest_invite(text,timestamptz) from public,anon,authenticated;
grant execute on function public.workos_issue_guest_invite(text,timestamptz) to service_role;
