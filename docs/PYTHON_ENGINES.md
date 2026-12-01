# BISAG-N Platform — Python Engine Reference

All Python engines follow the same JSON-over-stdin/stdout bridge contract used by `server/services/pythonBridge.js`. Each engine receives a single-line JSON object on `stdin`, writes a JSON result to `stdout`, and writes debug/warning messages to `stderr` only.

**Invocation contract:**
```
stdin  → { ...input fields... }
stdout → { "success": true, "data": { ... } }
         or { "success": false, "error": "message" }
exit 0 → success
exit 1 → unrecoverable error
```

**Global dependencies:**
```bash
pip install pandas numpy scikit-learn networkx joblib sentence-transformers
```

---

## 1. `python/fitness-tfidf/main.py`

**Purpose:** TF-IDF resume-to-job-description fitness scoring. Parses uploaded PDF resumes, extracts skills and keywords, then computes cosine-similarity fitness scores between each resume and each job description.

**Invoked by:** `server/controllers/fitnesstfidfController.js` via `pythonBridge.run()`

**Internal modules:**
- `core/pdf_parser.py` — batch PDF text extraction
- `core/resume_analyzer.py` — keyword/skill extraction from raw text
- `core/fitness_scorer.py` — TF-IDF vectorization + cosine similarity scoring
- `config.py` — `ENGINE_VERSION` constant

**Input (stdin JSON):**
```json
{
  "resume_paths": ["/abs/path/resume1.pdf", "/abs/path/resume2.pdf"],
  "jobs": {
    "job_001": { "title": "GIS Engineer", "description": "...full JD text..." },
    "job_002": { "title": "ML Engineer",  "description": "...full JD text..." }
  }
}
```

**Output (stdout JSON):**
```json
{
  "success": true,
  "results": [
    {
      "resumeFile": "resume1.pdf",
      "extractedSkills": ["Python", "QGIS"],
      "fitnessByJob": {
        "job_001": { "score": 0.74, "matchedKeywords": ["Python", "spatial analysis"] },
        "job_002": { "score": 0.51, "matchedKeywords": ["Python"] }
      }
    }
  ],
  "engineMetrics": {
    "totalResumes": 2,
    "totalJobs": 2,
    "totalPairs": 4,
    "avgFitness": 0.6225,
    "maxFitness": 0.74,
    "minFitness": 0.51
  },
  "engineVersion": "1.0.0"
}
```

**Dependencies:**
```
pdfplumber or pdfminer.six   (PDF text extraction)
scikit-learn                 (TfidfVectorizer, cosine_similarity)
pandas, numpy
```

**Manual test:**
```bash
echo '{"resume_paths":["test_resume.pdf"],"jobs":{"j1":{"title":"GIS Eng","description":"Python GIS spatial"}}}' | py python/fitness-tfidf/main.py
```

**Key limitations:**
- Resume paths must be absolute paths accessible by the Python process. Multer saves uploads to `server/uploads/` — the controller must pass absolute paths.
- PDF parsing quality degrades on scanned/image-based PDFs (no OCR support).
- TF-IDF does not understand semantic similarity — "remote sensing" and "satellite imaging" are treated as distinct terms.

---

## 2. `python/normalization/main.py`

**Purpose:** Merit normalization across multiple academic/qualification criteria. Takes raw candidate marks across up to four educational levels (10th, 12th, Grad, PG), applies stability-weighted zone geometry, and outputs a normalized merit score per candidate.

**Invoked by:** `server/routes/normalization.js` via `pythonBridge.run()`

**Internal modules:**
- `models/candidate.py` — `Candidate(name, marks)` data object
- `engine/column_analyzer.py` — computes `stability_score`, min/max per column
- `engine/weight_engine.py` — derives `(weight_core, weight_peripheral)` from stability
- `engine/zone_geometry.py` — geometric midpoint calculation for zone boundaries
- `engine/imputer.py` — imputes missing marks and computes final normalized score

**Input (stdin JSON):** Array of candidate objects:
```json
[
  {
    "name": "Candidate A",
    "marks": {
      "10th": 85.0,
      "12th": 78.5,
      "Grad": 72.0,
      "PG": null
    }
  },
  {
    "name": "Candidate B",
    "marks": { "10th": 90.0, "12th": 88.0, "Grad": 81.0, "PG": 75.0 }
  }
]
```

