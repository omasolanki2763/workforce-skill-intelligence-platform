# BISAG-N Platform — Setup Guide

Complete installation, configuration, and run instructions for the Workforce Skill Intelligence Platform.

---

## Prerequisites

### Runtime Dependencies

| Dependency | Minimum Version | Purpose |
|---|---|---|
| Node.js | 18.x LTS | Backend (Express) + build tooling |
| npm | 9.x | Package management |
| MongoDB | 6.0 | Primary database (`bisagn` DB) |
| Python | 3.10+ | ML engines (TF-IDF, skill-gap, prediction) |

### Python Packages

Install system-wide or in a virtual environment:

```bash
pip install pandas numpy scikit-learn networkx joblib sentence-transformers
```

Specific requirements per engine:

```bash
# Skill-gap engine (phase2/phase3/skill_gateway.py)
pip install -r python/skill-gap/requirements.txt

# Job-prediction engine (prediction_gateway.py)
pip install -r python/job-prediction/requirements.txt
```

> **Note:** `sentence-transformers` pulls in PyTorch. On CPU-only machines this is ~1 GB. The `readiness_routing_model_v2.joblib` model was trained with SentenceTransformer embeddings — the feature vector format must match exactly.

---

## Environment Variables

Create `server/.env` by copying the example:

```bash
cp server/.env.example server/.env
```

Then edit `server/.env` with the values for your environment:

```dotenv
# ── Database ────────────────────────────────────────────────────────────────
MONGODB_URI=mongodb://localhost:27017/bisagn

# ── Auth ────────────────────────────────────────────────────────────────────
JWT_SECRET=your-super-secret-key-minimum-32-characters-long

# ── Server ──────────────────────────────────────────────────────────────────
PORT=8000

# ── Seed Admin Account ──────────────────────────────────────────────────────
ADMIN_EMAIL=admin@bisag.local
ADMIN_PASSWORD=Admin@12345

# ── Email (Nodemailer / Gmail SMTP) ─────────────────────────────────────────
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-gmail-app-password

# ── SMS (Twilio) ─────────────────────────────────────────────────────────────
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-twilio-auth-token

# ── Python Bridge ────────────────────────────────────────────────────────────
# Windows: 'py'   Linux/Mac: 'python3'
PYTHON_CMD=py
PYTHON_TIMEOUT_MS=60000

# Paths to each Python engine directory (absolute or relative to server/)
PYTHON_FITNESS_DIR=../python/fitness-tfidf
PYTHON_SKILL_GAP_DIR=../python/skill-gap
PYTHON_PREDICTION_DIR=../python/job-prediction

# ── Frontend Origin (CORS) ───────────────────────────────────────────────────
CLIENT_URL=http://localhost:3000
```

### Variable Reference

| Variable | Default | Required | Notes |
|---|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017/bisagn` | Yes | Unified DB; do not use `mernapp` or `LearningDevelopmentplatform` |
| `JWT_SECRET` | — | Yes | Minimum 32 characters |
| `PORT` | `8000` | No | Express listen port |
| `ADMIN_EMAIL` | — | Yes | Seeded admin account email |
| `ADMIN_PASSWORD` | — | Yes | Seeded admin account password |
| `SMTP_HOST` | `smtp.gmail.com` | No | Required for OTP / forgot-password emails |
| `SMTP_PORT` | `587` | No | 587 = STARTTLS, 465 = SSL |
| `SMTP_USER` | — | No | Gmail address for sending |
| `SMTP_PASS` | — | No | Gmail App Password (not account password) |
| `TWILIO_ACCOUNT_SID` | — | No | Required for SMS OTP |
| `TWILIO_AUTH_TOKEN` | — | No | Required for SMS OTP |
| `PYTHON_CMD` | `py` | No | `py` on Windows, `python3` on Linux/Mac |
| `PYTHON_TIMEOUT_MS` | `60000` | No | Per-script timeout in milliseconds |
| `PYTHON_FITNESS_DIR` | `../python/fitness-tfidf` | No | Path resolved from `server/` |
| `PYTHON_SKILL_GAP_DIR` | `../python/skill-gap` | No | Path resolved from `server/` |
| `PYTHON_PREDICTION_DIR` | `../python/job-prediction` | No | Path resolved from `server/` |
| `CLIENT_URL` | `http://localhost:3000` | No | Used in CORS allow-list and email links |

