import type { BookingBlock, LocationSlug } from "../types";

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Weekday from a yyyy-MM-dd string, independent of the server time zone. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function appliesToLocation(block: BookingBlock, locationSlug?: LocationSlug) {
  return !block.locationSlug || !locationSlug || block.locationSlug === locationSlug;
}

/** True when the block covers this date (ignoring time of day). */
export function blockAppliesOnDate(block: BookingBlock, date: string): boolean {
  if (block.kind === "date") return block.date === date;
  if (block.validFrom && date < block.validFrom) return false;
  if (block.validUntil && date > block.validUntil) return false;
  return (block.weekdays ?? []).includes(weekdayOf(date));
}

function coversTime(block: BookingBlock, time: string): boolean {
  if (!block.startTime || !block.endTime) return true;
  return time >= block.startTime && time < block.endTime;
}

export function findBlockForSlot(
  blocks: BookingBlock[],
  date: string,
  time: string,
  locationSlug?: LocationSlug,
): BookingBlock | undefined {
  const hhmm = time.slice(0, 5);
  return blocks.find(
    (block) =>
      appliesToLocation(block, locationSlug) &&
      blockAppliesOnDate(block, date) &&
      coversTime(block, hhmm),
  );
}

export function isSlotBlocked(
  blocks: BookingBlock[],
  date: string,
  time: string,
  locationSlug?: LocationSlug,
): boolean {
  return Boolean(findBlockForSlot(blocks, date, time, locationSlug));
}

export function describeBlock(block: BookingBlock): string {
  const when =
    block.startTime && block.endTime
      ? `${block.startTime} to ${block.endTime}`
      : "all day";
  if (block.kind === "date") {
    return `${block.date} ${when}`;
  }
  const days = [...(block.weekdays ?? [])]
    .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    .map((d) => WEEKDAY_LABELS[d])
    .join(", ");
  return `Every ${days} ${when}`;
}
