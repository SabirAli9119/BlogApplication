import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { openApiSpec } from "../docs/openapi.js";

const router = Router();

// The docs page needs inline styles and scripts, which the strict default policy blocks.
// Relaxed ONLY for this path; every other route keeps the strict policy.
router.use((req, res, next) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'"
  );
  next();
});

// raw spec: import it into Postman or Insomnia
router.get("/openapi.json", (req, res) => res.json(openApiSpec));

router.use(
  "/",
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: "Blogify API docs",
    swaggerOptions: { persistAuthorization: true, tryItOutEnabled: true },
  })
);

export default router;