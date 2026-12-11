import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { getDataDir } from "./data-dir";
import {
  createServerClient,
  isSupabaseConfigured,
} from "../supabase/client";
import {
  isMissingSupabaseTableError,
  isSupabaseConnectivityError,
} from "../supabase/errors";
import type { BookingBlock, BookingBlockKind, LocationSlug } from "../types";

export const BLOCKS_TABLE_MISSING_MESSAGE =
  "The booking_blocks table is missing in Supabase. Run supabase/migrations/20251128150000_booking_blocks.sql in the SQL Editor.";

function blocksFile(): string {
  return path.join(getDataDir(), "booking-blocks.json");
}

let cache: BookingBlock[] | null = null;

function toHHmm(value: unknown): string | undefined {
  return typeof value === "string" && value ? value.slice(0, 5) : undefined;
}

function mapRow(row: Record<string, unknown>): BookingBlock {
  return {
    id: row.id as string,
    locationSlug: (row.location_slug as LocationSlug) || undefined,
    kind: row.kind as BookingBlockKind,
    date: (row.block_date as string) || undefined,
    weekdays: (row.weekdays as number[] | null) ?? undefined,
    startTime: toHHmm(row.start_time),
    endTime: toHHmm(row.end_time),
    validFrom: (row.valid_from as string) || undefined,
    validUntil: (row.valid_until as string) || undefined,
    reason: (row.reason as string) || undefined,
    createdAt: (row.created_at as string) || undefined,
  };
}

async function readLocal(): Promise<BookingBlock[]> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(blocksFile(), "utf-8");
    cache = JSON.parse(raw) as BookingBlock[];
  } catch {
    cache = [];
  }
  return cache;
}

async function writeLocal(blocks: BookingBlock[]): Promise<void> {
  cache = blocks;
  await fs.mkdir(getDataDir(), { recursive: true });
  await fs.writeFile(blocksFile(), JSON.stringify(blocks, null, 2));
}

/**
 * Blocks that can affect bookings on or after `from` (yyyy-MM-dd).
 * When `date` is given, only blocks relevant to that single day are returned.
 */
export async function listBlocks(filters?: {
  from?: string;
  date?: string;
}): Promise<BookingBlock[]> {
  const from = filters?.date ?? filters?.from;
  const to = filters?.date;

  let blocks: BookingBlock[];
  if (isSupabaseConfigured()) {
    const { data, error } = await createServerClient()
      .from("booking_blocks")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) {
      if (isMissingSupabaseTableError(error) || isSupabaseConnectivityError(error)) {
        console.warn("[block-store] booking_blocks unavailable, treating as no blocks");
        return [];
      }
      throw new Error(error.message);
    }
    blocks = (data ?? []).map(mapRow);
  } else {
    blocks = await readLocal();
  }

  return blocks.filter((block) => {
    if (block.kind === "date") {
      if (from && block.date && block.date < from) return false;
      if (to && block.date && block.date > to) return false;
      return true;
    }
    if (from && block.validUntil && block.validUntil < from) return false;
    if (to && block.validFrom && block.validFrom > to) return false;
    return true;
  });
}

export type CreateBlockInput = Omit<BookingBlock, "id" | "createdAt">;

export async function createBlock(input: CreateBlockInput): Promise<BookingBlock> {
  const isDate = input.kind === "date";
  const normalized: CreateBlockInput = {
    locationSlug: input.locationSlug,
    kind: input.kind,
    date: isDate ? input.date : undefined,
    weekdays: isDate ? undefined : [...new Set(input.weekdays ?? [])].sort(),
    startTime: input.startTime || undefined,
    endTime: input.endTime || undefined,
    validFrom: isDate ? undefined : input.validFrom || undefined,
    validUntil: isDate ? undefined : input.validUntil || undefined,
    reason: input.reason?.trim() || undefined,
  };

  if (isSupabaseConfigured()) {
    const { data, error } = await createServerClient()
      .from("booking_blocks")
      .insert({
        location_slug: normalized.locationSlug ?? null,
        kind: normalized.kind,
        block_date: normalized.date ?? null,
        weekdays: normalized.weekdays ?? null,
        start_time: normalized.startTime ? `${normalized.startTime}:00` : null,
        end_time: normalized.endTime ? `${normalized.endTime}:00` : null,
        valid_from: normalized.validFrom ?? null,
        valid_until: normalized.validUntil ?? null,
        reason: normalized.reason ?? null,
      })
      .select()
      .single();
    if (error) {
      if (isMissingSupabaseTableError(error)) {
        throw new Error(BLOCKS_TABLE_MISSING_MESSAGE);
      }
      throw new Error(error.message);
    }
    return mapRow(data);
  }

  const blocks = await readLocal();
  const entry: BookingBlock = {
    ...normalized,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  await writeLocal([...blocks, entry]);
  return entry;
}

export async function deleteBlock(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const { error } = await createServerClient()
      .from("booking_blocks")
      .delete()
      .eq("id", id);
    if (error) {
      if (isMissingSupabaseTableError(error)) {
        throw new Error(BLOCKS_TABLE_MISSING_MESSAGE);
      }
      throw new Error(error.message);
    }
    return true;
  }

  const blocks = await readLocal();
  const next = blocks.filter((b) => b.id !== id);
  if (next.length === blocks.length) return false;
  await writeLocal(next);
  return true;
}
