import { Router } from "express";
import * as c from "../controllers/notification.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { listNotificationsSchema, notificationIdSchema, readAllSchema, clearSchema } from "../validators/notification.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", validate(listNotificationsSchema), c.list);
router.get("/unread-count", c.unreadCount);
router.post("/read-all", validate(readAllSchema), c.readAll);
router.patch("/:id/read", validate(notificationIdSchema), c.markRead);
router.delete("/", validate(clearSchema), c.clear);
router.delete("/:id", validate(notificationIdSchema), c.remove);

export default router;