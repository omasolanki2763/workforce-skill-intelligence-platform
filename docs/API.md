# BISAG-N Platform — API Reference

All endpoints are prefixed with `/api/`. The server runs on port `8000` by default.

**Base URL:** `http://localhost:8000/api`

## Authentication

Protected routes require a valid JWT in the `Authorization` header:

```
Authorization: Bearer <token>
```

File-download endpoints also accept `?token=<jwt>` as a query parameter.

**Access levels used in this document:**
- `public` — no token required
- `auth` — any authenticated user (`authMiddleware`)
- `admin` — admin role required (`adminMiddleware`)
- `depthead` — department head role required

---

## Auth (`/api/auth`)

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/register` | public | Register a new user account. Body: `{ name, email, password, mobile, department }` |
| POST | `/login` | public | Login; returns JWT. Body: `{ email, password }`. Response: `{ token, user }` |
| POST | `/admin-login` | public | Admin-specific login with stricter validation. Body: `{ email, password }` |
| GET | `/verify` | auth | Verify the current JWT token. Returns `{ user }` if valid |
| POST | `/verify-email` | public | Submit email OTP for account verification. Body: `{ email, otp }` |
| POST | `/resend-verification-otp` | public | Resend email verification OTP. Body: `{ email }` |
| POST | `/forgot-password` | public | Send password-reset OTP to registered email. Body: `{ email }` |
| POST | `/verify-password-reset-otp` | public | Verify password-reset OTP. Body: `{ email, otp }`. Returns short-lived reset token |
| POST | `/reset-password` | public | Set new password using reset token. Body: `{ token, newPassword }` |
| POST | `/forgot-email` | public | Recover account email via registered mobile. Body: `{ mobile }` |

---

## Users (`/api/users`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | admin | List all users with pagination. Query: `?page=&limit=&role=&search=` |
| GET | `/:id` | admin | Get single user by ID |
| PUT | `/:id` | admin | Update user fields |
| DELETE | `/:id` | admin | Soft-delete user |
| GET | `/pending` | admin | List users awaiting admin approval |
| GET | `/eligible` | admin | List users eligible for interview assignment |
| POST | `/:id/approve` | admin | Approve a pending user registration |
| POST | `/:id/reject` | admin | Reject a pending user registration. Body: `{ reason }` |
| POST | `/bulk-approve` | admin | Approve multiple users. Body: `{ userIds: [] }` |
| POST | `/:id/schedule-interview` | admin | Assign interview date/time to a user. Body: `{ interviewDate, panelId }` |
| POST | `/:id/assign-panel` | admin | Assign a user to an interview panel |
| GET | `/profile` | auth | Get the authenticated user's own profile |
| PUT | `/profile` | auth | Update own profile |

---

## Employees (`/api/employees`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | admin | List all employees. Query: `?department=&search=&page=&limit=` |
| GET | `/:id` | auth | Get employee by ID including populated skills |
| POST | `/` | admin | Create employee record |
| PUT | `/:id` | admin | Update employee record |
| DELETE | `/:id` | admin | Soft-delete employee (`is_deleted: true`) |
| GET | `/:id/skills` | auth | Get employee skill profile with proficiency levels |
| PUT | `/:id/skills` | auth | Update employee skill list |

---

## Departments (`/api/departments`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | auth | List all departments (tree or flat). Query: `?flat=true` |
| GET | `/:id` | auth | Get department by ID |
| POST | `/` | admin | Create department |
| PUT | `/:id` | admin | Update department |
| DELETE | `/:id` | admin | Soft-delete department |

## Department Types (`/api/department-types`)

Standard CRUD. `admin` access for write operations, `auth` for reads.

## Department Heads (`/api/department-heads`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | admin | List all department head assignments |
| POST | `/` | admin | Assign a user as department head |
| DELETE | `/:id` | admin | Remove department head assignment |

---

## Roles (`/api/roles`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | auth | List all roles |
| GET | `/:id` | auth | Get role by ID including `requiredSkills[]` |
| POST | `/` | admin | Create role |
| PUT | `/:id` | admin | Update role |
| DELETE | `/:id` | admin | Soft-delete role |

---

## Jobs (`/api/jobs`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | auth | List all job positions |
| GET | `/:id` | auth | Get job by ID |
| POST | `/` | admin | Create job position |
| PUT | `/:id` | admin | Update job |
| DELETE | `/:id` | admin | Delete job |

## Job Descriptions (`/api/job-descriptions`)

Standard CRUD, `admin` write access.

## Advertisements (`/api/advertisements`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | auth | List advertisements. Query: `?isActive=true` |
| GET | `/:id` | auth | Get advertisement by ID |
| POST | `/` | admin | Create advertisement (triggers TF-IDF pipeline) |
| PUT | `/:id` | admin | Update advertisement |
| DELETE | `/:id` | admin | Soft-delete advertisement |

---

## Skills (`/api/skills`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | auth | List all skills. Query: `?search=python&category=Technical&skillType=` |
| GET | `/tree` | auth | Return full taxonomy as nested tree structure |
| GET | `/:id` | auth | Get skill by ID |
| POST | `/` | admin | Create skill in taxonomy |
| PUT | `/:id` | admin | Update skill |
| DELETE | `/:id` | admin | Soft-delete skill (`is_deleted: true`) |

**Skill object shape:**
```json
{
  "skillId": "SK001",
  "name": "Python",
  "skillType": "Technical",
  "category": "Programming",
  "parentSkill": "<ObjectId or null>",
  "synonyms": ["python3", "py"],
  "proficiencyScale": 10
}
```

---

## Skill Frameworks (`/api/skill-frameworks`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | auth | List all frameworks. Query: `?role=&department=` |
| GET | `/:id` | auth | Get framework by ID with populated skills |
| GET | `/:id/export-csv` | admin | Export framework as CSV download |
| POST | `/` | admin | Create skill framework for a role + department |
| PUT | `/:id` | admin | Update framework skills and weights |
| DELETE | `/:id` | admin | Delete framework |

---

## Project Pipelines (`/api/project-pipelines`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | auth | List upcoming projects |
| GET | `/:id` | auth | Get project details including `requiredSkills[]` |
| POST | `/` | admin | Create project pipeline entry |
| PUT | `/:id` | admin | Update project |
| DELETE | `/:id` | admin | Delete project |

---

## Skill Gap (`/api/skill-gap`)

These routes invoke Python ML engines via `pythonBridge.js`.

### POST `/api/skill-gap/normalize-resume-skills`

Maps raw resume skill strings to the canonical taxonomy and upserts into `Employee.skills[]`.

**Access:** `auth`

**Request body:**
```json
{
  "resumeSkills": ["Python", "GIS remote sensing", "scikit learn"],
  "employeeId": "<ObjectId>"
}
```

**Response:**
```json
{
  "success": true,
  "matched": [
    { "skillId": "<ObjectId>", "skillName": "Python", "proficiency": 5 }
  ],
  "unmatched": ["scikit learn"],
  "employeeUpdated": true
}
```

---

### POST `/api/skill-gap/compute`

Computes the skill gap for a specific employee against a role's required skill framework.

**Access:** `auth`

**Request body:**
```json
{
  "employeeId": "<ObjectId>",
  "roleId": "<ObjectId>"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "gaps": [
      { "skillName": "Python", "required": 8, "actual": 6, "gap": 2, "critical": false }
    ],
    "overallReadiness": 0.74,
    "criticalGaps": 1
  }
}
```

---

### POST `/api/skill-gap/predict-recommendation`

Runs the ML readiness routing model to classify the employee as ready, needing upskilling, or requiring a new hire.

**Access:** `auth`

**Request body:**
```json
{
  "employeeId": "<ObjectId>",
  "targetRoleId": "<ObjectId>"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "action": "upskill",
    "confidence": 0.82,
    "readinessScore": 0.61,
    "missingSkills": [
      { "skillName": "Deep Learning", "gap": 4 }
    ],
    "recommendations": [
      "Enroll in Deep Learning certification course",
      "Assign to ML project for hands-on experience"
    ]
  }
}
```

---

### GET `/api/skill-gap/matrix`

Returns the skill gap matrix for all assessed employees in a department.

**Access:** `auth`

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| `department` | ObjectId | Filter by department ID |

---

### PUT `/api/skill-gap/self-assessment/:employeeId`

Allows an employee to submit their own proficiency self-ratings.

**Access:** `auth`

**Request body:**
```json
{
  "skills": [
    { "skillId": "<ObjectId>", "proficiencyLevel": 7 }
  ]
}
```

---

## Fitness TF-IDF (`/api/fitnesstfidf`)

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/process` | admin | Upload resumes + run TF-IDF fitness scoring. Body: multipart form with PDF files + `advertisementId` |
| GET | `/` | admin | List all fitness records |
| GET | `/:id` | admin | Get fitness record by candidate |
| GET | `/advertisement/:advertisementId` | admin | Get all scores for an advertisement |

