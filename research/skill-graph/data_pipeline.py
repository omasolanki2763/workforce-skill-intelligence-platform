import pandas as pd
import numpy as np
import ast
import random
import os
import sys

def parse_skills(row_val):
    """
    Safely parses the skill string, whether it's formatted as a stringified list "['skill1', 'skill2']" 
    or a comma-separated string "skill1, skill2".
    """
    if pd.isna(row_val):
        return []
    raw_str = str(row_val).strip()
    try:
        if raw_str.startswith('['):
            skills = ast.literal_eval(raw_str)
        else:
            skills = [s.strip() for s in raw_str.split(',')]
    except Exception:
        skills = [s.strip().strip("'").strip('"') for s in raw_str.strip("[]").split(',')]
    
    return [s.strip() for s in skills if s.strip()]

def assign_skill_type(skill_name):
    """
    Assigns a logical skill_type using keyword matching. 
    Defaults to 'Domain/Tool-based' if no generic keywords match.
    """
    sn = skill_name.lower()
    
    technical_keywords = ['python', 'java', 'sql', 'aws', 'cloud', 'c++', 'javascript', 'html', 'css', 
                          'react', 'node', 'linux', 'unix', 'network', 'machine learning', 'ai', 'api', 
                          'docker', 'kubernetes', 'azure', 'software', 'hardware', 'engineering', 'sap', 'erp', 'backend', 'frontend']
    soft_keywords = ['communication', 'leadership', 'teamwork', 'problem solving', 'time management', 
                     'interpersonal', 'adaptability', 'collaboration', 'attitude', 'detail', 'critical thinking', 'negotiation']
    management_keywords = ['management', 'agile', 'scrum', 'project', 'strategy', 'planning', 'budget', 'operations', 'leadership', 'supervision']
    analytical_keywords = ['analytical', 'analysis', 'statistics', 'math', 'research', 'reporting', 'data', 'metrics']
    
    if any(k in sn for k in soft_keywords):
        return 'Soft'
    elif any(k in sn for k in management_keywords):
        return 'Management'
    elif any(k in sn for k in analytical_keywords):
        return 'Analytical'
    elif any(k in sn for k in technical_keywords):
        return 'Technical'
    else:
        return 'Domain/Tool-based'

