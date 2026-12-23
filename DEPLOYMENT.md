# Deploying Furnova to Vercel

Furnova is deployed as **two Vercel projects from the same GitHub repo**, plus two storage services:

```mermaid
flowchart LR
  U["Shopper's browser"] --> W["furnova-web (Vercel)<br/>Vue static site — frontend/"]
  U -->|"HTTPS /api"| A["furnova-api (Vercel)<br/>Express as serverless functions — backend/"]
  A -->|"pooled connection"| D[("Neon Postgres")]
  A -->|"product images"| B[("Vercel Blob")]
```

| Piece | Vercel project | Root Directory | Notes |
| --- | --- | --- | --- |
| Frontend | `furnova-web` | `frontend` | Vite static build; `frontend/vercel.json` adds SPA rewrites + asset caching |
| Backend | `furnova-api` | `backend` | Express is auto-detected; `src/server.js` exports the app (no `listen()` on Vercel) |
| Database | Neon (Vercel Marketplace) | — | Gives `DATABASE_URL` (pooled) + `DATABASE_URL_UNPOOLED` (migrations) |
| Images | Vercel Blob | — | Gives `BLOB_READ_WRITE_TOKEN`; admin uploads go here instead of local disk |

> [!NOTE]
> The Vercel Hobby (free) plan is for **non-commercial** use, which is fine for a portfolio demo. A real store that takes money needs the Pro plan.

---

## What was changed to make the app serverless-friendly

You don't need to do any of this; it's already in the code:

- **Entry point:** `backend/src/server.js` only calls `app.listen()` when not on Vercel, and always `export default app`.
- **Uploads:** `backend/src/services/storage.js` saves to Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, and to `uploads/` locally. It also checks the file's real bytes, so a disguised non-image file is rejected. The admin form uploads one image per request, because Vercel limits request bodies to 4.5 MB (the default max file size on Vercel is 4 MB).
- **Database:** `schema.prisma` has `directUrl = env("DATABASE_URL_UNPOOLED")` for migrations. `postinstall` runs `prisma generate`, and `vercel-build` runs `prisma migrate deploy`.
- **Proxy and CORS:** `trust proxy` is on for Vercel, so rate limiting sees real client IPs. `FRONTEND_URL` accepts a comma-separated list, and `CORS_ORIGIN_REGEX` can allow preview URLs. Unknown origins get no CORS headers.
- **Secrets:** the API refuses to start in production if `JWT_SECRET` is missing or shorter than 32 characters.
- **Demo data:** the seed reads `SEED_ADMIN_PASSWORD` and `SEED_CUSTOMER_PASSWORD`. The demo-login buttons can be hidden with `VITE_SHOW_DEMO_LOGIN=false`.

---

## Step 1: Push the repo to GitHub

```bash
cd /path/to/Furnova
git init && git add . && git commit -m "Furnova"
git branch -M main
git remote add origin https://github.com/<you>/furnova.git
git push -u origin main
```

`.env` files are git-ignored. Never commit them.

## Step 2: Create the API project

1. In Vercel, go to **Add New… → Project** and import the repo.
2. Set **Project Name** to `furnova-api` and **Root Directory** to `backend`. The framework preset should detect **Express**; leave the build and output settings at their defaults.
3. Don't deploy yet. First open the project's **Storage** tab:
   - **Create Database → Neon (Postgres)**, pick a region near your users, and connect it to `furnova-api`. This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
   - **Create → Blob**, then connect it to `furnova-api`. This adds `BLOB_READ_WRITE_TOKEN`.
4. Under **Settings → Environment Variables**, add:

