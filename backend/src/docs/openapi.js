// A compact description of every endpoint, turned into an OpenAPI 3 document.
// src/tests/docs.test.js fails if this list and the real Express routes drift apart.
//
// Field shorthand:  "string!" = required string, "enum:a|b" = one of, "id" = Mongo id,
// "date" = YYYY-MM-DD, "file" = uploaded file, "array" / "object" / "boolean" / "integer" / "number".

const TAGS = [
  ["System", "Health check"],
  ["Auth", "Registration, login, tokens, password reset"],
  ["Users", "Profiles, following, account, reading history"],
  ["Security", "Sign-in history, activity and session control for the account owner"],
  ["Notifications", "In-app notifications"],
  ["Privacy", "Privacy, notification, blogging and cookie settings"],
  ["Location", "Opt-in location sharing"],
  ["Blogs", "Reading and discovering published posts"],
  ["Writing", "Creating and managing your own posts"],
  ["Social", "Likes, comments and bookmarks"],
  ["Dashboard", "Your personal analytics"],
  ["Reports", "Reporting content and appealing decisions"],
  ["Admin - Users", "Managing accounts"],
  ["Admin - Content", "Managing posts and categories"],
  ["Admin - Moderation", "Reviewing reports and appeals"],
  ["Admin - Monitoring", "Dashboards, activity, login history, audit log, locations"],
  ["Admin - Platform", "Roles, permissions, announcements"],
];

const U = { auth: "user" };
const O = { auth: "optional" };
const A = (perm) => ({ auth: "admin", perm });
const PAGE = { page: "integer", limit: "integer" };
const RANGE = { range: "enum:7d|30d|90d", from: "date", to: "date" };
const USER_ID = { id: "User id or username" };
const POST_FIELDS = {
  title: "string",
  description: "string",
  content: "string",
  categories: "array",
  tags: "array",
  seo: "object",
};

const entries = [];
const add = (method, path, tag, summary, options = {}) =>
  entries.push({ method, path, tag, summary, ...options });

// ---------- System ----------
add("get", "/health", "System", "Health check", {
  note: "Returns 503 when the database is not connected. Point uptime monitors here.",
});

// ---------- Auth ----------
add("get", "/auth/username-available", "Auth", "Check whether a username is free", {
  query: { username: "string!" },
});
add("post", "/auth/register", "Auth", "Create an account", {
  status: 201,
  multipart: { data: "string!", coverPicture: "file!" },
  note: "`data` is a JSON string with: firstName, lastName, username, email, dateOfBirth (YYYY-MM-DD), gender, password, confirmPassword, acceptTerms, acceptPrivacy, and optionally bio, headline, contact, blogging, notifications, privacy, cookies. `coverPicture` is a JPG, PNG or WEBP.",
});
add("post", "/auth/verify-email", "Auth", "Confirm an email address with the emailed token", {
  body: { token: "string!" },
});
add("post", "/auth/resend-verification", "Auth", "Send the verification email again", {
  body: { email: "string!" },
});
add("post", "/auth/login", "Auth", "Log in (sets HTTP-only cookies)", {
  body: { identifier: "string!", password: "string!" },
  note: "`identifier` is an email address or a username. Repeated wrong passwords lock the account for a while.",
});
add("post", "/auth/refresh", "Auth", "Get new tokens using the refresh cookie", {
  note: "Rotates the refresh token. Re-using an old one ends the session.",
});
add("post", "/auth/logout", "Auth", "Log out this device");
add("post", "/auth/logout-all", "Auth", "Log out every device", U);
add("get", "/auth/me", "Auth", "The logged-in user and their preferences", U);
add("post", "/auth/forgot-password", "Auth", "Request a password reset link", {
  body: { email: "string!", dateOfBirth: "date!" },
  note: "Always answers the same way, whether or not the details match an account.",
});
add("post", "/auth/reset-password", "Auth", "Set a new password with the emailed token", {
  body: { token: "string!", password: "string!", confirmPassword: "string!" },
});

