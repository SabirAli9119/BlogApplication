import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import * as svc from "../services/adminLocation.service.js";

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await svc.listLocations({ admin: req.user, req, query: req.validated.query });
  sendSuccess(res, items, "Locations fetched", 200, meta);
});

export const userHistory = asyncHandler(async (req, res) => {
  const { items, meta } = await svc.getUserHistory({
    admin: req.user,
    req,
    userId: req.validated.params.id,
    reason: req.validated.query.reason,
    query: req.validated.query,
  });
  sendSuccess(res, items, "Location history fetched", 200, meta);
});