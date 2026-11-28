import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import { getDeviceInfo } from "../utils/deviceParser.js";
import * as svc from "../services/security.service.js";

const noStore = (res) => res.set("Cache-Control", "private, no-store");

export const overview = asyncHandler(async (req, res) => {
  noStore(res);
  sendSuccess(res, await svc.getOverview({ user: req.user }), "Security overview fetched");
});

export const activity = asyncHandler(async (req, res) => {
  noStore(res);
  const { items, meta } = await svc.listActivity({ user: req.user, query: req.validated.query });
  sendSuccess(res, items, "Activity fetched", 200, meta);
});

export const loginHistory = asyncHandler(async (req, res) => {
  noStore(res);
  const { items, meta } = await svc.listLoginHistory({ user: req.user, query: req.validated.query });
  sendSuccess(res, items, "Login history fetched", 200, meta);
});

export const notMe = asyncHandler(async (req, res) => {
  const data = await svc.reportNotMe({
    user: req.user,
    session: req.session,
    loginId: req.validated.params.id,
    device: getDeviceInfo(req),
  });
  sendSuccess(res, data, "Thanks for letting us know. Your other devices were signed out.");
});

export const revokeOthers = asyncHandler(async (req, res) => {
  const data = await svc.revokeOtherSessions({ user: req.user, session: req.session, device: getDeviceInfo(req) });
  sendSuccess(res, data, "Other devices were signed out");
});