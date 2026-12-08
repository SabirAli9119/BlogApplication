// Checks the endpoints the settings pages use and prints what they really answer.
// Usage (backend running, after npm run seed:demo):   npm run check:settings
import { BASE, Client, findList, idOf, item, keys, outline, pngBlob, why } from "./demoClient.js";

if (process.env.NODE_ENV === "production") {
  console.error("❌ Never run this against production.");
  process.exit(1);
}

const PASSWORD = process.env.DEMO_PASSWORD || "DemoPass#2026";
const USERNAME = process.env.DEMO_SETTINGS_USER || "demo_mia";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// every plain value in a nested object, with its path: [{ path: ["email", "likes"], value: true }]
function leaves(object, path = []) {
  return Object.entries(object ?? {}).flatMap(([key, value]) => {
    if (isObject(value)) return leaves(value, [...path, key]);
    return Array.isArray(value) ? [] : [{ path: [...path, key], value }];
  });
}

// ["a", "b"], true  →  { a: { b: true } }
const nest = (path, value) => path.reduceRight((inner, key) => ({ [key]: inner }), value);

const SKIP = /^(_id|id|__v|createdAt|updatedAt)$/;
const GROUPS = ["privacy", "notifications", "blogging", "cookies"];

const check = async (label, fn) => {
  try {
    const detail = await fn();
    console.log(`✅ ${label}${detail ? `\n     ${detail}` : ""}`);
  } catch (error) {
    console.log(`❌ ${label}\n     ${why(error)}`);
  }
};

async function login(username) {
  const client = new Client(username);
  await client.call("POST", "/auth/login", { body: { identifier: username, password: PASSWORD } });
  return client;
}

