#!/usr/bin/env node
/**
 * Apply supabase/setup-complete.sql via Supabase Management API.
 * Requires SUPABASE_ACCESS_TOKEN (sbp_...) with project access.
 */
import { readFileSync } from "fs";

const ref = process.env.SUPABASE_PROJECT_REF ?? "rabjquyhkddwroxjsdcl";
const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
if (!token) {
  console.error("SUPABASE_ACCESS_TOKEN is required");
  process.exit(1);
}

const sql = readFileSync("supabase/setup-complete.sql", "utf8");

/** Split on semicolons outside of dollar-quoted bodies (setup uses $$ ... $$). */
function splitStatements(source) {
  const statements = [];
  let current = "";
  let inDollar = false;
  let dollarTag = "";

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    current += ch;

    if (!inDollar && ch === "$" && source[i + 1] === "$") {
      const match = source.slice(i).match(/^\$\$|\$[a-zA-Z_][\w]*\$/);
      if (match) {
        inDollar = true;
        dollarTag = match[0];
        i += dollarTag.length - 1;
        current = current.slice(0, -1) + dollarTag;
        continue;
      }
    } else if (inDollar) {
      if (source.slice(i).startsWith(dollarTag)) {
        inDollar = false;
        i += dollarTag.length - 1;
        current += dollarTag.slice(1);
        continue;
      }
    } else if (ch === ";" && !inDollar) {
      const trimmed = current.trim().replace(/;$/, "").trim();
      if (trimmed && !trimmed.startsWith("--")) {
        statements.push(trimmed);
      }
      current = "";
    }
  }

  const tail = current.trim();
  if (tail && !tail.startsWith("--")) {
    statements.push(tail.replace(/;$/, "").trim());
  }

  return statements.filter(Boolean);
}

async function runQuery(query) {
  const res = await fetch(
    `https://api.supabase.com/v1/projects/${ref}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    },
  );
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${body.slice(0, 500)}`);
  }
  return body;
}

const statements = splitStatements(sql);
console.log(`Applying ${statements.length} statements to ${ref}...`);

for (let i = 0; i < statements.length; i++) {
  const preview = statements[i].replace(/\s+/g, " ").slice(0, 72);
  process.stdout.write(`  [${i + 1}/${statements.length}] ${preview}... `);
  try {
    await runQuery(statements[i]);
    console.log("ok");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
  if (
      msg.includes("already exists") ||
      msg.includes("duplicate") ||
      msg.includes("42710")
    ) {
      console.log("skip (exists)");
      continue;
    }
    console.log("FAIL");
    console.error(msg);
    process.exit(1);
  }
}

console.log("Done.");