---

## Normalization (`/api/normalization`)

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/compute` | admin | Run merit normalization pipeline. Body: `{ advertisementId }` |
| GET | `/:advertisementId` | admin | Get normalization results for an advertisement |
| GET | `/:advertisementId/export` | admin | Download normalized merit list as CSV |

---

## Panels (`/api/panels`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | admin | List all interview panels |
| GET | `/:id` | auth | Get panel details with members |
| POST | `/` | admin | Create interview panel. Body: `{ name, members[], scheduledDate, advertisementId }` |
| PUT | `/:id` | admin | Update panel |
| DELETE | `/:id` | admin | Delete panel |

---

## Goals (`/api/goals`)

Standard CRUD for employee development goals. `auth` for reads, `admin` for writes.

---

## Authorities (`/api/authorities`, `/api/authority-assignments`)

| Route Group | Description |
|---|---|
| `/api/authorities` | CRUD for authority definitions |
| `/api/authority-assignments` | Assign/remove authorities from users or roles |

---

## Access Control (`/api/access`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/scopes` | admin | List all access scopes |
| POST | `/scopes` | admin | Create access scope |
| GET | `/audit-log` | admin | View access audit log |

---

## Degree Options (`/api/degree-options`)

Standard CRUD for educational degree reference data. `admin` write, `auth` read.

