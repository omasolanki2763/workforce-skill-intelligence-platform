# BISAG-N Platform — Architecture Overview

Unified MERN + Python ML platform for workforce skill intelligence at BISAG-N (Bhaskaracharya National Institute for Space Applications and Geo-informatics).

---

## High-Level Structure

```
client/          React 19 + Vite 7.3 + Tailwind CSS 3.4
server/          Express 4.18 + Mongoose 7.5, port 8000
python/          ML engines called via Node child_process.spawn
```

A single MongoDB database (`bisagn`) serves the entire platform. A single Express server handles all API traffic. The React client is a pure SPA — it never talks directly to MongoDB or Python.

---

## Module Boundaries

| Module | Frontend Path | API Prefix | Key Models | Notes |
|---|---|---|---|---|
| Auth & Users | `src/modules/auth/`, `src/modules/users/` | `/api/auth`, `/api/users` | `User` | JWT, OTP email/SMS, RBAC (admin, user, depthead) |
| Master Data | `src/modules/master-data/` | `/api/departments`, `/api/roles`, `/api/jobs`, `/api/skills`, `/api/skill-frameworks`, `/api/project-pipelines` | `Department`, `Role`, `Job`, `Skill`, `SkillFramework`, `ProjectPipeline` | Reference data; seeded on first run |
| Fitness Matching | `src/modules/fitness-matching/` | `/api/fitnesstfidf`, `/api/normalization`, `/api/panels` | `FitnessTfidf`, `FitnessAllocation`, `FinalMerit`, `Panel`, `Advertisement` | PDF resume → Python TF-IDF → merit list |
| Skill Gap | `src/modules/skill-gap/` | `/api/skill-gap` | `Employee`, `Skill`, `SkillFramework` | Gap matrix, self-assessment, taxonomy normalization |
| Job Prediction | `src/modules/job-prediction/` | `/api/skill-gap/predict-recommendation` | `Employee`, `Role`, `ProjectPipeline` | ML readiness routing (hire / upskill / ready) |
| Dashboard | `src/pages/Home.jsx`, `src/pages/Analytics.jsx` | `/api/dashboard` | Aggregates across all models | Summary cards + Nivo charts |

---

## Authentication Flow

```
1. POST /api/auth/login  { email, password }
        │
        ▼
2. authController validates credentials, signs JWT
        │
        ▼
3. JWT returned to client → stored in localStorage
        │
        ▼
4. All subsequent requests:
   Authorization: Bearer <token>
   (or ?token=<token> for file-download URLs)
        │
        ▼
5. authMiddleware (server/middleware/auth.js):
   - Verifies JWT signature
   - Fetches User from MongoDB (live DB call, not cache)
   - Attaches req.user
        │
        ▼
6. Route handler executes with authenticated req.user
```

Role levels enforced via middleware chain:
- `authMiddleware` — any authenticated user
- `adminMiddleware` — `req.user.role === 'admin'`
- `deptHeadMiddleware` — `req.user.role === 'depthead'`

The `?token=` query-param path is used exclusively for file download endpoints (resume PDFs, CSV exports) where the Authorization header cannot be set by the browser.

---

## Python Bridge Pattern

All Python ML engines are invoked through a single `pythonBridge.run()` function in `server/services/pythonBridge.js`.

```
Express Route Handler
        │
        ▼
pythonBridge.run(scriptAbsPath, inputObject)
        │
        ├─ spawn(PYTHON_CMD, [scriptPath])    ← env var: py | python3
        │
        ├─ proc.stdin.write(JSON.stringify(inputObject))
        │  proc.stdin.end()
        │
        ├─ 60-second timeout (PYTHON_TIMEOUT_MS)
        │  → proc.kill('SIGTERM') on timeout
        │
        ├─ proc.stdout → accumulate → JSON.parse(stdout)
        │
        ├─ proc.stderr → console.error (never thrown to client)
        │
        └─ resolve(parsedResult)  |  reject(Error)
                │
                ▼
        Route handler returns res.json(result)
```

Contract for all Python gateway scripts:
- **stdin**: single-line JSON object
- **stdout**: `{ "success": true, "data": { ... } }` or `{ "success": false, "error": "..." }`
- **exit code**: `0` on success, non-zero on unrecoverable error
- **stderr**: debug/warning messages only; never affects the response contract

---

## Cross-Module Data Flow

### Resume → Fitness Score → Skill Gap → Job Readiness

