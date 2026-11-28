import { Router } from "express";
import * as c from "../controllers/security.controller.js";
import * as sessions from "../controllers/session.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { sessionIdParamSchema } from "../validators/user.validator.js";
import { activityQuerySchema, loginHistoryQuerySchema, loginIdParamSchema } from "../validators/security.validator.js";

const router = Router();

router.use(authenticate);

router.get("/overview", c.overview);
router.get("/activity", validate(activityQuerySchema), c.activity);
router.get("/login-history", validate(loginHistoryQuerySchema), c.loginHistory);
router.post("/login-history/:id/not-me", validate(loginIdParamSchema), c.notMe);

// the sessions list from Phase 10, available here so the Security page uses one namespace
router.get("/sessions", sessions.list);
router.delete("/sessions/:sessionId", validate(sessionIdParamSchema), sessions.terminate);
router.post("/sessions/revoke-others", c.revokeOthers);

export default router;