# Furnova Developer Guide

A walkthrough of everything in the project, written so you can read it top to bottom and then change things confidently. Paths are relative to the project root.

---

## 1. The big picture

```
Browser (Vue 3 SPA)  ──Axios──▶  Express REST API  ──Prisma──▶  PostgreSQL
   frontend/                       backend/src                    (Docker)
```

- The **frontend never contains product data**. Everything comes from `/api/...`.
- The **backend is the source of truth for money**. Prices, discounts, shipping, tax and stock are calculated server-side (see §4.3).
- **Pinia stores** hold client state and call the API. **Views** (pages) use stores. **Components** are reusable pieces.

### Request lifecycle (backend)
`routes/*.routes.js` → `middleware` (rate limit, `authenticate`, `authorize`, `validate(zodSchema)`) → `controllers/*.controller.js` → Prisma → JSON. Any thrown error (including `AppError`, Zod and Prisma errors) is converted to a clean JSON response in `middleware/errorHandler.js`.

---

## 2. Running it
See [README.md](README.md). Short version: `docker compose up -d`, then in `backend/`: `npm install && npx prisma migrate dev && npm run seed && npm run dev`, and in `frontend/`: `npm install && npm run dev`.

Ports: API **5001**, frontend **5173**, PostgreSQL **5432**.

---

## 3. Database (`backend/prisma/schema.prisma`)

| Model | Purpose / notable fields |
| --- | --- |
| `User` | `role` (CUSTOMER/ADMIN), `isActive`, hashed password, reset-token fields |
| `Address` | saved addresses, `isDefault` |
| `Category`, `Brand` | `slug` unique; category `sortOrder` |
| `Product` | `price`, `discountPrice` (Decimal 10,2), `stock`, flags (`isFeatured`, `isBestSeller`, `isNewArrival`, `isActive`), `colors[]`, `sizes[]`, `specifications` (JSON), cached `avgRating`/`reviewCount`/`soldCount` |
| `ProductImage` | ordered images, `isPrimary` |
| `Cart` / `CartItem` | one cart per user; unique on (cart, product, color, size) |
| `Wishlist` / `WishlistItem` | one per user; unique (wishlist, product) |
| `Order` / `OrderItem` | order stores a **snapshot** of address, names, unit prices so history never changes when products change |
| `Payment` | one per order, method/status, `cardLast4`, simulated `transactionId` |
| `Coupon` | `PERCENTAGE`/`FIXED`, min order, max discount, usage limit, expiry |
| `Review` | unique per (user, product) |
| `NewsletterSubscription` | unique email |

**Changing the schema:** edit `schema.prisma`, run `npx prisma migrate dev --name what_changed`, and update the seed/controllers that use the field.

**Seed data:** `backend/prisma/seed.js`. Edit the arrays at the top (`categoriesData`, `brandsData`, `productsData`, `customersData`, `couponsData`). Images are Unsplash URLs in the `IMG` object. To start from scratch: `npx prisma migrate reset` (drops data, re-runs seed).

---

## 4. Backend (`backend/src`)

### 4.1 File map
| Folder / file | What it does |
| --- | --- |
| `server.js` | connects Prisma, starts listening |
| `app.js` | Helmet, CORS, JSON parsing, `/uploads` static files, mounts `/api`, error handlers |
| `config/env.js` | reads `.env` (port, JWT, upload dir, frontend URL) |
| `config/prisma.js` | shared Prisma client |
| `routes/index.js` | mounts every router under `/api/<name>` |
| `routes/*.routes.js` | URL → middleware → controller wiring (**add new endpoints here**) |
| `controllers/*.controller.js` | the business logic |
| `validators/*.validator.js` | Zod schemas for request bodies |
| `middleware/auth.js` | `authenticate` (JWT → `req.user`) and `authorize('ADMIN')` |
| `middleware/rateLimit.js` | general limiter + stricter auth limiter |
| `middleware/upload.js` | Multer config (types: jpeg/png/webp/avif, 5 MB, 6 files) |
| `middleware/errorHandler.js` | 404 + central error → JSON |
| `utils/pricing.js` | **all money rules** (shipping, tax, coupons, totals) |
| `utils/AppError.js`, `asyncHandler.js`, `slugify.js` | small helpers |

