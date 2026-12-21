import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://yespbcamhbodyhghfhfp.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_rWB_PQtr9a6NcK_XDnhPZw_VaVm_XKc';
export const VAPID_PUBLIC = 'BE5zWQtZDmj6s1th3BNviENMzwS-xP9DAFnVxPihMj-2fOwmXOXiFLFWh0n3s8nKWKPuJamH_bfQ2wTuD_7nEmU';
export const APP_URL = 'https://nykoliell.github.io/nico-planning/';

export const supa = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'np-auth' }
});
