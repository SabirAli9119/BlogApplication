import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import * as svc from "../services/adminLogs.service.js";

export const activityLogs = asyncHandler(async (req, res) => {
  const { items, meta } = await svc.listActivity({ admin: req.user, req, query: req.validated.query });
  sendSuccess(res, items, "Activity logs fetched", 200, meta);
});

export const activitySummary = asyncHandler(async (req, res) => {
  sendSuccess(res, await svc.getSummary({ query: req.validated.query }), "Activity summary fetched");
});

export const loginHistory = asyncHandler(async (req, res) => {
  const { items, meta } = await svc.listLoginHistory({ admin: req.user, req, query: req.validated.query });
  sendSuccess(res, items, "Login history fetched", 200, meta);
});

export const auditLogs = asyncHandler(async (req, res) => {
  const { items, meta } = await svc.listAudit({ admin: req.user, query: req.validated.query });
  sendSuccess(res, items, "Audit logs fetched", 200, meta);
});

export const auditEntry = asyncHandler(async (req, res) => {
  const entry = await svc.getAuditEntry({ admin: req.user, id: req.validated.params.id });
  sendSuccess(res, { entry }, "Audit entry fetched");
});

export const revokeSession = asyncHandler(async (req, res) => {
  await svc.revokeSessionById({ admin: req.user, req, sessionId: req.validated.params.id, reason: req.body.reason });
  sendSuccess(res, null, "Session ended");
});