# SeniorSe

A verified, college-only campus marketplace where students buy and sell pre-owned essentials (coolers, laptops, mattresses, books, cycles, and more) strictly within their own college community.

> **Name:** *SeniorSe* means "from seniors" (*senior se*) — graduating seniors pass on essentials, and any verified student can buy or sell on campus.

---

## Key Features

- **Animated 3D Home Page (`/`):** Scroll-driven college gate hero built with Three.js (`Student.glb` + MeshoptDecoder), welcome popup, partner/ambassador reviews marquee, How It Works, About, Contact / Student Ambassador modal, and shared 4-column footer.
- **Strict Login Gating:** Only `/`, `/login`, `/register`, `/verify-otp`, `/help`, `/privacy-policy`, and `/terms` are public. All marketplace, listing, order, profile, moderation, and admin pages require authentication.
- **College-Verified Auth & Security:**
  - Registration requires selecting an active college matching the email domain, a unique 10-digit Indian mobile number, password confirmation, and acceptance of Privacy Policy & Terms.
  - 6-digit email OTP verification (rate-limited to 1 per 30 minutes, 3-attempt lockout) and OTP-based password reset.
  - Every account receives an auto-generated **admin-only unique ID** (`SS-XXXXXXXX`). Passwords are bound to `unique_id` before Django's random-salted PBKDF2-SHA256 hashing.
  - Access tokens stay in memory; refresh tokens use HTTP-only cookies.
- **Zero-Contact Direct E-Commerce:** No buyer-seller chat, no meetup location UI, and no public exposure of email, mobile number, or unique ID. All money is stored as integer **paise** (`₹1 = 100 paise`).
- **Escrow Orders & Handover Code:** In-app checkout holds funds until the buyer shares their confidential 6-digit handover code after inspecting the item, with dispute freezing and reviews/trust scores.
- **Smart Helpers & Monetisation:** Rule-based fair campus price suggestion engine, offline campus FAQ chatbot, listing boosts, and sponsor banners.
- **Profile, Privacy & Account Control:** Own-profile-only access (`/profile/:id` redirects away from other users' IDs), live profile completion percentage with inline edit + photo upload, quick account shortcuts, and password-confirmed **Delete Account** (`DELETE /api/v1/me/`).
- **Moderation & Admin Consoles:** Report/block workflows, listing moderation, order escrow overview, and admin-only user search/management (including unique ID and mobile visibility).

---

## Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, TypeScript (strict), Vite, Tailwind CSS, React Router v6, TanStack Query, Zustand, React Hook Form + Zod, Axios, Framer Motion, Three.js + meshoptimizer, Lucide React |
| **Backend** | Python 3.12, Django 5, Django REST Framework, SimpleJWT (httpOnly refresh cookie), django-filter, drf-spectacular (OpenAPI/Swagger), django-cors-headers, Pillow |
| **Database** | SQLite (default dev) · PostgreSQL via `DATABASE_URL` (production) |
| **Optional Services** | Redis & PostgreSQL via `docker-compose.yml` · SMTP (e.g. Gmail App Password) for real OTP emails |
| **Testing & CI** | Pytest, Ruff · Vitest, Testing Library, ESLint, TypeScript (`tsc`) · GitHub Actions |

---

## Main Routes

- **Public:** `/` (3D Home) · `/login` · `/register` · `/verify-otp` · `/help` · `/privacy-policy` · `/terms`
- **Authenticated:** `/marketplace` · `/browse` · `/listing/:id` · `/sell` · `/my-listings` · `/wishlist` · `/orders` · `/orders/:id` · `/profile` · `/settings`
- **Staff:** `/moderation` (Moderator/Admin) · `/admin-dashboard` (Admin)
- **API Docs:** `http://127.0.0.1:8000/api/docs/`

---

## Local Setup

### 1. Backend (Django)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements/dev.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py loaddata fixtures/colleges.json fixtures/categories.json
python manage.py createsuperuser   # optional: create an admin account
python manage.py runserver 127.0.0.1:8000
```

> **Email / SMTP:** By default `EMAIL_BACKEND` uses Django's console backend (OTPs print in the server terminal). To send real emails via Gmail, set `EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend`, `EMAIL_HOST=smtp.gmail.com`, `EMAIL_PORT=587`, `EMAIL_HOST_USER`, and a 16-character Gmail App Password in `EMAIL_HOST_PASSWORD` inside `backend/.env`. Never commit `.env`.

### 2. Frontend (Vite + React)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev -- --host localhost --port 5173
```

Open **http://localhost:5173/** in your browser.

### 3. Optional PostgreSQL & Redis

```powershell
docker compose up -d
```

---

## Testing & Verification

```powershell
# Backend
cd backend
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\pytest.exe

# Frontend
cd frontend
npm run typecheck
npm run lint
npx vitest run
npm run build
```

---

## Design Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `background` | `#FCF7F8` | Light mode background |
| `ink` | `#151515` | Primary text / dark mode background |
| `primary` | `#086788` | Primary actions, links, active states |
| `accent` | `#823200` | Key CTAs, badges, alerts |
| `sage` | `#899878` | Borders, secondary badges, subtle surfaces |

---

## License & Contact

© 2026 SeniorSe · Support: `support@seniorse.in`
