import { createServerClient, isSupabaseConfigured } from "./client";
import { isMissingSupabaseTableError, isSupabaseConnectivityError } from "./errors";

export type SupabasePingResult =
  | { ok: true }
  | { ok: false; reason: "not_configured" | "unreachable" | "error"; detail: string };

/** Lightweight read to verify the project URL resolves and PostgREST responds. */
export async function pingSupabase(): Promise<SupabasePingResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, reason: "not_configured", detail: "Supabase env vars are unset" };
  }

  try {
    const supabase = createServerClient();
    const { error } = await supabase.from("bookings").select("id").limit(1);
    if (!error) return { ok: true };
    if (isMissingSupabaseTableError(error)) {
      return {
        ok: false,
        reason: "error",
        detail:
          "Supabase is reachable but booking tables are missing — run supabase/setup-complete.sql in the SQL Editor.",
      };
    }
    if (isSupabaseConnectivityError(error)) {
      return { ok: false, reason: "unreachable", detail: error.message };
    }
    return { ok: false, reason: "error", detail: error.message };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    if (isSupabaseConnectivityError(err) || isSupabaseConnectivityError({ message: detail })) {
      return { ok: false, reason: "unreachable", detail };
    }
    return { ok: false, reason: "error", detail };
  }
}