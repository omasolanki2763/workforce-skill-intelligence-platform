import pandas as pd
import numpy as np
import networkx as nx
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import json
import os
import time

# File Paths
BASE_DIR = r"c:\Users\omsol\OneDrive\Documents\dataset_bisag_obj_2"
EMPLOYEES_FILE = os.path.join(BASE_DIR, "employees_dataset.csv")
JOBS_FILE = os.path.join(BASE_DIR, "jobs_dataset.csv")
EDGES_FILE = os.path.join(BASE_DIR, "skill_edges.csv")
OUTPUT_FILE = os.path.join(BASE_DIR, "skill_gap_matrix.csv")

def parse_skillset(skill_str):
    """
    Parses a string of skills into a dictionary.
    Example Input: 'Azure:9; Express.Js:6; Fastapi:9'
    Output: {'Azure': 9, 'Express.Js': 6, 'Fastapi': 9}
    """
    skills = {}
    if pd.isna(skill_str) or not str(skill_str).strip():
        return skills
        
    for item in str(skill_str).strip('"').split(';'):
        if ':' in item:
            parts = item.split(':')
            if len(parts) == 2:
                skill = parts[0].strip()
                try:
                    prof = int(parts[1].strip())
                    skills[skill] = prof
                except ValueError:
                    continue
    return skills

def format_job_required_skillset(job_skills):
    """
    Formats the job skillset for the final CSV as: "Skill:Proficiency (Core/Secondary)"
    Core: proficiency >= 7
    Secondary: proficiency < 7
    """
    formatted_skills = []
    for skill, prof in job_skills.items():
        skill_type = "Core" if prof >= 7 else "Secondary"
        formatted_skills.append(f"{skill}:{prof} ({skill_type})")
    return "; ".join(formatted_skills)

def load_graph(edges_file):
    """
    Loads the Skill Taxonomy Graph (DAG) from the previously generated CSV.
    """
    if not os.path.exists(edges_file):
        print("Warning: skill_edges.csv not found. Operating without graph traversal.")
        return nx.DiGraph()
    
    edges_df = pd.read_csv(edges_file)
    # Using 'Parent' -> 'Child'. Ancestors will be broader skills, Descendants will be specialized ones.
    if 'Parent' in edges_df.columns and 'Child' in edges_df.columns:
        G = nx.from_pandas_edgelist(edges_df, source='Parent', target='Child', create_using=nx.DiGraph())
    elif 'Source' in edges_df.columns and 'Target' in edges_df.columns:
         G = nx.from_pandas_edgelist(edges_df, source='Source', target='Target', create_using=nx.DiGraph())
    else:
        # Fallback if column names differ
        G = nx.from_pandas_edgelist(edges_df, source=edges_df.columns[0], target=edges_df.columns[1], create_using=nx.DiGraph())
    return G

def get_related_skills(G, skill, direction='descendants'):
    """
    Retrieves descendants (subsets/children) or ancestors (supersets/parents)
    of a given skill from the DAG.
    """
    if skill not in G:
        return set()
    if direction == 'descendants':
        return nx.descendants(G, skill)
    else:
        return nx.ancestors(G, skill)

