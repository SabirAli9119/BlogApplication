import path from "path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { corsOptions } from "./config/cors.js";
import routes from "./routes/index.js";
import { originGuard } from "./middleware/originGuard.middleware.js";
import { apiLimiter } from "./middleware/rateLimiter.middleware.js";
import { sanitizeInput } from "./middleware/sanitize.middleware.js";
import { notFound } from "./middleware/notFound.middleware.js";
import { errorHandler } from "./middleware/errorHandler.middleware.js";

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");

// cross-origin: the React app (another origin) must be able to show our images
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(originGuard); // writes from other websites are refused first, with a clear code
app.use(cors(corsOptions));
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(sanitizeInput);

// Access log: method, path, status, time. Never query strings (they can hold sensitive values), cookies or bodies.
morgan.token("path", (req) => req.originalUrl.split("?")[0]);
if (env.nodeEnv !== "test") {
  app.use(
    morgan(
      env.isProd
        ? ":remote-addr :method :path :status :res[content-length] - :response-time ms"
        : ":method :path :status :response-time ms"
    )
  );
}

// local image fallback for development (production uses Cloudinary)
app.use("/uploads", express.static(path.resolve(env.uploadDir), { maxAge: "7d" }));

app.use("/api", apiLimiter);
// interactive API documentation (development by default, see ENABLE_API_DOCS)
if (env.enableApiDocs) {
  const { default: docsRoutes } = await import("./routes/docs.routes.js");
  app.use("/api/docs", docsRoutes);
}
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

export default app;