// ---------- Users ----------
add("get", "/users/me/sessions", "Users", "Your active sessions", U);
add("delete", "/users/me/sessions/{sessionId}", "Users", "End one of your sessions", U);
add("get", "/users/me/reading-history", "Users", "Posts you read, newest first", { ...U, query: PAGE });
add("delete", "/users/me/reading-history", "Users", "Clear your reading history", U);
add("delete", "/users/me/reading-history/{blogId}", "Users", "Remove one post from your reading history", U);
add("put", "/users/profile", "Users", "Edit your profile", {
  ...U,
  body: { firstName: "string", lastName: "string", bio: "string", headline: "string", contact: "object" },
});
add("put", "/users/profile/avatar", "Users", "Upload or replace your profile picture", { ...U, multipart: { avatar: "file!" } });
add("delete", "/users/profile/avatar", "Users", "Remove your profile picture", U);
add("put", "/users/profile/cover", "Users", "Replace your cover picture", { ...U, multipart: { coverPicture: "file!" } });
add("put", "/users/password", "Users", "Change your password", {
  ...U,
  body: { currentPassword: "string!", newPassword: "string!", confirmPassword: "string!" },
  note: "Signs out your other devices.",
});
add("delete", "/users/account", "Users", "Delete your account", {
  ...U,
  body: { password: "string!" },
  note: "Soft delete first; personal data is purged after the retention period.",
});
add("get", "/users/{id}", "Users", "A public profile", { ...O, params: USER_ID });
add("get", "/users/{id}/followers", "Users", "Who follows this user", { ...O, params: USER_ID, query: PAGE });
add("get", "/users/{id}/following", "Users", "Who this user follows", { ...O, params: USER_ID, query: PAGE });
add("post", "/users/{id}/follow", "Users", "Follow a user", { ...U, params: USER_ID });
add("delete", "/users/{id}/follow", "Users", "Unfollow a user", { ...U, params: USER_ID });

// ---------- Security ----------
add("get", "/security/overview", "Security", "Summary for the Security page", U);
add("get", "/security/activity", "Security", "Your account activity", {
  ...U,
  query: { event: "string", result: "enum:success|failure", from: "date", to: "date", ...PAGE },
});
add("get", "/security/login-history", "Security", "Your sign-ins", {
  ...U,
  query: { success: "boolean", suspicious: "boolean", from: "date", to: "date", ...PAGE },
});
add("post", "/security/login-history/{id}/not-me", "Security", "Report a sign-in that was not you", U);
add("get", "/security/sessions", "Security", "Your active sessions", U);
add("delete", "/security/sessions/{sessionId}", "Security", "End one session", U);
add("post", "/security/sessions/revoke-others", "Security", "Sign out every other device", U);

// ---------- Notifications ----------
add("get", "/notifications", "Notifications", "Your notifications", {
  ...U,
  query: { unread: "boolean", type: "string", ...PAGE },
});
add("get", "/notifications/unread-count", "Notifications", "How many are unread", U);
add("post", "/notifications/read-all", "Notifications", "Mark all as read", { ...U, body: { type: "string" } });
add("patch", "/notifications/{id}/read", "Notifications", "Mark one as read", U);
add("delete", "/notifications", "Notifications", "Delete read or all notifications", {
  ...U,
  query: { scope: "enum:read|all" },
});
add("delete", "/notifications/{id}", "Notifications", "Delete one notification", U);

// ---------- Privacy ----------
add("get", "/privacy/preferences", "Privacy", "All your settings", U);
add("put", "/privacy/preferences", "Privacy", "Change settings (send only the parts you change)", {
  ...U,
  body: { blogging: "object", notifications: "object", privacy: "object", cookies: "object" },
});

// ---------- Location ----------
add("get", "/location/status", "Location", "Your consent status and latest saved location", U);
add("post", "/location/consent", "Location", "Give or withdraw location consent", {
  ...U,
  body: { granted: "boolean!", deleteHistory: "boolean" },
});
add("post", "/location/update", "Location", "Save your location (rounded for privacy)", {
  ...U,
  body: {
    source: "enum:browser|manual!",
    latitude: "number",
    longitude: "number",
    accuracy: "number",
    country: "string",
    state: "string",
    city: "string",
  },
  note: "Needs consent first.",
});
add("get", "/location/history", "Location", "Your saved locations", { ...U, query: PAGE });
add("delete", "/location/history", "Location", "Delete all your saved locations", U);
add("delete", "/location/history/{id}", "Location", "Delete one saved location", U);

