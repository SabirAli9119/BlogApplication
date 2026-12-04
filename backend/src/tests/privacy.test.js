import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import { startTestApp, stopTestApp, seedAccessControl, createUser, loginAgent } from "./helpers/setup.js";

let ctx, users, agents;
const browser = { source: "browser", latitude: 12.97161, longitude: 77.59461, accuracy: 25, country: "India", city: "Bengaluru" };
const historyUrl = (user) => `/api/admin/locations/users/${user._id}/history?reason=Safety%20review`;

beforeAll(async () => {
  ctx = await startTestApp();
  await seedAccessControl(ctx.models);
  users = {
    sa: await createUser(ctx.models, "sa", { role: "super_admin" }),
    ad: await createUser(ctx.models, "ad", { role: "admin" }),
    u1: await createUser(ctx.models, "u1"),
  };
  agents = {};
  for (const [key, user] of Object.entries(users)) agents[key] = await loginAgent(ctx.app, user);
});
afterAll(async () => {
  await stopTestApp(ctx);
});

describe("preferences", () => {
  test("have privacy-friendly defaults and can be changed", async () => {
    const before = (await agents.u1.get("/api/privacy/preferences")).body.data.preferences;
    expect(before.privacy.allowLocationSharing).toBe(false);
    expect(before.locationConsent.granted).toBe(false);

    const res = await agents.u1.put("/api/privacy/preferences").send({ notifications: { likes: false }, privacy: { showCityPublic: true } });
    expect(res.status).toBe(200);
    expect(res.body.data.preferences.notifications.likes).toBe(false);
    expect(res.body.data.preferences.notifications.email).toBe(true); // untouched
  });

  test("consent can't be switched on through the preferences endpoint", async () => {
    await agents.u1.put("/api/privacy/preferences").send({ locationConsent: { granted: true } });
    const prefs = await ctx.models.UserPreference.findOne({ user: users.u1._id });
    expect(prefs.locationConsent.granted).toBe(false);
  });
});

describe("location", () => {
  test("saving a location needs consent first", async () => {
    const res = await agents.u1.post("/api/location/update").send(browser);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("LOCATION_CONSENT_REQUIRED");
  });

  test("with consent, coordinates are rounded and repeats are ignored", async () => {
    expect((await agents.u1.post("/api/location/consent").send({ granted: true })).status).toBe(200);

    const first = await agents.u1.post("/api/location/update").send(browser);
    expect(first.status).toBe(201);
    expect(first.body.data.record.coordinates).toEqual({ latitude: 12.97, longitude: 77.59 });

    const again = await agents.u1.post("/api/location/update").send(browser);
    expect(again.body.data.saved).toBe(false);

    const stored = await ctx.models.UserLocation.collection.findOne({ user: users.u1._id });
    expect(JSON.stringify(stored)).not.toContain("12.97161");
  });

  test("a manual place carries no coordinates at all", async () => {
    const res = await agents.u1.post("/api/location/update").send({ source: "manual", country: "India", city: "Mysuru" });
    expect(res.status).toBe(201);
    const doc = await ctx.models.UserLocation.collection.findOne({ city: "Mysuru" });
    expect("location" in doc).toBe(false);
  });

  test("a user can see and delete everything stored about them", async () => {
    expect((await agents.u1.get("/api/location/history")).body.meta.total).toBe(2);
    const res = await agents.u1.delete("/api/location/history");
    expect(res.body.data.deleted).toBe(2);
    expect((await agents.u1.get("/api/location/history")).body.meta.total).toBe(0);
  });
});

describe("the admin location dashboard", () => {
  beforeAll(async () => {
    await agents.u1.post("/api/location/update").send({ source: "manual", country: "India", city: "Pune" });
  });

  test("needs users:view_location, which an ordinary admin doesn't have", async () => {
    expect((await agents.ad.get("/api/admin/locations")).status).toBe(403);
    expect((await agents.u1.get("/api/admin/locations")).status).toBe(403);
    expect((await agents.sa.get("/api/admin/locations")).status).toBe(200);
    expect(await ctx.models.AdminAuditLog.countDocuments({ action: "location.list" })).toBe(1);
  });

  test("history is refused until the user also chooses to share it, and the attempt is audited", async () => {
    const res = await agents.sa.get(historyUrl(users.u1));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("LOCATION_NOT_SHARED");
    expect(await ctx.models.AdminAuditLog.countDocuments({ action: "location.history_denied" })).toBe(1);
  });

  test("once shared, an admin can read it with a reason, and the user is told", async () => {
    await agents.u1.put("/api/privacy/preferences").send({ privacy: { allowLocationSharing: true } });
    expect((await agents.sa.get(`/api/admin/locations/users/${users.u1._id}/history`)).status).toBe(422); // reason missing

    const res = await agents.sa.get(historyUrl(users.u1));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].city).toBe("Pune");

    const entry = await ctx.models.AdminAuditLog.findOne({ action: "location.history_view" });
    expect(entry.reason).toBe("Safety review");
    expect(await ctx.models.Notification.countDocuments({ recipient: users.u1._id, message: /viewed your shared location history/ })).toBe(1);
  });

  test("revoking consent blocks admins immediately", async () => {
    await agents.u1.post("/api/location/consent").send({ granted: false });
    expect((await agents.sa.get(historyUrl(users.u1))).status).toBe(403);
  });
});