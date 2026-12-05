
import { ApiError } from "../utils/ApiError.js";
import { allowedOrigins } from "../config/cors.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Cross-site request forgery guard, on top of SameSite cookies and CORS.
 * Browsers always send an Origin header with a cross-site write.
 * If it isn't our frontend or API, refuse it.
 * Requests without an Origin (curl, server-to-server) pass.
 */
export const originGuard = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.headers.origin;

  if (origin && !allowedOrigins().has(origin)) {
    return next(
      new ApiError(
        403,
        "Request blocked: unexpected origin",
        null,
        "ORIGIN_NOT_ALLOWED"
      )
    );
  }

  next();
};