**Output (stdout JSON):**
```json
{
  "success": true,
  "results": [
    { "name": "Candidate A", "normalizedScore": 78.4, "imputedFields": ["PG"] },
    { "name": "Candidate B", "normalizedScore": 83.7, "imputedFields": [] }
  ],
  "metadata": {
    "10th":  { "stability_score": 0.91, "weight_core": 0.7, "weight_peripheral": 0.3 },
    "12th":  { "stability_score": 0.85, "weight_core": 0.65, "weight_peripheral": 0.35 },
    "Grad":  { "stability_score": 0.78, "weight_core": 0.6, "weight_peripheral": 0.4 },
    "PG":    { "stability_score": 0.55, "weight_core": 0.5, "weight_peripheral": 0.5 }
  }
}
```

**Dependencies:**
```
pandas, numpy
```

**Manual test:**
```bash
echo '[{"name":"Test User","marks":{"10th":85,"12th":78,"Grad":72,"PG":null}}]' | py python/normalization/main.py
```

**Key limitations:**
- Expects exactly four keys (`10th`, `12th`, `Grad`, `PG`) in `marks`. Unknown keys are ignored; missing keys are imputed using column statistics.
- Normalization formula is sensitive to batch composition — the same candidate may receive different scores if the batch composition changes (relative scoring).
- Requires at least two candidates in the batch for `ColumnAnalyzer` statistics to be meaningful.

---

## 3. `python/skill-gap/skill_gateway.py`

**Purpose:** JSON gateway wrapping the taxonomy normalization and skill gap computation engines. Supports two actions dispatched by the `action` field in the input JSON.

**Invoked by:** `server/routes/skillGap.js` via `pythonBridge.run()`

**Actions:**

### `normalize` — Map raw skill strings to taxonomy

Maps free-text skill names extracted from resumes to canonical skill names in `taxonomy.json` using case-insensitive exact match with synonym fallback.

**Input:**
```json
{
  "action": "normalize",
  "skills": ["python3", "sci-kit learn", "QGIS", "deep learning"],
  "taxonomyPath": "./taxonomy.json"
}
```

**Output:**
```json
{
  "success": true,
  "data": {
    "normalizedSkills": [
      { "raw": "python3", "normalizedName": "Python", "matched": true, "proficiency": 5 },
      { "raw": "sci-kit learn", "normalizedName": "scikit-learn", "matched": true, "proficiency": 5 },
      { "raw": "QGIS", "normalizedName": "QGIS", "matched": true, "proficiency": 5 },
      { "raw": "deep learning", "normalizedName": "deep learning", "matched": false, "proficiency": 5 }
    ]
  }
}
```

### `compute` — Compute skill gap

Computes per-skill gaps between employee proficiency and role requirements.

**Input:**
```json
{
  "action": "compute",
  "employeeSkills": [
    { "skillName": "Python", "proficiencyLevel": 7 },
    { "skillName": "QGIS", "proficiencyLevel": 5 }
  ],
  "requiredSkills": [
    { "skillName": "Python", "requiredProficiency": 8, "importance": "Critical", "weight": 1.0 },
    { "skillName": "Remote Sensing", "requiredProficiency": 7, "importance": "Secondary", "weight": 0.7 }
  ]
}
```

**Output:**
```json
{
  "success": true,
  "data": {
    "gaps": [
      { "skillName": "Python", "required": 8, "actual": 7, "gap": 1, "critical": true },
      { "skillName": "Remote Sensing", "required": 7, "actual": 0, "gap": 7, "critical": false }
    ],
    "overallReadiness": 0.48,
    "criticalGapCount": 1
  }
}
```

**Dependencies:**
```
pandas, networkx    (for taxonomy graph operations)
```

**Manual test:**
```bash
cd python/skill-gap
echo '{"action":"normalize","skills":["Python","GIS"]}' | py skill_gateway.py
echo '{"action":"compute","employeeSkills":[{"skillName":"Python","proficiencyLevel":6}],"requiredSkills":[{"skillName":"Python","requiredProficiency":8,"weight":1.0}]}' | py skill_gateway.py
```

