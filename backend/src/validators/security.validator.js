import { z } from "zod";
import { EVENTS } from "../constants/eventTypes.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const dateRule = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
  .refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date");
const bool = z.enum(["true", "false"]).transform((v) => v === "true");
const paging = {
  page: z.coerce.number().int().min(1).max(10000).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
};
const orderedDates = (q) => !q.from || !q.to || q.from <= q.to;
const orderedMessage = { message: "The start date must not be after the end date", path: ["from"] };

export const activityQuerySchema = z.object({
  query: z
    .object({
      event: z.enum(Object.values(EVENTS)).optional(),
      result: z.enum(["success", "failure"]).optional(),
      from: dateRule.optional(),
      to: dateRule.optional(),
      ...paging,
    })
    .refine(orderedDates, orderedMessage),
});

export const loginHistoryQuerySchema = z.object({
  query: z
    .object({
      success: bool.optional(),
      suspicious: bool.optional(),
      from: dateRule.optional(),
      to: dateRule.optional(),
      ...paging,
    })
    .refine(orderedDates, orderedMessage),
});

export const loginIdParamSchema = z.object({ params: z.object({ id: objectId }) });