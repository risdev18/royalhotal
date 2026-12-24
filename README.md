# The Royal Family Restaurant — QR Ordering & Hospitality OS

> **Crafted by OMBRIX Development Team** — *"Beyond Websites. Building Experiences."*

A luxury hospitality website and full-stack QR Table Ordering, Kitchen Display (KDS), Waiter Management, and Consolidated Billing platform built for **The Royal Family Restaurant & Lounge** (Paanchbatti, Mahim Rd, Above Dominos, Palghar West, Maharashtra 401404).

---

## 1. Architecture Overview

- **Frontend**: Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion (`MotionConfig reducedMotion="user"`), Lucide Icons.
- **Backend & Persistence**: Next.js Route Handlers (`/api/public/*`, `/api/admin/*`, `/api/auth/*`) backed by Node 24's ACID-transactional `node:sqlite` (`data/royal_restaurant.db`) locally, plus a complete PostgreSQL/Supabase migration (`supabase/migrations/001_initial_schema.sql`) with Row Level Security (RLS) for cloud deployment.
- **Real-time Sync**: Server-Sent Events (`/api/events`) broadcasting `ORDER_CREATED`, `ORDER_UPDATED`, `SESSION_UPDATED`, `WAITER_REQUEST`, `PAYMENT_RECORDED`, and `DEMO_RESET` across Customer QR, Admin, Kitchen, and Waiter views.
- **Security**:
  - Cryptographically random 24-char hex `qr_token` per table (internal DB IDs are never exposed in public QR URLs).
  - Server-side price, variant, add-on, tax, and service-charge calculation (client totals are never trusted).
  - Idempotent order submission (`idempotency_key` unique constraint).
  - Concurrency-safe table sessions (`CREATE UNIQUE INDEX idx_one_open_session_per_table ON table_sessions(table_id) WHERE status != 'CLOSED'`).
  - `scrypt` password hashing + HMAC-SHA256 signed `HttpOnly` session cookies + strict `restaurant_id` multi-tenant isolation.

---

## 2. Quick Start

```bash
npm install
npm test       # Run automated Vitest suite
npm run dev    # Start development server at http://localhost:3000
```

---

## 3. Demo Credentials

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Owner / Admin** | `demo@theroyalfamily.in` (or `demo@thevelvettable.com`) | `RoyalDemo#2026` | Full Admin, 25 QR Tables, Billing, PDF Invoices, Menu, Reservations, Demo Reset |
| **Kitchen Chef** | `kitchen@theroyalfamily.in` | `Kitchen#2026` | Kitchen Display System (KDS) with Kitchen / Bar / Dessert station filtering |
| **Waiter / Captain** | `waiter@theroyalfamily.in` | `Waiter#2026` | Waiter Requests, Ready-to-Serve Pass, Captain Table Ordering |

---

## 4. QR Table Testing Guide

1. Open `http://localhost:3000` and click **Scan Table QR** in the top Demo Bar (or go to `/admin` → **QR Codes & Print**).
2. Select **Table 01** (`/menu/the-royal-family/t/<token>`).
3. Add items with variants/add-ons and click **Send Order to Kitchen**.
4. Open `/kitchen` and `/admin` in separate tabs to see the order appear live without refreshing.
5. Return to **Table 01** QR menu, add additional items, and submit again — it creates **Batch #2** in the same active table session and updates the consolidated bill.
6. In `/admin` → **Live 25 Tables**, click **Table 01**, record payment (`UPI` / `CASH` / `CARD`), download the **PDF Invoice**, and click **Close & Release Table**.
7. Scanning Table 01's QR again now starts a fresh `ACTIVE` session.

---

## 5. Production Deployment (Vercel + Supabase)

1. Create a Supabase project and run `supabase/migrations/001_initial_schema.sql`.
2. Copy `.env.example` to `.env.local` and set `AUTH_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. Deploy to Vercel (`vercel --prod`).
