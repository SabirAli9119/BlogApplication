import { Router } from "express";
import mongoose from "mongoose";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";
import securityRoutes from "./security.routes.js";
import notificationRoutes from "./notification.routes.js";
import privacyRoutes from "./privacy.routes.js";
import locationRoutes from "./location.routes.js";
import adminLocationRoutes from "./adminLocation.routes.js";
import adminLogsRoutes from "./adminLogs.routes.js";
import adminAnnouncementRoutes from "./adminAnnouncement.routes.js";
import adminRoutes from "./admin.routes.js";
import reportRoutes from "./report.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import blogRoutes from "./blog.routes.js";
import blogDetailRoutes from "./blogDetail.routes.js";
import commentRoutes from "./comment.routes.js";
import bookmarkRoutes from "./bookmark.routes.js";
import categoryRoutes from "./category.routes.js";
import { optionalAuth } from "../middleware/optionalAuth.middleware.js";
import { home } from "../controllers/blog.controller.js";

const router = Router();

router.get("/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    message: connected ? "Blogify API is running" : "Database is not connected",
    uptime: Math.round(process.uptime()),
    database: states[mongoose.connection.readyState] || "unknown",
  });
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/security", securityRoutes);
router.use("/notifications", notificationRoutes);
router.use("/privacy", privacyRoutes);
router.use("/location", locationRoutes);
router.use("/admin/locations", adminLocationRoutes); // these four come before the general admin router
router.use("/admin", adminLogsRoutes);
router.use("/admin", adminAnnouncementRoutes);
router.use("/admin", adminRoutes);
router.use("/reports", reportRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/blogs", blogRoutes); // fixed paths first: /mine, /trending, ...
router.use("/blogs", blogDetailRoutes); // then /:slug, /:id/comments, /:id/like, ...
router.use("/comments", commentRoutes);
router.use("/bookmarks", bookmarkRoutes);
router.use("/categories", categoryRoutes);
router.get("/home", optionalAuth, home);

export default router;