// ---------- Blogs (reading) ----------
add("get", "/home", "Blogs", "Everything the homepage needs in one request", O);
add("get", "/categories", "Blogs", "All active categories");
add("get", "/categories/popular", "Blogs", "Categories with the most posts");
add("get", "/blogs", "Blogs", "List published posts", {
  ...O,
  query: {
    ...PAGE,
    q: "string",
    category: "string",
    tag: "string",
    author: "string",
    sort: "enum:latest|popular|relevance",
  },
});
add("get", "/blogs/trending", "Blogs", "Trending posts", { ...O, query: { limit: "integer" } });
add("get", "/blogs/featured", "Blogs", "Posts picked by the editors", { ...O, query: { limit: "integer" } });
add("get", "/blogs/recommended", "Blogs", "Posts picked for you", { ...O, query: { limit: "integer" } });
add("get", "/blogs/search-suggestions", "Blogs", "Quick search suggestions", { ...O, query: { q: "string!" } });
add("get", "/blogs/{id}", "Blogs", "Read one post", {
  ...O,
  params: { id: "The post's slug (the readable part of its URL), not its database id" },
  note: "Counts one view per visitor per day.",
});
add("get", "/blogs/{id}/related", "Blogs", "Related posts", { ...O, query: { limit: "integer" } });

// ---------- Writing ----------
add("get", "/blogs/mine", "Writing", "Your posts, in every status", {
  ...U,
  query: { ...PAGE, status: "enum:draft|scheduled|published|unpublished|removed", q: "string" },
});
add("post", "/blogs", "Writing", "Create a post", { ...U, status: 201, body: POST_FIELDS });
add("get", "/blogs/{id}/edit", "Writing", "Open one of your posts with its full content", U);
add("put", "/blogs/{id}", "Writing", "Edit or autosave a post", {
  ...U,
  body: { ...POST_FIELDS, expectedUpdatedAt: "string", autosave: "boolean" },
  note: "Send `expectedUpdatedAt` to avoid overwriting a newer edit from another tab.",
});
add("patch", "/blogs/{id}/status", "Writing", "Publish, schedule, unpublish or move back to draft", {
  ...U,
  body: { status: "enum:draft|published|scheduled|unpublished!", scheduledFor: "string" },
});
add("delete", "/blogs/{id}", "Writing", "Delete your post", U);
add("put", "/blogs/{id}/cover", "Writing", "Upload or replace the cover image", { ...U, multipart: { coverImage: "file!" } });
add("delete", "/blogs/{id}/cover", "Writing", "Remove the cover image", U);
add("post", "/blogs/{id}/images", "Writing", "Upload an image to use inside the post", { ...U, multipart: { image: "file!" } });

// ---------- Social ----------
add("post", "/blogs/{id}/like", "Social", "Like a post", U);
add("delete", "/blogs/{id}/like", "Social", "Remove your like", U);
add("get", "/blogs/{id}/comments", "Social", "Top-level comments on a post", {
  ...O,
  query: { ...PAGE, sort: "enum:newest|oldest" },
});
add("post", "/blogs/{id}/comments", "Social", "Comment on a post, or reply to a comment", {
  ...U,
  status: 201,
  body: { content: "string!", parentId: "id" },
});
add("get", "/comments/{id}/replies", "Social", "Replies to a comment", { ...O, query: PAGE });
add("delete", "/comments/{id}", "Social", "Delete your comment", U);
add("get", "/bookmarks", "Social", "Your bookmarked posts", { ...U, query: PAGE });
add("post", "/bookmarks/{blogId}", "Social", "Bookmark a post", U);
add("delete", "/bookmarks/{blogId}", "Social", "Remove a bookmark", U);

// ---------- Dashboard ----------
add("get", "/dashboard/overview", "Dashboard", "Your totals and recent activity", U);
add("get", "/dashboard/analytics", "Dashboard", "Views, likes and comments over time", { ...U, query: RANGE });
add("get", "/dashboard/articles/{id}/analytics", "Dashboard", "Analytics for one of your posts", { ...U, query: RANGE });

// ---------- Reports ----------
add("post", "/reports", "Reports", "Report a post, comment or account", {
  ...U,
  status: 201,
  body: { targetType: "enum:blog|comment|user!", targetId: "id!", reason: "string!", details: "string" },
});
add("get", "/reports/mine", "Reports", "Reports you sent", { ...U, query: PAGE });
add("post", "/reports/{id}/appeal", "Reports", "Appeal a moderation decision", {
  ...O,
  body: { message: "string!", email: "string", password: "string" },
  note: "Logged-in users just send `message`. A suspended or banned user who cannot log in sends `email` and `password` as well.",
});