def score_employee_vs_job(emp_skills, job_skills, G, ancestors_cache, descendants_cache):
    """
    Phase 1: The Scoring Algorithm
    Calculates a readiness percentage based on:
    1. Core vs Secondary base weights.
    2. Proficiency Delta directly affecting earned points.
    3. Graph Traversal matching with penalties.
    4. Extra skills bonus.
    """
    score = 0.0
    max_score = 0.0
    breakdown = {}
    missing_skills = []
    used_emp_skills = set()
    
    for req_skill, req_prof in job_skills.items():
        is_core = req_prof >= 7
        max_points = 10.0 if is_core else 5.0
        max_score += max_points
        
        detail = {
            "required_prof": req_prof,
            "type": "Core" if is_core else "Secondary",
            "max_points": max_points
        }
        
        # Scenario A: Exact Match Found
        if req_skill in emp_skills:
            emp_prof = emp_skills[req_skill]
            used_emp_skills.add(req_skill)
            delta = emp_prof - req_prof
            
            if delta < 0:
                # Penalty: Score scales with the gap. Example if required is 10, employee has 5, they get 50% of points.
                earned = (emp_prof / req_prof) * max_points
            else:
                # Bonus: Full points + 0.5 per extra level
                earned = max_points + (delta * 0.5)
                
            detail["emp_prof"] = emp_prof
            detail["match_type"] = "exact"
            detail["earned"] = round(earned, 2)
            score += earned
            
            if delta < 0:
                missing_skills.append(f"{req_skill}: Level {emp_prof} -> {req_prof}")
                
        # Scenario B: Missing Skill, Attempt Graph Traversal Matching
        else:
            best_earned = 0.0
            best_match_skill = None
            best_match_prof = 0
            best_match_type = None
            
            # Subsets (Children) check
            if req_skill not in descendants_cache:
                descendants_cache[req_skill] = get_related_skills(G, req_skill, 'descendants')
            
            for d_skill in descendants_cache[req_skill]:
                if d_skill in emp_skills:
                    d_prof = emp_skills[d_skill]
                    # Penalty: Max points capped at 50% for subset match
                    base_earned = max_points * 0.5
                    delta = d_prof - req_prof
                    if delta < 0:
                        curr_earned = (d_prof / req_prof) * base_earned
                    else:
                        curr_earned = base_earned + (delta * 0.25)
                        
                    if curr_earned > best_earned:
                        best_earned = curr_earned
                        best_match_skill = d_skill
                        best_match_prof = d_prof
                        best_match_type = "subset (child)"
            
            # Supersets (Parents) check
            if req_skill not in ancestors_cache:
                ancestors_cache[req_skill] = get_related_skills(G, req_skill, 'ancestors')
                
            for a_skill in ancestors_cache[req_skill]:
                if a_skill in emp_skills:
                    a_prof = emp_skills[a_skill]
                    # Penalty: Max points capped at 70% for superset match (generally more applicable)
                    base_earned = max_points * 0.7
                    delta = a_prof - req_prof
                    if delta < 0:
                        curr_earned = (a_prof / req_prof) * base_earned
                    else:
                        curr_earned = base_earned + (delta * 0.35)
                        
                    if curr_earned > best_earned:
                        best_earned = curr_earned
                        best_match_skill = a_skill
                        best_match_prof = a_prof
                        best_match_type = "superset (parent)"
            
            # Apply best graph match found, else complete miss
            if best_match_skill:
                used_emp_skills.add(best_match_skill)
                detail["emp_prof"] = best_match_prof
                detail["match_type"] = best_match_type
                detail["matched_with"] = best_match_skill
                detail["earned"] = round(best_earned, 2)
                score += best_earned
                
                missing_skills.append(f"{req_skill}: 0 -> {req_prof} (using {best_match_skill} as proxy)")
            else:
                detail["emp_prof"] = 0
                detail["match_type"] = "none"
                detail["earned"] = 0.0
                missing_skills.append(f"{req_skill}: 0 -> {req_prof}")
                
        breakdown[req_skill] = detail

    # Scenario C: Extra Skills Bonus
    extra_bonus = 0.0
    for e_skill, e_prof in emp_skills.items():
        if e_skill not in used_emp_skills:
            # Grant 0.1 points per level of unrelated skill (representing sheer versatility)
            extra_bonus += e_prof * 0.1
            
    score += extra_bonus
    breakdown["Extra_Skills_Bonus"] = round(extra_bonus, 2)
    
    # Calculate Readiness Percentage Cap at 100%
    if max_score == 0:
        readiness_pct = 0.0 # Prevent division by zero if job has no required skills
    else:
        readiness_pct = min((score / max_score) * 100, 100.0)
        
    return readiness_pct, breakdown, missing_skills

