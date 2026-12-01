import sqlite3
import pandas as pd
import ast
import re
from difflib import get_close_matches
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

_model = None

def get_sentence_model():
    global _model
    if _model is None:
        _model = SentenceTransformer('all-MiniLM-L6-v2')
    return _model

def get_db_data():
    conn = sqlite3.connect('bisagn.db')
    
    # Get Employees, Roles, Departments
    df_emp = pd.read_sql_query("""
        SELECT e.employee_id, e.employee_name, r.role_name, d.department_name
        FROM employees e
        JOIN roles r ON e.role_id = r.role_id
        LEFT JOIN departments d ON r.department_id = d.department_id
    """, conn)
    
    # Get Employee Skills
    df_emp_skills = pd.read_sql_query("""
        SELECT es.employee_id, s.skill_name, es.inferred_level
        FROM employee_skills es
        JOIN skills s ON es.skill_id = s.skill_id
        WHERE es.inferred_level > 0
    """, conn)
    
    conn.close()
    return df_emp, df_emp_skills

def get_framework_data():
    df_fw = pd.read_csv('Unified_Role_Skill_Framework.csv')
    df_fw['Job_Title_lower'] = df_fw['Job_Title'].astype(str).str.lower().str.strip()
    return df_fw

def find_best_match(role, fw_roles_list, fw_roles_embeddings):
    role_lower = str(role).lower().strip()
    # exact match
    if role_lower in fw_roles_list:
        return role_lower
    
    # Semantic match
    model = get_sentence_model()
    role_emb = model.encode([role_lower])
    sims = cosine_similarity(role_emb, fw_roles_embeddings)[0]
    
    best_idx = sims.argmax()
    if sims[best_idx] >= 0.35:  # generous semantic threshold
        return fw_roles_list[best_idx]
        
    return None

def parse_skills(skill_str):
    try:
        # It's a string representation of list
        return set([s.strip().lower() for s in ast.literal_eval(skill_str)])
    except:
        return set()

