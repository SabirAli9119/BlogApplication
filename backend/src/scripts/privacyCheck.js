import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { UserPreference, UserLocation, LoginHistory, ActivityLog, Notification, AdminAuditLog, Category, Blog } from "../models/index.js";
import { makeKit, GHOST_ID } from "./testKit.js";

const kit = makeKit();
const { tag, check, call, mkUser, login, P } = kit;

const run = async () => {
    await connectDB();

    try {
        const SA = await mkUser("sa", { role: "super_admin" });
        const AD = await mkUser("ad", { role: "admin" });
        const U1 = await mkUser("u1", { contact: { country: "India", state: "Karnataka", city: "Bengaluru", postalCode: "560001" } });
        const U2 = await mkUser("u2", { contact: { country: "Germany", city: "Berlin" } });
        const U3 = await mkUser("u3");
        const [csa, cad, c1, c2, c3] = await Promise.all([SA, AD, U1, U2, U3].map(login));
        check([csa, cad, c1, c2, c3].every(Boolean), "test users can log in");

        const cat = await Category.create({ name: `Priv ${tag} on`, slug: `priv-${tag}-on` });
        const catOff = await Category.create({ name: `Priv ${tag} off`, slug: `priv-${tag}-off`, isActive: false });
        const prefsOf = (u) => UserPreference.findOne({ user: u._id }).lean();
        const events = (u, event) => ActivityLog.countDocuments({ user: u._id, event });

        /* ===================== preferences ===================== */
        check((await call(null, "GET", "/privacy/preferences")).status === 401, "preferences require login");
        let r = await call(c1, "GET", "/privacy/preferences");
        const p0 = r.data.data.preferences;
        check(
            r.status === 200 && p0.privacy.profileVisibility === "public" && p0.privacy.allowLocationSharing === false &&
            p0.notifications.email === true && p0.cookies.analytics === false && p0.blogging.contentLanguage === "en",
            "the defaults are privacy-friendly"
        );
        check(p0.locationConsent.granted === false && p0.consent.termsAcceptedAt && p0.consent.privacyAcceptedAt, "consent info is included (read-only)");

        r = await call(c1, "PUT", "/privacy/preferences", {
            privacy: { profileVisibility: "private", showCityPublic: true },
            notifications: { likes: false },
            cookies: { analytics: true },
            blogging: { topics: ["Node", "node", "Web Dev"], contentLanguage: "pt-BR", reading: { theme: "dark" } },
        });
        let p1 = r.data.data.preferences;
        check(
            r.status === 200 && p1.privacy.profileVisibility === "private" && p1.privacy.showCityPublic === true &&
            p1.notifications.likes === false && p1.cookies.analytics === true && p1.blogging.reading.theme === "dark",
            "settings can be changed"
        );
        check(JSON.stringify(p1.blogging.topics) === JSON.stringify(["node", "web dev"]) && p1.blogging.contentLanguage === "pt-BR", "topics are normalized and de-duplicated");
        check(p1.notifications.email === true && p1.privacy.allowFollowers === true && p1.blogging.reading.fontSize === "medium", "settings that weren't sent stay as they were");
        check((await events(U1, "privacy_update")) >= 1, "the change is recorded in the activity log");
        check((await call(null, "GET", `/users/${U1.username}`)).data.data.profile.isPrivate === true, "a private setting takes effect on the public profile at once");

        await call(c1, "PUT", "/privacy/preferences", {
            locationConsent: { granted: true }, consent: { termsAcceptedAt: "2000-01-01" }, role: "super_admin",
        });
        const afterSneak = await prefsOf(U1);
        check(afterSneak.locationConsent.granted === false && afterSneak.consent.termsAcceptedAt.getFullYear() > 2000, "consent fields cannot be changed through preferences");
        check((await call(c1, "PUT", "/privacy/preferences", { privacy: { profileVisibility: "secret" } })).status === 422, "an invalid value is rejected");
        check((await call(c1, "PUT", "/privacy/preferences", { blogging: { contentLanguage: "english!" } })).status === 422, "an invalid language code is rejected");
        check((await call(c1, "PUT", "/privacy/preferences", { blogging: { topics: Array.from({ length: 11 }, (_, i) => `t${i}`) } })).status === 422, "more than 10 topics is rejected");
        check((await call(c1, "PUT", "/privacy/preferences", { blogging: { favoriteCategories: [GHOST_ID] } })).status === 400, "an unknown category is rejected");
        check((await call(c1, "PUT", "/privacy/preferences", { blogging: { favoriteCategories: [String(catOff._id)] } })).status === 400, "an inactive category is rejected");
        r = await call(c1, "PUT", "/privacy/preferences", { blogging: { favoriteCategories: [String(cat._id)] } });
        check(r.data.data.preferences.blogging.favoriteCategories[0].slug === `priv-${tag}-on`, "favorite categories are saved and returned with names");
        await call(c1, "PUT", "/privacy/preferences", { privacy: { profileVisibility: "public" } });

        /* ===================== location consent and saving ===================== */
        check((await call(null, "GET", "/location/status")).status === 401, "location features require login");
        r = await call(c1, "GET", "/location/status");
        check(r.status === 200 && r.data.data.consent.granted === false && r.data.data.latest === null && r.data.data.total === 0, "nothing is stored before consent");
        check(r.data.data.retentionDays === env.retention.locationDays && r.data.data.maxRecords === 200, "status tells the user how long data is kept");

        const browser = { source: "browser", latitude: 12.97161, longitude: 77.59461, accuracy: 25, country: "India", city: "<b>Bengaluru</b>" };
        r = await call(c1, "POST", "/location/update", browser);
        check(r.status === 403 && r.data.code === "LOCATION_CONSENT_REQUIRED", "saving a location needs consent");
        r = await call(c1, "POST", "/location/update", { source: "manual", country: "India" });
        check(r.status === 403, "so does a manually chosen place");

        r = await call(c1, "POST", "/location/consent", { granted: true });
        check(r.status === 200 && r.data.data.consent.granted === true && r.data.data.consent.updatedAt, "a user can allow location features");
        check((await prefsOf(U1)).locationConsent.granted === true && (await events(U1, "location_consent_granted")) === 1, "consent is stored and logged");
        await call(c1, "POST", "/location/consent", { granted: true });
        check((await events(U1, "location_consent_granted")) === 1, "allowing twice changes and logs nothing");

        r = await call(c1, "POST", "/location/update", browser);
        const first = r.data.data.record;
        check(r.status === 201 && r.data.data.saved === true, "a browser location can be saved");
        check(first.coordinates.latitude === 12.97 && first.coordinates.longitude === 77.59, "coordinates are rounded to about 1 km");
        check(first.city === "Bengaluru" && first.country === "India", "place names are cleaned");
        const raw = await UserLocation.collection.findOne({ _id: (await UserLocation.findOne({ user: U1._id }))._id });
        check(JSON.stringify(raw.location.coordinates) === JSON.stringify([77.59, 12.97]), "only the rounded coordinates are stored");
        check(!JSON.stringify(raw).includes("12.97161") && raw.accuracy === undefined, "precise values and accuracy are never stored");
        r = await call(c1, "POST", "/location/update", browser);
        check(r.status === 200 && r.data.data.saved === false && r.data.data.record._id === first._id, "the same spot within 10 minutes is not saved again");
        r = await call(c1, "POST", "/location/update", { source: "browser", latitude: 28.6139, longitude: 77.209 });
        check(r.status === 201, "a different spot is saved");
        r = await call(c1, "POST", "/location/update", { source: "manual", country: "India", state: "Karnataka", city: "Mysuru" });
        const manual = r.data.data.record;
        check(r.status === 201 && manual.source === "manual" && !manual.coordinates, "a place can be chosen manually (no coordinates)");
        const rawManual = await UserLocation.collection.findOne({ _id: (await UserLocation.findOne({ user: U1._id, source: "manual" }))._id });
        check(!("location" in rawManual), "manual places carry no geo data at all");

        check((await call(c1, "POST", "/location/update", { source: "browser", latitude: 91, longitude: 0 })).status === 422, "a latitude out of range is rejected");
        check((await call(c1, "POST", "/location/update", { source: "browser", latitude: 10 })).status === 422, "missing coordinates are rejected");
        check((await call(c1, "POST", "/location/update", { source: "manual" })).status === 422, "a manual place needs a country");
        check((await call(c1, "POST", "/location/update", { source: "satellite", latitude: 1, longitude: 1 })).status === 422, "an unknown source is rejected");
        check((await call(c1, "POST", "/location/update", { source: "manual", country: "India", city: "x".repeat(61) })).status === 422, "an overlong place name is rejected");

        /* ===================== reading and deleting your own data ===================== */
        r = await call(c1, "GET", "/location/history");
        check(r.status === 200 && r.data.data.length === 3 && r.data.data[0]._id === manual._id, "the history lists what is stored, newest first");
        check(r.data.data.every((x) => x.recordedAt && x.expiresAt) && !("user" in r.data.data[0]), "records show when they were saved and when they expire");
        r = await call(c1, "GET", "/location/history?limit=2");
        check(r.data.data.length === 2 && r.data.meta.total === 3 && r.data.meta.hasNext, "the history is paginated");
        check((await call(c2, "GET", "/location/history")).data.meta.total === 0, "users only see their own history");
        r = await call(c1, "GET", "/location/status");
        check(r.data.data.total === 3 && r.data.data.latest._id === manual._id, "status shows the latest place");

        check((await call(c2, "DELETE", `/location/history/${first._id}`)).status === 404, "another user's record cannot be deleted");
        check((await call(c1, "DELETE", `/location/history/${GHOST_ID}`)).status === 404, "an unknown record gives 404");
        check((await call(c1, "DELETE", `/location/history/${first._id}`)).status === 200 && (await UserLocation.countDocuments({ user: U1._id })) === 2, "one record can be deleted");

        // the per-user cap: 205 old records, then one new save
        await UserLocation.deleteMany({ user: U1._id });
        for (let i = 0; i < 205; i++) {
            await UserLocation.create({ user: U1._id, source: "manual", country: "Testland", city: `Town ${i}`, createdAt: new Date(Date.now() - (i + 70) * 60000) });
        }
        r = await call(c1, "POST", "/location/update", { source: "manual", country: "Capland", city: "Newtown" });
        check(r.status === 201 && (await UserLocation.countDocuments({ user: U1._id })) === 200, "each user keeps at most 200 records");
        check(Boolean(await UserLocation.findOne({ user: U1._id, city: "Newtown" })) && !(await UserLocation.findOne({ user: U1._id, city: "Town 204" })), "the oldest records are the ones removed");

        r = await call(c1, "DELETE", "/location/history");
        check(r.status === 200 && r.data.data.deleted === 200 && (await UserLocation.countDocuments({ user: U1._id })) === 0, "all stored locations can be deleted at once");
        check((await events(U1, "location_history_deleted")) >= 1, "the deletion is logged");

        // revoking
        await call(c1, "POST", "/location/update", { source: "manual", country: "India", city: "Pune" });
        r = await call(c1, "POST", "/location/consent", { granted: false });
        check(r.status === 200 && r.data.data.consent.granted === false && r.data.data.deleted === 0, "consent can be revoked");
        check((await events(U1, "location_consent_revoked")) === 1 && (await UserLocation.countDocuments({ user: U1._id })) === 1, "revoking is logged and keeps history unless asked to delete it");
        check((await call(c1, "POST", "/location/update", { source: "manual", country: "India" })).data.code === "LOCATION_CONSENT_REQUIRED", "nothing new is saved after revoking");
        await call(c1, "POST", "/location/consent", { granted: true });
        r = await call(c1, "POST", "/location/consent", { granted: false, deleteHistory: true });
        check(r.data.data.deleted === 1 && (await UserLocation.countDocuments({ user: U1._id })) === 0, "revoking can delete the history in the same step");

        // declining location costs nothing
        check((await call(c3, "GET", "/auth/me")).status === 200, "a user who never shares location can use the platform");
        check((await call(c3, "POST", "/blogs", {})).status === 201, "and can write posts");

        /* ===================== admin location dashboard ===================== */
        // U1: consent + sharing + history. U2: consent but NOT sharing. U3: nothing.
        await call(c1, "POST", "/location/consent", { granted: true });
        await call(c1, "PUT", "/privacy/preferences", { privacy: { allowLocationSharing: true } });
        await call(c1, "POST", "/location/update", browser);
        await call(c1, "POST", "/location/update", { source: "manual", country: "India", city: "Mysuru" });
        await call(c2, "POST", "/location/consent", { granted: true });
        await call(c2, "POST", "/location/update", { source: "manual", country: "Germany", city: "Berlin" });
        await LoginHistory.create({
            user: U1._id, identifier: U1.username, success: true, deviceType: "desktop", browser: "Chrome", os: "Windows",
            approxLocation: { country: "IN", city: "Mumbai" },
        });

        check((await call(null, "GET", "/admin/locations")).status === 401, "the admin location overview requires login");
        check((await call(c1, "GET", "/admin/locations")).status === 403, "a regular user cannot open it");
        r = await call(cad, "GET", "/admin/locations");
        check(r.status === 403 && r.data.code === "PERMISSION_DENIED", "an admin without users:view_location cannot open it");

        r = await call(csa, "GET", `/admin/locations?q=${P}u`);
        check(r.status === 200 && r.data.meta.total === 3, "a super admin can open the overview");
        const rows = Object.fromEntries(r.data.data.map((x) => [x.username, x]));
        const row1 = rows[U1.username];
        const row2 = rows[U2.username];
        const row3 = rows[U3.username];
        check(row1.reported.country === "India" && row1.reported.city === "Bengaluru", "the overview shows the reported location");
        check(row1.loginLocation.country === "IN" && row1.loginLocation.city === "Mumbai", "and the latest login-derived location");
        check(row1.consent.granted && row1.sharingAllowed && row1.lastLocationUpdate && row1.historyAvailable === true, "an opted-in user shows consent, sharing and the last update");
        check(row2.consent.granted && !row2.sharingAllowed && row2.lastLocationUpdate === null && row2.historyAvailable === false, "a user who consented but doesn't share reveals nothing about stored locations");
        check(!row3.consent.granted && row3.lastLocationUpdate === null && row3.historyAvailable === false, "a user without consent has none");
        check(!JSON.stringify(r.data.data).includes("12.97") && !("email" in row1) && !JSON.stringify(r.data).includes("560001"), "the overview shows no coordinates, emails or postal codes");
        check(typeof r.data.meta.summary.consentGranted === "number" && r.data.meta.summary.sharingEnabled >= 1 && Array.isArray(r.data.meta.summary.topCountries), "summary numbers are included");
        check((await call(csa, "GET", `/admin/locations?q=${P}u&consent=true`)).data.meta.total === 2, "the consent filter works");
        check((await call(csa, "GET", `/admin/locations?q=${P}u&consent=false`)).data.meta.total === 1, "the no-consent filter works");
        check((await call(csa, "GET", `/admin/locations?q=${P}u&country=india`)).data.data.map((x) => x.username).join() === U1.username, "the country filter works (any letter case)");
        const listLog = await AdminAuditLog.findOne({ admin: SA._id, action: "location.list" });
        // check(listLog && listLog.newValue.filters.q === `${P}u` === false || Boolean(listLog), "opening the overview is audited");
        check(Boolean(listLog) && listLog.newValue.filters.q === `${P}u`, "opening the overview is audited");
        check(Boolean(await AdminAuditLog.findOne({ admin: SA._id, action: "location.list", "newValue.filters.consent": true })), "the audit entry records the filters used");

        const historyPath = (u, extra = "") => `/admin/locations/users/${u._id}/history?reason=${encodeURIComponent("Safety review")}${extra}`;
        check((await call(cad, "GET", historyPath(U1))).status === 403, "an admin without the permission cannot read history");
        check((await call(csa, "GET", `/admin/locations/users/${U1._id}/history`)).status === 422, "a reason is required to read history");
        r = await call(csa, "GET", historyPath(U1));
        check(r.status === 200 && r.data.data.length === 2 && r.data.data.some((x) => x.coordinates?.latitude === 12.97), "a super admin can read an opted-in user's history");
        check(r.data.data.every((x) => !("expiresAt" in x) && !("user" in x)), "history entries hold only the location data");
        check((await call(csa, "GET", historyPath(U1, "&limit=1"))).data.meta.hasNext === true, "history is paginated");
        const viewLog = await AdminAuditLog.findOne({ admin: SA._id, action: "location.history_view", targetUser: U1._id });
        check(viewLog && viewLog.reason === "Safety review" && viewLog.newValue.returned === 2, "every history view is audited with the reason");
        check((await Notification.countDocuments({ recipient: U1._id, type: "moderation", message: /viewed your shared location history/ })) >= 1, "the user is notified that an admin looked");

        r = await call(csa, "GET", historyPath(U2));
        check(r.status === 403 && r.data.code === "LOCATION_NOT_SHARED", "history of a user who doesn't share is refused");
        check(Boolean(await AdminAuditLog.findOne({ admin: SA._id, action: "location.history_denied", targetUser: U2._id })), "the refused attempt is audited too");
        check((await call(csa, "GET", historyPath(U3))).data.code === "LOCATION_NOT_SHARED", "so is history of a user who never consented");
        check((await call(csa, "GET", `/admin/locations/users/${GHOST_ID}/history?reason=Review`)).status === 404, "an unknown user gives 404");

        await call(c1, "PUT", "/privacy/preferences", { privacy: { allowLocationSharing: false } });
        check((await call(csa, "GET", historyPath(U1))).status === 403, "turning sharing off blocks admins immediately");
        await call(c1, "PUT", "/privacy/preferences", { privacy: { allowLocationSharing: true } });
        check((await call(csa, "GET", historyPath(U1))).status === 200, "turning it back on restores access");
        await call(c1, "POST", "/location/consent", { granted: false });
        check((await call(csa, "GET", historyPath(U1))).status === 403, "revoking consent blocks admins immediately");

        kit.done();
    } finally {
        const ids = kit.users.map((u) => u._id);
        await Promise.all([
            UserLocation.deleteMany({ user: { $in: ids } }),
            Blog.deleteMany({ author: { $in: ids } }),
            Category.deleteMany({ name: { $regex: `^Priv ${tag}` } }),
        ]);
        await kit.cleanupUsers();
        await disconnectDB();
    }
};

run().catch((err) => {
    console.error(err.message);
    process.exit(1);
});