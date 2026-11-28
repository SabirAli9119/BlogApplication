import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const flag = z.boolean().optional();

// Only these fields can be changed. Consent fields and anything else are silently dropped.
export const updatePreferencesSchema = z.object({
  body: z.object({
    blogging: z
      .object({
        favoriteCategories: z.array(objectId).max(10).optional(),
        topics: z
          .array(
            z
              .string()
              .trim()
              .toLowerCase()
              .min(1)
              .max(40)
              .regex(/^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u, "Topics can contain letters, numbers, spaces and hyphens")
          )
          .max(10)
          .optional(),
        contentLanguage: z
          .string()
          .trim()
          .regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/, "Use a language code like en or pt-BR")
          .optional(),
        reading: z
          .object({
            fontSize: z.enum(["small", "medium", "large"]).optional(),
            theme: z.enum(["light", "dark", "system"]).optional(),
          })
          .optional(),
      })
      .optional(),
    notifications: z
      .object({
        email: flag, push: flag, newFollower: flag, likes: flag,
        comments: flag, mentions: flag, announcements: flag,
      })
      .optional(),
    privacy: z
      .object({
        profileVisibility: z.enum(["public", "private"]).optional(),
        allowFollowers: flag,
        allowMessages: flag,
        allowDiscovery: flag,
        allowLocationSharing: flag,
        showActivity: flag,
        showCountryPublic: flag,
        showCityPublic: flag,
      })
      .optional(),
    cookies: z.object({ analytics: flag, marketing: flag }).optional(),
  }),
});