def main():
    source_file = "Unified_Role_Skill_Framework.csv"
    
    # Check if file exists
    if not os.path.exists(source_file):
        print(f"Error: Could not find the source file '{source_file}'. Please ensure it is in the current directory.")
        sys.exit(1)

    # ---------------------------------------------------------
    # STEP 1: Ingest and Clean Jobs Data
    # ---------------------------------------------------------
    print("Step 1: Ingesting and Cleaning Jobs Data...")
    try:
        jobs_df_raw = pd.read_csv(source_file)
    except Exception as e:
        print(f"Error reading {source_file}: {e}")
        sys.exit(1)
        
    jobs_data = []
    
    # Ensure stable randomness for reproducibility
    random.seed(42)
    
    for idx, row in jobs_df_raw.iterrows():
        job_id = f"JOB_{idx+1:05d}"
        
        # Cleanly extract job title
        job_title_col = 'Job_Title' if 'Job_Title' in jobs_df_raw.columns else 'Job Title'
        job_title = str(row.get(job_title_col, 'Unknown Role')).strip()
        
        # The source data does not have a formal 'job_description' column, 
        # so we generate a synthesized placeholder using the available context.
        dept_col = 'Department_Industry' if 'Department_Industry' in jobs_df_raw.columns else 'Department'
        dept = str(row.get(dept_col, 'General')).strip()
        job_desc = f"{job_title} role in the {dept} sector."
        
        # Parse skillset
        req_skills_col = 'Required_Skills' if 'Required_Skills' in jobs_df_raw.columns else 'Required Skills'
        skills_list = parse_skills(row.get(req_skills_col, ''))
        
        # Format as strict Skill:Proficiency
        formatted_skills = []
        for s in skills_list:
            prof = random.randint(5, 10)  # Jobs generally require intermediate to expert level (5-10)
            # Normalizing skill names: Capitalized and stripped
            clean_skill = s.strip().title()
            formatted_skills.append(f"{clean_skill}:{prof}")
            
        jobs_data.append({
            'job_id': job_id,
            'job_title': job_title,
            'job_description': job_desc,
            'skillset': "; ".join(formatted_skills)
        })
        
    jobs_df = pd.DataFrame(jobs_data)
    jobs_df.to_csv("jobs_dataset.csv", index=False)
    print(f"-> Successfully saved jobs_dataset.csv with {len(jobs_df)} rows.\n")

    # ---------------------------------------------------------
    # STEP 2: Dynamically Generate the Skills Dataset
    # ---------------------------------------------------------
    print("Step 2: Dynamically Generating the Skills Taxonomy Dataset...")
    unique_skills = set()
    
    # Extract out every unique skill assigned to the jobs in Step 1
    for skillset_str in jobs_df['skillset']:
        if not skillset_str: continue
        parts = skillset_str.split(';')
        for p in parts:
            if ':' in p:
                skill_name = p.split(':')[0].strip()
                if skill_name:
                    unique_skills.add(skill_name)
                    
    skills_data = []
    # Deduplicate and calculate mapped types
    for i, s in enumerate(sorted(unique_skills)):
        skills_data.append({
            'skill_id': f"SKILL_{i+1:05d}",
            'skill_name': s,
            'skill_type': assign_skill_type(s)
        })
        
    skills_df = pd.DataFrame(skills_data)
    skills_df.to_csv("skills_dataset.csv", index=False)
    print(f"-> Successfully saved skills_dataset.csv with {len(skills_df)} unique skills defined.\n")

    # ---------------------------------------------------------
    # STEP 3: Synthesize Relational Employee Data
    # ---------------------------------------------------------
    print("Step 3: Synthesizing Relational Employee Data...")
    num_employees = 10000
    statuses = ['internal_employee', 'applicant', 'contractor']
    all_skills_list = list(unique_skills)
    
    # Base synthetic employees realistically over the existing job requirements
    job_roles_pool = jobs_df.to_dict('records')
    
    employees_data = []
    
    for i in range(1, num_employees + 1):
        emp_id = f"EMP_{i:06d}"
        emp_name = f"Employee_{i}"
        status = random.choice(statuses)
        
        # Pick a target job role randomly to base their profile around
        # (This simulates having candidates or employees that generally map to corporate roles)
        target_job = random.choice(job_roles_pool)
        target_skills_str = target_job['skillset']
        
        target_skills = {}
        if target_skills_str:
            for p in target_skills_str.split(';'):
                if ':' in p:
                    s_parts = p.split(':')
                    s_name = s_parts[0].strip()
                    s_prof = int(s_parts[1].strip())
                    target_skills[s_name] = s_prof
                    
        emp_skills_dict = {}
        
        # Distribution:
        # 20% Exact/Overqualified matches
        # 50% Partial Matches (normal gaps)
        # 30% Weak Matches (severe gaps or missing skills)
        match_type = random.random()
        
        if match_type < 0.2:
            # Type 1: Exact Match / Overqualified
            for s, req_prof in target_skills.items():
                emp_prof = min(10, req_prof + random.randint(0, 2))
                emp_skills_dict[s] = emp_prof
                
        elif match_type < 0.7:
            # Type 2: Partial Match
            for s, req_prof in target_skills.items():
                # Employees have an 80% chance to possess each skill required for the role
                if random.random() > 0.2: 
                    # They may be slightly under-proficient
                    emp_prof = max(1, req_prof - random.randint(0, 4)) 
                    emp_skills_dict[s] = emp_prof
                    
        else:
            # Type 3: Weak Match
            for s, req_prof in target_skills.items():
                # Employees have only a 40% chance of possessing the exact skills
                if random.random() > 0.6:
                    emp_prof = max(1, req_prof - random.randint(3, 7))
                    emp_skills_dict[s] = emp_prof
                    
        # Add random "Hidden Talents" (Skills totally unrelated to their target job role)
        num_hidden = random.randint(0, 4)
        if all_skills_list:
            hidden_skills = random.sample(all_skills_list, min(num_hidden, len(all_skills_list)))
            for hs in hidden_skills:
                # Add only if not already mapped
                if hs not in emp_skills_dict:
                    emp_skills_dict[hs] = random.randint(1, 10)
                    
        # Format the inferred proficiencies back into strict 'Skill:Proficiency'
        formatted_emp_skills = [f"{s}:{p}" for s, p in emp_skills_dict.items()]
        
        employees_data.append({
            'employee_id': emp_id,
            'employee_name': emp_name,
            'skillset': "; ".join(formatted_emp_skills),
            'status': status
        })
        
    emp_df = pd.DataFrame(employees_data)
    emp_df.to_csv("employees_dataset.csv", index=False)
    print(f"-> Successfully saved employees_dataset.csv with {len(emp_df)} rows.\n")
    
    print("🚀 Pipeline Execution Complete! All three highly relational datasets have been cleanly generated.")

if __name__ == "__main__":
    main()