**Key limitations:**
- `taxonomy.json` is a static export — changes to the `Skill` collection in MongoDB do not automatically update this file. Re-export taxonomy after seeding new skills.
- Synonym matching is case-insensitive string comparison only — no fuzzy/phonetic matching. "scikit-learn" and "sci-kit learn" match only if both appear in `synonyms[]`.
- `taxonomyPath` defaults to `./taxonomy.json` relative to the script directory — ensure the CWD or an explicit path is correct when invoking remotely.

---

## 4. `python/job-prediction/prediction_gateway.py`

**Purpose:** JSON gateway for ML-based employee readiness prediction. Loads `readiness_routing_model_v2.joblib` and classifies an employee as `ready`, `upskill`, or `hire` relative to a target role. Falls back to a deterministic rule-based classifier if the model file is unavailable.

**Invoked by:** `server/routes/skillGap.js` (predict-recommendation endpoint) via `pythonBridge.run()`

**Input:**
```json
{
  "employeeSkills": [
    { "skillName": "Python", "proficiencyLevel": 7 },
    { "skillName": "Machine Learning", "proficiencyLevel": 5 }
  ],
  "requiredSkills": [
    { "skillName": "Python", "requiredProficiency": 8, "weight": 1.0 },
    { "skillName": "Deep Learning", "requiredProficiency": 7, "weight": 0.9 },
    { "skillName": "Machine Learning", "requiredProficiency": 8, "weight": 1.0 }
  ],
  "modelPath": "/optional/custom/path/model.joblib"
}
```

**Feature vector (7 features — must match training format exactly):**

| Index | Feature | Description |
|---|---|---|
| 0 | `overall_readiness` | Weighted proficiency match ratio (0.0–1.0) |
| 1 | `matched_ratio` | Fraction of required skills the employee possesses |
| 2 | `avg_gap` | Mean proficiency gap across all required skills |
| 3 | `critical_gap_count` | Count of skills where gap > 2 |
| 4 | `avg_employee_proficiency` | Mean proficiency across all employee skills |
| 5 | `avg_required_proficiency` | Mean required proficiency level |

**Output:**
```json
{
  "success": true,
  "data": {
    "action": "upskill",
    "confidence": 0.82,
    "readinessScore": 0.61,
    "missingSkills": [
      { "skillName": "Deep Learning", "gap": 7 }
    ],
    "recommendations": [
      "Enroll in Deep Learning certification course",
      "Assign to ML project for hands-on experience"
    ]
  }
}
```

**Rule-based fallback thresholds:**

| Condition | Action |
|---|---|
| `overall_readiness >= 0.75` AND `matched_ratio >= 0.8` | `ready` |
| `overall_readiness >= 0.45` | `upskill` |
| `overall_readiness < 0.45` | `hire` |

**Dependencies:**
```
scikit-learn
joblib
pandas, numpy
sentence-transformers    (required only if model was trained with embeddings; v2 model uses numeric features only)
```

**Manual test:**
```bash
cd python/job-prediction
echo '{"employeeSkills":[{"skillName":"Python","proficiencyLevel":7}],"requiredSkills":[{"skillName":"Python","requiredProficiency":8,"weight":1.0},{"skillName":"Deep Learning","requiredProficiency":7,"weight":0.9}]}' | py prediction_gateway.py
```

**Key limitations:**
- `readiness_routing_model_v2.joblib` was trained on BISAG-N employee/role data. Predictions are only meaningful for roles and skills in that distribution.
- The feature vector (6 numeric features) must exactly match the format used during training in `ml_project_pipeline.py`. Changing feature order or count without retraining the model will produce incorrect predictions.
- The model file (~several MB) is loaded fresh on every invocation — no caching. First call after system startup is ~1–2 seconds slower than subsequent calls.
- `modelPath` falls back to `readiness_routing_model_v2.joblib` in the same directory as the script. Always set `PYTHON_PREDICTION_DIR` correctly in `.env`.

---

## 5. `python/skill-gap/phase2_taxonomy_engine.py`

