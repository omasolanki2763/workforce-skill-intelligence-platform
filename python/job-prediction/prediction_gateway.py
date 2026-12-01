"""
prediction_gateway.py — JSON-in / JSON-out adapter for the readiness routing model.

Usage (called by pythonBridge.js):
    Input  (stdin): JSON object
    Output (stdout): JSON object with { "success": true, "data": { ... } }

Input schema:
    {
      "employeeSkills": [{"skillName": str, "proficiencyLevel": int}],
      "requiredSkills":  [{"skillName": str, "requiredProficiency": int, "weight": float}],
      "modelPath": str (optional — defaults to readiness_routing_model_v2.joblib)
    }

Output schema:
    {
      "action": "ready" | "upskill" | "hire",
      "confidence": float,
      "readinessScore": float,
      "missingSkills": [{"skillName": str, "gap": int}],
      "recommendations": [str]
    }
"""
import sys
import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# ─── Feature Engineering ───────────────────────────────────────────────────
def build_feature_vector(employee_skills: list[dict], required_skills: list[dict]) -> list[float]:
    """
    Builds a fixed-length feature vector from employee + required skills.
    Mirrors the feature extraction used during model training in ml_project_pipeline.py.

    Features (in order):
      1. overall_readiness       — weighted proficiency match ratio
      2. matched_ratio           — fraction of required skills employee has
      3. avg_gap                 — mean gap across all required skills
      4. critical_gap_count      — number of critical skills with gap > 2
      5. avg_employee_proficiency
      6. avg_required_proficiency
    """
    emp_map = {s["skillName"].lower(): s.get("proficiencyLevel", 0) for s in employee_skills}

    total_weight = 0.0
    weighted_score = 0.0
    gaps = []
    matched = 0

    for req in required_skills:
        name = (req.get("skillName") or req.get("skill", "")).lower()
        req_level = float(req.get("requiredProficiency", 5))
        weight = float(req.get("weight", 1.0))
        emp_level = float(emp_map.get(name, 0))

        total_weight += weight
        gap = max(0.0, req_level - emp_level)
        gaps.append((gap, req_level, weight))

        if emp_level >= req_level:
            weighted_score += weight
            matched += 1
        elif emp_level > 0:
            weighted_score += (emp_level / req_level) * weight * 0.5

    n_req = len(required_skills) or 1
    overall_readiness = (weighted_score / total_weight) if total_weight > 0 else 0.0
    matched_ratio = matched / n_req
    avg_gap = sum(g[0] for g in gaps) / n_req
    critical_gap_count = sum(1 for g in gaps if g[0] > 2)
    avg_emp_prof = sum(emp_map.values()) / len(emp_map) if emp_map else 0.0
    avg_req_prof = sum(r.get("requiredProficiency", 5) for r in required_skills) / n_req

    return [overall_readiness, matched_ratio, avg_gap, critical_gap_count, avg_emp_prof, avg_req_prof]


# ─── Rule-based fallback ───────────────────────────────────────────────────
def rule_based_predict(feature_vector: list[float]) -> dict:
    overall_readiness = feature_vector[0]
    matched_ratio = feature_vector[1]

    if overall_readiness >= 0.75 and matched_ratio >= 0.8:
        action = "ready"
        confidence = min(0.95, overall_readiness)
    elif overall_readiness >= 0.45:
        action = "upskill"
        confidence = 0.70
    else:
        action = "hire"
        confidence = 0.65

    return {"action": action, "confidence": round(confidence, 4)}


def main():
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps({"success": False, "error": "Empty input"}))
        sys.exit(1)

    try:
        payload = json.loads(raw)
    except json.JSONDecodeError as e:
        print(json.dumps({"success": False, "error": f"Invalid JSON: {e}"}))
        sys.exit(1)

    employee_skills = payload.get("employeeSkills", [])
    required_skills = payload.get("requiredSkills", [])
    model_path = payload.get("modelPath") or os.path.join(BASE_DIR, "readiness_routing_model_v2.joblib")

    if not required_skills:
        print(json.dumps({"success": False, "error": "requiredSkills is empty"}))
        sys.exit(1)

    try:
        feature_vector = build_feature_vector(employee_skills, required_skills)
        overall_readiness = feature_vector[0]

        # Try to load the trained model
        prediction = None
        try:
            import joblib
            import numpy as np
            if os.path.exists(model_path):
                clf = joblib.load(model_path)
                X = np.array([feature_vector])
                raw_pred = clf.predict(X)[0]
                proba = clf.predict_proba(X)[0]
                confidence = float(max(proba))

                # Map model output to action label
                label_map = {0: "hire", 1: "upskill", 2: "ready"}
                if isinstance(raw_pred, str):
                    action = raw_pred.lower()
                else:
                    action = label_map.get(int(raw_pred), "upskill")

                prediction = {"action": action, "confidence": round(confidence, 4)}
        except Exception:
            pass  # Fall back to rule-based

        if prediction is None:
            prediction = rule_based_predict(feature_vector)

        # Build gap report
        emp_map = {s["skillName"].lower(): s.get("proficiencyLevel", 0) for s in employee_skills}
        missing_skills = []
        recommendations = []
        for req in required_skills:
            name = req.get("skillName") or req.get("skill", "")
            req_level = req.get("requiredProficiency", 5)
            emp_level = emp_map.get(name.lower(), 0)
            if emp_level < req_level:
                gap = req_level - emp_level
                missing_skills.append({"skillName": name, "proficiencyLevel": emp_level, "required": req_level, "gap": gap})
                if gap <= 2:
                    recommendations.append(f"Take an intermediate course in {name} (current: {emp_level}, target: {req_level})")
                else:
                    recommendations.append(f"Dedicated training programme required for {name} (gap: {gap} levels)")

        result = {
            **prediction,
            "readinessScore": round(overall_readiness, 4),
            "missingSkills": missing_skills,
            "recommendations": recommendations[:5],  # Top 5
        }

        print(json.dumps({"success": True, "data": result}))

    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
