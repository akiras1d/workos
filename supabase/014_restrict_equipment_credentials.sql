-- Run immediately after the updated web/PWA bundle is deployed.
-- Prevent old and new browser clients from reading raw equipment credentials.
begin;
revoke select on public.workos_directory from authenticated;
commit;
