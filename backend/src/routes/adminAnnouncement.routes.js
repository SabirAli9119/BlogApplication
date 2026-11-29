import { Router } from "express";
import * as c from "../controllers/adminAnnouncement.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAdmin, requirePermission } from "../middleware/authorize.middleware.js";
import { announcementLimiter } from "../middleware/rateLimiter.middleware.js";
import { PERMISSIONS as P } from "../constants/permissions.js";
import { announcementSchema } from "../validators/adminAnnouncement.validator.js";

const router = Router();

const noStore = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};

router.post(
  "/announcements",
  authenticate, requireAdmin, requirePermission(P.SETTINGS_MANAGE), noStore,
  announcementLimiter,
  validate(announcementSchema),
  c.send
);

export default router;