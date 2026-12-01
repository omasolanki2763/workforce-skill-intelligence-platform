import os
import random
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
import joblib

# Import Sentence Transformers for true semantic vectors
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

print("Starting Phase 1 & 2: Loading Real NLP Model for Vector Taxonomies...")

# 1. Define Taxonomy & Vector Space (Real Embeddings)
SKILLS = [
    "Python", "Java", "C++", "Go", "Ruby", # Languages
    "AWS", "GCP", "Microsoft Azure Cloud", # Cloud
    "Docker", "Kubernetes", "Terraform", # DevOps
    "MySQL", "PostgreSQL", "MongoDB", "Redis Cache", # DBs
    "Apache Kafka", "RabbitMQ", "Apache Spark", "Hadoop", # Data/Messaging
    "React.js", "Vue.js", "Angular", "HTML/CSS" # Frontend
]

# Load lightweight sentence transformer model designed for semantic similarity
print("Downloading/Loading all-MiniLM-L6-v2 embedding model...")
model = SentenceTransformer('all-MiniLM-L6-v2')

# Generate embeddings for our skill master list
print("Generating true vector embeddings for skills...")
skill_embeddings = model.encode(SKILLS)

# Calculate the actual cosine similarity matrix
sim_matrix = cosine_similarity(skill_embeddings)

def get_similarity(skill1, skill2):
    idx1 = SKILLS.index(skill1)
    idx2 = SKILLS.index(skill2)
    return sim_matrix[idx1, idx2]

def find_best_substitute(missing_skill, candidate_skills):
    best_sim = 0.0
    best_skill = None
    best_level = 0
    
    for cand_skill, cand_level in candidate_skills.items():
        sim = get_similarity(missing_skill, cand_skill)
        if sim > best_sim:
            best_sim = sim
            best_skill = cand_skill
            best_level = cand_level
            
    return best_skill, best_sim, best_level

# 2. Define JD Profiles (With dynamic granular thresholds)
JDS = [
    {
        "role": "Backend Engineer",
        "core": {"Python": 4, "PostgreSQL": 4, "Docker": 3},
        "peripheral": {"AWS": 3, "Apache Kafka": 2, "Redis Cache": 2} # MATCHED EXACT STRINGS TO SKILLS LIST
    },
    {
        "role": "Data Engineer",
        "core": {"Python": 4, "Apache Spark": 4, "Hadoop": 3, "MySQL": 3},
        "peripheral": {"AWS": 3, "Docker": 2}
    },
    {
        "role": "DevOps Engineer",
        "core": {"Kubernetes": 4, "Docker": 4, "Terraform": 4, "AWS": 4},
        "peripheral": {"Python": 3, "Go": 2}
    },
    {
        "role": "Frontend Developer",
        "core": {"React.js": 4, "HTML/CSS": 4},
        "peripheral": {"Docker": 2, "AWS": 2}
    }
]

# 3. Dynamic Weighting Rules
def calculate_dynamic_gap_penalty(req_level, cand_level, is_core):
    """
    More complex math:
    - Missing a Level 4/5 Core skill is punished heavily (multiplier 2.5)
    - Missing a Level 1/2 Core skill is punished normally (multiplier 1.0)
    - Peripheral gaps are static multiplier (0.5) but scale by missing amount natively.
    """
    gap = max(0, req_level - cand_level)
    if gap == 0:
        return 0.0
        
    if is_core:
        if req_level >= 4:
            return gap * 2.5 # Critical missing architecture
        else:
            return gap * 1.2 # Standard core miss
    else:
        return gap * 0.5 # Periperhal is "nice to have"


print("\nStarting Phase 3: Generating Complex Candidate Dataset...")
random.seed(42)
num_samples = 15000
data = []

# To ensure the max score is uniform per role regardless of gap penalties, 
# we precalculate what a "perfect" score looks like for each role
role_max_scores = {}
for jd in JDS:
    max_c = sum([calculate_dynamic_gap_penalty(lvl, 0, True) for lvl in jd['core'].values()])
    max_p = sum([calculate_dynamic_gap_penalty(lvl, 0, False) for lvl in jd['peripheral'].values()])
    role_max_scores[jd['role']] = max_c + max_p

