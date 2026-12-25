import {createGuestInviteHandler} from './handler.mjs';

Deno.serve(createGuestInviteHandler({
 url:Deno.env.get('SUPABASE_URL'),
 serviceKey:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
}));
