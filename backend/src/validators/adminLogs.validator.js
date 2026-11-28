import { z } from "zod";
import { EVENTS } from "../constants/eventTypes.js";

export { analyticsQuerySchema as summaryQuerySchema } from "./dashboard.validator.js";
export { reasonOnlySchema as revokeSessionSchema } from "./admin.validator.js";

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
const dates = { from: dateRule.optional(), to: dateRule.optional() };

export const activityLogsQuerySchema = z.object({
  query: z
    .object({
      user: z.string().trim().max(50).optional(), // a username or a user id
      event: z.enum(Object.values(EVENTS)).optional(),
      result: z.enum(["success", "failure"]).optional(),
      ...dates,
      ...paging,
    })
    .refine(orderedDates, orderedMessage),
});

export const adminLoginHistoryQuerySchema = z.object({
  query: z
    .object({
      user: z.string().trim().max(50).optional(),
      success: bool.optional(),
      suspicious: bool.optional(),
      ...dates,
      ...paging,
    })
    .refine(orderedDates, orderedMessage),
});

export const auditQuerySchema = z.object({
  query: z
    .object({
      admin: z.string().trim().max(50).optional(), // who did it
      targetUser: z.string().trim().max(50).optional(), // who it was done to
      action: z.string().trim().max(60).optional(), // "user.suspend", or "user." for every user action
      targetType: z.string().trim().max(30).optional(),
      ...dates,
      ...paging,
    })
    .refine(orderedDates, orderedMessage),
});

export const auditIdSchema = z.object({ params: z.object({ id: objectId }) });