async function main() {
  console.log(`\nSettings check for ${BASE} (as ${USERNAME})\n`);

  let me;
  try {
    me = await login(USERNAME);
  } catch (error) {
    console.error(`❌ Could not log in as ${USERNAME}: ${error.message}\n   Run  npm run seed:demo  first.`);
    process.exit(1);
  }

  let profile = null;
  let preferences = null;

  await check("Who am I: GET /auth/me", async () => outline((await me.call("GET", "/auth/me")).data));

  await check("My own profile: GET /users/:username", async () => {
    profile = item(await me.call("GET", `/users/${USERNAME}`), "user", "profile");
    return outline(profile);
  });

  await check("Preferences: GET /privacy/preferences", async () => {
    const data = (await me.call("GET", "/privacy/preferences")).data;
    preferences = isObject(data?.preferences) ? data.preferences : data;
    return `${outline(data)}\n     values: ${JSON.stringify(preferences)}`;
  });

  for (const group of GROUPS) {
    await check(`Preferences: saving the "${group}" group`, async () => {
      const current = preferences?.[group];
      if (!isObject(current)) throw new Error(`there is no "${group}" group in the answer`);
      const leaf = leaves(current).find((entry) => !SKIP.test(entry.path.at(-1)) && !/location.*consent/i.test(entry.path.join(".")));
      if (!leaf) throw new Error("no simple value to test with");

      const lines = [];
      let accepted = 0;
      try {
        await me.call("PUT", "/privacy/preferences", { body: { [group]: nest(leaf.path, leaf.value) } });
        lines.push("sending one value on its own: accepted");
        accepted += 1;
      } catch (error) {
        lines.push(`sending one value on its own: ${why(error)}`);
      }
      try {
        await me.call("PUT", "/privacy/preferences", { body: { [group]: current } });
        lines.push("sending the whole group back: accepted");
        accepted += 1;
      } catch (error) {
        lines.push(`sending the whole group back: ${why(error)}`);
      }
      if (accepted === 0) throw new Error(lines.join("\n     "));
      return lines.join("\n     ");
    });
  }

  await check("Preferences: which text settings have fixed choices?", async () => {
    const lines = [];
    for (const group of GROUPS) {
      for (const leaf of leaves(preferences?.[group])) {
        if (typeof leaf.value !== "string" || SKIP.test(leaf.path.at(-1))) continue;
        const name = `${group}.${leaf.path.join(".")}`;
        try {
          await me.call("PUT", "/privacy/preferences", { body: { [group]: nest(leaf.path, "__not_a_choice__") } });
          lines.push(`${name}: accepts any text (restoring "${leaf.value}")`);
          await me.call("PUT", "/privacy/preferences", { body: { [group]: nest(leaf.path, leaf.value) } });
        } catch (error) {
          lines.push(`${name} (now "${leaf.value}"): ${why(error)}`);
        }
      }
    }
    return lines.length > 0 ? lines.join("\n     ") : "there are no text settings, only on/off switches";
  });

  await check("Profile: PUT /users/profile with the same values", async () => {
    await me.call("PUT", "/users/profile", {
      body: {
        firstName: profile.firstName,
        lastName: profile.lastName,
        headline: profile.headline ?? "",
        bio: profile.bio ?? "",
      },
    });
    return "accepted";
  });

  await check("Profile: which contact links are accepted?", async () => {
    const results = [];
    for (const [key, value] of [
      ["website", "https://example.com"],
      ["twitter", "blogify"],
      ["github", "blogify"],
      ["linkedin", "blogify"],
      ["phone", "+10000000000"],
    ]) {
      try {
        await me.call("PUT", "/users/profile", {
          body: { firstName: profile.firstName, lastName: profile.lastName, contact: { [key]: value } },
        });
        results.push(`${key}: accepted`);
      } catch (error) {
        results.push(`${key}: ${why(error)}`);
      }
    }
    const after = item(await me.call("GET", `/users/${USERNAME}`), "user", "profile");
    return `${results.join("\n     ")}\n     contact now looks like: ${JSON.stringify(after?.contact)}`;
  });

  await check("Profile picture: PUT then DELETE /users/profile/avatar", async () => {
    const form = new FormData();
    form.append("avatar", pngBlob(400, 400, [236, 72, 153]), "avatar.png");
    await me.call("PUT", "/users/profile/avatar", { form });
    const withAvatar = item(await me.call("GET", `/users/${USERNAME}`), "user", "profile");
    await me.call("DELETE", "/users/profile/avatar");
    const without = item(await me.call("GET", `/users/${USERNAME}`), "user", "profile");
    return `with a picture, "avatar" looks like: ${outline(withAvatar?.avatar)}\n     after removing it: ${outline(without?.avatar)}`;
  });

  await check("Cover picture: PUT /users/profile/cover", async () => {
    const form = new FormData();
    form.append("coverPicture", pngBlob(1200, 400, [236, 72, 153]), "cover.png");
    await me.call("PUT", "/users/profile/cover", { form });
    const after = item(await me.call("GET", `/users/${USERNAME}`), "user", "profile");
    return `"coverPicture" now looks like: ${outline(after?.coverPicture)}`;
  });

  await check("Security overview: GET /security/overview", async () =>
    outline((await me.call("GET", "/security/overview")).data));

  await check("Sessions: GET /security/sessions", async () => {
    const { items, where } = findList((await me.call("GET", "/security/sessions")).data);
    if (items.length === 0) throw new Error("no sessions came back");
    return `items at ${where} · first: ${outline(items[0])}`;
  });

  await check("Login history: GET /security/login-history", async () => {
    const response = await me.call("GET", "/security/login-history?limit=3");
    const { items, where } = findList(response.data);
    if (items.length === 0) throw new Error("no login history came back");
    return `items at ${where} · first: ${outline(items[0])}\n     meta: ${keys(response.meta) || "none"}`;
  });

  await check("Account activity: GET /security/activity", async () => {
    const { items, where } = findList((await me.call("GET", "/security/activity?limit=3")).data);
    return items.length > 0 ? `items at ${where} · first: ${outline(items[0])}` : "empty list (that can be normal)";
  });

  await check("Signing out another device: DELETE /security/sessions/:id", async () => {
    const other = await login(USERNAME); // a second device
    const { items } = findList((await me.call("GET", "/security/sessions")).data);
    const flag = (session) => session.current ?? session.isCurrent ?? session.isCurrentSession;
    if (!items.some((session) => flag(session) !== undefined)) {
      throw new Error(`no field says which session is the current one. Fields: ${keys(items[0])}`);
    }
    const target = items.find((session) => flag(session) === false);
    if (!target) throw new Error("could not find the second session");
    await me.call("DELETE", `/security/sessions/${idOf(target)}`);
    let after = "still works";
    try {
      await other.call("GET", "/auth/me");
    } catch (error) {
      after = `refused (${error.status})`;
    }
    return `signed out · the other device now: ${after}`;
  });

  await check("Signing out all other devices: POST /security/sessions/revoke-others", async () => {
    await login(USERNAME);
    const response = await me.call("POST", "/security/sessions/revoke-others");
    await me.call("GET", "/auth/me"); // this device must still work
    return `ok${response?.message ? ` · message: "${response.message}"` : ""}`;
  });

  await check("Location: status, consent, update, history, delete", async () => {
    const lines = [`status before: ${outline((await me.call("GET", "/location/status")).data)}`];
    await me.call("POST", "/location/consent", { body: { granted: true } });
    await me.call("POST", "/location/update", { body: { source: "manual", country: "India", state: "Maharashtra", city: "Pune" } });
    await me.call("POST", "/location/update", { body: { source: "browser", latitude: 18.5204, longitude: 73.8567, accuracy: 25 } });
    const status = (await me.call("GET", "/location/status")).data;
    lines.push(`status after: ${outline(status)}\n     values: ${JSON.stringify(status)}`);
    const { items, where } = findList((await me.call("GET", "/location/history")).data);
    lines.push(`history: items at ${where} · first: ${items[0] ? outline(items[0]) : "(none)"}`);
    await me.call("DELETE", "/location/history");
    await me.call("POST", "/location/consent", { body: { granted: false, deleteHistory: true } });
    return lines.join("\n     ");
  });

  console.log("\nNot tested here on purpose: changing a password, deleting an account, and \"this wasn't me\".");
  console.log("Paste this whole report to Claude.\n");
}

main().catch((error) => {
  console.error(`\n❌ ${error.message}`);
  if (/fetch failed/i.test(error.message)) console.error("   Is the backend running? Start it with:  npm run dev");
});