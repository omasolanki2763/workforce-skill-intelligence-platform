# BISAG-N Improvement Plan

## Overview
All improvements divided into 4 phases. Phases 1–2 are critical and implemented immediately.

---

## Phase 1 — Critical Security (IMMEDIATE)

| Task | Issue | Fix |
|---|---|---|
| 1.1 | `app.use(cors())` — fully open | Lock to `CLIENT_URL` env var |
| 1.2 | No `helmet` headers | Apply `helmet()` in server.js |
| 1.3 | No rate limiting | Apply `express-rate-limit` on auth and all API routes |
| 1.4 | No NoSQL injection protection | Apply `express-mongo-sanitize()` |
| 1.5 | No response compression | Apply `compression()` middleware |
| 1.6 | JWT fallback secret `'fallback-secret-for-dev'` in production | Validate `JWT_SECRET` at startup; crash if missing in production |
| 1.7 | Auth middleware duplicates token+decode logic 3× | Refactor to single `verifyToken()` helper |
| 1.8 | `decoded.userId` fails for tokens signed with `id` | Support both `decoded.id` and `decoded.userId` |
| 1.9 | Dashboard test JWT uses wrong field name (`id`) and secret | Fix test to use `userId` + `fallback-secret-for-dev` |
| 1.10 | Upload: MIME type check is bypassable (client-controlled) | Add magic-byte validation via `file-type` library |

---

## Phase 2 — Performance & Scalability (IMMEDIATE)

| Task | Issue | Fix |
|---|---|---|
| 2.1 | No MongoDB indexes on high-query fields | Add compound indexes to User, Employee, FitnessTfidf |
| 2.2 | Mongoose default pool (5 connections) | Set `maxPoolSize: 50` in connect options |
| 2.3 | `express.json({ limit: '50mb' })` — allows DoS via large body | Reduce to `10mb`; uploads go through multer |
| 2.4 | Python spawn: 100 concurrent uploads = 100 processes | Implement BullMQ job queue (`bull` package) for Python-heavy ops |
| 2.5 | Dashboard queries run on every request | Redis cache with 60s TTL (use `ioredis`) |
| 2.6 | `/api/users` returns all documents | Add pagination (page + limit query params) to users, employees, skills |
| 2.7 | No long-running job progress feedback | Add Server-Sent Events (SSE) endpoint for job status |

---

## Phase 3 — ML Model Improvements

| Task | Model | Dataset | Improvement |
|---|---|---|---|
| 3.1 | Fitness matching | Existing resumes + job descriptions (available in uploads/) | Replace / augment TF-IDF with `sentence-transformers/all-MiniLM-L6-v2` semantic similarity |
| 3.2 | Skill gap | `employees_dataset.csv` + `Unified_Role_Skill_Framework.csv` (available) | Replace linear gap score with GCN (Graph Convolutional Network) on skill taxonomy DAG |
| 3.3 | Job readiness prediction | `employees_dataset.csv` + skill frameworks (available) | Replace current rule-based / weak sklearn model with LightGBM using engineered features |
| 3.4 | Skill normalization | `skills_dataset.csv` synonyms (available) | Add fuzzy matching (RapidFuzz) + BM25 fallback before taxonomy lookup |
| 3.5 | All Python scripts | N/A | Expose as Flask microservice instead of spawn-per-request (eliminates cold-start overhead) |

---

## Phase 4 — Frontend UX Improvements

| Task | Component | Improvement |
|---|---|---|
| 4.1 | All async pages | Add React Error Boundaries wrapping each module route |
| 4.2 | All data tables | Add loading skeleton components instead of blank screens |
| 4.3 | Long-running uploads (fitness TF-IDF) | Add real-time progress bar using SSE from Phase 2.7 |
| 4.4 | SkillGapDashboard heatmap | Add drill-down: click cell → employee detail panel |
| 4.5 | Home.jsx | Add animated summary cards with trend arrows (% change vs last month) |
| 4.6 | All forms | Add `react-hook-form` for better validation performance (avoids re-renders) |
| 4.7 | Auth pages | Add refresh token flow (currently tokens expire with no silent refresh) |
| 4.8 | Mobile | Sidebar collapses to bottom nav on screens < 768px (currently unusable) |

---

## Implementation Status

- [x] Phase 1 security packages installed (`helmet`, `express-rate-limit`, `express-mongo-sanitize`, `compression`)
- [ ] Phase 1.1–1.10 code changes (server.js, auth.js, models)
- [ ] Phase 2.1–2.3 (indexes, pool, body limit)
- [ ] Phase 2.4–2.7 (BullMQ, Redis cache, pagination, SSE) — requires Redis install
- [ ] Phase 3 (ML models) — requires Python ML expertise + model retraining
- [ ] Phase 4 (Frontend UX) — requires frontend work per component