// ---------- Admin: users ----------
add("get", "/admin/users", "Admin - Users", "Search and filter accounts", {
  ...A("users:view"),
  query: { ...PAGE, q: "string", status: "string", role: "string", verified: "boolean", deleted: "boolean", sort: "string" },
});
add("get", "/admin/users/suggestions", "Admin - Users", "Quick user search suggestions", {
  ...A("users:view"),
  query: { q: "string!" },
});
add("get", "/admin/users/{id}", "Admin - Users", "One account in detail", A("users:view"));
add("patch", "/admin/users/{id}/status", "Admin - Users", "Activate, suspend or ban an account", {
  ...A("users:suspend (users:ban for bans)"),
  body: { status: "enum:active|suspended|banned!", reason: "string!", until: "string" },
});
add("patch", "/admin/users/{id}/role", "Admin - Users", "Change an account's role", {
  ...A("users:manage_roles"),
  body: { role: "enum:user|admin|super_admin!", reason: "string!" },
});
add("patch", "/admin/users/{id}/verify", "Admin - Users", "Verify or un-verify an account", {
  ...A("users:verify"),
  body: { verified: "boolean!", reason: "string!" },
});
add("put", "/admin/users/{id}/restrictions", "Admin - Users", "Set what an account may do", {
  ...A("users:restrict"),
  body: { restrictions: "object!", reason: "string!" },
});
add("post", "/admin/users/{id}/revoke-sessions", "Admin - Users", "Sign an account out everywhere", {
  ...A("users:revoke_sessions"),
  body: { reason: "string!" },
});
add("post", "/admin/users/{id}/restore", "Admin - Users", "Restore a deleted account", {
  ...A("users:restore"),
  body: { reason: "string!" },
});
add("delete", "/admin/sessions/{id}", "Admin - Users", "End one session of any user", {
  ...A("users:revoke_sessions"),
  body: { reason: "string!" },
});

// ---------- Admin: content ----------
add("get", "/admin/blogs", "Admin - Content", "Search and filter every post", {
  ...A("blogs:view_all"),
  query: { ...PAGE, q: "string", status: "string", category: "string", author: "string", featured: "boolean", deleted: "boolean", sort: "string" },
});
add("get", "/admin/blogs/{id}", "Admin - Content", "One post in detail", A("blogs:view_all"));
add("put", "/admin/blogs/{id}", "Admin - Content", "Edit any post", {
  ...A("blogs:edit_any"),
  body: { ...POST_FIELDS, reason: "string!" },
});
add("patch", "/admin/blogs/{id}/status", "Admin - Content", "Publish, unpublish or remove a post", {
  ...A("blogs:edit_any"),
  body: { status: "enum:published|unpublished|removed!", reason: "string!" },
});
add("patch", "/admin/blogs/{id}/feature", "Admin - Content", "Feature or un-feature a post", {
  ...A("blogs:feature"),
  body: { featured: "boolean!", reason: "string!" },
});
add("delete", "/admin/blogs/{id}", "Admin - Content", "Delete any post", {
  ...A("blogs:delete_any"),
  body: { reason: "string!" },
});
add("post", "/admin/blogs/{id}/restore", "Admin - Content", "Restore a deleted post", {
  ...A("blogs:delete_any"),
  body: { reason: "string!" },
  note: "Only inside the restore window, and not if the author deleted it themselves.",
});
add("get", "/admin/categories", "Admin - Content", "All categories, including hidden ones", A("categories:manage"));
add("post", "/admin/categories", "Admin - Content", "Create a category", {
  ...A("categories:manage"),
  status: 201,
  body: { name: "string!", description: "string", isActive: "boolean" },
});
add("put", "/admin/categories/{id}", "Admin - Content", "Edit a category", {
  ...A("categories:manage"),
  body: { name: "string", description: "string", isActive: "boolean" },
});
add("delete", "/admin/categories/{id}", "Admin - Content", "Delete a category", A("categories:manage"));

