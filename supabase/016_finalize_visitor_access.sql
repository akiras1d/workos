-- Run only after the new visitor frontend is published on main.
-- It removes the legacy direct read path used by the previous frontend.
begin;
revoke all on public.workos_pages from public,anon,authenticated;
drop policy if exists workos_member_read_pages on public.workos_pages;
commit;
