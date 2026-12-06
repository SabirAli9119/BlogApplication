import { cx } from "./utils";

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

// today as YYYY-MM-DD (used to stop people picking a birth date in the future)
export const todayISO = () => new Date().toISOString().slice(0, 10);

export const formatFileSize = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

// Shared look of form controls. Red when there is an error, green focus ring otherwise.
export const controlClasses = (invalid) =>
  cx(
    "w-full rounded-lg border bg-white px-3 text-sm outline-none transition-colors focus:ring-2 disabled:bg-zinc-100",
    invalid
      ? "border-red-500 focus:border-red-500 focus:ring-red-500/30"
      : "border-zinc-300 focus:border-brand-600 focus:ring-brand-600/30"
  );

export const inputClasses = (invalid) => cx("h-11", controlClasses(invalid));

// Turns the API's validation details into { fieldName: message }.
// The API sends details for 422 errors; this accepts the common shapes.
export function mapFieldErrors(details) {
  const errors = {};
  if (!details || typeof details !== "object") return errors;

  const items = Array.isArray(details)
    ? details
    : Object.entries(details).map(([field, message]) => ({ field, message }));

  for (const item of items) {
    const isText = typeof item === "string";
    const rawField = isText ? "_form" : (item?.field ?? item?.path ?? item?.param ?? item?.name ?? "_form");
    const rawMessage = isText ? item : (item?.message ?? item?.msg);
    const message = Array.isArray(rawMessage) ? rawMessage[0] : rawMessage;
    if (typeof message !== "string" || !message) continue;

    // registration sends its fields inside "data", so "data.password" becomes "password"
    const field = String(Array.isArray(rawField) ? rawField.join(".") : rawField).replace(/^(data|body)\./, "");
    if (!errors[field]) errors[field] = message;
  }
  return errors;
}