### 4.2 Adding an endpoint (recipe)
1. Zod schema in `validators/`.
2. Controller function wrapped in `asyncHandler`; throw `new AppError('msg', 4xx)` for expected errors.
3. Route in `routes/x.routes.js`: `router.post('/', authenticate, authorize('ADMIN'), validate(schema), handler)`.
4. If it's a new router file, register it in `routes/index.js`.
5. Add a test in `backend/tests/api.test.js`.

### 4.3 Money rules — `utils/pricing.js`
Edit this file to change business rules:
- `SHIPPING_RATES` — price and free-shipping threshold per method.
- `TAX_RATE` — currently 8%.
- `evaluateCoupon()` — active / expiry / usage limit / minimum / max-discount checks.
- `calculateOrderTotals()` — `subtotal − discount + shipping + tax(on discounted subtotal)`.

The frontend duplicates the shipping/tax numbers **only for display** (`cartStore.js`, `CheckoutView.vue`). If you change a rule, change it in both; the server's answer is always the one that is charged.

### 4.4 Order creation — `controllers/order.controller.js`
Runs inside one `prisma.$transaction`: load the user's cart → verify each product is active and in stock → compute prices from the DB → evaluate coupon → atomically decrement stock (`updateMany ... stock >= qty`, so two buyers can't oversell) → create order + items + payment → bump coupon usage → clear cart. Any failure rolls everything back.

### 4.5 Auth — `controllers/auth.controller.js`
Register/login return a JWT (7 days, set `JWT_EXPIRES_IN`). The token is also set as an httpOnly cookie, but the SPA uses the `Authorization: Bearer` header. Deactivated users get 403 at login and on every request.

### 4.6 Payments
See the "Payments (simulated)" section of the README. `COD` → order `PENDING`/payment `PENDING`. `MOCK_CARD` → order `CONFIRMED`/payment `PAID`.

---

## 5. Frontend (`frontend/src`)

### 5.1 File map
| Path | What it does |
| --- | --- |
| `main.js` | creates the app, restores the session (`/auth/me`), loads cart + wishlist, then mounts the router |
| `App.vue` | `<router-view>` + toast container |
| `router/index.js` | all routes; guards: `requiresAuth`, `requiresAdmin`, `guestOnly` |
| `layouts/StoreLayout.vue` | announcement bar + navbar + footer around store pages |
| `layouts/AdminLayout.vue` | admin sidebar + top bar |
| `services/api.js` | Axios instance: base URL, attaches token, builds `error.friendlyMessage` |
| `stores/*.js` | Pinia stores (below) |
| `utils/formatters.js` | `formatPrice`, `formatDate`, image URL helper + fallback image |
| `components/common/` | `ProductCard`, `StarRating`, `OrderStatusBadge`, `EmptyState`, `LoadingSpinner`, `AppModal` |
| `components/layout/` | `SiteNavbar`, `SiteFooter`, `AnnouncementBar`, `ToastContainer` |
| `assets/styles/_variables.scss` | **design tokens** (colors, fonts, radii) and Bootstrap overrides |
| `assets/styles/main.scss` | global styles + custom classes (`.furnova-card`, `.btn-furnova`, `.eyebrow`…) |

### 5.2 Views
| Route | File |
| --- | --- |
| `/` | `views/HomeView.vue` |
| `/products` | `views/ProductsView.vue` (filters live in the URL query string) |
| `/products/:slug` | `views/ProductDetailView.vue` |
| `/cart` | `views/CartView.vue` |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | `views/auth/*` |
| `/checkout`, `/order-confirmation/:id` | `views/CheckoutView.vue`, `OrderConfirmationView.vue` |
| `/account/*` | `views/account/*` (profile, addresses, orders, order detail + tracking, wishlist, password) |
| `/admin/*` | `views/admin/*` (dashboard, products, categories, orders, customers, coupons) |

### 5.3 Stores
| Store | Responsibility |
| --- | --- |
| `authStore` | user, token (localStorage `furnova_token`), login/register/logout, profile, password |
| `productsStore` | product list + pagination, current product, related, **recently viewed** (localStorage) |
| `cartStore` | **guests**: cart in localStorage (`furnova_guest_cart`). **Logged in**: server cart. `mergeGuestCartAfterLogin()` posts the guest items to `/cart/merge`. Also coupon state and display totals |
| `wishlistStore` | server-backed wishlist (login required) |
| `categoriesStore` | categories + brands (cached) |
| `ordersStore` | my orders, current order, place/cancel |
| `toastStore` | success/error notifications |

