import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function configuredClient() {
  if (!url || !key || /YOUR_PROJECT|YOUR_PUBLIC_KEY/.test(`${url} ${key}`))
    return null;
  try {
    return createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  } catch {
    // Invalid local environment values must not prevent the demo from opening.
    return null;
  }
}

export const supabase = configuredClient();
