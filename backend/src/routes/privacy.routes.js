import { Router } from "express";
import * as c from "../controllers/privacy.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { updatePreferencesSchema } from "../validators/privacy.validator.js";

const router = Router();

router.use(authenticate);
router.get("/preferences", c.get);
router.put("/preferences", validate(updatePreferencesSchema), c.update);

export default router;