```
1. HR uploads resume PDFs via POST /api/fitnesstfidf/process
        │
        ▼
2. Multer saves PDFs to disk (server/uploads/)
        │
        ▼
3. pythonBridge → python/fitness-tfidf/main.py
   Input:  { advertisementId, resumePaths[], jdText }
   Output: { candidates: [{ name, fitnessScore, matchedKeywords[] }] }
        │
        ▼
4. FitnessTfidf document saved to MongoDB
   { candidateId, fitnessByJob: [{ jobId, fitnessScore }] }
        │
        ▼
5. POST /api/skill-gap/normalize-resume-skills
   { resumeSkills: ["Python", "GIS", ...], employeeId }
        │
        ▼
6. pythonBridge → python/skill-gap/skill_gateway.py
   Action: "normalize"
   taxonomy.json consulted for synonym matching
   Output: { normalizedSkills: [{ raw, normalizedName, proficiency }] }
        │
        ▼
7. Normalized skills upserted into Employee.skills[]
   { skill: ObjectId, proficiencyLevel: 1-10, selfAssessed: false }
        │
        ▼
8. POST /api/skill-gap/compute
   { employeeId, roleId }
        │
        ▼
9. pythonBridge → python/skill-gap/skill_gateway.py
   Action: "compute"
   Employee.skills vs SkillFramework.skills for the role
   Output: gap matrix with deficiency scores per skill
        │
        ▼
10. POST /api/skill-gap/predict-recommendation
    { employeeId, targetRoleId }
        │
        ▼
11. pythonBridge → python/job-prediction/prediction_gateway.py
    Loads readiness_routing_model_v2.joblib
    Builds 7-feature vector from employee vs required skills
    Output: { action: "ready"|"upskill"|"hire", confidence, missingSkills[], recommendations[] }
        │
        ▼
12. Response returned to client → displayed in Job Prediction module
```

### Dashboard Aggregation

```
GET /api/dashboard/summary
        │
        ├─ User.countDocuments({ role: 'user' })
        ├─ Employee.countDocuments({ is_deleted: false })
        ├─ Employee.countDocuments({ is_deleted: false, 'skills.0': { $exists: true } })
        ├─ Advertisement.countDocuments({ isActive: true })
        ├─ FinalMerit.countDocuments({})
        ├─ FitnessTfidf.aggregate([avgFitnessScore])
        └─ Employee.aggregate([avgProficiencyLevel])
        │
        ▼
{ users, employees, fitness, skillGap, recruitment }
```

All six queries run in `Promise.all()` — single round-trip to MongoDB.

---

## Frontend AppShell Pattern

The React application is structured around a persistent `AppShell` layout component:

```
App.jsx  (react-router-dom v7 routes)
└── AppShell  (src/components/layout/AppShell.jsx)
    ├── Sidebar  (src/components/layout/Sidebar.jsx)
    │   └── Nav links — Dashboard, Fitness Matching, Skill Gap,
    │                   Job Prediction, Master Data, (Admin section)
    └── <Outlet />  — routed page component renders here
        ├── Home.jsx          (Dashboard)
        ├── FitnessTfidf.jsx
        ├── SkillGapDashboard.jsx
        ├── JobPrediction.jsx
        └── ...
```

Auth is managed by `AuthContext` (`src/context/AuthContext.jsx`). On app load, the stored JWT is verified against `GET /api/auth/verify`. If verification fails, the user is redirected to `/login`. All authenticated API calls flow through `src/services/api.js`, a single Axios instance with a request interceptor that attaches `Authorization: Bearer <token>` to every request.

---

## Database Design

### Core Principles

- **Single database**: `bisagn`. No cross-database queries.
- **Single connection**: established once in `server/config/db.js` at startup.
- **Soft deletes**: sensitive models use `is_deleted: boolean` field. Hard deletes are not used.
- **Model count**: 28+ Mongoose schemas in `server/models/`.

### Key Model Relationships

```
User ──────────────── employeeRef ──────────→ Employee
Employee ──────────── skills[].skill ────────→ Skill
Role ───────────────── requiredSkills[] ─────→ Skill
SkillFramework ─────── role ─────────────────→ Role
SkillFramework ─────── department ───────────→ Department
SkillFramework ─────── skills[].skill ────────→ Skill
ProjectPipeline ─────── requiredSkills[] ────→ Skill
ProjectPipeline ─────── assignedEmployees[] ─→ Employee
Panel ───────────────── members[] ────────────→ User
FitnessTfidf ───────── fitnessByJob[].jobId ─→ Job
FinalMerit ──────────── advertisementId ─────→ Advertisement
```

### Skill Taxonomy

`Skill` documents form a self-referencing tree via `parentSkill: { type: ObjectId, ref: 'Skill' }`. The `GET /api/skills/tree` endpoint returns the full hierarchy. The Python `skill_gateway.py` uses `taxonomy.json` (pre-exported from this tree) for offline synonym matching without requiring a DB call.

---

## Security Model

| Concern | Implementation |
|---|---|
| Password storage | bcryptjs, 10 salt rounds |
| Token issuance | `jsonwebtoken` with `JWT_SECRET` (min 32 chars), `expiresIn: '7d'` |
| Token validation | Every protected route calls `authMiddleware` which does a live DB lookup |
| File uploads | Multer — `fileFilter` restricts to PDF/image MIME types; files stored in `server/uploads/` |
| CORS | Express `cors()` with `CLIENT_URL` allow-list |
| Secrets | All via `.env`; no hardcoded credentials anywhere in source |
| Audit trail | `AuditLog` and `AccessAuditLog` models; `auditLog.js` middleware records mutations |
