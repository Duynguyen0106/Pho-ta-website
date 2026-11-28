type SupabaseLikeError = {
  message?: string;
  code?: string;
};

/** PostgREST table/schema missing — safe to fall back to local defaults. */
export function isMissingSupabaseTableError(error: SupabaseLikeError): boolean {
  const message = error.message ?? "";
  return (
    error.code === "PGRST205" ||
    message.includes("Could not find the table") ||
    message.includes("site_settings") ||
    message.includes("blackout_dates")
  );
}

/** Network / DNS / TLS failures talking to Supabase — degrade gracefully when possible. */
export function isSupabaseConnectivityError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String((error as SupabaseLikeError).message)
        : String(error);
  const normalized = message.toLowerCase();
  return (
    normalized.includes("fetch failed") ||
    normalized.includes("failed to fetch") ||
    normalized.includes("network") ||
    normalized.includes("enotfound") ||
    normalized.includes("getaddrinfo") ||
    normalized.includes("econnrefused") ||
    normalized.includes("etimedout") ||
    normalized.includes("nxdomain")
  );
}