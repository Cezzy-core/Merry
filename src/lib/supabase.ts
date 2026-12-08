import "server-only";
import { createClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors";

export function supabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new AppError(
      "Group creation isn't connected yet. The app owner needs to configure Supabase and apply the database schema.",
      503,
    );
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function appUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_URL;
  if (!configured) return "http://localhost:3000";
  return configured.startsWith("http") ? configured : `https://${configured}`;
}