// ---------- Admin: moderation ----------
add("get", "/admin/reports", "Admin - Moderation", "Reports and appeals queue", {
  ...A("reports:view"),
  query: { ...PAGE, status: "string", targetType: "string" },
});
add("patch", "/admin/reports/{id}", "Admin - Moderation", "Resolve or dismiss a report", {
  ...A("reports:resolve"),
  body: { status: "string!", action: "string", note: "string", until: "string" },
});
add("patch", "/admin/reports/{id}/appeal", "Admin - Moderation", "Decide an appeal", {
  ...A("reports:resolve"),
  body: { decision: "enum:approved|rejected!", response: "string!" },
});

// ---------- Admin: monitoring ----------
add("get", "/admin/dashboard", "Admin - Monitoring", "Platform totals", A("analytics:view"));
add("get", "/admin/analytics", "Admin - Monitoring", "Platform analytics over time", { ...A("analytics:view"), query: RANGE });
add("get", "/admin/activity-logs/summary", "Admin - Monitoring", "Activity counts by day and event", { ...A("logs:view"), query: RANGE });
add("get", "/admin/activity-logs", "Admin - Monitoring", "Activity log", {
  ...A("logs:view"),
  query: { ...PAGE, user: "string", event: "string", result: "string", from: "date", to: "date" },
});
add("get", "/admin/login-history", "Admin - Monitoring", "Sign-in history for everyone", {
  ...A("logs:view"),
  query: { ...PAGE, user: "string", success: "boolean", suspicious: "boolean", from: "date", to: "date" },
});
add("get", "/admin/audit-logs", "Admin - Monitoring", "What admins did (cannot be edited)", {
  ...A("audit:view"),
  query: { ...PAGE, admin: "string", targetUser: "string", action: "string", targetType: "string", from: "date", to: "date" },
});
add("get", "/admin/audit-logs/{id}", "Admin - Monitoring", "One audit entry", A("audit:view"));
add("get", "/admin/locations", "Admin - Monitoring", "Where users are (only users who agreed to share)", {
  ...A("users:view_location"),
  query: { ...PAGE, q: "string", country: "string" },
});
add("get", "/admin/locations/users/{id}/history", "Admin - Monitoring", "One user's shared location history", {
  ...A("users:view_location"),
  query: { reason: "string!", ...PAGE },
  note: "A reason is required and the access is written to the audit log.",
});

// ---------- Admin: platform ----------
add("get", "/admin/me/permissions", "Admin - Platform", "What the current admin may do", { auth: "admin" });
add("get", "/admin/permissions", "Admin - Platform", "The permission catalogue", A("roles:manage"));
add("get", "/admin/roles", "Admin - Platform", "Roles and their permissions", A("roles:manage"));
add("put", "/admin/roles/{id}/permissions", "Admin - Platform", "Change a role's permissions", {
  ...A("roles:manage"),
  body: { permissions: "array!", reason: "string!" },
  note: "Only a Super Admin can do this.",
});
add("post", "/admin/announcements", "Admin - Platform", "Send an announcement notification", {
  ...A("settings:manage"),
  status: 201,
  body: { message: "string!", audience: "enum:all|admins|users!", usernames: "array" },
});

// =====================================================================
// Builder: turns the table above into an OpenAPI 3 document.
// =====================================================================

const typeOf = (descriptor) => {
  const required = descriptor.endsWith("!");
  const t = required ? descriptor.slice(0, -1) : descriptor;
  let schema;
  if (t.startsWith("enum:")) schema = { type: "string", enum: t.slice(5).split("|") };
  else if (t === "id") schema = { type: "string", pattern: "^[a-f0-9]{24}$" };
  else if (t === "date") schema = { type: "string", format: "date", example: "2026-12-05" };
  else if (t === "file") schema = { type: "string", format: "binary" };
  else if (t === "array") schema = { type: "array", items: { type: "string" } };
  else if (t === "object") schema = { type: "object", additionalProperties: true };
  else schema = { type: t };
  return { schema, required };
};

const objectSchema = (fields) => {
  const properties = {};
  const required = [];
  for (const [name, descriptor] of Object.entries(fields)) {
    const { schema, required: isRequired } = typeOf(descriptor);
    properties[name] = schema;
    if (isRequired) required.push(name);
  }
  return { type: "object", properties, ...(required.length && { required }) };
};

