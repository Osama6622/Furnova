# Furnova — Full-Stack Furniture E-Commerce Platform

Furnova is a complete, working furniture & home-decor store: a **Vue 3** storefront and admin dashboard talking to an **Express + Prisma + PostgreSQL** REST API.

- Storefront: browse, search, filter, sort, product details, reviews, wishlist, cart (guest + synced), coupons, 5-step checkout, orders, tracking, account area.
- Admin: dashboard with real stats and revenue chart; product, category, order, customer, coupon and currency management.
- **English + Arabic (RTL)** and **multi-currency (USD, EGP, SAR)** with admin-editable exchange rates. Prices are stored in USD; each order saves the currency and rate used at checkout.
- Payments are **simulated** (Cash on Delivery + a mock gateway). Nothing real is charged; see *Payments* below.

> New here? Read **[DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md)** for a file-by-file tour and "how do I change X?" recipes.
> Deploying? See **[DEPLOYMENT.md](DEPLOYMENT.md)** for step-by-step Vercel + Neon + Vercel Blob instructions.

## Tech stack

| Layer | Tech |
| --- | --- |
| Frontend | Vue 3 (Composition API), Vite, Pinia, Vue Router, Bootstrap 5 + SCSS, Axios, Bootstrap Icons, Chart.js |
| Backend | Node.js, Express (ES modules), Prisma ORM, Zod validation, JWT, bcryptjs, Helmet, CORS, express-rate-limit, Multer |
| Database | PostgreSQL 16 (Docker Compose) |
| Tooling | Vitest (frontend + backend), Supertest, ESLint, Prettier |

## Quick start

Prerequisites: Node 20+, Docker (for PostgreSQL).

```bash
# 1. Database
docker compose up -d

# 2. Backend (http://localhost:5001)
cd backend
cp .env.example .env          # already present in this repo for local dev
npm install
npx prisma migrate dev        # creates tables
npm run seed                  # 8 categories, 10 brands, 44 products, 11 customers, orders, coupons
npm run dev

# 3. Frontend (http://localhost:5173)
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

> The API uses port **5001** because macOS reserves 5000 for AirPlay Receiver. Change `PORT` in `backend/.env` and `VITE_API_URL` in `frontend/.env` together if you want another port.

### Demo credentials (development only)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@furnova.com` | `Admin@123456` |
| Customer | `customer@furnova.com` | `Customer@123456` |

All seeded customers (e.g. `liam.carter@example.com`) share the customer password. **These are demo credentials created by the seed script — never use them in production.** Remove or change them before deploying.

Demo coupons: `WELCOME10` (10% over \$200), `SAVE50` (\$50 over \$400), `FURNOVA20` (20% over \$750), `FREESTYLE15`, and `EXPIRED10` (expired, for testing).

Test card (simulated gateway): any number with 12+ digits, e.g. `4242 4242 4242 4242`.

## Scripts

| Where | Command | Purpose |
| --- | --- | --- |
| backend | `npm run dev` | API with auto-reload (nodemon) |
| backend | `npm start` | Production start |
| backend | `npx prisma migrate dev` | Apply/create migrations |
| backend | `npx prisma migrate deploy` | Apply migrations in production |
| backend | `npm run seed` | Seed demo data (idempotent for catalog/users; orders only when none exist) |
| backend | `npm test` | API tests (needs the seeded DB) |
| frontend | `npm run dev` | Vite dev server |
| frontend | `npm run build` | Production build in `frontend/dist` |
| frontend | `npm run preview` | Serve the production build |
| frontend | `npm test` | Component + store tests |

Backend tests run against the local seeded database. They create a throw-away user and clean it up afterwards.

## API overview (`/api`)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `/auth/reset-password` |
| Users | `PUT /users/profile`, `PUT /users/password`, CRUD `/users/addresses` |
| Products | `GET /products` (search, category, brand, minPrice, maxPrice, minRating, inStock, sort, page, limit), `GET /products/:idOrSlug`, admin `POST/PUT/DELETE`, admin `POST /products/upload` |
| Reviews | `GET/POST /products/:id/reviews` |
| Categories / Brands | `GET /categories`, admin `POST/PUT/DELETE`; `GET /brands` |
| Cart | `GET /cart`, `POST /cart/items`, `PUT/DELETE /cart/items/:id`, `POST /cart/merge`, `DELETE /cart` |
| Wishlist | `GET /wishlist`, `POST /wishlist`, `DELETE /wishlist/:productId` |
| Orders | `POST /orders`, `GET /orders`, `GET /orders/:id`, `PUT /orders/:id/cancel` |
| Coupons | `POST /coupons/validate`; admin CRUD on `/coupons` |
| Admin | `GET /admin/dashboard`, `/admin/revenue`, `/admin/orders`, `PUT /admin/orders/:id`, `/admin/customers`, `/admin/customers/:id`, `PATCH /admin/customers/:id/toggle-status` |
| Newsletter | `POST /newsletter/subscribe` |
| Currencies | `GET /currencies`, admin `PUT /currencies/:code` |

Responses use `{ success, message?, data? }`; errors use `{ success:false, message, details? }`.

## Security notes

- Passwords hashed with bcrypt; JWT sent as a Bearer token (and an httpOnly cookie).
- Role-based authorization (`CUSTOMER`/`ADMIN`) on every admin route.
- **Prices are never trusted from the client.** Cart totals, coupon discounts, shipping and tax are recomputed on the server inside a DB transaction that also checks and decrements stock.
- Zod validation on all inputs, Helmet, CORS allow-list, rate limiting (stricter on auth), upload validation (image MIME types, size and count limits), Prisma parameterized queries.
- Forgot-password has no email provider: in non-production the API returns the reset token so you can complete the flow locally. Wire up an email service before going live.
- Set a strong `JWT_SECRET` in production. `.env` files are git-ignored.

## Payments (simulated)

`MOCK_CARD` marks the order paid and stores only the last 4 digits plus a fake transaction id; `COD` leaves payment pending until an admin marks it paid. The logic lives in `backend/src/controllers/order.controller.js` (look for `isOnlinePaid`). To integrate a real provider (e.g. Stripe), create a payment intent there, and confirm it via a webhook before marking the order paid.

## Project structure

```
Furnova/
├── docker-compose.yml        PostgreSQL
├── backend/
│   ├── prisma/               schema.prisma, migrations, seed.js
│   ├── src/                  config, controllers, middleware, routes, validators, utils, app.js, server.js
│   ├── tests/                API tests
│   └── uploads/              admin-uploaded images
└── frontend/
    └── src/                  views, components, layouts, stores, router, services, assets/styles
```

## Production build

```bash
cd frontend && npm run build           # static files in dist/ (serve with any static host / CDN)
cd backend && npx prisma migrate deploy && NODE_ENV=production npm start
```

Set `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, and build the frontend with `VITE_API_URL` pointing at your API. Uploaded images are stored on local disk; use object storage (S3 etc.) for multi-instance deployments.

## Known limitations

- Product images are hotlinked from Unsplash (with an automatic fallback image if one fails).
- Emails (order confirmations, password reset) are not sent.
- Payments are simulated by design.
