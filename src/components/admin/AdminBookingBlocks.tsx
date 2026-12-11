"use client";

import { addDays, format } from "date-fns";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { describeBlock, WEEKDAY_LABELS } from "@/lib/bookings/blocks";
import { cn } from "@/lib/utils";
import type { BookingBlock, BookingBlockKind } from "@/lib/types";

/** Monday-first order for the weekday picker. */
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

interface Hours {
  openTime: string;
  closeTime: string;
  slotIntervalMinutes: number;
}

const DEFAULT_HOURS: Hours = {
  openTime: "11:30",
  closeTime: "21:30",
  slotIntervalMinutes: 30,
};

function timeOptions({ openTime, closeTime, slotIntervalMinutes }: Hours) {
  const toMinutes = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const options: string[] = [];
  const step = Math.max(5, slotIntervalMinutes);
  for (let m = toMinutes(openTime); m <= toMinutes(closeTime); m += step) {
    options.push(
      `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`,
    );
  }
  if (options[options.length - 1] !== closeTime) options.push(closeTime);
  return options;
}

export function AdminBookingBlocks() {
  const [blocks, setBlocks] = useState<BookingBlock[]>([]);
  const [hours, setHours] = useState<Hours>(DEFAULT_HOURS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [kind, setKind] = useState<BookingBlockKind>("weekly");
  const [date, setDate] = useState(format(addDays(new Date(), 1), "yyyy-MM-dd"));
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [allDay, setAllDay] = useState(false);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [reason, setReason] = useState("");

  const options = useMemo(() => timeOptions(hours), [hours]);

  const fetchBlocks = useCallback(async () => {
    try {
      const from = format(new Date(), "yyyy-MM-dd");
      const res = await fetch(`/api/admin/blocks?from=${from}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load blocks");
      setBlocks(data.blocks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load blocks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchBlocks);
    fetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const loc = data?.settings?.locations?.["finchley-road"];
        if (loc) {
          setHours({
            openTime: loc.openTime,
            closeTime: loc.closeTime,
            slotIntervalMinutes: loc.slotIntervalMinutes,
          });
        }
      })
      .catch(() => {});
  }, [fetchBlocks]);

  const effectiveStart = options.slice(0, -1).includes(startTime) ? startTime : options[0];
  const endOptions = options.filter((t) => t > effectiveStart);
  const effectiveEnd = endOptions.includes(endTime) ? endTime : endOptions[0];

  function toggleWeekday(day: number) {
    setWeekdays((current) =>
      current.includes(day) ? current.filter((d) => d !== day) : [...current, day],
    );
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          date: kind === "date" ? date : undefined,
          weekdays: kind === "weekly" ? weekdays : undefined,
          startTime: allDay ? undefined : effectiveStart,
          endTime: allDay ? undefined : effectiveEnd,
          validFrom: kind === "weekly" ? validFrom : undefined,
          validUntil: kind === "weekly" ? validUntil : undefined,
          reason: reason || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to add block");
      setReason("");
      setWeekdays([]);
      await fetchBlocks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add block");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this block? Guests will be able to book these times again.")) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/blocks?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      await fetchBlocks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setSaving(false);
    }
  }

  const today = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-4xl font-normal text-foreground">
          Blocked times
        </h2>
        <p className="mt-2 text-xl text-muted">
          Stop online bookings for part of a day, or for the same days and
          times every week — for staff training, private hire, or short staffing
        </p>
      </div>

      <form onSubmit={handleAdd} className="luxury-card p-8">
        <p className="label-caps">Add block</p>
        {error && (
          <p className="mt-4 border border-red-800/40 bg-red-950/25 px-5 py-3 text-lg text-red-200">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3" role="radiogroup" aria-label="Block type">
          {(
            [
              ["weekly", "Every week"],
              ["date", "One date"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={kind === value}
              onClick={() => setKind(value)}
              className={cn(
                "border px-5 py-2 text-lg transition-colors",
                kind === value
                  ? "border-gold bg-gold text-background"
                  : "border-gold/30 text-foreground hover:border-gold",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {kind === "date" ? (
            <label className="block">
              <span className="label-caps">Date</span>
              <input
                type="date"
                value={date}
                min={today}
                onChange={(e) => setDate(e.target.value)}
                className="luxury-input mt-3"
                required
              />
            </label>
          ) : (
            <>
              <fieldset className="sm:col-span-2">
                <legend className="label-caps">Days</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {WEEKDAY_ORDER.map((day) => (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={weekdays.includes(day)}
                      onClick={() => toggleWeekday(day)}
                      className={cn(
                        "min-w-16 border px-4 py-2 text-lg transition-colors",
                        weekdays.includes(day)
                          ? "border-gold bg-gold text-background"
                          : "border-gold/30 text-foreground hover:border-gold",
                      )}
                    >
                      {WEEKDAY_LABELS[day]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="label-caps">From (optional)</span>
                <input
                  type="date"
                  value={validFrom}
                  min={today}
                  onChange={(e) => setValidFrom(e.target.value)}
                  className="luxury-input mt-3"
                />
              </label>
              <label className="block">
                <span className="label-caps">Until (optional)</span>
                <input
                  type="date"
                  value={validUntil}
                  min={validFrom || today}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="luxury-input mt-3"
                />
              </label>
            </>
          )}

          <label className="flex items-center gap-3 sm:col-span-2">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="h-5 w-5 accent-gold"
            />
            <span className="text-lg text-foreground">Block the whole day</span>
          </label>

          {!allDay && (
            <>
              <label className="block">
                <span className="label-caps">Start</span>
                <select
                  value={effectiveStart}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="luxury-input mt-3"
                >
                  {options.slice(0, -1).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label-caps">End</span>
                <select
                  value={effectiveEnd}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="luxury-input mt-3"
                >
                  {endOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          <label className="block sm:col-span-2">
            <span className="label-caps">Reason (optional)</span>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Staff training, private hire…"
              className="luxury-input mt-3"
              maxLength={200}
            />
          </label>
        </div>

        <Button
          type="submit"
          disabled={saving || (kind === "weekly" && weekdays.length === 0)}
          className="mt-6"
        >
          {saving ? "Adding…" : "Add block"}
        </Button>
      </form>

      <div>
        <p className="label-caps">Active blocks</p>
        {loading ? (
          <p className="mt-4 text-xl text-muted">Loading…</p>
        ) : blocks.length === 0 ? (
          <div className="mt-4 luxury-card px-8 py-12 text-center text-xl text-muted">
            No blocked times
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {blocks.map((block) => (
              <li
                key={block.id}
                className="luxury-card flex flex-wrap items-center justify-between gap-4 p-6"
              >
                <div>
                  <p className="font-display text-2xl text-foreground">
                    {block.kind === "date" && block.date
                      ? `${format(new Date(`${block.date}T12:00:00`), "EEE d MMM yyyy")} ${
                          block.startTime && block.endTime
                            ? `${block.startTime} to ${block.endTime}`
                            : "all day"
                        }`
                      : describeBlock(block)}
                  </p>
                  {block.kind === "weekly" && (block.validFrom || block.validUntil) && (
                    <p className="mt-1 text-lg text-muted">
                      {block.validFrom ? `From ${block.validFrom}` : "Starting now"}
                      {block.validUntil ? ` until ${block.validUntil}` : ", no end date"}
                    </p>
                  )}
                  {block.reason && (
                    <p className="mt-2 text-lg text-muted">{block.reason}</p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleDelete(block.id)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
