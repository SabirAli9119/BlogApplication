import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import { getDeviceInfo } from "../utils/deviceParser.js";
import * as svc from "../services/location.service.js";

const noStore = (res) => res.set("Cache-Control", "private, no-store");

export const status = asyncHandler(async (req, res) => {
  noStore(res);
  sendSuccess(res, await svc.getStatus({ user: req.user }), "Location status fetched");
});

export const setConsent = asyncHandler(async (req, res) => {
  const data = await svc.setConsent({
    user: req.user,
    granted: req.body.granted,
    deleteHistory: req.body.deleteHistory,
    device: getDeviceInfo(req),
  });
  sendSuccess(res, data, data.consent.granted ? "Location features allowed" : "Location features turned off");
});

export const update = asyncHandler(async (req, res) => {
  const data = await svc.saveLocation({ user: req.user, input: req.body });
  sendSuccess(res, data, data.saved ? "Location saved" : "Location unchanged", data.saved ? 201 : 200);
});

export const history = asyncHandler(async (req, res) => {
  noStore(res);
  const { items, meta } = await svc.listHistory({ user: req.user, query: req.validated.query });
  sendSuccess(res, items, "Location history fetched", 200, meta);
});

export const clearHistory = asyncHandler(async (req, res) => {
  sendSuccess(res, await svc.deleteHistory({ user: req.user, device: getDeviceInfo(req) }), "Location history deleted");
});

export const removeRecord = asyncHandler(async (req, res) => {
  await svc.deleteRecord({ user: req.user, id: req.validated.params.id });
  sendSuccess(res, null, "Location record deleted");
});