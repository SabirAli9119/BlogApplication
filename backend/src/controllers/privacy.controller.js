import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import { getDeviceInfo } from "../utils/deviceParser.js";
import * as svc from "../services/privacy.service.js";

export const get = asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  sendSuccess(res, { preferences: await svc.getPreferences({ user: req.user }) }, "Preferences fetched");
});

export const update = asyncHandler(async (req, res) => {
  const preferences = await svc.updatePreferences({ user: req.user, input: req.body, device: getDeviceInfo(req) });
  sendSuccess(res, { preferences }, "Preferences updated");
});