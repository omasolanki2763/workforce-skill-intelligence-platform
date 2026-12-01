"""
skill_gateway.py — JSON-in / JSON-out adapter for the BISAG-N skill-gap engines.

Usage (called by pythonBridge.js):
    Input  (stdin): JSON object with { "action": "...", ... }
    Output (stdout): JSON object with { "success": true, "data": { ... } }

Supported actions:
    "normalize"  — map raw skill strings to known taxonomy skill names
    "compute"    — compute skill gap for an employee vs a role's required skills
"""
import sys
import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def normalize_skills(raw_skills: list[str], taxonomy_path: str) -> list[dict]:
    """
    Map raw skill strings to closest known skill in taxonomy using simple
    case-insensitive matching + synonym lookup via taxonomy.json.
    Falls back to returning the original string when no match is found.
    """
    # Load taxonomy
    tax_path = taxonomy_path or os.path.join(BASE_DIR, "taxonomy.json")
    known_skills = {}
    if os.path.exists(tax_path):
        with open(tax_path) as f:
            tax = json.load(f)
        # Flatten taxonomy into {lower_name: canonical_name} lookup
        for entry in (tax if isinstance(tax, list) else tax.get("skills", [])):
            name = entry.get("name") or entry.get("skill_name", "")
            if name:
                known_skills[name.lower()] = name
            for syn in entry.get("synonyms", []):
                known_skills[syn.lower()] = name

    results = []
    for raw in raw_skills:
        lower = raw.strip().lower()
        canonical = known_skills.get(lower, raw.strip())
        results.append({"rawName": raw.strip(), "normalizedName": canonical, "matched": canonical != raw.strip()})

    return results


def compute_gap(employee_skills: list[dict], required_skills: list[dict]) -> dict:
    """
    Compare employee proficiency levels against required proficiency levels.

    employee_skills: [{"skillName": str, "proficiencyLevel": int}]
    required_skills: [{"skillName": str, "requiredProficiency": int, "weight": float}]

    Returns readiness score, matched skills, and gap list.
    """
    emp_map = {s["skillName"].lower(): s["proficiencyLevel"] for s in employee_skills if "skillName" in s}

    matched = []
    missing = []
    weighted_score = 0.0
    total_weight = 0.0

    for req in required_skills:
        name = req.get("skillName") or req.get("skill", "")
        required_level = req.get("requiredProficiency", 5)
        weight = float(req.get("weight", 1.0))
        total_weight += weight

        emp_level = emp_map.get(name.lower(), 0)

        if emp_level >= required_level:
            weighted_score += weight
            matched.append({"skillName": name, "proficiencyLevel": emp_level, "required": required_level})
        else:
            gap = required_level - emp_level
            missing.append({"skillName": name, "proficiencyLevel": emp_level, "required": required_level, "gap": gap})
            # Partial credit for partial proficiency
            if emp_level > 0:
                partial = (emp_level / required_level) * weight * 0.5
                weighted_score += partial

    overall_readiness = (weighted_score / total_weight) if total_weight > 0 else 0.0

    return {
        "overallReadiness": round(overall_readiness, 4),
        "matchedSkills": matched,
        "missingSkills": missing,
        "totalRequired": len(required_skills),
        "totalMatched": len(matched),
    }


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

    action = payload.get("action", "compute")
    taxonomy_path = payload.get("taxonomyPath", os.path.join(BASE_DIR, "taxonomy.json"))

    try:
        if action == "normalize":
            raw_skills = payload.get("skills", [])
            normalized = normalize_skills(raw_skills, taxonomy_path)
            print(json.dumps({"success": True, "data": {"normalizedSkills": normalized}}))

        elif action == "compute":
            employee_skills = payload.get("employeeSkills", [])
            required_skills = payload.get("requiredSkills", [])
            result = compute_gap(employee_skills, required_skills)
            print(json.dumps({"success": True, "data": result}))

        else:
            print(json.dumps({"success": False, "error": f"Unknown action: {action}"}))
            sys.exit(1)

    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
