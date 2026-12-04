import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Cross-site request forgery guard, on top of SameSite cookies and CORS.
 * Browsers always send an Origin header with a cross-site write. If it isn't our frontend, refuse it.
 * Requests without an Origin (curl, server-to-server) can't ride on a victim's cookies, so they pass.
 */
export const originGuard = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && origin !== env.clientUrl) {
    return next(new ApiError(403, "Request blocked: unexpected origin", null, "ORIGIN_NOT_ALLOWED"));
  }
  next();
};