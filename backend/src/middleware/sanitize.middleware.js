const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

// Removes MongoDB operators ($gt, a.b) and prototype-pollution keys from everything a client sends.
const clean = (obj) => {
  if (!obj || typeof obj !== "object") return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".") || FORBIDDEN_KEYS.has(key)) {
      delete obj[key];
    } else {
      clean(obj[key]);
    }
  }
};

export const sanitizeInput = (req, res, next) => {
  clean(req.body);
  clean(req.params);
  clean(req.query); // edited in place because Express 5 makes req.query read-only
  next();
};