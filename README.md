<div align="center">

# Furnova

**A full-stack furniture & home-decor e-commerce platform. Bilingual (English / العربية), multi-currency, with a complete admin dashboard.**

### [🛋️ Live Demo → furnova-omega.vercel.app](https://furnova-omega.vercel.app/)

![Vue 3](https://img.shields.io/badge/Vue_3-4FC08D?logo=vuedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Pinia](https://img.shields.io/badge/Pinia-FFD859?logo=vuedotjs&logoColor=black)
![Bootstrap 5](https://img.shields.io/badge/Bootstrap_5-7952B3?logo=bootstrap&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

![Furnova home page](docs/screenshots/home.jpg)

</div>

---

## About the project

Furnova is a **production-style online furniture store**, not a static UI prototype. A Vue 3 single-page app talks to an Express REST API backed by PostgreSQL. Everything you see (products, carts, wishlists, orders, reviews, statistics) is stored in and served from a real database.

It covers the whole shopping journey, from browsing and filtering through a 5-step checkout to order tracking. Store owners get an admin dashboard to manage the catalogue, orders, customers, coupons and exchange rates.

> **Try it:** open the [live demo](https://furnova-omega.vercel.app/), register with any email and place an order. Payments are **simulated**, so nothing is charged. Use the test card `4242 4242 4242 4242` or choose Cash on Delivery.

## Highlights

- 🛍️ **Complete storefront:** search, category/brand/price/rating filters, sorting, pagination, grid and list views, product galleries, reviews, related and recently viewed products.
- ✨ **AI Interior Shopping Assistant:** floating bilingual (EN/AR) stylist powered by Vercel AI SDK + AI Gateway (with a built-in smart catalog fallback) that recommends in-stock furniture and curated room bundles within the shopper's selected currency and adds them straight to the cart.
- 🛒 **Smart cart:** works for guests (saved in the browser), syncs to the account on login, and merges both carts automatically.
- 💳 **5-step checkout:** customer → address → shipping method → payment → review. Supports Cash on Delivery and a mock online card gateway.
- 🌍 **English & Arabic:** full RTL layout, Arabic fonts, translated product content and translated API messages.
- 💱 **Multi-currency (USD, EGP, SAR):** prices convert instantly, admins edit the exchange rates, and every order records the rate used at checkout.
- 🧑‍💼 **Admin dashboard:** revenue chart, statistics, best sellers, plus full management of products (with image upload), categories, orders, customers, coupons and currencies.
- 🔐 **Secure by design:** JWT auth, bcrypt, role-based access, Zod validation, rate limiting, Helmet, CORS allow-list, and image uploads verified by their file contents.
- 📱 **Responsive:** tested at 360px, 390px, 768px, 1024px and 1440px in both languages.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/products.jpg" alt="Product listing with filters"><br><sub><b>Catalogue:</b> filters, sorting, grid/list view</sub></td>
    <td width="50%"><img src="docs/screenshots/product-detail.jpg" alt="Product details"><br><sub><b>Product page:</b> gallery, options, stock, reviews</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/checkout.jpg" alt="Checkout"><br><sub><b>Checkout:</b> 5 steps, server-verified totals</sub></td>
    <td><img src="docs/screenshots/admin-dashboard.jpg" alt="Admin dashboard"><br><sub><b>Admin:</b> live statistics and revenue chart</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/home-arabic.jpg" alt="Arabic RTL home page"><br><sub><b>Arabic (RTL)</b> with prices in Saudi Riyal</sub></td>
    <td><img src="docs/screenshots/admin-currencies.jpg" alt="Currency management"><br><sub><b>Currencies:</b> editable exchange rates</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-home.jpg" width="23%" alt="Mobile home">
  &nbsp;
  <img src="docs/screenshots/mobile-products.jpg" width="23%" alt="Mobile products in EGP">
  &nbsp;
  <img src="docs/screenshots/mobile-product-ar.jpg" width="23%" alt="Mobile product page in Arabic">
  <br><sub><b>Mobile:</b> home, catalogue in Egyptian Pounds, product page in Arabic</sub>
</p>

## Features

<details open>
<summary><b>Customer storefront</b></summary>

| Area | What you can do |
| --- | --- |
| Home | Hero, featured categories, best sellers, new arrivals, promo banner, collections, testimonials, newsletter sign-up |
| Catalogue | Search; filter by category, brand, price range, rating and stock; sort by newest, popularity, price or rating; pagination; grid/list view |
| Product page | Image gallery, discount badge, colours and sizes, stock indicator, quantity selector, specifications, reviews and ratings, related and recently viewed products |
| Cart | Add, update and remove items, coupon codes, shipping and tax estimate; guest cart that merges into your account on login |
| Wishlist | Save products, move them to the cart |
| Checkout | Contact → address (or a saved one) → Standard / Express / White-glove shipping → payment → review → confirmation |
| Account | Profile, saved addresses, order history, order detail with a tracking timeline, cancel pending orders, change password |
| Auth | Register, login, logout, forgot and reset password, protected routes |

</details>

<details>
<summary><b>Admin dashboard</b></summary>

| Area | What admins can do |
| --- | --- |
| Overview | Total revenue, orders, customers, products, average order value, low-stock alerts, 6-month revenue chart, orders by status, recent orders, best sellers |
| Products | Create, edit and delete; English and Arabic text; prices and discounts; stock; categories and brands; image upload (Vercel Blob in production) |
| Categories | Create, edit and delete (English and Arabic) |
| Orders | Search and filter, view details, update order and payment status, add a tracking number, cancel (restores stock) |
| Customers | View customers and their orders, activate or deactivate accounts |
| Coupons | Percentage or fixed discounts, minimum order, maximum discount, usage limits, expiry dates |
| Currencies | Edit exchange rates, enable or disable currencies |

</details>

## Tech stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Vue 3 (Composition API, JavaScript), Vite, Pinia, Vue Router, vue-i18n, Bootstrap 5 + SCSS, postcss-rtlcss, Axios, Chart.js, Bootstrap Icons |
| **Backend** | Node.js, Express (ES modules), Prisma ORM, Zod, JSON Web Tokens, bcryptjs, Helmet, CORS, express-rate-limit, Multer, @vercel/blob |
| **Database** | PostgreSQL (Docker locally, Neon in production) |
| **Testing & quality** | Vitest, Supertest, Vue Test Utils, ESLint, Prettier |
| **Hosting** | Vercel (frontend + serverless API), Neon Postgres, Vercel Blob |

## Architecture

```mermaid
flowchart LR
  B["Browser<br/>Vue 3 SPA"] -->|"REST /api + JWT"| A["Express API<br/>Vercel Functions"]
  A -->|"Prisma"| D[("PostgreSQL<br/>Neon")]
  A -->|"product images"| S[("Vercel Blob")]
```

A few design decisions worth noting:

- **The server owns the money.** The client never sends prices. Cart totals, coupons, shipping and tax are recalculated on the server inside a single database transaction. That transaction also checks stock and decrements it atomically, so two shoppers can't buy the last item.
- **One base currency.** All prices are stored in USD. Display currencies are a conversion layer, and each order saves its currency and exchange rate, so later rate changes never alter past orders.
- **Order snapshots.** Orders store product names, prices and the shipping address as they were at checkout, so order history stays accurate even if products change.
- **Graceful fallbacks.** Missing images fall back to a placeholder, unknown currencies fall back to USD, and every page has loading, empty and error states.

## Getting started (local)

**Prerequisites:** Node.js 20+ and Docker.

```bash
# 1. Clone and start PostgreSQL
git clone https://github.com/Osama6622/Furnova.git
cd Furnova
docker compose up -d

# 2. Backend → http://localhost:5001
cd backend
cp .env.example .env
npm install
npx prisma migrate dev     # create the tables
npm run seed               # 8 categories, 10 brands, 44 products, customers, orders, coupons, currencies
npm run dev

# 3. Frontend → http://localhost:5173  (in a second terminal)
cd frontend
cp .env.example .env
npm install
npm run dev
```

> The API runs on port **5001** because macOS reserves port 5000 for AirPlay.

### Local demo accounts

These are created by the seed script, **for local development only**. The live site uses private credentials.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@furnova.com` | `Admin@123456` |
| Customer | `customer@furnova.com` | `Customer@123456` |

**Coupons to try:** `WELCOME10` (10% off over \$200), `SAVE50` (\$50 off over \$400), `FURNOVA20` (20% off over \$750), `EXPIRED10` (expired, to test validation).

## Testing

```bash
cd backend  && npm test    # 27 API tests: auth, products, cart, orders, coupons, currencies, admin access
cd frontend && npm test    # 21 tests: Pinia stores, components, currency and Arabic formatting
```

Backend tests run against the seeded local database, and clean up after themselves.

## Project structure

```
Furnova/
├── backend/
│   ├── prisma/          schema.prisma, migrations, seed.js, Arabic translations
│   ├── src/
│   │   ├── controllers/ business logic (auth, products, cart, orders, admin, currencies…)
│   │   ├── middleware/  auth, validation, errors, rate limiting, uploads, language
│   │   ├── routes/      REST endpoints
│   │   ├── services/    image storage (local disk / Vercel Blob)
│   │   ├── utils/       pricing, currency, helpers
│   │   └── validators/  Zod schemas
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── views/       storefront, account and admin pages
│   │   ├── components/  reusable UI (ProductCard, navbar, modals…)
│   │   ├── stores/      Pinia: auth, products, cart, wishlist, orders, categories, currency
│   │   ├── i18n/        English & Arabic translations
│   │   └── assets/      SCSS design system
│   └── tests/
├── docs/screenshots/
├── docker-compose.yml
├── DEVELOPER_GUIDE.md   file-by-file walkthrough + "how do I change X?" recipes
└── DEPLOYMENT.md        step-by-step Vercel + Neon + Blob deployment
```

<details>
<summary><b>API overview</b></summary>

All endpoints are under `/api`. Responses use `{ success, message?, data? }`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Users | `PUT /users/profile`, `PUT /users/password`, CRUD `/users/addresses` |
| Products | `GET /products` (search, category, brand, minPrice, maxPrice, minRating, inStock, sort, page, limit), `GET /products/:idOrSlug`; admin `POST`, `PUT`, `DELETE`, `POST /products/upload` |
| Reviews | `GET /products/:id/reviews`, `POST /products/:id/reviews` |
| Categories / Brands | `GET /categories` (admin `POST`, `PUT`, `DELETE`), `GET /brands` |
| Cart | `GET /cart`, `POST /cart/items`, `PUT /cart/items/:id`, `DELETE /cart/items/:id`, `POST /cart/merge` |
| Wishlist | `GET /wishlist`, `POST /wishlist`, `DELETE /wishlist/:productId` |
| Orders | `POST /orders`, `GET /orders`, `GET /orders/:id`, `PUT /orders/:id/cancel` |
| Coupons | `POST /coupons/validate`; admin CRUD on `/coupons` |
| Currencies | `GET /currencies`; admin `PUT /currencies/:code` |
| AI Assistant | `POST /assistant/chat` (catalog search, room bundles, multi-currency & EN/AR) |
| Payments | `GET /payments/config`, `POST /payments/paymob/intention`, `POST /payments/paymob/webhook` (HMAC-SHA512 verified) |
| Admin | `GET /admin/dashboard`, `GET /admin/revenue`, `GET /admin/orders`, `PUT /admin/orders/:id`, `GET /admin/customers`, `GET /admin/customers/:id`, `PATCH /admin/customers/:id/toggle-status` |

</details>

## Documentation

- **[DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md):** how the code is organised, how money, orders, translations and currencies work, and recipes for common changes.
- **[DEPLOYMENT.md](DEPLOYMENT.md):** how this project is deployed on Vercel with Neon Postgres and Vercel Blob.

## Known limitations

- **Payments are simulated.** The checkout is built so a real provider (e.g. Stripe or Paymob) can be plugged into the order controller.
- **No emails are sent.** Order confirmations and password-reset emails need an email provider.
- **Exchange rates are updated manually** by an admin, not from a live feed.
- **Product photos** are high-quality Unsplash images used for demonstration.

## Author

**Osama** · [GitHub @Osama6622](https://github.com/Osama6622)

If you like this project, consider giving it a ⭐.