for idx in range(num_samples):
    jd = random.choice(JDS)
    role_name = jd['role']
    total_max_score = role_max_scores[role_name]
    
    # Random candidate skills
    num_cand_skills = random.randint(3, 8)
    # Give candidate more realistic clustering (e.g. backend guys know backend things)
    # but for synthetic purposes we will stick to random sampling
    cand_skill_names = random.sample(SKILLS, num_cand_skills)
    candidate_skills = {s: random.randint(1, 5) for s in cand_skill_names}
        
    core_gap_weighted = 0.0
    peripheral_gap_weighted = 0.0
    
    # Core Skills Match
    for req_skill, req_level in jd['core'].items():
        if req_skill in candidate_skills:
            cand_level = candidate_skills[req_skill]
            core_gap_weighted += calculate_dynamic_gap_penalty(req_level, cand_level, True)
        else:
            # Transferability Match using REAL Cosine Simpson
            sub_skill, sim, sub_level = find_best_substitute(req_skill, candidate_skills)
            
            # Apply a harsh threshold: if similarity < 0.3, it's NOT a substitute
            if sim < 0.3:
                partial_credit = 0
            else:
                partial_credit = sim * sub_level
                
            core_gap_weighted += calculate_dynamic_gap_penalty(req_level, partial_credit, True)
            
    # Peripheral Skills Match
    for req_skill, req_level in jd['peripheral'].items():
        if req_skill in candidate_skills:
            cand_level = candidate_skills[req_skill]
            peripheral_gap_weighted += calculate_dynamic_gap_penalty(req_level, cand_level, False)
        else:
            sub_skill, sim, sub_level = find_best_substitute(req_skill, candidate_skills)
            if sim < 0.3:
                partial_credit = 0
            else:
                partial_credit = sim * sub_level
                
            peripheral_gap_weighted += calculate_dynamic_gap_penalty(req_level, partial_credit, False)
            
    total_weighted_gap = core_gap_weighted + peripheral_gap_weighted
    candidate_score = max(0, total_max_score - total_weighted_gap)
    readiness_pct = (candidate_score / total_max_score) * 100
    
    # More Granular Action Routing Rules based on Readiness %
    if readiness_pct >= 90:
        action_route = "Ready For Promotion"
    elif 75 <= readiness_pct < 90:
        action_route = "Improve Proficiency"
    elif 50 <= readiness_pct < 75:
        action_route = "Learn New Skill"
    else:
        action_route = "Switch Role"
        
    data.append({
        "Candidate_ID": f"CAND_{idx:05d}",
        "Target_Role": role_name,
        "Num_Skills": len(candidate_skills),
        "Core_Gap_Weighted": round(core_gap_weighted, 2),
        "Peripheral_Gap_Weighted": round(peripheral_gap_weighted, 2),
        "Total_Weighted_Gap": round(total_weighted_gap, 2),
        "Max_Possible_Score": round(total_max_score, 2),
        "Readiness_Percentage": round(readiness_pct, 2),
        "Action_Route": action_route
    })

df = pd.DataFrame(data)
# Save version 2 dataset
df.to_csv("skill_routing_dataset_v2_NLP.csv", index=False)
print(f"Version 2 Dataset created with {len(df)} rows and saved to 'skill_routing_dataset_v2_NLP.csv'")
print("\nAction Route Distribution:")
print(df['Action_Route'].value_counts())

print("\n--- Phase 4: Training Complex Model ---")
X = df[["Core_Gap_Weighted", "Peripheral_Gap_Weighted", "Total_Weighted_Gap", "Num_Skills", "Max_Possible_Score"]]
y = df["Action_Route"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print("Training RandomForestClassifier...")
clf = RandomForestClassifier(n_estimators=150, max_depth=10, random_state=42)
clf.fit(X_train, y_train)

y_pred = clf.predict(X_test)
print("\nModel Validation Results:")
print("Accuracy:", accuracy_score(y_test, y_pred))
print("\nClassification Report:")
print(classification_report(y_test, y_pred))

model_filename = 'readiness_routing_model_v2.joblib'
joblib.dump(clf, model_filename)
print(f"\nAdvanced Model successfully trained and saved to {model_filename}")
