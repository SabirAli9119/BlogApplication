import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import * as svc from "../services/adminAnnouncement.service.js";

export const send = asyncHandler(async (req, res) => {
  const data = await svc.sendAnnouncement({ admin: req.user, req, ...req.body });
  sendSuccess(res, data, "Announcement sent", 201);
});