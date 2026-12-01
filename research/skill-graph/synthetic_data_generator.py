import pandas as pd
import numpy as np
import ast
import random
import os

def generate_datasets():
    print("Loading raw data datasets...")
    
    # 1. Jobs Dataset
    df_unified = pd.read_csv("Unified_Role_Skill_Framework.csv")
    
    jobs_data = []
    job_skills_set = set() # To track all skills
    
    for idx, row in df_unified.iterrows():
        job_id = f"JOB_{idx+1:04d}"
        role = str(row.get('Job Title', f"Role_{idx}")).strip()
        dept = str(row.get('Department', 'General')).strip()
        
        # Parse skills
        raw_skills_str = str(row.get('Required Skills', '[]'))
        try:
            if raw_skills_str.startswith('['):
                skills_list = ast.literal_eval(raw_skills_str)
            else:
                skills_list = [s.strip() for s in raw_skills_str.split(',')]
        except:
            skills_list = [s.strip().strip("'").strip('"') for s in raw_skills_str.strip("[]").split(',')]
            
        skills_cleaned = [s.strip().lower() for s in skills_list if s.strip()]
        
        for s in skills_cleaned:
            job_skills_set.add(s)
            
        exp = str(row.get('Experience', '0-2 Yrs'))
        diff_level = 'Advanced' if '8+' in exp or '10+' in exp else ('Intermediate' if '3-' in exp or '5-' in exp else 'Beginner')
        
        # Build skillset string: python:8:Core; sql:5:Secondary
        formatted_job_skills = []
        for i, s in enumerate(skills_cleaned):
            prof = random.randint(5, 10) # Job demands some proficiency
            importance = "Core" if i < len(skills_cleaned)//2 else "Secondary"
            formatted_job_skills.append(f"{s}:{prof}:{importance}")
            
        jobs_data.append({
            'job_id': job_id,
            'role': role,
            'department': dept,
            'skillset': "; ".join(formatted_job_skills),
            'difficulty_level': diff_level
        })
    
    df_jobs = pd.DataFrame(jobs_data)
    df_jobs.to_csv("jobs_dataset.csv", index=False)
    print(f"Generated jobs_dataset.csv with {len(df_jobs)} rows.")
    
    # 2. Employees Dataset -> From Naukri dataset
    df_naukri = pd.read_csv(r"raw\marketing_sample_for_naukri_com-jobs__20190701_20190830__30k_data.csv")
    df_naukri = df_naukri.dropna(subset=['Key Skills', 'Job Title'])
    df_naukri = df_naukri.sample(n=min(10000, len(df_naukri)), random_state=42)
    
    employees_data = []
    emp_skills_set = set()
    
    emp_idx = 1
    for _, row in df_naukri.iterrows():
        emp_id = f"EMP_{emp_idx:05d}"
        name = f"Employee_{emp_idx}"
        curr_role = str(row['Job Title']).strip()
        dept = str(row.get('Functional Area', 'General')).strip()
        
        raw_skills = str(row['Key Skills']).split('|')
        skills_cleaned = [s.strip().lower() for s in raw_skills if s.strip()]
        
        # Map to dictionary with proficiency 0-10 -> string
        formatted_emp_skills = []
        for s in skills_cleaned:
            prof = random.randint(1, 10)
            formatted_emp_skills.append(f"{s}:{prof}")
            emp_skills_set.add(s)
            
        employees_data.append({
            'employee_id': emp_id,
            'name': name,
            'current_role': curr_role,
            'department': dept,
            'past_roles': "[]",
            'skillset': "; ".join(formatted_emp_skills)
        })
        emp_idx += 1
        
    df_emp = pd.DataFrame(employees_data)
    df_emp.to_csv("employees_dataset.csv", index=False)
    print(f"Generated employees_dataset.csv with {len(df_emp)} rows.")
    
    # 3. Skills Dataset
    all_extracted_skills = job_skills_set.union(emp_skills_set)
    
    skills_data = []
    skill_idx = 1
    
    for s in all_extracted_skills:
        skills_data.append({
            'skill_id': f"SKILL_{skill_idx:05d}",
            'skill_name': s,
            'skill_type': 'Technical',
            'parent_skill': ''
        })
        skill_idx += 1
        
    # We need to pad to 10000 if it's less
    if len(skills_data) < 10000:
        df_raw_skills = pd.read_csv(r"raw\skills.csv")
        extra_skills = df_raw_skills['Skill'].dropna().unique()
        
        for s in extra_skills:
            clean_s = str(s).strip().lower()
            if clean_s and clean_s not in all_extracted_skills:
                skills_data.append({
                    'skill_id': f"SKILL_{skill_idx:05d}",
                    'skill_name': clean_s,
                    'skill_type': 'Technical',
                    'parent_skill': ''
                })
                all_extracted_skills.add(clean_s)
                skill_idx += 1
                if len(skills_data) >= 10000:
                    break
                    
    df_skills = pd.DataFrame(skills_data)
    df_skills.to_csv("skills_dataset.csv", index=False)
    print(f"Generated skills_dataset.csv with {len(df_skills)} rows.")

if __name__ == "__main__":
    generate_datasets()
