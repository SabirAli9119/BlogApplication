// Shared helpers for the development scripts (demo data and checks).
import "dotenv/config";
import zlib from "node:zlib";

export const BASE = (process.env.DEMO_API_URL || `http://localhost:${process.env.PORT || 5000}/api`).replace(/\/+$/, "");

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- a small valid PNG, so uploads work without any image files ----
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body));
  return Buffer.concat([length, body, crc]);
}

function makePng(width, height, [r, g, b]) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const row = Buffer.alloc(1 + width * 3);
  for (let x = 0; x < width; x += 1) {
    row[1 + x * 3] = r;
    row[2 + x * 3] = g;
    row[3 + x * 3] = b;
  }
  const pixels = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export const pngBlob = (width, height, color) => new Blob([makePng(width, height, color)], { type: "image/png" });

// ---- an API client that remembers cookies, like a browser ----
export class Client {
  constructor(label) {
    this.label = label;
    this.cookies = new Map();
  }

  async call(method, path, { body, form } = {}) {
    const headers = { Accept: "application/json" };
    if (this.cookies.size > 0) {
      headers.Cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    }
    let payload;
    if (form) {
      payload = form;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }

    const response = await fetch(`${BASE}${path}`, { method, headers, body: payload });

    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(";")[0];
      const index = pair.indexOf("=");
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }

    const json = await response.json().catch(() => null);
    await sleep(120);

    if (!response.ok) {
      const error = new Error(`${json?.message || response.statusText} (${method} ${path} → ${response.status})`);
      error.status = response.status;
      error.code = json?.code;
      error.details = json?.details;
      throw error;
    }
    return json;
  }
}

// ---- helpers for reading answers whose exact shape we are checking ----
export const idOf = (value) => value?._id ?? value?.id;

export const item = (response, ...keys) => {
  const data = response?.data;
  for (const key of keys) if (data?.[key] && typeof data[key] === "object") return data[key];
  return data;
};

export function findList(data) {
  if (Array.isArray(data)) return { items: data, where: "data" };
  for (const [key, value] of Object.entries(data ?? {})) {
    if (Array.isArray(value)) return { items: value, where: `data.${key}` };
  }
  return { items: [], where: "nothing" };
}

export const keys = (value) => Object.keys(value ?? {}).join(", ");

// A compact picture of a JSON answer, e.g. { user: { name: string }, items: [3 × { id: string }] }
export function outline(value, depth = 0) {
  if (Array.isArray(value)) return `[${value.length} × ${value.length ? outline(value[0], depth + 1) : "empty"}]`;
  if (value && typeof value === "object") {
    if (depth >= 3) return "{…}";
    return `{ ${Object.entries(value)
      .map(([key, inner]) => `${key}: ${outline(inner, depth + 1)}`)
      .join(", ")} }`;
  }
  if (value === null) return "null";
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? "date" : typeof value;
}

export const why = (error) =>
  `${error.message}${error.code ? ` [code: ${error.code}]` : ""}${error.details ? ` details: ${JSON.stringify(error.details)}` : ""}`;