### 5.4 Styling
Brand colours live in `_variables.scss` (`$furnova-primary #252525`, `$furnova-secondary #B89B7A`, background `#F8F7F4`) and are mirrored as CSS variables in `main.scss`. Fonts: Cormorant Garamond (headings) + Plus Jakarta Sans (body), loaded in `frontend/index.html`. Prefer the custom classes (`furnova-card`, `btn-furnova`, `btn-furnova-accent`, `btn-furnova-outline`, `eyebrow`, `bg-sand`) so pages stay consistent.

---

## 6. "How do I change…?" recipes

| I want to… | Do this |
| --- | --- |
| Change brand colours | `_variables.scss` (and the matching `:root` vars in `main.scss`) |
| Change hero image/text | `views/HomeView.vue` (template text + `.hero` background URL in `<style>`) |
| Change free-shipping threshold / tax | `backend/src/utils/pricing.js`, then the display copies in `cartStore.js` and `CheckoutView.vue`, and the announcement bar text |
| Add a product field (e.g. `color family`) | `schema.prisma` → migrate → `product.validator.js` → `product.controller.js` (usually automatic via spread) → admin form in `AdminProductsView.vue` → show in `ProductDetailView.vue` |
| Add a filter on the product page | `listProducts` in `product.controller.js` (add to `where`) + a control in `ProductsView.vue` (`filters` reactive + `syncFromRoute`) |
| Add a sort option | `switch (sort)` in `listProducts` + `<option>` in `ProductsView.vue` |
| Add a new order status | `OrderStatus` enum in `schema.prisma` → migrate → `commerce.validator.js` → `STATUSES` in `AdminOrdersView.vue`/`OrderDetailView.vue` stages |
| Add an admin page | view in `views/admin/`, route in `router/index.js` (child of `/admin`), link in `AdminLayout.vue`, endpoint(s) in backend |
| Add a real payment provider | `order.controller.js` (replace the simulated `isOnlinePaid` block with a provider call and webhook) + the card step in `CheckoutView.vue` |
| Send real emails | in `auth.controller.js` `forgotPassword` (send the reset link instead of returning `devResetToken`) and after order creation |
| Change demo users / data | `prisma/seed.js` then `npx prisma migrate reset` |
| Change API port | `PORT` in `backend/.env`, `VITE_API_URL` in `frontend/.env`, proxy target in `frontend/vite.config.js` |

---

## 7. Arabic & RTL support (`i18n`)

Furnova supports **English (LTR)** and **Arabic (RTL)** across the storefront, admin dashboard, and backend API:

- **UI translations:** [frontend/src/i18n/en.js](frontend/src/i18n/en.js) and [frontend/src/i18n/ar.js](frontend/src/i18n/ar.js), wired through [frontend/src/i18n/index.js](frontend/src/i18n/index.js). Switching language sets `document.documentElement.dir` (`rtl` / `ltr`), `lang`, and saves to `localStorage.furnova_lang`.
- **Automatic RTL CSS:** `postcss-rtlcss` in `frontend/vite.config.js` generates `[dir="rtl"]` variants for Bootstrap 5 and custom SCSS automatically. Arabic uses **Cairo** (body) and **Noto Kufi Arabic** (headings) defined in `frontend/src/assets/styles/main.scss`.
- **Database content:** `Category` has `nameAr` / `descriptionAr`, and `Product` has `nameAr` / `shortDescAr` / `descriptionAr` (seeded from [backend/prisma/translations.ar.js](backend/prisma/translations.ar.js) and editable in the Admin Products & Categories modals). In Vue templates, `localized(item, 'name')` automatically picks the Arabic field when Arabic is active and falls back to English.
- **Backend messages & search:** `frontend/src/services/api.js` sends `Accept-Language: ar` on every request. [backend/src/middleware/lang.js](backend/src/middleware/lang.js) translates API error/success messages, and `/api/products?search=...` searches both English and Arabic fields.

---

## 7b. Multi-currency (USD, EGP, SAR)

