import { z } from "zod";
import { NOTIFICATION_TYPES } from "../constants/eventTypes.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const type = z.enum(Object.values(NOTIFICATION_TYPES));

export const listNotificationsSchema = z.object({
  query: z.object({
    unread: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
    type: type.optional(),
    page: z.coerce.number().int().min(1).max(10000).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  }),
});

export const notificationIdSchema = z.object({ params: z.object({ id: objectId }) });
export const readAllSchema = z.object({ body: z.object({ type: type.optional() }).default({}) });
export const clearSchema = z.object({ query: z.object({ scope: z.enum(["read", "all"]).optional() }) });