import { cx } from "./utils";

export const isEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const formatFileSize = (bytes) =>
  `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const controlClasses = (invalid) =>
  cx(
    "w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors duration-150",
    "text-stone-900 dark:text-stone-100", // <--- FORCES TEXT COLOR
    "placeholder:text-stone-400 dark:placeholder:text-stone-500",
    "focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60",
    "dark:bg-stone-900", // <--- DARK MODE BACKGROUND
    invalid
      ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/30 dark:border-rose-500/60"
      : "border-stone-300 focus:border-emerald-500 focus:ring-emerald-500/30 dark:border-stone-700 dark:hover:border-stone-600"
  );

export const inputClasses = (invalid) => cx("h-11", controlClasses(invalid));

export function mapFieldErrors(details) {
  const errors = {};
  if (!details || typeof details !== "object") return errors;

  const items = Array.isArray(details)
    ? details
    : Object.entries(details).map(([field, message]) => ({ field, message }));

  for (const item of items) {
    const isText = typeof item === "string";
    const rawField = isText
      ? "_form"
      : item?.field ?? item?.path ?? item?.param ?? item?.name ?? "_form";
    const rawMessage = isText ? item : item?.message ?? item?.msg;
    const message = Array.isArray(rawMessage) ? rawMessage[0] : rawMessage;
    if (typeof message !== "string" || !message) continue;

    const field = String(
      Array.isArray(rawField) ? rawField.join(".") : rawField
    ).replace(/^(data|body)\./, "");

    if (!errors[field]) errors[field] = message;
  }
  return errors;
}