**Purpose:** Builds a directed acyclic graph (DAG) representing the skill taxonomy hierarchy from a CSV file. Used internally by `skill_gateway.py` and `phase3_phase4_matching_engine.py`.

**Not invoked directly by the Node.js bridge** — imported as a Python module.

**CSV input format (`skills_dataset.csv`):**

| Column | Description |
|---|---|
| `skill_name` | Canonical skill name (node label) |
| `skill_type` | Category (e.g., Technical, Soft, Domain) |
| `parent_skill` | Parent skill name; empty string for root nodes |

**Class interface:**
```python
engine = SkillTaxonomyEngine(skills_csv_path="skills_dataset.csv")
# engine.graph — networkx DiGraph
# Nodes: skill names with attribute 'type'
# Edges: (parent, child) directed relationships
```

**Dependencies:**
```
pandas
networkx
matplotlib    (for optional visualization only)
```

**Manual test:**
```bash
cd python/skill-gap
py -c "from phase2_taxonomy_engine import SkillTaxonomyEngine; e = SkillTaxonomyEngine(); print(e.graph.number_of_nodes(), 'nodes')"
```

**Key limitations:**
- `print()` statements in `_build_graph()` write to `stdout` — this will corrupt the JSON bridge output if called via `pythonBridge.run()` directly. Always use it as an imported module, never as a standalone bridge script.
- Requires the CSV path to be passed correctly; there is no `PYTHON_SKILL_GAP_DIR` awareness in this class — callers must resolve the absolute path before instantiating.

---

## 6. `python/skill-gap/phase3_phase4_matching_engine.py`

**Purpose:** Multi-factor employee-to-role readiness scoring with sigmoid normalization. Reads employee and job data from CSV files, uses the taxonomy graph from `phase2_taxonomy_engine.py` to account for skill hierarchy, and produces readiness scores for batch analysis.

**Not invoked directly by the Node.js bridge** — used for offline/batch analysis and was the precursor to `skill_gateway.py`'s `compute` action.

**Constructor:**
```python
engine = RoleMatchEngine(
    jobs_csv="path/to/jobs.csv",
    employees_csv="path/to/employees_dataset.csv",
    skills_csv="path/to/skills_dataset.csv"
)
```

**Skill format in CSVs:** Semicolon-delimited string:
```
Python:7:Critical;Remote Sensing:6:Secondary;QGIS:5:Secondary
```

**Importance levels:** `Critical`, `Secondary`

**Dependencies:**
```
pandas
numpy
networkx
phase2_taxonomy_engine    (local import)
```

**Manual test:**
```bash
cd python/skill-gap
py -c "
from phase3_phase4_matching_engine import RoleMatchEngine
e = RoleMatchEngine('jobs.csv', 'employees_dataset.csv', 'skills_dataset.csv')
print('Engine initialized')
"
```

**Key limitations:**
- Operates on CSV files only — not wired to the live MongoDB database. The `skill_gateway.py` `compute` action is the production-grade replacement that accepts MongoDB-sourced JSON directly.
- `RoleMatchEngine.__init__()` calls `print()` which pollutes stdout — do not wrap this class in `pythonBridge.run()` without suppressing stdout during initialization.
- Skill name matching is case-sensitive in the CSV parsing path. Inconsistent capitalisation across CSV files will cause missed matches.

---

## Bridge Invocation Quick Reference

| Script | Called from | Action field | Timeout |
|---|---|---|---|
| `fitness-tfidf/main.py` | `fitnesstfidfController.js` | N/A (single action) | 60s |
| `normalization/main.py` | `routes/normalization.js` | N/A (single action) | 60s |
| `skill-gap/skill_gateway.py` | `routes/skillGap.js` | `normalize` or `compute` | 60s |
| `job-prediction/prediction_gateway.py` | `routes/skillGap.js` | N/A (single action) | 60s |
| `skill-gap/phase2_taxonomy_engine.py` | Python import only | — | — |
| `skill-gap/phase3_phase4_matching_engine.py` | Python import only | — | — |

All timeouts are controlled by the `PYTHON_TIMEOUT_MS` environment variable (default: `60000` ms). Increase this value if `sentence-transformers` model downloads cause cold-start timeouts on first run.
