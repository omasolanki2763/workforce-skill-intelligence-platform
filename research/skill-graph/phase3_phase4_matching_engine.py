import pandas as pd
import numpy as np
import math

# Import Phase 2 Module
from phase2_taxonomy_engine import SkillTaxonomyEngine

class RoleMatchEngine:
    def __init__(self, jobs_csv, employees_csv, skills_csv):
        print("Initializing Matching Engine...")
        self.jobs_df = pd.read_csv(jobs_csv)
        self.emp_df = pd.read_csv(employees_csv)
        self.taxonomy = SkillTaxonomyEngine(skills_csv)
        
        # We index the jobs for fast O(1) retrieval when doing secondary role lookups
        self.jobs_dict = self.jobs_df.set_index('job_id').to_dict('index')

    def parse_skillset(self, skillset_str, is_job=False):
        """
        Parses the ;-delimited string into a structured dictionary.
        Jobs: Returns {skill_name: {"prof": int, "importance": str}}
        Emps: Returns {skill_name: int}
        """
        parsed = {}
        if pd.isna(skillset_str): return parsed
        
        parts = str(skillset_str).split(";")
        for part in parts:
            part = part.strip()
            if not part: continue
            
            elements = part.split(":")
            skill_name = elements[0]
            prof = int(elements[1])
            
            if is_job:
                importance = elements[2] if len(elements) > 2 else "Secondary"
                parsed[skill_name] = {"prof": prof, "importance": importance}
            else:
                parsed[skill_name] = prof
                
        return parsed

    def sigmoid_normalize(self, x, k=0.1, x0=0):
        """
        Standardizes unbounded scores (which can be heavily negative) into a 0-100 percentage.
        k: steepness of the curve.
        x0: the midpoint of the curve.
        Returns a float between 0.0 and 100.0.
        """
        return 100 / (1 + math.exp(-k * (x - x0)))

    def calculate_readiness(self, emp_id, job_id, debug=False):
        """
        Executes the multi-factor scoring logic defined in the architecture plan.
        Returns a Readiness %, a raw score, and a Gap Analysis report.
        """
        if emp_id not in self.emp_df['employee_id'].values:
            raise ValueError("Employee not found.")
            
        emp_row = self.emp_df[self.emp_df['employee_id'] == emp_id].iloc[0]
        emp_skills = self.parse_skillset(emp_row['skillset'], is_job=False)
        
        job_info = self.jobs_dict.get(job_id)
        if not job_info:
            raise ValueError("Job not found.")
            
        job_reqs = self.parse_skillset(job_info['skillset'], is_job=True)

        score = 0.0
        gap_analysis = []
        max_theoretical_score = 0.0 # To establish the baseline midpoint for the sigmoid
        
        if debug:
            print(f"\nEvaluating Employee {emp_id} vs Job {job_id}")
            print(f"Employee Skills: {emp_skills}")
            print(f"Job Reqs: {job_reqs}")
            print("-" * 30)

        # 1. Iterate over Job Requirements
        for req_skill, req_details in job_reqs.items():
            req_prof = req_details['prof']
            is_core = req_details['importance'] == 'Core'
            
            # Theoretical max is hitting exactly matching this requirement (+1 base + optimal prof)
            # This helps position our x0 midpoint dynamically.
            max_theoretical_score += 1.0 + ((10 - req_prof) * 0.1)
            
            # --- Scenario A: Employee has Exact Skill ---
            if req_skill in emp_skills:
                score += 1.0 # Base Match
                emp_prof = emp_skills[req_skill]
                
                # Proficiency Variance (+0.1 per level over, -0.2 per level under)
                prof_diff = emp_prof - req_prof
                if prof_diff >= 0:
                    score += prof_diff * 0.1
                else:
                    score += prof_diff * 0.2 # Penalty
                    gap_analysis.append(f"Upskill {req_skill}: Level {emp_prof} -> {req_prof}")
                    
                if debug: print(f"[HIT] {req_skill} | Prof: {emp_prof}/{req_prof} | Score Impact: +1 {prof_diff * (0.1 if prof_diff>=0 else 0.2):.2f}")
                
            # --- Scenario B: Employee is Missing the Exact Skill ---
            else:
                # Priority Penalty Base
                penalty = -1.0 if is_core else -0.3
                
                # Check for hierarchal or transferable knowledge to mitigate the penalty
                emp_has_superset = False
                emp_has_subset = False
                emp_has_transferable = False
                
                superset_skills = self.taxonomy.get_supersets(req_skill)
                subset_skills = self.taxonomy.get_subsets(req_skill)
                transferable_skills = self.taxonomy.get_siblings(req_skill)
                
                for s in subset_skills:
                    if s in emp_skills: emp_has_subset = True; break
                for s in superset_skills:
                    if s in emp_skills: emp_has_superset = True; break
                for s in transferable_skills:
                    if s in emp_skills: emp_has_transferable = True; break

                mitigation = 0
                if emp_has_subset:
                    mitigation = 0.7  # Mitigates heavily, light penalty
                    gap_analysis.append(f"Expand Subset Knowledge to full {req_skill} (Level {req_prof})")
                    if debug: print(f"[PARTIAL - SUBSET] Known subset of {req_skill}")
                elif emp_has_transferable:
                    mitigation = 0.5  # Transferable sibling, moderate penalty
                    gap_analysis.append(f"Transfer Knowledge from sibling tool to {req_skill} (Level {req_prof})")
                    if debug: print(f"[PARTIAL - sibling] Known sibling of {req_skill}")
                elif emp_has_superset:
                    mitigation = 0.2  # Broad knowledge but lacks specifics
                    gap_analysis.append(f"Specialize broad knowledge into {req_skill} (Level {req_prof})")
                    if debug: print(f"[PARTIAL - SUPERSET] Known superset of {req_skill}")
                else:
                    # Pure Missing
                    gap_analysis.append(f"Learn net-new skill: {req_skill} (Level {req_prof})")
                    if debug: print(f"[MISS] Missing {req_skill} (Core: {is_core})")
                    
                score += penalty * (1.0 - mitigation)

        # 2. Hidden Talent Bonus (+0.05 max 5 skills)
        hidden_talents = set(emp_skills.keys()) - set(job_reqs.keys())
        bonus_points = min(5, len(hidden_talents)) * 0.05
        score += bonus_points
        if debug and bonus_points > 0: print(f"[BONUS] Hidden Talents: {hidden_talents} (+{bonus_points:.2f})")

        # 3. Score Normalization (Dynamic S-Curve)
        # We shift the midpoint (x0) based on max_theoretical_score to properly distribute scores
        x0 = max_theoretical_score * 0.3 # 30% of max theoretical is the center of the curve
        normalized_readiness = self.sigmoid_normalize(score, k=0.3, x0=x0)

        # Categorization
        if normalized_readiness >= 90: category = "Fully Ready"
        elif normalized_readiness >= 70: category = "Minor Upskilling Required"
        elif normalized_readiness >= 50: category = "Moderate Skill Gap"
        else: category = "Not Suitable"

        return {
            "emp_id": emp_id,
            "job_id": job_id,
            "raw_score": round(score, 2),
            "readiness_pct": round(normalized_readiness, 2),
            "category": category,
            "gap_analysis": gap_analysis,
            "max_theoretical": round(max_theoretical_score, 2)
        }

    def recommend_alternative_roles(self, emp_id, top_n=3):
        """
        Tests the employee against ALL jobs and returns the top matches.
        """
        print(f"\nSearching for better role alignments for {emp_id} across ALL roles...")
        all_jobs = self.jobs_df['job_id'].tolist()
        
        matches = []
        for jid in all_jobs:
            res = self.calculate_readiness(emp_id, jid, debug=False)
            matches.append(res)
            
        # Sort by readiness descending
        matches.sort(key=lambda x: x['readiness_pct'], reverse=True)
        
        # If the absolute best match in the entire company is below 30%
        if matches[0]['readiness_pct'] < 30:
            return [{"job_id": "New Job Role (Extremely Unique Skillset)", "readiness_pct": matches[0]['readiness_pct']}]
            
        return matches[:top_n]


