import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const place = z.string().trim().max(60).optional();

export const consentSchema = z.object({
  body: z.object({ granted: z.boolean(), deleteHistory: z.boolean().optional() }),
});

// "browser": coordinates from the browser's geolocation (place names are optional extras)
// "manual": the user picked a place themselves (no coordinates)
export const updateLocationSchema = z.object({
  body: z.discriminatedUnion("source", [
    z.object({
      source: z.literal("browser"),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      accuracy: z.number().min(0).max(100000).optional(),
      country: place,
      state: place,
      city: place,
    }),
    z.object({
      source: z.literal("manual"),
      country: z.string().trim().min(2, "Choose a country").max(60),
      state: place,
      city: place,
    }),
  ]),
});

export const historyQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).max(10000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
});

export const recordIdParamSchema = z.object({ params: z.object({ id: objectId }) });