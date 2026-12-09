// A reason must be at least this long. The server may ask for more and will say so.
export const MIN_REASON = 3;

// "super_admin" is missing on purpose: it can't be granted through the API
export const ROLE_OPTIONS = [
  { value: "user", label: "User" },
  { value: "admin", label: "Admin" },
];

export const POST_STATUSES = ["published", "draft", "scheduled", "unpublished", "removed"];

// Report choices. These are best guesses until  npm run check:admin-ui  confirms the real ones.
export const REPORT_STATUSES = ["open", "resolved", "dismissed"];
export const REPORT_RESOLUTIONS = ["resolved", "dismissed"];
export const REPORT_ACTIONS = ["none", "warn", "remove_content", "suspend_user", "ban_user"];
export const REPORT_TARGETS = ["blog", "comment", "user"];

export const AUDIENCES = [
  { value: "all", label: "Everyone" },
  { value: "admins", label: "Admins only" },
  { value: "users", label: "Specific people" },
];