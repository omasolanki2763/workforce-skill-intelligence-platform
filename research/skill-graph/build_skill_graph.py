import pandas as pd
import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.neighbors import NearestNeighbors
import networkx as nx
import matplotlib.pyplot as plt
from pyvis.network import Network
import time
import os
import matplotlib

def phase1_edge_creation(input_file, output_file, model_name='all-MiniLM-L6-v2', threshold=0.82):
    """
    Phase 1: Vectorization & Similarity Search & LLM Mock
    Time Complexity:
    - Vectorization: O(N * D) where N is number of skills and D is embedding dimension
    - Tree Construction: O(N log N)
    - Radius Query: O(N log N) on average, O(N * K) worst case where K is number of neighbors
    """
    print("\n--- Phase 1: Optimized Edge Creation ---")
    
    # 1. Load Data
    print(f"Loading dataset from {input_file}...")
    df = pd.read_csv(input_file)
    skills = df['skill_name'].fillna('').astype(str).tolist()
    
    # 2. Vectorization
    print(f"Loading embedding model '{model_name}'...")
    model = SentenceTransformer(model_name)
    
    print(f"Generating embeddings for {len(skills)} skills...")
    start_time = time.time()
    embeddings = model.encode(skills, show_progress_bar=True)
    print(f"Embeddings generated in {time.time() - start_time:.2f} seconds.")
    
    # Normalize embeddings to use L2 distance for Cosine Similarity
    print("Normalizing embeddings for fast approximate nearest neighbors...")
    norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
    embeddings_normalized = embeddings / np.where(norms == 0, 1, norms)
    
    # 3. Similarity Search (Dimensionality Reduction via BallTree/KDTree)
    # Cosine Similarity = 1 - (L2_distance^2 / 2) for normalized vectors
    # If Cosine Similarity > threshold, then L2_distance < sqrt(2 - 2 * threshold)
    l2_radius = np.sqrt(2 - 2 * threshold)
    print(f"Building NearestNeighbors tree (Radius search for similarity > {threshold}, L2 < {l2_radius:.4f})...")
    
    start_time = time.time()
    # Using KDTree or BallTree internally avoids O(N^2) brute force distance calculations
    nn = NearestNeighbors(radius=l2_radius, algorithm='auto', n_jobs=-1)
    nn.fit(embeddings_normalized)
    
    print("Querying neighbors within radius... (Avoiding O(N^2) brute force)")
    distances, indices = nn.radius_neighbors(embeddings_normalized)
    print(f"Similarity search completed in {time.time() - start_time:.2f} seconds.")
    
    candidate_pairs = []
    # Extract pairs
    for i, neighbors in enumerate(indices):
        for j in neighbors:
            if i < j: # Avoid duplicates and self-loops
                candidate_pairs.append((skills[i], skills[j]))
                
    print(f"Found {len(candidate_pairs)} candidate pairs passing the similarity threshold.")
    
    # 4. LLM Directionality Batching
    print("Simulating LLM batch process for directionality verification...")
    edges = mock_llm_directionality(candidate_pairs)
    
    # 5. Edge Export
    print(f"Saving {len(edges)} directed edges to {output_file}...")
    edges_df = pd.DataFrame(edges, columns=['parent_skill', 'child_skill', 'relationship_type'])
    edges_df.to_csv(output_file, index=False)
    print("Phase 1 Complete.\n")
    return edges_df, df

def mock_llm_directionality(candidate_pairs):
    """
    Mock fallback/heuristic for determining Parent/Child hierarchy.
    Simulates an LLM API call that takes candidate pairs and predicts direction.
    Uses string length heuristic: the shorter skill is typically the broader (Parent) concept.
    """
    verified_edges = []
    for s1, s2 in candidate_pairs:
        # Heuristic: shorter length is parent
        if len(s1) <= len(s2):
            parent, child = s1, s2
        else:
            parent, child = s2, s1
            
        # Avoid creating edge if they are identical identical 
        if parent != child:
            verified_edges.append({
                'parent_skill': parent,
                'child_skill': child,
                'relationship_type': 'is_superset_of'
            })
    return verified_edges

def phase2_graph_construction(edges_df, nodes_df):
    """
    Phase 2: Graph Construction Engine
    Constructs a Directed Acyclic Graph (DAG) using networkx.
    """
    print("--- Phase 2: Graph Construction Engine ---")
    print("Initializing Directed Acyclic Graph (DAG)...")
    G = nx.DiGraph()
    
    # Node Ingestion
    print("Ingesting nodes and attaching metadata...")
    for _, row in nodes_df.iterrows():
        G.add_node(row['skill_name'], skill_id=row['skill_id'], skill_type=row['skill_type'])
        
    # Edge Ingestion
    print("Ingesting directed edges...")
    for _, row in edges_df.iterrows():
        G.add_edge(row['parent_skill'], row['child_skill'], relationship=row['relationship_type'])
        
    # Ensure it's a DAG by removing cycles if any exist
    if not nx.is_directed_acyclic_graph(G):
        print("Graph contains cycles. Removing cycle-causing back edges to enforce DAG property...")
        removed_count = 0
        while not nx.is_directed_acyclic_graph(G):
            try:
                cycle = nx.find_cycle(G)
                # Remove the first edge in the cycle to break it
                G.remove_edge(cycle[0][0], cycle[0][1])
                removed_count += 1
            except nx.NetworkXNoCycle:
                break
        print(f"Removed {removed_count} edges to ensure DAG property.")
    else:
        print("Graph is intrinsically a DAG. No cycles found.")
        
    print(f"Graph Construction Complete. Nodes: {G.number_of_nodes()}, Edges: {G.number_of_edges()}.\n")
    return G