def main():
    print("[1/5] Loading datasets...")
    emp_df = pd.read_csv(EMPLOYEES_FILE)
    jobs_df = pd.read_csv(JOBS_FILE)
    
    print("[2/5] Parsing skillsets into dictionaries...")
    emp_df['parsed_skills'] = emp_df['skillset'].apply(parse_skillset)
    jobs_df['parsed_skills'] = jobs_df['skillset'].apply(parse_skillset)
    
    # Pre-calculate the formatted job requirements string for the final output
    jobs_df['formatted_job_skillset'] = jobs_df['parsed_skills'].apply(format_job_required_skillset)
    
    # Drop rows without skills to avoid math errors later
    jobs_df = jobs_df[jobs_df['parsed_skills'].map(len) > 0].reset_index(drop=True)
    emp_df = emp_df[emp_df['parsed_skills'].map(len) > 0].reset_index(drop=True)
    
    print(f"Loaded {len(emp_df)} employees and {len(jobs_df)} jobs.")
    
    G = load_graph(EDGES_FILE)
    if G.number_of_nodes() > 0:
        print(f"Loaded Taxonomy DAG with {G.number_of_nodes()} nodes and {G.number_of_edges()} edges.")
    
    print("[3/5] Phase 2: Enterprise Job Search & Switch Engine (TF-IDF Vectorization)...")
    # Concatenate skill names into space-separated strings
    jobs_df['skill_names'] = jobs_df['parsed_skills'].apply(lambda d: " ".join(d.keys()))
    emp_df['skill_names'] = emp_df['parsed_skills'].apply(lambda d: " ".join(d.keys()))
    
    # TF-IDF creates an optimized sparse matrix representation of skillsets
    vectorizer = TfidfVectorizer(lowercase=True)
    job_tfidf = vectorizer.fit_transform(jobs_df['skill_names'])
    emp_tfidf = vectorizer.transform(emp_df['skill_names'])
    
    print("      Computing cosine similarity in batched operations avoiding O(N x M) memory blowups...")
    top_k_candidates = 10
    emp_top_job_indices = []
    
    # Batch process to maintain memory safety
    batch_size = 1000
    for i in range(0, emp_tfidf.shape[0], batch_size):
        end_idx = min(i + batch_size, emp_tfidf.shape[0])
        sim_batch = cosine_similarity(emp_tfidf[i:end_idx], job_tfidf)
        
        # argpartition is significantly faster than sorting the entire array.
        # It retrieves the indices of the largest top_k elements
        k = min(top_k_candidates, sim_batch.shape[1])
        top_indices_batch = np.argpartition(sim_batch, -k, axis=1)[:, -k:]
        
        # Now sort just those K elements per row correctly
        for row_idx, top_indices in enumerate(top_indices_batch):
            sorted_top_indices = top_indices[np.argsort(-sim_batch[row_idx, top_indices])]
            emp_top_job_indices.append(sorted_top_indices)
            
    print("[4/5] Phase 1 & 3: Detailed Scoring Algorithm & Skill Gap Matrix Generation...")
    ancestors_cache = {}
    descendants_cache = {}
    output_rows = []
    
    for i, emp_row in emp_df.iterrows():
        emp_name = emp_row.get('employee_name', f"EMP_{i}")
        emp_skills = emp_row['parsed_skills']
        candidate_indices = emp_top_job_indices[i]
        
        best_matches = []
        for j_idx in candidate_indices:
            job_row = jobs_df.iloc[j_idx]
            job_skills = job_row['parsed_skills']
            
            readiness, breakdown, missing = score_employee_vs_job(
                emp_skills, job_skills, G, ancestors_cache, descendants_cache
            )
            
            best_matches.append({
                'job_title': job_row['job_title'],
                'readiness': readiness,
                'breakdown': breakdown,
                'missing': missing,
                'required_skillset_str': job_row['formatted_job_skillset']
            })
            
        # Sort Top 10 by exact readiness score descending
        best_matches = sorted(best_matches, key=lambda x: x['readiness'], reverse=True)
        
        # Designate #1 as simulated Current/Target Role, #2-4 as Alternatives
        if best_matches:
            target_match = best_matches[0]
            alternatives = best_matches[1:4]
            
            emp_skillset_str = "; ".join([f"{k}:{v}" for k, v in emp_skills.items()])
            
            # Formulate the row
            row_data = {
                "employee_name": emp_name,
                "current_target_job": target_match['job_title'],
                "readiness_percentage": f"{round(target_match['readiness'], 2)}%",
                "employee_skillset": emp_skillset_str,
                "job_required_skillset": target_match['required_skillset_str'],
                "score_breakdown": json.dumps(target_match['breakdown']),
                "upskilling_recommendations": " | ".join(target_match['missing']) if target_match['missing'] else "None (Fully Qualified)",
                "job_switch_recommendation": "N/A",
                "requires_new_role_creation": False
            }
            
            # Analysis flags
            if target_match['readiness'] < 50.0:
                row_data["requires_new_role_creation"] = True
                
            if target_match['readiness'] < 70.0 and alternatives:
                best_alt = alternatives[0]
                row_data["job_switch_recommendation"] = f"Switch to: {best_alt['job_title']} (Readiness: {round(best_alt['readiness'], 2)}%)"
            
            output_rows.append(row_data)

        if i > 0 and i % 2000 == 0:
            print(f"      Processed {i}/{len(emp_df)} employees...")

    print("[5/5] Saving final Skill Gap Matrix CSV...")
    out_df = pd.DataFrame(output_rows)
    out_df.to_csv(OUTPUT_FILE, index=False)
    print(f"SUCCESS! Output matrix strictly formatted for BI tools saved to:\n   {OUTPUT_FILE}")
    
    # Print sample to terminal to satisfy specific instruction from historical context
    print("\n--- SAMPLE OUTPUT FOR TERMINAL ---")
    if not out_df.empty:
        sample = out_df.iloc[0]
        print(f"Employee: {sample['employee_name']}")
        print(f"Target Job: {sample['current_target_job']}")
        print(f"Readiness: {sample['readiness_percentage']}")
        print(f"Employee Skills: {sample['employee_skillset']}")
        print(f"Missing Skills: {sample['upskilling_recommendations']}")
    print("----------------------------------\n")

if __name__ == "__main__":
    start = time.time()
    main()
    print(f"Execution completed in {time.time() - start:.2f} seconds.")
