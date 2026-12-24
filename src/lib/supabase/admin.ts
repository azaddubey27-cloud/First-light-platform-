import { createClient as createSupabaseClient } from '@supabase/supabase-js';

// Create the privileged client only when an authorized server action needs it.
// Keeping initialization out of module scope prevents build-time crashes when
// optional ingestion credentials have not yet been configured.
export function getAdminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('Supabase server configuration is incomplete. Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  }
  return createSupabaseClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });
}