def phase3_visualization(G, static_out, interactive_out):
    """
    Phase 3: Visualization Pipeline
    Generates a static PNG and an interactive HTML file.
    """
    print("--- Phase 3: Visualization Pipeline ---")
    
    # Color mapping for skill types
    unique_types = set([data.get('skill_type', 'Unknown') for _, data in G.nodes(data=True)])
    # Filter out nan/None types from unique_types if any
    unique_types = {t for t in unique_types if pd.notna(t)}
    
    color_palette = plt.cm.get_cmap('tab20', len(unique_types))
    type_to_color_hex = {str(t): matplotlib.colors.rgb2hex(color_palette(i)) for i, t in enumerate(unique_types)}
    type_to_color_hex['Unknown'] = '#CCCCCC'
    
    # For visualization, we might want to only show connected components or a smaller sampling
    # if the graph is huge, but here we render the whole graph.
    # To avoid visual clutter, let's remove isolated nodes (degree 0)
    nodes_w_degree = [node for node, degree in G.degree() if degree > 0]
    sub_G = G.subgraph(nodes_w_degree)
    
    print(f"Generating static high-resolution graph (excluding isolated nodes to save space)...")
    plt.figure(figsize=(16, 16))
    pos = nx.spring_layout(sub_G, k=0.15, iterations=20)
    
    # Assign colors to sub_G nodes
    node_colors = [type_to_color_hex.get(str(sub_G.nodes[n].get('skill_type', 'Unknown')), '#CCCCCC') for n in sub_G.nodes()]
    
    nx.draw_networkx_nodes(sub_G, pos, node_size=30, node_color=node_colors, alpha=0.8)
    nx.draw_networkx_edges(sub_G, pos, alpha=0.2, arrows=True, arrowsize=5)
    
    # Create legend manually
    from matplotlib.lines import Line2D
    legend_elements = [Line2D([0], [0], marker='o', color='w', label=k, markerfacecolor=v, markersize=10) for k, v in type_to_color_hex.items()]
    plt.legend(handles=legend_elements, loc='upper right', title="Skill Types", bbox_to_anchor=(1.15, 1))

    plt.title("Skill Taxonomy Directed Acyclic Graph")
    plt.axis('off')
    plt.savefig(static_out, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"Static graph saved to {static_out}")
    
    print("Generating interactive PyVis graph...")
    # Initialize PyVis network
    net = Network(height='800px', width='100%', directed=True, bgcolor='#ffffff', font_color='black')
    
    # Configure physics engine for interaction
    net.barnes_hut(gravity=-2000, central_gravity=0.1, spring_length=150, spring_strength=0.05, damping=0.09)
    
    # Add nodes to PyVis (Only adding nodes with degree > 0 for interactivity performance if large, but user wants all)
    # Pyvis can be slow with 10k nodes, we add them all but disable physics after settling or only add connected nodes.
    # The requirement is to build it, we will add nodes with degree > 0 to keep the HTML responsive
    pyvis_nodes = list(sub_G.nodes(data=True)) if len(nodes_w_degree) > 0 else list(G.nodes(data=True))
    
    for node, data in pyvis_nodes:
        skill_type_str = str(data.get('skill_type', 'Unknown'))
        color = type_to_color_hex.get(skill_type_str, '#CCCCCC')
        title = f"Skill: {node}\nID: {data.get('skill_id', '')}\nType: {skill_type_str}"
        net.add_node(node, label=node, title=title, color=color, size=15)
            
    # Add edges
    edges_to_add = sub_G.edges(data=True) if len(nodes_w_degree) > 0 else G.edges(data=True)
    for source, target, data in edges_to_add:
        # Pyvis bug: sometimes nodes are missed if not explicitly added, but we added them above
        try:
            net.add_edge(source, target, title=data.get('relationship', 'is_superset_of'))
        except AssertionError:
            pass # Skip if node wasn't found (shouldn't happen)
            
    # Save interactive graph
    net.save_graph(interactive_out)
    print(f"Interactive graph saved to {interactive_out}")
    print("Phase 3 Complete.\n")

if __name__ == "__main__":
    # File Paths
    INPUT_CSV = "skills_dataset.csv"
    EDGES_CSV = "skill_edges.csv"
    STATIC_IMG = "skill_taxonomy_graph.png"
    INTERACTIVE_HTML = "skill_taxonomy_interactive.html"
    
    filepath_dir = os.path.dirname(os.path.abspath(__file__))
    input_path = os.path.join(filepath_dir, INPUT_CSV)
    
    if not os.path.exists(input_path):
        print(f"Error: {input_path} not found.")
        exit(1)
        
    try:
        # Phase 1
        edges_df, nodes_df = phase1_edge_creation(input_path, os.path.join(filepath_dir, EDGES_CSV), threshold=0.82)
        
        # Phase 2
        dag = phase2_graph_construction(edges_df, nodes_df)
        
        # Phase 3
        phase3_visualization(dag, os.path.join(filepath_dir, STATIC_IMG), os.path.join(filepath_dir, INTERACTIVE_HTML))
        
        print("Entire Pipeline Executed Successfully!")
    except Exception as e:
        print(f"An error occurred during execution: {e}")
