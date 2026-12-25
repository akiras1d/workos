-- Email ownership is checked by Supabase Auth before the Edge Function calls
-- this service-role-only issuer. Reissuing replaces the previous bearer code
-- without extending the original 24-hour window.
alter table public.workos_guest_invites
 add column if not exists recipient_email text;

create index if not exists workos_guest_invites_recipient_window_idx
 on public.workos_guest_invites(recipient_email,expires_at,created_at)
 where recipient_email is not null;

create or replace function public.workos_issue_guest_invite_for_email(p_email text)
returns table(invite_code text,invite_expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare
 normalized_email text := lower(trim(p_email));
 window_end timestamptz;
 issued_count integer;
 next_code text;
begin
 if length(normalized_email)>254 or normalized_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
  raise exception 'invalid_email';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(normalized_email,0));
 select min(i.expires_at) into window_end
 from public.workos_guest_invites i
 where i.recipient_email=normalized_email and i.expires_at>now()
   and i.created_at>now()-interval '24 hours';
 if window_end is null then window_end:=now()+interval '24 hours'; end if;
 select count(*) into issued_count from public.workos_guest_invites i
 where i.recipient_email=normalized_email and i.expires_at=window_end
   and i.created_at>now()-interval '24 hours';
 if issued_count>=5 then raise exception 'daily_limit'; end if;
 update public.workos_guest_invites i set revoked_at=now()
 where i.recipient_email=normalized_email and i.expires_at>now() and i.revoked_at is null;
 next_code:=encode(extensions.gen_random_bytes(32),'hex');
 insert into public.workos_guest_invites(label,recipient_email,code_hash,expires_at)
 values('Autoemitido',normalized_email,encode(extensions.digest(next_code,'sha256'),'hex'),window_end);
 return query select next_code,window_end;
end $$;
revoke all on function public.workos_issue_guest_invite_for_email(text) from public,anon,authenticated;
grant execute on function public.workos_issue_guest_invite_for_email(text) to service_role;
