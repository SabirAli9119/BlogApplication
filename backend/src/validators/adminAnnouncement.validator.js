import { z } from "zod";

export const announcementSchema = z.object({
  body: z
    .object({
      message: z.string().trim().min(3, "Write at least 3 characters").max(300, "Announcements can be up to 300 characters"),
      audience: z.enum(["all", "admins", "users"]),
      usernames: z.array(z.string().trim().toLowerCase().min(3).max(20)).min(1).max(50).optional(),
    })
    .refine((d) => d.audience !== "users" || Boolean(d.usernames?.length), {
      message: "List the usernames to send this to",
      path: ["usernames"],
    }),
});