if __name__ == "__main__":
    engine = RoleMatchEngine("jobs_dataset.csv", "employees_dataset.csv", "skills_dataset.csv")
    
    # Pick a random employee and job
    test_emp = engine.emp_df['employee_id'].iloc[0]
    test_job = engine.jobs_df['job_id'].iloc[0]
    
    result = engine.calculate_readiness(test_emp, test_job, debug=False)
    
    import itertools
    
    print("\n" + "="*80)
    print(f"📈 READINESS REPORT: {test_emp} -> {test_job} 📈".center(80))
    print("="*80)
    print(f"Normalized Readiness : {result['readiness_pct']}%  ({result['category']})")
    print(f"Raw Math Score     : {result['raw_score']}")
    
    print("\n" + "-"*80)
    print(f"{'EMPLOYEE SKILLS (Raw Score)':<38} | {'JOB REQUIREMENTS (Raw Score)':<38}")
    print("-" * 80)
    
    emp_skills = engine.parse_skillset(engine.emp_df[engine.emp_df['employee_id'] == test_emp].iloc[0]['skillset'])
    job_reqs = engine.parse_skillset(engine.jobs_df[engine.jobs_df['job_id'] == test_job].iloc[0]['skillset'], is_job=True)
    
    emp_list = [f"{k} (Lvl {v})" for k,v in emp_skills.items()]
    job_list = [f"{k} (Lvl {v['prof']}, {v['importance']})" for k,v in job_reqs.items()]
    
    for e, j in itertools.zip_longest(emp_list, job_list, fillvalue=""):
        print(f"{e:<38} | {j:<38}")

    print("-" * 80)
    print("GAP ANALYSIS / UPSKILLING PLAN:")
    for gap in result['gap_analysis']:
        print(f" 🔹 {gap}")
        
    if result['readiness_pct'] < 70:
        alts = engine.recommend_alternative_roles(test_emp, top_n=3)
        print("-" * 80)
        print("🔄 Alternative Recommended Roles:")
        for idx, alt in enumerate(alts, 1):
            if "New" in alt['job_id']:
                print(f" ⚠️ No existing role is suitable (Max match: {alt['readiness_pct']}%) -> Action: Suggest {alt['job_id']}")
            else:
                print(f" {idx}. {alt['job_id']} | Readiness: {alt['readiness_pct']}%")
    print("="*80)
