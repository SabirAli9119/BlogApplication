import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const paging = {
  page: z.coerce.number().int().min(1).max(10000).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
};

export const listLocationsSchema = z.object({
  query: z.object({
    q: z.string().trim().max(50).optional(),
    country: z.string().trim().max(60).optional(),
    consent: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
    ...paging,
  }),
});

// Looking at someone's location history requires saying why.
export const userHistorySchema = z.object({
  params: z.object({ id: objectId }),
  query: z.object({
    reason: z
      .string()
      .trim()
      .min(3, "Give a reason (at least 3 characters)")
      .max(500, "The reason is too long (max 500 characters)"),
    ...paging,
  }),
});