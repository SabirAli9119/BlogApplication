import { Router } from "express";
import * as c from "../controllers/adminLocation.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAdmin, requirePermission } from "../middleware/authorize.middleware.js";
import { PERMISSIONS as P } from "../constants/permissions.js";
import { listLocationsSchema, userHistorySchema } from "../validators/adminLocation.validator.js";

const router = Router();

// restricted access: a logged-in admin who holds users:view_location, and nothing is cached
router.use(authenticate, requireAdmin, requirePermission(P.USERS_VIEW_LOCATION));
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/", validate(listLocationsSchema), c.list);
router.get("/users/:id/history", validate(userHistorySchema), c.userHistory);

export default router;