**Rule of thumb: everything is stored and calculated in USD (the base currency); other currencies are a display/charging layer on top.**

| Piece | Where | What it does |
| --- | --- | --- |
| `Currency` table | `backend/prisma/schema.prisma` | `code`, names (EN/AR), `symbol`, `rate` (units per 1 USD), `isBase`, `isActive`. Seeded with USD 1, EGP 50, SAR 3.75 in `seed.js`. |
| Currency API | `backend/src/routes/currency.routes.js` | `GET /api/currencies` (public), `PUT /api/currencies/:code` (admin; base currency is locked at rate 1 and cannot be disabled). |
| Server helpers | `backend/src/utils/currency.js` | `resolveCurrency(code)` (unknown/disabled → USD), `convertFromBase`, `formatInCurrency`. |
| Order snapshot | `order.controller.js` | Checkout sends `currency`; the server looks up the **rate from the DB** (never trusts the client) and saves `Order.currency` + `Order.exchangeRate`. Amounts stay in USD; `Payment.metadata` stores `chargedCurrency` / `chargedAmount`. Changing a rate later never changes old orders. |
| Coupon messages | `coupon.controller.js` | "Minimum order of …" is shown in the shopper's currency (via the `X-Currency` header). |
| Frontend store | `frontend/src/stores/currencyStore.js` | Selected currency (saved in `localStorage.furnova_currency`), rates, `convert()` / `toBase()`. Loaded in `main.js` before the app mounts. |
| Formatting | `frontend/src/utils/formatters.js` | `formatPrice(usd)` → converts to the selected currency. `formatOrderPrice(usd, order)` → uses the order's saved currency and rate. `formatBase(usd)` → always USD (admin catalogue, coupons, revenue). |
| Switcher | `SiteNavbar.vue` | Currency dropdown next to the language toggle. |
| Admin | `views/admin/AdminCurrenciesView.vue` (`/admin/currencies`) | Edit rates and enable/disable currencies. |

Notes:
- **Price filter** on `/products`: the URL and API use USD; the inputs show the selected currency and convert on apply.
- **Thresholds** (free shipping over \$1,000, promo over \$750) are USD rules shown converted (e.g. "EGP 50,000.00").
- **Admin prices are entered in USD.** Admin order lists show what the customer paid (e.g. SAR) with the USD equivalent underneath; dashboard revenue is in USD.
- **Add a currency** (e.g. AED): insert a row in `currenciesData` in `seed.js` (or the DB) with its rate, then `npm run seed`. Nothing else in the code needs to change.
- **Live rates:** rates are manual by design. To automate, schedule a job that fetches rates from a provider and calls `prisma.currency.update`.
- **Real payments:** pass `chargedAmount` + `chargedCurrency` from the order's payment metadata to the payment provider.

---

## 8. Testing

- **Backend** (`backend/tests/api.test.js`, Vitest + Supertest, real DB): auth, product list/filter/sort/search/detail, admin authorization, coupons, cart add/update/remove/merge, order creation (server-side totals, stock decrement, cart clearing, cancel restores stock, oversell protection), pricing utilities. Run `npm test` in `backend/`.
- **Frontend** (`frontend/tests/`, Vitest + Vue Test Utils): cart store (guest cart, stock cap, totals, coupon, merge after login), auth/wishlist/products stores, `ProductCard`, `StarRating`, `OrderStatusBadge`, formatters. Run `npm test` in `frontend/`.
- **Live smoke script:** `node backend/scripts/smoke.mjs` (with the API running) exercises admin CRUD, order management, customer deactivation, password reset, wishlist and reviews. It creates a "Smoke Chair" product/category — delete them afterwards if you run it.

---

## 9. Security checklist before deploying

1. Set a long random `JWT_SECRET`; set `NODE_ENV=production` (hides reset tokens, enables secure cookies).
2. Delete/replace the demo admin and customer accounts and the `Demo credentials` login helper buttons in `LoginView.vue`.
3. Set `FRONTEND_URL` to your real domain (CORS allow-list).
4. Add an email provider for password resets.
5. Use object storage for uploads and a managed PostgreSQL.
6. Integrate a real payment provider before taking money.
7. Run `npm audit` and update dependencies (e.g. Multer 1.x → 2.x).
