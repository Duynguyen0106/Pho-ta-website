import { NextResponse } from "next/server";
import { getEnvStatus } from "@/lib/env";
import { isUsingLocalStore } from "@/lib/db/store";
import { pingSupabase } from "@/lib/supabase/ping";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export async function GET() {
  const env = getEnvStatus();
  const warnings = [...env.warnings];

  let databaseReachable: boolean | null = null;
  if (isSupabaseConfigured()) {
    const ping = await pingSupabase();
    databaseReachable = ping.ok;
    if (!ping.ok) {
      warnings.push(
        `Supabase is not reachable (${ping.reason}): ${ping.detail}. Online booking cannot save until the project URL and keys are fixed.`,
      );
    }
  }

  return NextResponse.json({
    status: databaseReachable === false ? "degraded" : "ok",
    timestamp: new Date().toISOString(),
    storage: isUsingLocalStore() ? "local" : "supabase",
    databaseReachable,
    services: {
      database: env.database,
      email: env.email,
      sms: env.sms,
      admin: env.admin,
      cron: env.cron,
    },
    productionReady: env.productionReady && databaseReachable !== false,
    warnings,
  });
}