def main():
    print("Loading data...")
    df_emp, df_emp_skills = get_db_data()
    df_fw = get_framework_data()
    
    fw_roles_unique_list = list(set(df_fw['Job_Title_lower'].dropna()))
    
    print("Initializing semantic model and encoding framework roles...")
    model = get_sentence_model()
    fw_roles_embeddings = model.encode(fw_roles_unique_list)
    
    # 1. Map DB roles to Framework job titles
    print("Mapping roles...")
    role_mapping = {}
    unique_db_roles = df_emp['role_name'].dropna().unique()
    for role in unique_db_roles:
        matched = find_best_match(role, fw_roles_unique_list, fw_roles_embeddings)
        role_mapping[role] = matched
        print(f"DB Role: '{role}' -> FW Role: '{matched}'")
        
    # Build dictionary of required skills per matched FW role
    # If there are duplicates in CSV for a Job Title, merge the required skills
    role_required_skills = {}
    for fw_role in role_mapping.values():
        if fw_role:
            sub_fw = df_fw[df_fw['Job_Title_lower'] == fw_role]
            all_req_skills = set()
            # Just take the first posting's required skills to avoid bloating the list with 1000s of distinct skills
            if not sub_fw.empty:
                first_skills_list_str = sub_fw['Required_Skills'].dropna().iloc[0]
                all_req_skills.update(parse_skills(first_skills_list_str))
            role_required_skills[fw_role] = all_req_skills

    # 2. Build Employee Existing Skills
    print("Aggregating employee skills...")
    emp_existing_skills = {}
    for emp_id, group in df_emp_skills.groupby('employee_id'):
        emp_existing_skills[emp_id] = set(group['skill_name'].str.lower().str.strip())
        
    # 3. Create Gap Matrix
    print("Calculating skill gaps...")
    results = []
    
    for _, row in df_emp.iterrows():
        emp_id = row['employee_id']
        emp_name = row['employee_name']
        role_name = row['role_name']
        dept_name = row['department_name']
        
        mapped_fw_role = role_mapping.get(role_name)
        req_skills = role_required_skills.get(mapped_fw_role, set())
        
        exist_skills = emp_existing_skills.get(emp_id, set())
        
        # Calculate matching & missing skills with fuzzy matching
        matched_score = 0.0
        max_possible_score = 0.0
        missing_skills_list = []
        
        if req_skills:
            max_possible_score = float(len(req_skills))
            for req in req_skills:
                matched_val = 0.0
                
                # Exact or Safe Substring Match (Full Credit: 1.0)
                escaped_req = re.escape(req)
                pattern_req = r'(?<![a-zA-Z0-9_])' + escaped_req + r'(?![a-zA-Z0-9_])'
                
                for ex in exist_skills:
                    if req == ex:
                        matched_val = 1.0
                        break
                    
                    escaped_ex = re.escape(ex)
                    pattern_ex = r'(?<![a-zA-Z0-9_])' + escaped_ex + r'(?![a-zA-Z0-9_])'
                    
                    try:
                        if re.search(pattern_req, ex) or re.search(pattern_ex, req):
                            matched_val = 1.0
                            break
                    except re.error:
                        pass
                
                # Fuzzy fallback (Partial Credit: 0.5)
                if matched_val == 0.0:
                    matches = get_close_matches(req, list(exist_skills), n=1, cutoff=0.8)
                    if matches:
                        matched_val = 0.5
                        
                matched_score += matched_val
                
                # If they didn't get full credit, list it as a missing skill 
                if matched_val < 1.0:
                    missing_skills_list.append(f"{req} (Got: {matched_val})")
        
        # Skill Deficiency Score = Total points they fell short
        skill_deficiency_score = max_possible_score - matched_score
        
        # Employee Readiness = matched_score / max_score
        readiness_pct = (matched_score / max_possible_score) * 100 if max_possible_score > 0 else 0
        
        results.append({
            'Employee_ID': emp_id,
            'Employee_Name': emp_name,
            'Department': dept_name,
            'Current_Role': role_name,
            'Mapped_Framework_Role': mapped_fw_role,
            'Required_Skills': list(req_skills),
            'Existing_Skills': list(exist_skills),
            'Missing_Skills': missing_skills_list,
            'Skill_Deficiency_Score': round(float(skill_deficiency_score), 2),
            'Employee_Readiness_%': round(float(readiness_pct), 2),
            'Training_Recommendations': missing_skills_list
        })
        
    df_results = pd.DataFrame(results)
    
    # 4. Department Readiness %
    # Average of Employee Readiness by Department
    print("Calculating Department Readiness...")
    dept_readiness = df_results.groupby('Department')['Employee_Readiness_%'].mean().reset_index()
    dept_readiness.rename(columns={'Employee_Readiness_%': 'Department_Readiness_%'}, inplace=True)
    dept_readiness['Department_Readiness_%'] = dept_readiness['Department_Readiness_%'].round(2)
    
    # Merge Dept Readiness back into main dataframe
    df_results = df_results.merge(dept_readiness, on='Department', how='left')
    
    # Formatting lists as strings for CSV export
    df_results['Required_Skills'] = df_results['Required_Skills'].apply(lambda x: ", ".join(x))
    df_results['Existing_Skills'] = df_results['Existing_Skills'].apply(lambda x: ", ".join(x))
    df_results['Missing_Skills'] = df_results['Missing_Skills'].apply(lambda x: ", ".join(x))
    df_results['Training_Recommendations'] = df_results['Training_Recommendations'].apply(lambda x: ", ".join(x))
    
    # Sort and reorder columns
    cols = [
        'Employee_ID', 'Employee_Name', 'Department', 'Current_Role', 'Mapped_Framework_Role',
        'Required_Skills', 'Existing_Skills', 'Missing_Skills',
        'Skill_Deficiency_Score', 'Employee_Readiness_%', 'Department_Readiness_%',
        'Training_Recommendations'
    ]
    df_results = df_results[cols]
    
    out_file = "Workforce_Skill_Gap_Matrix.csv"
    try:
        df_results.to_csv(out_file, index=False)
        print(f"Dataset successfully exported to {out_file}")
    except PermissionError:
        print(f"\n[!] Warning: '{out_file}' is currently open in another program (like Excel).")
        alt_out_file = "Workforce_Skill_Gap_Matrix_v2.csv"
        df_results.to_csv(alt_out_file, index=False)
        print(f"[!] Saved instead to alternative file: {alt_out_file}\n")

if __name__ == '__main__':
    main()