---

## Dashboard (`/api/dashboard`)

### GET `/api/dashboard/summary`

**Access:** `admin`

Returns aggregated platform-wide statistics. All six DB queries run in `Promise.all()`.

**Response:**
```json
{
  "success": true,
  "data": {
    "users": {
      "total": 142
    },
    "employees": {
      "total": 89,
      "assessed": 61,
      "assessmentRate": 69
    },
    "fitness": {
      "resumesProcessed": 234,
      "avgFitnessScore": 0.67,
      "meritsGenerated": 45
    },
    "skillGap": {
      "employeesAssessed": 61,
      "avgReadiness": 6.4
    },
    "recruitment": {
      "activeAdvertisements": 3
    }
  }
}
```

---

## Common Error Responses

All error responses follow this shape:

```json
{ "message": "Human-readable error description" }
```

or, for routes that use the `success` envelope:

```json
{ "success": false, "message": "Human-readable error description" }
```

| HTTP Status | Meaning |
|---|---|
| `400` | Bad request — missing or invalid input |
| `401` | Unauthorized — missing or invalid JWT |
| `403` | Forbidden — insufficient role/permissions |
| `404` | Resource not found |
| `409` | Conflict — duplicate unique field (e.g., email already registered) |
| `500` | Internal server error — check server logs |
