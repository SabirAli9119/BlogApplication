# Deploying Blogify (backend)

This guide deploys the **API**. The frontend gets its own deployment notes when it is built. Settings and screens on hosting dashboards change over time. If a step does not match what you see, follow the host's current documentation and keep the *intent* of the step.

## What you will set up

| Service | Used for | Free tier available? |
|---|---|---|
| MongoDB Atlas | Database | Yes (M0 cluster, no automatic backups) |
| Cloudinary | Image storage | Yes |
| An SMTP email provider | Verification and reset emails | Usually, with limits |
| Render (or Railway, Fly.io) | Running the API | Free plans sleep when idle |

## Decide first: how will the frontend and API share cookies?

Login uses HTTP-only cookies with `SameSite=Strict` in production, which is the safest setting. Browsers only send those cookies when the frontend and API are the **same site**. Choose one:

| Option | Example | Notes |
|---|---|---|
| **A. Sibling subdomains (recommended)** | `app.example.com` and `api.example.com` | Set `COOKIE_DOMAIN=.example.com`. Needs a domain you own. Real-time notifications work. |
| **B. One server for both** | The API also serves the built frontend | No cookie or CORS issues. We add this in the frontend deployment phase. |
| **C. Unrelated free domains** | `me.vercel.app` and `me.onrender.com` | Not recommended. Browsers treat these as different sites, so cookie login fails or is blocked. |

You can deploy and test the API now. Just plan the frontend URL (it must be `https`) before you finish `CLIENT_URL`.

## Step 1: MongoDB Atlas

1. Create a free account and a cluster (M0 is fine for a portfolio).
2. **Database Access:** add a user, for example `blogify_app`, with a long random password. Give it the `readWrite` role on the `blogify` database only. This is the least privilege the app needs.
3. **Network Access:** Atlas blocks unknown addresses. Render's free plan has no fixed outgoing IP, so you will probably have to allow `0.0.0.0/0` (anywhere). That is acceptable only because the database user has a strong password and limited rights. On a paid plan, allow only your host's outgoing IPs.
4. **Connect, Drivers:** copy the connection string and set the database name in it:
   ```
   mongodb+srv://blogify_app:PASSWORD@cluster0.xxxxx.mongodb.net/blogify?retryWrites=true&w=majority
   ```
   If the password has special characters (`@ : / ? # %`), URL-encode them.

## Step 2: Cloudinary

Create an account and copy the **Cloud name**, **API key** and **API secret** from the dashboard. They become `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. Folders are created automatically on first upload.

## Step 3: Email

Production requires working email, because verification emails are mandatory there. Pick any SMTP provider (Brevo, Resend, Mailgun and others have free tiers). From the provider's SMTP page copy host, port, username and password into `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`. Set `SMTP_FROM` to an address on a domain or sender you have **verified** with the provider. Without that, mail is rejected or lands in spam.

## Step 4: Secrets

Generate two different values (run twice):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Use one for `JWT_ACCESS_SECRET` and the other for `JWT_REFRESH_SECRET`. Never reuse a secret from development. Never paste secrets into chats, commits or screenshots.

## Step 5: Deploy the API on Render

1. Push your code to GitHub.
2. In Render: **New, Web Service**, pick your repository.
3. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci --omit=dev`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Instance type:** Free works for testing. Free instances sleep after a period of inactivity, so the first request is slow and background jobs and real-time connections pause. Use a paid instance for real use.
4. Add these **environment variables**:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `MONGO_URI` | your Atlas connection string |
| `CLIENT_URL` | the frontend's `https://` address |
| `SERVER_URL` | this API's public `https://` address (shown by Render after creation; set it, then redeploy) |
| `COOKIE_DOMAIN` | `.example.com` if you chose option A, otherwise leave unset |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | your two generated secrets |
| `BCRYPT_ROUNDS` | `12` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from Cloudinary |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | from your email provider |
| `ENABLE_API_DOCS` | `true` if you want the docs public, otherwise leave unset |

Leave `PORT` alone, because Render provides it. The other settings have safe defaults (see `backend/.env.example`).

5. Deploy. If the server refuses to start, the log says exactly which setting is unsafe. Production checks reject placeholder secrets, short secrets, identical secrets, non-https URLs and weak hashing rounds.

Railway, Fly.io and similar hosts need the same ingredients: run `npm ci --omit=dev` then `npm start` from the `backend` folder, set the same variables, and use `/api/health` as the health check.

## Step 6: Prepare the production database

Run these **once from your own computer**, pointing at the production database. PowerShell:

```powershell
cd backend
$env:MONGO_URI = "mongodb+srv://blogify_app:PASSWORD@cluster0.xxxxx.mongodb.net/blogify?retryWrites=true&w=majority"
npm run db:indexes
npm run seed:roles
npm run seed:categories
```

Then create your first super admin (use a strong password you have not used elsewhere):

```powershell
$env:ADMIN_EMAIL = "you@example.com"
$env:ADMIN_USERNAME = "admin"
$env:ADMIN_FIRST_NAME = "Your"
$env:ADMIN_LAST_NAME = "Name"
$env:ADMIN_DOB = "1999-05-20"
$env:ADMIN_PASSWORD = "a-long-strong-password-1!"
npm run create:admin
Remove-Item Env:ADMIN_PASSWORD
Remove-Item Env:MONGO_URI
```

Log in, then change that password from inside the app.

> **Never run `npm test`, `check:*` or `check:perf` against production.** They create and delete temporary data and are meant for development databases only.

## Step 7: Smoke test the deployment

```bash
cd backend
npm run smoke -- https://your-api.onrender.com --docs
```

All lines should show ✅. A ❌ names the problem. Common ones are in the table at the end.

## Step 8: Keep it healthy

- **Uptime monitoring:** point a monitor (UptimeRobot, Better Stack, or similar) at `/api/health`. It returns 503 when the database is unreachable. On free hosting a monitor also keeps the service awake.
- **Backups:** Atlas M0 has no automatic backups. Back up regularly with `mongodump` (MongoDB Database Tools), or use a paid tier with backups. Test a restore at least once.
- **Logs:** use the host's log viewer. Look for `Unsafe production configuration`, database errors and repeated 5xx responses.
- **Dependencies:** run `npm run audit:prod` regularly. CI also audits on every push.
- **Rotating secrets:** replacing the JWT secrets signs every user out. Do it at once if a secret may have leaked. Rotate the database password in Atlas and in the host's variables together.
- **New indexes:** after a release that adds indexes, run `npm run db:indexes` once.
- **Rollback:** redeploy the previous commit from the host's dashboard. The app has no destructive migrations.

## Option: run with Docker

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

This is a local, production-like setup (API plus MongoDB). It runs with `NODE_ENV=development` because production mode demands https and real secrets. To deploy the image on a container host, build `backend/Dockerfile` and give the container the production variables above.

## Running more than one server

Blogify is built to run as **one instance**. If you scale out, these things are per-instance:

| What | Effect with several instances | What to do |
|---|---|---|
| Housekeeping jobs | Every instance runs them | Set `RUN_JOBS=false` on all but one |
| Real-time notifications (Socket.IO) | A user connected to server A will not get events raised on server B | Add the Socket.IO Redis adapter (`@socket.io/redis-adapter` with a Redis server) |
| Rate-limit counters | Each instance counts separately, so limits become looser | Use a shared store such as Redis for the limiter |
| Permission cache (30 seconds) | Changes may take up to 30 seconds to reach other instances | Acceptable for most uses |

## Production checklist

- [ ] `NODE_ENV=production`; the server starts without the unsafe-configuration error
- [ ] Two different random JWT secrets of at least 32 characters, not used anywhere else
- [ ] `CLIENT_URL` and `SERVER_URL` are the real `https://` addresses
- [ ] Cookie plan chosen (option A or B), `COOKIE_DOMAIN` set if needed
- [ ] Atlas user has `readWrite` on the one database only; strong password
- [ ] `db:indexes`, `seed:roles`, `seed:categories` run; first admin created and password changed
- [ ] Cloudinary and SMTP working (register a test account and receive the email)
- [ ] `npm run smoke -- <url>` is all green
- [ ] Uptime monitor on `/api/health`
- [ ] Backup plan decided and a restore tested
- [ ] `.env` is not in Git (`git ls-files | findstr .env` shows only `.env.example`)
- [ ] API docs on or off, as intended

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Server exits with `Unsafe production configuration` | A secret is a placeholder, too short or duplicated, or a URL is not `https`; the message lists which |
| `bad auth` or `Authentication failed` from MongoDB | Wrong username or password, or an unencoded special character in the password |
| Timeouts connecting to MongoDB | Your host's IP is not allowed in Atlas Network Access |
| `403 ORIGIN_NOT_ALLOWED` from the frontend | `CLIENT_URL` does not exactly match the frontend address (scheme, host, no trailing slash) |
| Login works but you are logged out on the next request | Frontend and API are different sites (see the cookie options) or `COOKIE_DOMAIN` is wrong |
| Real-time notifications never arrive | Same cookie or origin problem, or the free instance is asleep |
| No emails arrive | SMTP values wrong or the sender is not verified at the provider; check the provider's logs |
| First request is very slow | Free instance waking up from sleep |