const parametersFor = (e) => [
  ...[...e.path.matchAll(/\{([^}]+)\}/g)].map((m) => ({
    name: m[1],
    in: "path",
    required: true,
    description: e.params?.[m[1]] || "24-character id",
    schema: { type: "string" },
  })),
  ...Object.entries(e.query || {}).map(([name, descriptor]) => {
    const { schema, required } = typeOf(descriptor);
    return { name, in: "query", required, schema };
  }),
];

const requestBodyFor = (e) => {
  if (e.multipart) {
    return { required: true, content: { "multipart/form-data": { schema: objectSchema(e.multipart) } } };
  }
  if (e.body) {
    const schema = objectSchema(e.body);
    return { required: Boolean(schema.required), content: { "application/json": { schema } } };
  }
  return undefined;
};

const responsesFor = (e) => {
  const ok = {
    description: "Success",
    content: { "application/json": { schema: { $ref: "#/components/schemas/Success" } } },
  };
  const responses = { [String(e.status || 200)]: ok };
  if (e.auth === "user" || e.auth === "admin") responses["401"] = { $ref: "#/components/responses/Unauthorized" };
  if (e.auth === "admin") responses["403"] = { $ref: "#/components/responses/Forbidden" };
  if (e.path.includes("{")) responses["404"] = { $ref: "#/components/responses/NotFound" };
  if (e.body || e.multipart || e.query) responses["422"] = { $ref: "#/components/responses/ValidationError" };
  return responses;
};

const descriptionFor = (e) => {
  const lines = [];
  if (e.auth === "user") lines.push("Requires login.");
  else if (e.auth === "optional") lines.push("Works without logging in; results are personalised when logged in.");
  else if (e.auth === "admin") lines.push(`Requires an admin account${e.perm ? ` with the permission **${e.perm}**` : ""}.`);
  if (e.note) lines.push(e.note);
  return lines.join("\n\n") || undefined;
};

const securityFor = (e) => {
  if (e.auth === "optional") return [{}, { cookieAuth: [] }];
  if (e.auth === "user" || e.auth === "admin") return [{ cookieAuth: [] }];
  return [];
};

const errorResponse = (description) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
});

const buildSpec = () => {
  const paths = {};
  for (const e of entries) {
    paths[e.path] ||= {};
    paths[e.path][e.method] = {
      tags: [e.tag],
      summary: e.summary,
      description: descriptionFor(e),
      security: securityFor(e),
      parameters: parametersFor(e),
      requestBody: requestBodyFor(e),
      responses: responsesFor(e),
    };
  }

  return {
    openapi: "3.0.3",
    info: {
      title: "Blogify API",
      version: "1.0.0",
      description: [
        "Backend API for Blogify, a Medium-style blogging platform.",
        "",
        "**Logging in:** call `POST /auth/login` below with *Try it out*. The server stores HTTP-only cookies in your browser, and every later request from this page sends them automatically.",
        "",
        "**Responses** look like `{ success, message, data, meta }`. Lists add `meta` with `total`, `page`, `limit`, `totalPages`, `hasNext`, `hasPrev`. Errors look like `{ success: false, message, code, details }`; validation errors (422) list each bad field in `details`.",
        "",
        "**Admin endpoints** need a role that holds the permission named on each endpoint. Every admin action requires a `reason` and is written to the immutable audit log.",
      ].join("\n"),
    },
    servers: [{ url: "/api", description: "This server" }],
    tags: TAGS.map(([name, description]) => ({ name, description })),
    paths,
    components: {
      securitySchemes: { cookieAuth: { type: "apiKey", in: "cookie", name: "accessToken" } },
      schemas: {
        Success: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string" },
            data: { description: "The result; its shape depends on the endpoint" },
            meta: { type: "object", additionalProperties: true },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
            code: { type: "string", example: "VALIDATION_ERROR" },
            details: { type: "array", items: { type: "object", additionalProperties: true } },
          },
        },
      },
      responses: {
        Unauthorized: errorResponse("Not logged in, or the session ended"),
        Forbidden: errorResponse("Logged in, but not allowed to do this"),
        NotFound: errorResponse("That item does not exist"),
        ValidationError: errorResponse("Some input is invalid; see `details`"),
      },
    },
  };
};

export const openApiSpec = buildSpec();