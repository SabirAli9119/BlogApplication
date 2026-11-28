import { Router } from "express";
import * as c from "../controllers/location.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { locationLimiter } from "../middleware/rateLimiter.middleware.js";
import { consentSchema, updateLocationSchema, historyQuerySchema, recordIdParamSchema } from "../validators/location.validator.js";

const router = Router();

router.use(authenticate);
router.get("/status", c.status);
router.post("/consent", validate(consentSchema), c.setConsent);
router.post("/update", locationLimiter, validate(updateLocationSchema), c.update);
router.get("/history", validate(historyQuerySchema), c.history);
router.delete("/history", c.clearHistory);
router.delete("/history/:id", validate(recordIdParamSchema), c.removeRecord);

export default router;