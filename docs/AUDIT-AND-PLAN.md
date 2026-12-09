# LIYONSA — development audit and implementation plan

Audit date: 5 Dec 2026. Scope: the whole repository at `d:\liyonsamain`.

## 1. What the project was

A **Magic Patterns UI export**: a Vite 8 + React 18 + TypeScript + Tailwind 4 multi-page prototype.

| Area | Finding |
|---|---|
| Frontend | React 18.3, Vite 8, Tailwind 4 (`@theme` tokens in each `*.prototype/index.css`) |
| Routing | **None.** Two "prototype" components (`qZfU…` storefront, `fhks…` admin) switch screens from an in-memory `route` in `src/shared/store.tsx`. `react-router-dom` is installed but unused. Refreshing loses the page; no shareable URLs. |
| Screens | 27 storefront screens and 22 admin screens as `src/<id>.frame/index.tsx` (admin screens completed in prototype phases 0–5) |
| Shared UI | `src/shared/components` (SiteShell, ProductCard, ProductBrowser, ui), `src/shared/admin` (AdminShell, kit, charts) |
| Data | Hard-coded sample data: `src/shared/data/catalog.ts` and `src/shared/admin/*.ts` |
| Backend / API | **None** (no `api/`, no server code) |
| Database / models | **None** (no MongoDB, no Mongoose) |
| Authentication | **None.** Sign-in/register screens only validate the form and toast. |
| Config / secrets | No `.env`, no `tsconfig.json`, no tests, **no git repository** |

## 2. Audit findings

**Implemented (UI only):** every storefront and admin screen in the brief, with the brand tokens, Fredoka + Nunito Sans, responsive layouts, empty and loading states.

**Partially implemented:** cart, wishlist, coupons, checkout, orders, stock, purchases, reports. All of these work in browser memory only, and everything resets on refresh.

**Not implemented:** API, database, persistence, authentication and authorisation, server-side price/stock/coupon validation, real order creation, image upload storage, email/SMS, SEO routes, tests.

**Broken or incorrect:**
- No URLs or history, so the Back button doesn't work and pages can't be bookmarked.
- Customer sign-in is fake: any input "works".
- The admin area is open to anyone who opens it. It only holds sample data today, but it must be protected before real data is connected.
- Checkout trusts client-side totals. Harmless now, because nothing is real yet.

**Duplication:** the storefront and admin `index.css` files are near-identical (only the page background differs). Both are kept for the Magic Patterns canvas; the routed app loads one.

**Security (to fix when the backend exists):** everything above, plus rate limiting, CSRF protection, secure cookies and input validation.

**UI inconsistencies:** minor. Kept as designed.

## 3. Architecture decisions

- **Keep** the Magic Patterns screens and the `shop.navigate(page, params)` API they use. A new routed entry (`src/app/main.tsx`) maps every in-app route to a real URL (`src/app/routes.ts`) and back, so the screens stay unchanged.
- **API:** one Hono app (`server/app.ts`).
  - On Vercel it runs as a single Node serverless function (`api/[[...route]].ts`), which stays well under Vercel's function limits.
  - In development the Vite dev server mounts the same app at `/api`, so there is no second process to run.
- **Database:** MongoDB with Mongoose.
  - Atlas is recommended for production because it supports transactions.
  - Stock changes use conditional atomic updates (`stock >= qty`), so stock can never go negative even without transactions.
  - Multi-document operations (checkout, cancellation, receiving a purchase) run inside transactions.
- **Authentication:**
  - bcrypt (cost 12) password hashing.
  - HS256 JWT in an `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie.
  - The token holds only the user id and a token version. The role is re-read from the database on every request.
  - A password change or reset invalidates other sessions.
- **Request protection:**
  - State-changing requests must be JSON (or multipart for uploads), with a same-origin check.
  - Rate limits are stored in MongoDB, so they hold across serverless instances.
  - Input is validated with zod, which strips unknown keys (no mass assignment).
  - Responses use a consistent `{ ok, data }` / `{ ok, error: { code, message, fields } }` shape.
- **Development database:** with no `MONGODB_URI`, the app starts an in-memory replica set and seeds the starter catalogue and an admin account. Tests use the same mechanism.

## 4. Implementation plan

| Phase | Scope | Status |
|---|---|---|
| 1. Foundation | URL routing; API skeleton; database connection; models (User, Category, Product with variants, InventoryMovement, RateLimit); authentication (register, login, logout, me, forgot/reset, change password); admin guard; seed; tests | **Done** |
| 2. Storefront on real data | Catalogue API (categories, product list with filters/sort/pagination, product detail, search suggestions); storefront screens read from the API with loading and error states; SEO (per-page titles and meta, canonical, Open Graph, product JSON-LD, sitemap, robots) | **Done**: the app loads `/api/catalog` at start-up and swaps it in for the sample data. The admin still shows sample data until Phase 4. |
| 3. Shopping | Persistent cart for guests and accounts; wishlist; server-side pricing, coupons and delivery; checkout with transactions, idempotency and no overselling; COD; online-payment placeholder; order confirmation; customer account (profile, addresses, orders, tracking, cancellation) | **Done.** Online payment stays off (`payments.online: false`) until a gateway is integrated. Password-reset links are shown on screen in development only, until an email/SMS provider is connected. |
| 4. Admin core | Admin login and route guard; dashboard; products (CRUD, variants, images, archive); categories; orders (status flow with history, stock restore once); inventory movements; suppliers; purchases (receive once); customers | |
| 5. Business features | Coupons (start/end, max discount, per-customer limit); reviews (verified purchase, moderation); reports from real orders and costs; website content; settings (delivery, payments, low-stock threshold) | |
| 6. Security and testing | Security pass; end-to-end business scenarios from the brief (§19); concurrency tests; responsive checks; performance | |

## 5. Decisions needed from the business

1. **MongoDB:** a MongoDB Atlas connection string for staging and production.
2. **Image storage:** Cloudinary, Vercel Blob or S3-compatible storage, plus credentials. Images will not be stored in MongoDB.
3. **Email/SMS** for password resets and order notifications. Until one is chosen, reset links are logged in development only.
4. **Payment gateway:** stays a placeholder until a provider and its documentation are available.
5. **Delivery fees and times, and the returns policy:** placeholders until confirmed.
6. **Version control:** initialise git before large changes.
