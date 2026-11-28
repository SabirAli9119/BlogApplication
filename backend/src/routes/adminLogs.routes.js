import { Router } from "express";
import * as c from "../controllers/adminLogs.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAdmin, requirePermission } from "../middleware/authorize.middleware.js";
import { PERMISSIONS as P } from "../constants/permissions.js";
import {
  activityLogsQuerySchema, adminLoginHistoryQuerySchema, auditQuerySchema, auditIdSchema,
  summaryQuerySchema, revokeSessionSchema,
} from "../validators/adminLogs.validator.js";

const router = Router();

const noStore = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};
// logged-in admin + the specific permission, and nothing is cached
const guard = (permission) => [authenticate, requireAdmin, requirePermission(permission), noStore];

router.get("/activity-logs/summary", guard(P.LOGS_VIEW), validate(summaryQuerySchema), c.activitySummary);
router.get("/activity-logs", guard(P.LOGS_VIEW), validate(activityLogsQuerySchema), c.activityLogs);
router.get("/login-history", guard(P.LOGS_VIEW), validate(adminLoginHistoryQuerySchema), c.loginHistory);

// the audit log is read-only: there is deliberately no route that edits or deletes an entry
router.get("/audit-logs", guard(P.AUDIT_VIEW), validate(auditQuerySchema), c.auditLogs);
router.get("/audit-logs/:id", guard(P.AUDIT_VIEW), validate(auditIdSchema), c.auditEntry);

router.delete("/sessions/:id", guard(P.USERS_REVOKE_SESSIONS), validate(revokeSessionSchema), c.revokeSession);

export default router;