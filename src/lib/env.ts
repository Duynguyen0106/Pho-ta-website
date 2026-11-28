import {
  isEmailConfigured,
  isUsingResendTestDomain,
  resolveEmailProvider,
  resolveResendApiKey,
} from "./notifications/config";
import { resolveAdminPassword } from "./auth/config";
import { isSupabaseConfigured } from "./supabase/client";
import { isUsingDefaultSupabaseConfig } from "./supabase/config";

const WEAK_ADMIN = new Set(["123456", "password", "admin", "change-me"]);

export type ServiceStatus = "configured" | "missing" | "dev_fallback";

export interface EnvStatus {
  nodeEnv: string;
  database: ServiceStatus;
  email: ServiceStatus;
  emailProvider: "resend" | "smtp" | "none";
  sms: ServiceStatus;
  admin: ServiceStatus;
  adminSecure: boolean;
  cron: ServiceStatus;
  productionReady: boolean;
  warnings: string[];
}

export function getEnvStatus(): EnvStatus {
  const warnings: string[] = [];

  const hasSupabase = isSupabaseConfigured();
  const hasSupabaseEnv = !isUsingDefaultSupabaseConfig();
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const emailProvider = resolveEmailProvider();
  const hasEmail = isEmailConfigured();
  const hasSms = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER,
  );
  const hasCronSecret = Boolean(process.env.CRON_SECRET);
  const isProd = process.env.NODE_ENV === "production";

  if (isProd && hasSupabase && !hasSupabaseEnv) {
    warnings.push(
      "Using embedded Supabase defaults — set NEXT_PUBLIC_SUPABASE_* in Vercel to override.",
    );
  }
  if (isProd && hasSupabase && !hasServiceRole) {
    warnings.push(
      "Using publishable key only — add SUPABASE_SERVICE_ROLE_KEY for production, or ensure rls-policies.sql is applied.",
    );
  }
  if (isProd && !hasEmail) {
    warnings.push(
      "Email is not configured — set SMTP or Resend env vars to send confirmations.",
    );
  }
  if (
    isProd &&
    emailProvider === "resend" &&
    isUsingResendTestDomain()
  ) {
    warnings.push(
      "Resend test domain active — verify photarestaurants.com on Resend, or switch to SMTP for guest emails.",
    );
  }
  if (isProd && !hasSms) {
    warnings.push("Twilio is not configured — SMS confirmations and reminders will not be sent.");
  }
  if (isProd && !hasCronSecret) {
    warnings.push("CRON_SECRET is not set — reminder endpoint is unprotected.");
  }

  let adminSecure = true;
  if (isProd) {
    const hasSessionSecret = Boolean(process.env.ADMIN_SESSION_SECRET?.trim());
    let adminPwd = "";
    try {
      adminPwd = resolveAdminPassword();
    } catch {
      adminSecure = false;
      warnings.push(
        "ADMIN_PASSWORD is missing or invalid — set a strong password on the Worker.",
      );
    }
    if (adminPwd && WEAK_ADMIN.has(adminPwd)) {
      adminSecure = false;
      warnings.push(
        "ADMIN_PASSWORD is a known weak value — change it in Worker secrets.",
      );
    }
    if (!hasSessionSecret && adminPwd.length < 12) {
      adminSecure = false;
      warnings.push(
        "Set ADMIN_SESSION_SECRET (16+ chars) on the Worker for secure admin sessions.",
      );
    }
  }

  return {
    nodeEnv: process.env.NODE_ENV ?? "development",
    database: hasSupabase ? "configured" : "dev_fallback",
    email: hasEmail ? "configured" : "dev_fallback",
    emailProvider,
    sms: hasSms ? "configured" : "dev_fallback",
    admin: adminSecure ? "configured" : "missing",
    adminSecure,
    cron: hasCronSecret ? "configured" : "missing",
    productionReady: isProd
      ? hasSupabase &&
        hasServiceRole &&
        hasEmail &&
        hasSms &&
        hasCronSecret &&
        adminSecure
      : true,
    warnings,
  };
}