| Name | Value |
| --- | --- |
| `JWT_SECRET` | Output of `openssl rand -base64 48` |
| `FRONTEND_URL` | `https://furnova-web.vercel.app` (fix it in Step 5 once you know the real URL) |
| `JWT_EXPIRES_IN` | `7d` (optional) |
| `AI_GATEWAY_API_KEY` | Optional — enables LLM responses for the AI Shopping Assistant via Vercel AI Gateway (if omitted and OIDC isn't enabled, Furnova automatically uses its built-in smart catalog assistant) |
| `AI_GATEWAY_MODEL` | Optional — defaults to `google/gemini-3-flash` |
| `PAYMOB_BASE_URL` | Optional — `https://accept.paymob.com` (Egypt) or `https://ksa.paymob.com` (Saudi Arabia) |
| `PAYMOB_SECRET_KEY` | Optional — Paymob Secret Key (`egy_sk_test_...` / `sau_sk_test_...` / live key) |
| `PAYMOB_PUBLIC_KEY` | Optional — Paymob Public Key (`egy_pk_test_...` / `sau_pk_test_...`) |
| `PAYMOB_HMAC_SECRET` | Optional — HMAC secret from Paymob Dashboard → Settings → HMAC |
| `PAYMOB_INTEGRATION_IDS` | Optional — comma-separated Paymob integration IDs (e.g. `123456,789012` or `card`) |
| `BACKEND_PUBLIC_URL` | Optional — e.g. `https://furnova-api.vercel.app` (used for Paymob `notification_url` webhooks) |

5. Under **Settings → Functions**, set the function region to the **same region as your Neon database**. This matters a lot for latency.
6. **Deploy.** The build runs `prisma migrate deploy`, which creates all tables.
7. Open `https://furnova-api.vercel.app/api/health`. You should see `{"success":true,...}`.

## Step 3: Seed the production database (once)

Run this from your machine against the Neon database. Copy both URLs from Vercel → `furnova-api` → **Settings → Environment Variables**, or use `vercel env pull`.

```bash
cd backend
DATABASE_URL="postgresql://...-pooler...neon.tech/neondb?sslmode=require" \
DATABASE_URL_UNPOOLED="postgresql://...neon.tech/neondb?sslmode=require" \
SEED_ADMIN_PASSWORD="<a strong password>" \
SEED_CUSTOMER_PASSWORD="<another password>" \
npm run seed
```

> [!WARNING]
> If you leave out `SEED_ADMIN_PASSWORD`, the live site gets the public demo login `admin@furnova.com / Admin@123456`. Only do that for a throw-away demo.

## Step 4: Create the web project

1. **Add New… → Project**, then import the **same repo** again.
2. Set **Project Name** to `furnova-web` and **Root Directory** to `frontend`. The preset is **Vite**.
3. Add these environment variables. They are baked in at build time, so redeploy after changing them.

| Name | Value |
| --- | --- |
| `VITE_API_URL` | `https://furnova-api.vercel.app/api` |
| `VITE_UPLOADS_URL` | `https://furnova-api.vercel.app/uploads` (only used for old local uploads; Blob images have full URLs) |
| `VITE_SHOW_DEMO_LOGIN` | `true` for a recruiter demo using demo passwords, `false` otherwise |

4. **Deploy.**

## Step 5: Connect the two projects

1. Copy the real frontend URL, for example `https://furnova-web.vercel.app`.
2. In `furnova-api`, set `FRONTEND_URL` to it. Add a custom domain too, comma-separated: `https://furnova-web.vercel.app,https://www.furnova.com`.
3. Optional: to let **preview** deployments call the API, set `CORS_ORIGIN_REGEX` to `^https://furnova-web-.*\.vercel\.app$`.
4. **Redeploy** `furnova-api` (Deployments → ⋯ → Redeploy). Environment variable changes only apply to new deployments.

## Step 6: Smoke-test the live site

- [ ] The home page loads products and categories.
- [ ] Refreshing on `/products/<slug>` works (the SPA rewrite).
- [ ] Register, log in, add to cart, and check out with the simulated card.
- [ ] The order shows in **My Orders**.
- [ ] Admin: the dashboard loads, and uploading a product image gives a `…blob.vercel-storage.com` URL.
- [ ] Switching language (Arabic) and currency (EGP/SAR) works.

If the browser shows a CORS error, `FRONTEND_URL` doesn't exactly match the site origin (`https://`, no trailing slash), or the API wasn't redeployed.

---

## Ongoing workflow

- **Deploying:** push to `main` and both projects redeploy. New Prisma migrations are applied automatically by `vercel-build`.
- **Schema changes:** run `npx prisma migrate dev --name <change>` locally and commit the generated `prisma/migrations/` folder.
- **Preview deployments:** the API build runs migrations against whatever `DATABASE_URL_UNPOOLED` that environment has. Enable Neon's *preview branches* in the integration so previews don't migrate production, or scope the database variables to *Production* only.

## Limitations to know about

| Topic | What it means | How to upgrade |
| --- | --- | --- |
| Rate limiting | Counters are in memory and per function instance, so they're weaker on serverless | Use a shared store (e.g. Upstash Redis) |
| Password reset | In production the reset token is no longer shown on screen, and no email is sent | Add an email provider in `auth.controller.js` → `forgotPassword` |
| Cold starts | The first request after idle takes about 1 second longer | Normal for serverless; Fluid Compute reduces it |
| Exchange rates | Manual (Admin → Currencies) | Scheduled job or Vercel Cron that updates rates |
| Payments | Simulated | Integrate Stripe/Paymob in `order.controller.js` |

## Prefer a long-running server?

The backend still runs as a normal Node server (`npm start`), so you can host the **API on Render, Railway or Fly.io** and keep the **frontend on Vercel**. Use any Postgres provider. If the host has no persistent disk, keep the Vercel Blob token, or swap `services/storage.js` for S3 or Cloudinary.