---

## Installation

### 1. Clone / Extract the Repository

```bash
# The repository root contains: client/  server/  python/  docs/
cd BISAG-N
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../client
npm install
```

---

## Database Seeding

Seed data must be loaded before first use. The seed runner executes scripts in dependency order:

```
Skills → Departments → Roles → SkillFrameworks → Employees
```

```bash
cd server
npm run seed
```

Source files used by the seeder:

| Seed Script | Source Data |
|---|---|
| `seedSkills.js` | `BISAG_skillgapMatrix/skills_dataset.csv` |
| `seedDepartments.js` | Hardcoded BISAG-N org structure |
| `seedRoles.js` | `BISAG_skillgapMatrix/Unified_Role_Skill_Framework.csv` |
| `seedFrameworks.js` | `BISAG_skillgapMatrix/Unified_Role_Skill_Framework.csv` |
| `seedEmployees.js` | `BISAG_skillgapMatrix/employees_dataset.csv` |

> **Idempotency:** Each seeder uses `upsert` operations. Re-running seed will update existing records rather than duplicating them.

---

## Running the Application

### Backend (Express — Port 8000)

```bash
cd server
npm run dev        # nodemon, auto-restarts on changes
# or
npm start          # plain node, no auto-restart
```

The server starts at `http://localhost:8000`. All API routes are under `/api/`.

### Frontend (Vite — Port 3000)

```bash
cd client
npm run dev
```

The Vite dev server starts at `http://localhost:3000` and proxies `/api/*` requests to `http://localhost:8000`.

> **Production build:**
> ```bash
> cd client && npm run build   # outputs to client/dist/
> ```

### Startup Verification

After both processes are running, confirm:

1. `curl http://localhost:8000/api/auth/verify` returns `401` (server is up)
2. Browser opens `http://localhost:3000` and shows the login page
3. Login with `admin@bisag.local` / `Admin@12345`
4. All five nav sections load: Dashboard, Fitness Matching, Skill Gap, Job Prediction, Master Data

---

## Running Tests

Tests use an in-memory MongoDB instance (no live DB required):

```bash
cd server
npm test                    # all tests, sequential
npm run test:unit           # unit tests only (models, middleware, services)
npm run test:integration    # integration tests only (auth, users, fitness, skillGap, dashboard)
```

Test configuration is in `server/package.json` under the `jest` key. The `--runInBand` flag ensures tests run sequentially, which is required for shared in-memory MongoDB state.

---

## Troubleshooting

### MongoDB connection fails

- Confirm `mongod` is running: `mongod --version` then start the service.
- Check `MONGODB_URI` in `.env`. The DB name must be `bisagn`.

### Python bridge times out

- Verify `PYTHON_CMD` resolves: run `py --version` (Windows) or `python3 --version`.
- Increase `PYTHON_TIMEOUT_MS` for slow first-run model loads (SentenceTransformer downloads ~90 MB on first use).
- Check `PYTHON_SKILL_GAP_DIR` and `PYTHON_PREDICTION_DIR` are correct absolute or relative paths.

### Email OTP not delivered

- Gmail App Passwords require 2FA enabled on the Google account.
- `SMTP_PASS` must be the 16-character App Password, not the Gmail account password.

### Seed fails with duplicate key error

- The seed scripts use upsert — a duplicate key error indicates a schema mismatch. Drop the `bisagn` DB and re-seed:
  ```bash
  mongosh bisagn --eval "db.dropDatabase()" && cd server && npm run seed
  ```
