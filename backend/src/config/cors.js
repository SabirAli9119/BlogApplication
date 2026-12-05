import { env } from "./env.js";

// The frontend, plus the API's own address (the /api/docs page calls the API from there).
export const allowedOrigins = () => new Set([env.clientUrl, env.serverUrl]);

export const corsOptions = {
  origin: (origin, callback) => {
    // no origin = curl / Postman / server-to-server
    if (!origin || allowedOrigins().has(origin)) return callback(null, true);
    callback(new Error("Not allowed by CORS"));
  },
  credentials: true, // needed for HTTP-only cookies
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
};