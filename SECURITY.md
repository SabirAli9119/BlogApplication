# Security policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Include the endpoint or feature, the steps to reproduce, and what an attacker could achieve.

You will get a first reply within a few days. Please give a reasonable amount of time for a fix before sharing details publicly.

## Supported versions

Only the latest commit on the `main` branch is supported.

## What is already protected

The README's Security section lists the main protections: token handling, cross-site write protection, rate limiting, input validation, permissions and audit logging, and data minimisation for location data.

## If you deploy this project

- Never commit `.env`. Rotate any secret that was ever exposed (database password, JWT secrets, API keys).
- Follow the production checklist in `docs/DEPLOYMENT.md`.