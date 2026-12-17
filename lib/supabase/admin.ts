import { createClient } from "@supabase/supabase-js";

/** Client avec la clé service : uniquement côté serveur, pour la synchro. Ne jamais l'exposer au navigateur. */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
