# SeniorSe

**A verified, college-only marketplace where students buy and sell used goods (coolers, laptops, mattresses, books, cycles, etc.) within their own campus.**

> **About the name:** *SeniorSe* means "from seniors" (in Hinglish, *senior se*). Seniors are the biggest sellers when they graduate, but **any verified student can sell and buy**. Use the name exactly as written: capital S in both words, no space.

> This README is the single source of truth for the project. AI agents (Antigravity) must read it fully before writing any code and must follow it strictly.

---

## Table of Contents

1. [Product Vision & Hard Rules](#1-product-vision--hard-rules)
2. [Tech Stack](#2-tech-stack)
3. [Design System](#3-design-system)
4. [Monorepo Folder Structure](#4-monorepo-folder-structure)
5. [Database Models](#5-database-models)
6. [Core Flows](#6-core-flows)
7. [REST API Specification](#7-rest-api-specification)
8. [Frontend Pages & Routes](#8-frontend-pages--routes)
9. [Landing Page Visuals](#9-landing-page-visuals)
10. [AI Features](#10-ai-features)
11. [Monetisation Features](#11-monetisation-features)
12. [Environment Variables](#12-environment-variables)
13. [Local Setup](#13-local-setup)
14. [Build Phases](#14-build-phases)
15. [Coding Standards](#15-coding-standards)
16. [Security Checklist](#16-security-checklist)
17. [Master Prompt for Antigravity](#17-master-prompt-for-antigravity)
18. [Phase-wise Prompts](#18-phase-wise-prompts)

---

## 1. Product Vision & Hard Rules

SeniorSe is a marketplace **only for students of verified colleges**. Trust is the product: everyone on the platform is a verified student of the same campus community.

### Hard rules (never break these)

| # | Rule | Why |
|---|------|-----|
| 1 | **No meetup feature.** No meetup spots, no location sharing, no "meet at hostel/canteen" UI. | Keeps transactions on the platform. |
| 2 | **No contact info exposure.** Never show a user's email or phone number anywhere in the UI or API responses. | Stops students from moving to WhatsApp or off-platform. |
| 3 | **No buyer-seller chat.** Like Amazon/Flipkart, there is no messaging between buyers and sellers. Product details live on the listing page and checkout happens directly in-app. | Prevents students from sharing hostel/year/contact details to bypass platform commission. |
| 4 | **Payment happens in-app.** Buyer pays through SeniorSe, money is held, and released to the seller only after a handover code is confirmed. | This is how commission is earned and how both sides are protected. |
| 5 | **Login only with a verified college email.** Domain must match an active `College.email_domain` AND the user must verify ownership via a 6-digit OTP. | Core trust feature. |
| 6 | **Multi-college ready from day one.** Every listing, user and query is scoped to a `College`. A student only sees listings from their own college. | Expansion = revenue growth. |
| 7 | **All money is stored as integers in paise** (₹1 = 100 paise). Never use floats for money. | Avoids rounding bugs. |

### User roles

- **Student** – default role. Can list, browse, buy, review, report.
- **Moderator** – can review reports, remove listings, ban users (Django admin + a simple moderation dashboard).
- **Admin** – full Django admin; manages colleges, sponsors, commission rate.

---

## 2. Tech Stack

### Frontend
- **React 18 + Vite + TypeScript** (strict mode on)
- **Tailwind CSS** for styling (design tokens from Section 3)
- **React Router** for routing
- **TanStack Query** for server state, **Zustand** for small client state (auth, UI)
- **React Hook Form + Zod** for forms and validation
- **Axios** for HTTP (single configured instance with interceptors)
- **Framer Motion** for UI and landing page animation (**No Three.js or any 3D library**)
- **Lucide React** for icons

### Backend
- **Python 3.12 + Django 5 + Django REST Framework**
- **djangorestframework-simplejwt** for auth (access token in memory, refresh token in httpOnly cookie)
- **Celery + Redis** for background jobs (emails, AI tasks, expiring boosts, auto-cancelling orders). Add in Phase 7; keep code structured so it is easy to plug in.
- **django-filter**, **drf-spectacular** (OpenAPI docs), **django-cors-headers**, **Pillow**
- **Razorpay** (Route / marketplace) for payments and payouts. Verify the current Razorpay docs and RBI rules before going live.
- **Cloudinary** for image storage (local `media/` folder in dev)

### Database
- **SQLite** in development (default)
- **PostgreSQL** in production. Use `DATABASE_URL` env var so switching needs no code change (`dj-database-url`).
- Write models and queries so they work on both. Avoid SQLite-only or Postgres-only features unless gated behind a feature check.

### DevOps
- **Docker**: a `Dockerfile` for the backend and one for the frontend, plus a `docker-compose.yml` that runs the whole stack (backend, frontend, PostgreSQL, Redis) with one command. Running without Docker (SQLite) must keep working for quick local development.
- **GitHub Actions** for lint + tests on every push
- Frontend deploy: Vercel/Netlify. Backend deploy: Render/Railway/Fly.io.

---

## 3. Design System

### Colour palette

| Token | Hex | Usage |
|-------|-----|-------|
| `background` | `#FCF7F8` | Page background (light mode) |
| `ink` | `#151515` | Primary text, dark mode background |
| `primary` | `#086788` | Buttons, links, active states |
| `accent` | `#823200` | CTAs like "Buy now", "Deal" and "Sold" tags, boosted badge |
| `sage` | `#899878` | Secondary elements, borders, badges, success states |

Derive tints/shades (e.g. `primary-50…900`) in the Tailwind config from these base colours. Do not introduce unrelated colours. Check text contrast (WCAG AA) for every colour pairing.

### Design principles
- **Mobile first.** Most students will use phones. Design for a 360px width first.
- **Warm, friendly, trustworthy**, not corporate. Rounded corners (`rounded-2xl`), soft shadows, generous spacing.
- Light mode is default. Dark mode uses `ink` as the background (class-based, toggle in navbar).
- Typography: one display font for headings (e.g. *Plus Jakarta Sans* or *Sora*) and *Inter* for body. Add fallback stacks.
- Every list needs **loading skeletons**, an **empty state** and an **error state**.
- Fully keyboard accessible, with visible focus rings and `alt` text on images.

---

## 4. Monorepo Folder Structure

```text
seniorse/
├── README.md
├── .gitignore
├── .editorconfig
├── docker-compose.yml              # runs backend + frontend + postgres + redis
├── .dockerignore
├── .github/
│   └── workflows/
│       ├── backend-ci.yml          # ruff + pytest
│       └── frontend-ci.yml         # eslint + tsc + vitest
├── docs/
│   ├── architecture.md
│   ├── api-notes.md
│   ├── payment-flow.md
│   └── decisions/                  # short ADR files for big decisions
│
├── backend/
│   ├── Dockerfile
│   ├── manage.py
│   ├── requirements/
│   │   ├── base.txt
│   │   ├── dev.txt
│   │   └── prod.txt
│   ├── .env.example
│   ├── pytest.ini
│   ├── config/
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── wsgi.py
│   │   ├── urls.py
│   │   ├── celery.py
│   │   └── settings/
│   │       ├── __init__.py
│   │       ├── base.py
│   │       ├── dev.py              # SQLite, console email, local media
│   │       └── prod.py             # Postgres, SMTP, Cloudinary, security flags
│   ├── apps/
│   │   ├── core/                   # shared utilities
│   │   │   ├── models.py           # TimeStampedModel, SoftDeleteModel
│   │   │   ├── permissions.py
│   │   │   ├── pagination.py
│   │   │   ├── throttles.py
│   │   │   ├── validators.py
│   │   │   ├── money.py            # paise <-> rupee helpers
│   │   │   └── exceptions.py
│   │   ├── colleges/               # College model + domain allowlist
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── admin.py
│   │   │   └── tests/
│   │   ├── accounts/               # custom User, OTP, auth, profile
│   │   │   ├── models.py           # User, EmailOTP
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── services.py         # OTP generate/verify, domain check
│   │   │   ├── urls.py
│   │   │   ├── admin.py
│   │   │   └── tests/
│   │   ├── listings/               # Category, Listing, ListingImage, Wishlist
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── filters.py
│   │   │   ├── services.py
│   │   │   ├── urls.py
│   │   │   └── tests/
│   │   ├── orders/                 # Order lifecycle + handover code
│   │   │   ├── models.py
│   │   │   ├── state_machine.py    # allowed status transitions
│   │   │   ├── services.py
│   │   │   ├── views.py
│   │   │   ├── tasks.py            # auto-cancel / auto-release jobs
│   │   │   └── tests/
│   │   ├── payments/               # Razorpay integration
│   │   │   ├── models.py           # Payment, Payout, RefundRecord
│   │   │   ├── razorpay_client.py
│   │   │   ├── webhooks.py         # signature verification
│   │   │   ├── services.py
│   │   │   └── tests/
│   │   ├── reviews/                # Seller/buyer reviews after completed orders
│   │   ├── moderation/             # Report, Block, ban logic
│   │   ├── notifications/          # in-app + email notifications
│   │   ├── ads/                    # Boost + Sponsor
│   │   │   ├── models.py           # Boost, Sponsor
│   │   │   └── ...
│   │   └── ai/                     # price prediction + chatbot
│   │       ├── price_engine.py     # rule-based now, ML later
│   │       ├── chatbot/
│   │       │   ├── provider.py     # provider-agnostic LLM interface
│   │       │   ├── prompts.py
│   │       │   └── views.py
│   │       ├── views.py
│   │       └── tests/
│   ├── fixtures/
│   │   ├── colleges.json
│   │   └── categories.json
│   └── scripts/
│       └── seed_demo_data.py
│
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── tailwind.config.ts          # palette tokens from Section 3
    ├── postcss.config.js
    ├── index.html
    ├── .env.example
    ├── Dockerfile
    ├── public/
    │   └── images/                 # hero illustration, logo, favicon
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── routes.tsx
        ├── index.css
        ├── types/                  # shared TS types (User, Listing, Order...)
        ├── lib/
        │   ├── api.ts              # axios instance + refresh-token interceptor
        │   ├── queryClient.ts
        │   ├── money.ts            # paise -> "₹1,500"
        │   └── validators.ts       # zod schemas
        ├── store/
        │   ├── authStore.ts
        │   └── uiStore.ts
        ├── hooks/
        │   ├── useAuth.ts
        │   ├── useListings.ts
        │   ├── useDebounce.ts
        │   └── useReducedMotion.ts  # turns off animations if the user prefers less motion
        ├── components/
        │   ├── ui/                 # Button, Input, Modal, Badge, Skeleton, Toast...
        │   ├── layout/             # Navbar, Footer, BottomTabBar (mobile), PageShell
        │   ├── listings/           # ListingCard, ListingGrid, FilterBar, ImageGallery
        │   ├── orders/             # OrderTimeline, HandoverCodeCard, PayButton
        │   ├── ads/                # SponsorBanner, BoostedBadge
        │   ├── ai/                 # PriceSuggestionCard, ChatbotWidget
        │   └── common/             # EmptyState, ErrorState, ProtectedRoute
        ├── features/
        │   ├── auth/               # Login, Register, VerifyOtp forms + logic
        │   ├── listings/           # create/edit wizard, detail logic
        │   ├── orders/
        │   └── profile/
        └── pages/
            ├── Landing.tsx
            ├── Login.tsx
            ├── Register.tsx
            ├── VerifyOtp.tsx
            ├── Browse.tsx
            ├── ListingDetail.tsx
            ├── CreateListing.tsx
            ├── EditListing.tsx
            ├── Orders.tsx
            ├── OrderDetail.tsx
            ├── MyListings.tsx
            ├── Wishlist.tsx
            ├── Profile.tsx
            ├── Settings.tsx
            ├── Help.tsx
            ├── ModerationDashboard.tsx
            └── NotFound.tsx
```

---

## 5. Database Models

Every model inherits `TimeStampedModel` (`created_at`, `updated_at`) from `apps/core/models.py`. All money fields are `PositiveIntegerField` in **paise**.

### colleges.College
| Field | Type | Notes |
|-------|------|-------|
| name | CharField | "XYZ Institute of Technology" |
| slug | SlugField | unique |
| email_domain | CharField | unique, e.g. `xyz.edu.in` (lowercase, no `@`) |
| city, state | CharField | |
| is_active | BooleanField | only active colleges can register users |

### accounts.User (custom, `AbstractBaseUser` + `PermissionsMixin`)
Create this **before the first migration**. Set `AUTH_USER_MODEL = "accounts.User"`.

| Field | Type | Notes |
|-------|------|-------|
| email | EmailField | unique, `USERNAME_FIELD`, stored lowercase |
| full_name | CharField | |
| college | FK → College | derived from email domain at signup |
| hostel_or_dept | CharField | optional, shown on profile (not as a meetup point) |
| study_year | PositiveSmallIntegerField | optional (1 to 6) |
| avatar | ImageField / URL | optional |
| is_email_verified | BooleanField | default False; cannot log in until True |
| role | CharField | `student` / `moderator` / `admin` |
| trust_score | DecimalField | derived from reviews and completed orders |
| is_banned | BooleanField | |
| is_active, is_staff | BooleanField | |

### accounts.EmailOTP
| Field | Type | Notes |
|-------|------|-------|
| user | FK → User | |
| code_hash | CharField | store a **hash**, never the plain code |
| purpose | CharField | `signup` / `login` / `password_reset` |
| expires_at | DateTimeField | 10 minutes |
| attempts | PositiveSmallIntegerField | max 3 wrong attempts, then invalidate (contact admin) |
| consumed_at | DateTimeField | null until used |

### listings.Category
| Field | Notes |
|-------|-------|
| name, slug, icon | e.g. "Cooling & Appliances", "Laptops & Electronics", "Furniture & Bedding", "Books & Notes", "Cycles & Transport", "Other" |
| parent | self FK, nullable |
| depreciation_rate | Decimal, used by the price engine (yearly depreciation %) |

### listings.Listing
| Field | Type | Notes |
|-------|------|-------|
| seller | FK → User | |
| college | FK → College | copied from seller; **all queries filter by this** |
| category | FK → Category | |
| title | CharField(120) | |
| description | TextField | max 2000 chars |
| price | PositiveInteger | paise, the seller's asking price |
| original_price | PositiveInteger | optional, paise |
| condition | CharField | `like_new` / `good` / `fair` / `needs_repair` |
| age_months | PositiveSmallInteger | how old the item is |
| status | CharField | `draft` / `active` / `reserved` / `sold` / `removed` |
| is_negotiable | Boolean | |
| ai_suggested_price | PositiveInteger | nullable, stored from the price engine |
| views_count | PositiveInteger | |
| is_boosted | Boolean | |
| boost_expires_at | DateTimeField | nullable |
| sold_at | DateTimeField | nullable |

Indexes: `(college, status, -created_at)`, `(category, status)`, `(is_boosted, boost_expires_at)`.

### listings.ListingImage
`listing` FK, `image` (Cloudinary URL / ImageField), `position` (int), `is_cover` (bool). Limit 1 to 6 images, max 5 MB each, JPEG/PNG/WebP only.

### listings.Wishlist
`user` FK, `listing` FK. Unique together.

### orders.Order
| Field | Type | Notes |
|-------|------|-------|
| listing | FK | |
| buyer, seller | FK → User | |
| amount | PositiveInteger | paise, the agreed price |
| commission_amount | PositiveInteger | paise, `amount × COMMISSION_PERCENT / 100` |
| seller_payout | PositiveInteger | paise, `amount − commission_amount` |
| status | CharField | see state machine below |
| handover_code_hash | CharField | hash of a 6-digit code |
| handover_code_attempts | SmallInteger | max 5 |
| paid_at, handed_over_at, completed_at, cancelled_at | DateTime | nullable |
| dispute_reason | TextField | nullable |

**Order status state machine** (enforce in `orders/state_machine.py`, no other transitions allowed):

```text
created ──pay──► paid ──seller enters code──► completed ──(dispute window ends)──► payout_released
   │               │                              │
   └─cancel/expire─┤                              └─buyer raises dispute──► disputed ──► refunded | payout_released
                   └─cancel/refund (7 days no handover)──► refunded
```

### payments.Payment, Payout, RefundRecord
- **Payment:** `order` FK, `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`, `status`, `raw_payload` (JSON)
- **Payout:** `order` FK, `seller` FK, `amount`, `razorpay_transfer_id`, `status`, `released_at`
- **RefundRecord:** `order` FK, `amount`, `razorpay_refund_id`, `reason`, `status`

### reviews.Review
`order` (OneToOne), `reviewer` FK, `reviewee` FK, `rating` (1 to 5), `comment`. Only allowed after the order is `completed`.

### moderation.Report
`reporter` FK, `target_type` (`listing`/`user`), `target_id`, `reason` (choice list), `details`, `status` (`open`/`reviewing`/`resolved`/`dismissed`), `resolved_by` FK, `resolution_note`.

### moderation.Block
`blocker` FK, `blocked` FK. A blocked user cannot see the blocker's listings.

### ads.Boost
`listing` FK, `plan` (e.g. `7_days`), `amount`, `payment` FK, `starts_at`, `ends_at`, `status`.

### ads.Sponsor
`name`, `banner_image`, `link_url`, `college` FK (nullable = all colleges), `placement` (`home_top` / `browse_inline`), `starts_at`, `ends_at`, `is_active`, `impressions`, `clicks`.

### notifications.Notification
`user` FK, `type`, `title`, `body`, `link`, `is_read`.

---

## 6. Core Flows

### 6.1 Registration and login (college email + OTP)

1. User enters name, college email, password.
2. Backend lowercases the email, extracts the domain, and looks it up in `College.email_domain` (active only). If there is no match, return `400` with "This email isn't from a supported college."
3. Create the user with `is_email_verified=False`. Generate a 6-digit OTP, store its **hash**, and email the code (expires in 10 minutes).
4. User submits the OTP → backend verifies, sets `is_email_verified=True`, and returns tokens.
5. Login = email + password. If not verified, resend OTP and block login.
6. Rate-limit OTP sends (max 1 OTP per 30 minutes per email) and attempts (max 3 wrong attempts per OTP, then invalidates and prompts student to contact admin).
7. Tokens: short-lived access token kept in memory on the frontend; refresh token in an httpOnly, Secure, SameSite cookie.

### 6.2 Creating a listing
1. Multi-step form: Basics (title, category) → Details (condition, age, original price) → Photos → Price.
2. On the price step, call the AI price endpoint and show a suggested price range. The seller can accept or ignore it.
3. Listing is saved as `active` (or `draft` if the seller exits early).
4. Listings are only visible to users of the **same college**.

### 6.3 Browsing and search
- Filters: category, price range, condition, sort (newest, price low/high, boosted first).
- Search by title/description (`icontains` on SQLite; use Postgres full-text search or trigram in production behind a helper in `listings/services.py`).
- Boosted listings appear first, labelled with a "Boosted" badge. Cursor or page pagination (20 per page).

### 6.4 Direct E-Commerce Checkout (No Buyer-Seller Chat)
- No direct buyer-seller chat exists on the platform. All item specifications, condition rating, photos, and age details are listed directly on `ListingDetail`.
- Direct "Buy Now" button initiates the order checkout.
- Eliminates any opportunity for users to exchange phone numbers, hostel names, or off-platform meetup arrangements to bypass platform protection and commission.

### 6.5 Payment and handover code (the revenue-critical flow)

1. **Create order** – buyer taps "Buy now" → `POST /api/orders/` → order `created`, listing becomes `reserved`.
2. **Pay** – frontend opens Razorpay Checkout using the `razorpay_order_id`. On success, the frontend calls the verify endpoint **and** Razorpay sends a webhook. **Trust only the verified signature or webhook, never the frontend alone.** Order becomes `paid`. The seller is notified. Funds are **held** and not released yet.
3. **Handover code** – the buyer sees a 6-digit code in the order page ("Share this code with the seller only when you've received and checked the item"). Store only its hash.
4. **Handover** – at the physical handover, the buyer tells the seller the code. The seller enters it in the app → backend checks the hash (max 5 attempts) → order `completed`, listing `sold`.
5. **Dispute window** – 24 hours after completion the buyer can raise a dispute ("not as described"). After the window, the payout is released: `seller_payout = amount − commission`.
6. **Auto rules (Celery tasks):**
   - Unpaid orders expire after 30 minutes → `cancelled`, listing back to `active`.
   - Paid but no handover within 7 days → auto-refund to the buyer.
   - Disputes go to the moderation queue; a moderator decides refund or payout.
7. Commission rate lives in settings (`COMMISSION_PERCENT`, default 5) and can be changed without code edits.
8. All order transitions go through `state_machine.py` and are idempotent (webhooks may repeat).

> ⚠️ Holding funds for a third party and splitting payouts has regulatory requirements in India. Use Razorpay Route (or an equivalent RBI-compliant marketplace product) and confirm current terms before launch. In development, use Razorpay **test mode** only.

### 6.6 Reviews and trust
After a `completed` order, both parties can leave a 1 to 5 star review. `trust_score` is recalculated from reviews and completed orders and shown on profiles as a badge (e.g. "Trusted seller").

### 6.7 Reporting and blocking
Report buttons on listings and profiles. Block button on profiles. Moderators handle reports in the moderation dashboard.

---

## 7. REST API Specification

Base path: `/api/v1/`. All responses are JSON. Errors use `{"detail": "...", "code": "..."}`. Docs are auto-generated at `/api/docs/` (drf-spectacular).

### Auth and accounts
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register/` | Create account, send OTP |
| POST | `/auth/verify-otp/` | Verify OTP, return tokens |
| POST | `/auth/resend-otp/` | Resend OTP (rate-limited) |
| POST | `/auth/login/` | Email + password |
| POST | `/auth/refresh/` | Refresh access token (cookie) |
| POST | `/auth/logout/` | Clear refresh cookie |
| POST | `/auth/password-reset/` and `/confirm/` | Reset via OTP |
| GET/PATCH | `/me/` | Own profile |
| GET | `/users/<id>/` | Public profile (name, college, trust score, reviews; **no contact info**) |

### Colleges and categories
| GET | `/colleges/` | Active colleges (for the signup page) |
| GET | `/categories/` | Category tree |

### Listings
| GET | `/listings/` | List (own college only), supports filters, search and ordering |
| POST | `/listings/` | Create |
| GET | `/listings/<id>/` | Detail (increments view count, deduped per user) |
| PATCH/DELETE | `/listings/<id>/` | Seller only |
| POST | `/listings/<id>/images/` | Upload images |
| DELETE | `/listings/<id>/images/<image_id>/` | |
| POST/DELETE | `/listings/<id>/wishlist/` | Toggle wishlist |
| GET | `/me/listings/` | My listings |
| GET | `/me/wishlist/` | My wishlist |

### Orders and payments
| POST | `/orders/` | Create order (body: `listing_id`) |
| GET | `/orders/` | My orders (as buyer / seller) |
| GET | `/orders/<id>/` | Detail (handover code visible to the **buyer only**) |
| POST | `/orders/<id>/pay/verify/` | Verify Razorpay signature |
| POST | `/orders/<id>/handover/` | Seller submits code |
| POST | `/orders/<id>/dispute/` | Buyer raises dispute |
| POST | `/orders/<id>/cancel/` | Cancel (allowed states only) |
| POST | `/payments/razorpay/webhook/` | Razorpay webhook (signature-verified, idempotent) |

### Reviews, moderation, notifications
| POST | `/orders/<id>/review/` | |
| GET | `/users/<id>/reviews/` | |
| POST | `/reports/` | |
| POST/DELETE | `/blocks/<user_id>/` | |
| GET | `/notifications/` and POST `/notifications/read/` | |
| GET | `/moderation/reports/` and PATCH `/moderation/reports/<id>/` | Moderators only |

### Ads
| GET | `/sponsors/?placement=home_top` | Active sponsors for my college |
| POST | `/sponsors/<id>/click/` | Track click |
| POST | `/listings/<id>/boost/` | Start a boost payment |

### AI
| POST | `/ai/price-suggest/` | Body: category, condition, age_months, original_price → suggested range |
| POST | `/ai/chat/` | Help chatbot message |

---

## 8. Frontend Pages & Routes

| Route | Page | Auth | Notes |
|-------|------|------|-------|
| `/` | Landing | Public | Animated hero, how it works, trust and safety, college list, CTA |
| `/login`, `/register`, `/verify-otp` | Auth | Public | Show the college-email requirement clearly |
| `/browse` | Browse | Verified | Filter bar, grid, sponsor banner, boosted badges |
| `/listing/:id` | Listing detail | Verified | Image gallery, seller trust badge, direct Buy Now button, report |
| `/sell` | Create listing | Verified | Multi-step wizard with AI price suggestion |
| `/listing/:id/edit` | Edit | Seller | |
| `/orders`, `/orders/:id` | Orders | Verified | Timeline, Razorpay pay button, handover code card (buyer) / code entry (seller) |
| `/my-listings`, `/wishlist` | | Verified | |
| `/profile/:id` | Public profile | Verified | Reviews, active listings |
| `/settings` | Settings | Verified | Profile edit, theme toggle, password reset |
| `/help` | Help | Verified | FAQ + AI chatbot |
| `/moderation` | Dashboard | Moderator | Reports queue |
| `*` | Not found | | |

Global UI: sticky navbar (desktop) / bottom tab bar (mobile), toast notifications, dark-mode toggle, floating chatbot widget on `/help` and `/browse`.

---

## 9. Landing Page Visuals

No 3D libraries are used in this project. Keep the landing page fast, lightweight, and simple.

- **Hero:** a bold headline, a short line about buying from seniors, a primary CTA ("Shop Campus Store") and a secondary one ("Sell an Item"), next to a clean illustration or a collage of real-looking item cards (cooler, laptop, mattress, books) in the palette from Section 3.
- **Motion:** light **Framer Motion** animations only (fade/slide on scroll, gentle floating cards). Respect `prefers-reduced-motion` through the `useReducedMotion` hook and turn animations off when it is set.
- **Performance:** images in WebP with explicit width/height, lazy-loaded below the fold, no heavy animation on Browse or Listing pages.
- Sections: How it works (direct checkout + handover code), Trust & Safety (college email, zero contact exposure, handover code), supported colleges, FAQ, final CTA.

---

## 10. AI Features

### 10.1 Price prediction (`apps/ai/price_engine.py`)
**Phase 1 (rule-based, no ML needed):**

```text
suggested = original_price × (1 − depreciation_rate)^(age_years) × condition_factor
condition_factor: like_new 1.00 | good 0.85 | fair 0.65 | needs_repair 0.40
```

- `depreciation_rate` comes from `Category`.
- Apply a floor at 10% of the original price.
- Return `{ suggested, low (−10%), high (+10%), explanation }`.
- Also blend in the median of recent *sold* listings in the same category and college when at least 5 exist.

**Phase 2 (later):** train a regression model (scikit-learn) on real sold listings, behind the same interface so the endpoint doesn't change.

### 10.2 Help chatbot (`apps/ai/chatbot/`)
- Provider-agnostic interface in `provider.py` (`LLM_PROVIDER` env var, with an `LLM_API_KEY`). Implement one provider first; keep others easy to add.
- The system prompt covers only SeniorSe: how to list, how payments and the handover code work, safety tips, and refunds. It must **refuse** to help move deals off-platform and never reveal other users' data.
- Rate-limit per user. Never send personal data (email, phone) to the LLM.
- Show an "AI assistant, may make mistakes" label.

### 10.3 Later ideas
Auto-generate a listing title and description from photos, and a duplicate or scam-listing detector.

---

## 11. Monetisation Features

All of these are built into the product, not bolted on later.

| Stream | Implementation |
|--------|----------------|
| **Commission** (default 5%) | Deducted from the seller payout automatically (Section 6.5). Configurable via `COMMISSION_PERCENT`. |
| **Boosted listings** (e.g. ₹39 for 7 days) | `ads.Boost` + Razorpay payment. Boosted listings sort first and show a badge. A Celery beat task expires boosts. |
| **Local sponsors** (e.g. ₹3,000/month) | `ads.Sponsor` managed in Django admin. Banner shown on the home and browse pages with impression and click tracking. The sponsor report is exportable as CSV from the admin. |
| **Later** | Premium AI price report, and "Graduation Sale" bundle packs for seniors. |

---

## 12. Environment Variables

### `backend/.env.example`
```env
DJANGO_SETTINGS_MODULE=config.settings.dev
SECRET_KEY=change-me
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
DATABASE_URL=sqlite:///db.sqlite3
# Production: postgres://user:password@host:5432/seniorse
CORS_ALLOWED_ORIGINS=http://localhost:5173
CSRF_TRUSTED_ORIGINS=http://localhost:5173

EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
EMAIL_HOST=
EMAIL_PORT=587
EMAIL_HOST_USER=
EMAIL_HOST_PASSWORD=
DEFAULT_FROM_EMAIL=SeniorSe <no-reply@seniorse.in>

JWT_ACCESS_MINUTES=15
JWT_REFRESH_DAYS=7

OTP_SEND_COOLDOWN_MINUTES=30
OTP_MAX_ATTEMPTS=3

COMMISSION_PERCENT=5
HANDOVER_DISPUTE_WINDOW_HOURS=24
ORDER_PAYMENT_EXPIRY_MINUTES=30
ORDER_HANDOVER_DEADLINE_DAYS=7

RAZORPAY_KEY_ID=rzp_test_xxx
RAZORPAY_KEY_SECRET=xxx
RAZORPAY_WEBHOOK_SECRET=xxx

CLOUDINARY_URL=
REDIS_URL=redis://localhost:6379/0

LLM_PROVIDER=
LLM_API_KEY=
```

### `frontend/.env.example`
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_RAZORPAY_KEY_ID=rzp_test_xxx
```

Never commit real secrets. `.env` files are git-ignored.

---

## 13. Local Setup

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements/dev.txt
cp .env.example .env
python manage.py migrate
python manage.py loaddata fixtures/colleges.json fixtures/categories.json
python manage.py createsuperuser
python manage.py runserver
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev                         # http://localhost:5173
```

### With Docker (full stack)
```bash
docker compose up --build
```
This starts the Django backend (port 8000), the React frontend (port 5173), PostgreSQL and Redis. Run migrations inside the container with `docker compose exec backend python manage.py migrate`.

For quick work without Docker, the SQLite setup above is still the default.

### Useful commands
```bash
pytest                              # backend tests
ruff check .                        # backend lint
npm run lint && npm run typecheck && npm test   # frontend checks
```

---

## 14. Build Phases

Build in this order. **Finish, test and commit each phase before starting the next.**

| Phase | Goal | Done when |
|-------|------|-----------|
| 0 | Scaffold monorepo, settings split, custom User, CI, Tailwind tokens, Dockerfiles + docker-compose | Both apps run, with and without Docker; `/api/docs/` loads; palette configured |
| 1 | Colleges, registration, OTP, login, JWT cookie refresh | A user with a college email can sign up, verify and log in; a non-college email is rejected |
| 2 | Categories, listings CRUD, images, browse and filters, wishlist | A seller can create a listing with photos; others from the same college can browse it; other colleges cannot |
| 3 | Landing page with Framer Motion animated hero + full UI polish (loading, empty and error states, dark mode) | Lighthouse mobile performance ≥ 80 on the landing page |
| 4 | *(Skipped)* Direct E-Commerce Model | Buyer-seller chat omitted per product rules. Direct checkout only. |
| 5 | Orders, Razorpay test-mode payment, handover code, payouts, disputes | Full flow works end to end in test mode; state machine tests pass |
| 6 | Reviews, reports, blocks, moderation dashboard, notifications | |
| 7 | Boosts, sponsors, Celery tasks, AI price suggestion and chatbot | |
| 8 | Hardening: security checklist, rate limits, tests, Postgres migration, deployment | Security checklist all ticked; tests pass on Postgres |

---

## 15. Coding Standards

**General**
- Small, focused commits with clear messages (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
- No dead code, no `console.log` or `print` left behind, no hard-coded secrets or URLs.

**Backend**
- Business logic goes in `services.py`, not in views or serializers. Views stay thin.
- Use `select_related` / `prefetch_related` on list endpoints to avoid N+1 queries.
- Wrap money-moving operations in `transaction.atomic()` and lock rows with `select_for_update()` where races are possible (for example two buyers on one listing).
- Every endpoint has an explicit permission class. Default is `IsAuthenticated` plus verified-email.
- Write tests for: OTP flow, college scoping, order state machine, handover code, commission math, webhook idempotency. Target ≥ 80% coverage on `accounts`, `orders`, `payments`.
- Format and lint with `ruff`.

**Frontend**
- TypeScript strict, no `any` unless justified with a comment.
- Components are small and typed; data fetching only through TanStack Query hooks, never inline `fetch` in components.
- Validate all forms with Zod. Show field-level errors.
- No colours outside the design tokens.
- Every page works at 360px width.
- ESLint + Prettier enforced in CI.

---

## 16. Security Checklist

- [ ] Custom User model created before the first migration
- [ ] OTPs hashed, expiring, attempt-limited, send-rate-limited
- [ ] Handover codes hashed, attempt-limited
- [ ] Refresh token in httpOnly + Secure + SameSite cookie; access token only in memory
- [ ] Every queryset scoped to the user's college
- [ ] Object-level permissions (only the seller can edit their listing, only participants can read an order)
- [ ] No endpoint or serializer ever returns another user's email or phone
- [ ] Razorpay webhook signature verified; handlers idempotent; secrets only in env vars
- [ ] DRF throttling on auth, OTP and AI endpoints
- [ ] Upload validation (type, size, image re-encoding with Pillow)
- [ ] Text inputs sanitised; React escaping preserved (never use `dangerouslySetInnerHTML` with user content)
- [ ] CORS limited to known origins; CSRF protection enabled for cookie-based endpoints
- [ ] `DEBUG=False`, HSTS, secure cookies and `SECURE_SSL_REDIRECT` in production
- [ ] Dependency audit (`pip-audit`, `npm audit`) in CI
- [ ] Admin URL changed from `/admin/` in production; 2FA for staff accounts
- [ ] Privacy policy, terms and refund policy pages before launch

---

## 17. Master Prompt for Antigravity

> **How to use:** Open an empty folder named `seniorse` in Antigravity. Put this `README.md` in the root. Paste the prompt below into the agent. Then continue with the phase prompts in Section 18, one at a time.

---

**PROMPT (copy from here):**

You are a senior full-stack engineer building **SeniorSe**, a college-only marketplace where verified students buy and sell used goods within their own campus.

**Step 1: Read `README.md` in the project root completely before doing anything.** It is the single source of truth for the product rules, tech stack, folder structure, database models, API, flows and coding standards. If anything in my later messages conflicts with the README, ask me before proceeding.

**Non-negotiable rules (they are also in README Section 1):**
1. There must be **no meetup feature** of any kind: no meetup spots, no location sharing.
2. Never expose any user's email or phone number in the UI or in any API response.
3. No buyer-seller chat: Like Amazon/Flipkart, transactions happen directly in-app with verified product specs.
4. Payments happen in-app with a **handover code**: the buyer pays, funds are held, the seller enters the buyer's code at handover, then the payout is released minus commission.
5. Only verified college emails may register: the domain must match an active `College`, and the user must verify a 6-digit OTP.
6. Everything is scoped by `College`: a student only ever sees data from their own college.
7. Money is always stored as integer paise.

**Stack (do not substitute):**
- Frontend: React 18 + Vite + TypeScript (strict) + Tailwind CSS + React Router + TanStack Query + Zustand + React Hook Form + Zod + Axios + Framer Motion. **No Three.js or any 3D library.**
- Backend: Django 5 + Django REST Framework + SimpleJWT (refresh token in an httpOnly cookie) + Celery/Redis (later phase) + drf-spectacular.
- Database: SQLite in development, PostgreSQL in production, switched via the `DATABASE_URL` env var (`dj-database-url`).
- Payments: Razorpay (test mode only during development).
- Containers: Docker (a Dockerfile each for backend and frontend, and a `docker-compose.yml` for the full stack with Postgres and Redis). Running without Docker on SQLite must keep working.

**Colour palette (use only these as the base for Tailwind tokens):**
`#FCF7F8` background, `#151515` ink/dark mode, `#086788` primary, `#823200` accent, `#899878` sage/secondary.

**How I want you to work:**
1. Create the exact folder structure from README Section 4. Do not rename or reorganise it without asking.
2. Build **one phase at a time**, following README Section 14. Start with **Phase 0** only.
3. Before coding each phase, write a short plan (files you'll create or change, and the tests you'll write) and wait for my approval.
4. Put business logic in `services.py` files; keep views and serializers thin.
5. Write tests alongside the code. Run the tests, linters (`ruff`, `eslint`, `tsc`) and fix failures before telling me a phase is done.
6. Commit with conventional commit messages after each completed unit of work.
7. Use mobile-first design (360px). Every list needs loading, empty and error states.
8. Do not use Three.js or any 3D library. The landing page uses a clean illustration/card-collage hero with light Framer Motion animation, and respects `prefers-reduced-motion`.
9. Never hard-code secrets. Use `.env` files and keep `.env.example` up to date.
10. Do not add features, libraries or pages that are not in the README. If you think something is missing, suggest it and wait for my decision.

**Definition of done for every phase:**
- All code follows README Section 15 standards.
- Tests pass and the app runs locally without errors.
- A short summary for me: what was built, how to run or test it, what is next, and any assumptions or open questions.
- The relevant items in README Section 16 (security checklist) are respected.

---

## 18. Phase-wise Prompts

### Phase 1: Auth
> Implement Phase 1 from the README: the `College` model with a fixtures file (3 sample colleges including `imsec.ac.in`), registration with college-domain validation, OTP generation and verification (hashed codes, expiry, 1 send per 30 minutes, 3 wrong attempt lockout, console email in dev), login, password reset via email OTP, JWT with refresh in an httpOnly cookie, `/me/` endpoint, and the frontend pages Login, Register and VerifyOtp using React Hook Form + Zod, an auth store, an Axios refresh interceptor and a `ProtectedRoute`. Write tests for: wrong-domain rejection, OTP expiry, OTP attempt lockout, unverified login blocked. Show me the plan first.

### Phase 2: Listings
> Implement Phase 2: Category (with fixtures and `depreciation_rate`), Listing and ListingImage, Wishlist. Listing CRUD with seller-only permissions, image upload validation (type, size, max 6, Pillow re-encoding), college scoping on every query, filters (category, price range, condition), search and ordering. Frontend: Browse page with FilterBar, ListingCard grid, ListingDetail with ImageGallery, and the multi-step CreateListing wizard (without the AI price step yet), MyListings and Wishlist pages. Include skeleton loaders and empty/error states. Test that a student from college A can never see or fetch college B's listings.

### Phase 3: Landing and polish
> Implement Phase 3: build the Landing page with an animated hero (illustration or item-card collage in the palette, light Framer Motion animation, `prefers-reduced-motion` respected, no 3D libraries), plus sections for How it Works, Trust & Safety, supported colleges and FAQ. Add dark mode, a toast system, and polish all existing pages. Report the Lighthouse mobile score.

### Phase 5: Orders and payments
> Implement Phase 5: the Order model, state machine in `state_machine.py`, Razorpay test-mode integration (order creation, signature verification, idempotent webhook), 6-digit handover code (hashed, 5 attempts), commission calculation from `COMMISSION_PERCENT`, held-funds payout release after the dispute window, disputes, and auto-cancel and auto-refund Celery tasks. Use `transaction.atomic()` and `select_for_update()` to prevent two buyers purchasing the same listing. Frontend: Orders list, OrderDetail with OrderTimeline, PayButton (Razorpay Checkout), HandoverCodeCard (buyer) and code entry (seller). Document the flow in `docs/payment-flow.md`. Test every allowed and forbidden state transition and the commission math.

### Phase 6: Trust and safety
> Implement Phase 6: reviews (only after a completed order), trust score calculation, reports, blocks, the moderation dashboard (moderator role only), and in-app plus email notifications for key events (order paid, handover done, dispute, report resolved).

### Phase 7: Monetisation and AI
> Implement Phase 7: Boost (payment + expiry task + sorting + badge), Sponsor (admin-managed, banner placements, impression and click tracking, CSV export), the rule-based price engine from README Section 10.1 with the `/ai/price-suggest/` endpoint and the PriceSuggestionCard in the create-listing wizard, and the provider-agnostic help chatbot with rate limiting and the SeniorSe-only system prompt. Add Celery + Redis wiring.

### Phase 8: Hardening and launch
> Implement Phase 8: go through the README Section 16 security checklist item by item and fix gaps, add throttling everywhere it's missing, raise test coverage to the targets in Section 15, run the whole test suite against PostgreSQL via docker-compose, make sure the production Docker images build and run with `DEBUG=False`, add `prod.py` security settings, write deployment notes in `docs/`, and add privacy policy, terms and refund policy pages.

---

*SeniorSe is built for students, by a student. Keep it simple, keep it safe, keep it on-platform.*
