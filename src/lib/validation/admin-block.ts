import { z } from "zod";

const timeRegex = /^\d{2}:\d{2}$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalTime = z
  .string()
  .regex(timeRegex)
  .optional()
  .or(z.literal("").transform(() => undefined));

const optionalDate = z
  .string()
  .regex(dateRegex)
  .optional()
  .or(z.literal("").transform(() => undefined));

export const adminCreateBlockSchema = z
  .object({
    kind: z.enum(["date", "weekly"]),
    locationSlug: z.literal("finchley-road").optional(),
    date: optionalDate,
    weekdays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
    startTime: optionalTime,
    endTime: optionalTime,
    validFrom: optionalDate,
    validUntil: optionalDate,
    reason: z.string().max(200).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.kind === "date" && !data.date) {
      ctx.addIssue({ code: "custom", path: ["date"], message: "Pick a date for a one-off block" });
    }
    if (data.kind === "weekly" && !data.weekdays?.length) {
      ctx.addIssue({ code: "custom", path: ["weekdays"], message: "Pick at least one day of the week" });
    }
    if (Boolean(data.startTime) !== Boolean(data.endTime)) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "Set both a start and end time, or block the whole day" });
    }
    if (data.startTime && data.endTime && data.endTime <= data.startTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "End time must be after start time" });
    }
    if (data.validFrom && data.validUntil && data.validUntil < data.validFrom) {
      ctx.addIssue({ code: "custom", path: ["validUntil"], message: "'Until' must be on or after 'From'" });
    }
  });

export type AdminCreateBlockInput = z.infer<typeof adminCreateBlockSchema>;
