import pandas as pd
import networkx as nx
import matplotlib.pyplot as plt
import json

class SkillTaxonomyEngine:
    def __init__(self, skills_csv_path="skills_dataset.csv"):
        self.skills_df = pd.read_csv(skills_csv_path)
        self.graph = nx.DiGraph()
        self._build_graph()

    def _build_graph(self):
        """
        Constructs the Directed Graph.
        Nodes are skill names.
        Edges are (Parent, Child), indicating Superset -> Subset.
        """
        for _, row in self.skills_df.iterrows():
            skill = row['skill_name']
            skill_type = row['skill_type']
            parent = row['parent_skill']
            
            # Add node with attributes
            self.graph.add_node(skill, type=skill_type)
            
            # Add directed edge if there is a parent
            if pd.notna(parent) and parent != "":
                self.graph.add_edge(parent, skill)
                
        print(f"✅ Taxonomy Graph built: {self.graph.number_of_nodes()} nodes, {self.graph.number_of_edges()} edges.")

    def visualize_taxonomy(self, output_file="taxonomy_graph.png"):
        """
        Creates a basic Matplotlib rendering of the tree.
        """
        plt.figure(figsize=(16, 10))
        # Use a hierarchical layout (multipartite or spring)
        pos = nx.spring_layout(self.graph, k=0.5, iterations=50)
        
        # Color code by node type
        color_map = []
        for node in self.graph:
            node_type = self.graph.nodes[node].get('type', 'Other')
            if node_type == 'Technical': color_map.append('lightblue')
            elif node_type == 'Soft': color_map.append('lightgreen')
            elif node_type == 'Domain': color_map.append('lightcoral')
            elif node_type == 'Management': color_map.append('plum')
            else: color_map.append('lightgray')

        nx.draw(self.graph, pos, node_color=color_map, with_labels=True, 
                node_size=2000, font_size=8, font_weight="bold",
                arrows=True, arrowsize=15, edge_color="gray")
                
        plt.title("Skill Taxonomy Hierarchy (Parent -> Child)", fontsize=16)
        plt.savefig(output_file, format="PNG", bbox_inches="tight")
        print(f"✅ Visualization saved to {output_file}")
        
    def get_subsets(self, skill_name):
        """
        Returns all descendants (more specific subsets) of a given skill.
        Example: Python -> Pandas, Numpy, Django
        """
        if skill_name not in self.graph:
            return set()
        return set(nx.descendants(self.graph, skill_name))

    def get_supersets(self, skill_name):
        """
        Returns all ancestors (broader supersets) of a given skill.
        Example: Pandas -> Python, Programming
        """
        if skill_name not in self.graph:
            return set()
        return set(nx.ancestors(self.graph, skill_name))
        
    def get_siblings(self, skill_name):
        """
        Returns transferable sibling skills (skills sharing the same immediate parent).
        Example: Hadoop -> Spark (both under Big Data).
        """
        if skill_name not in self.graph:
            return set()
        
        parents = list(self.graph.predecessors(skill_name))
        siblings = set()
        for parent in parents:
            children = list(self.graph.successors(parent))
            for child in children:
                if child != skill_name:
                    siblings.add(child)
        return siblings

    def export_to_json(self, output_file="taxonomy.json"):
        """
        Exports the graph data to JSON format, suitable for D3.js
        """
        data = nx.node_link_data(self.graph)
        with open(output_file, 'w') as f:
            json.dump(data, f, indent=4)
        print(f"✅ JSON exported to {output_file}")

# Interactive Test Block
if __name__ == "__main__":
    print("🚀 Initializing Taxonomy Engine...")
    engine = SkillTaxonomyEngine()
    
    # Run the visualizer
    engine.visualize_taxonomy()
    
    # Export for web (D3.js)
    engine.export_to_json()
    
    # Quick diagnostics
    test_skill = "Python"
    print(f"\n--- Diagnostics for '{test_skill}' ---")
    print(f"Supersets (Broader Knowledge): {engine.get_supersets(test_skill)}")
    print(f"Subsets (Specific Tools): {engine.get_subsets(test_skill)}")
    print(f"Siblings (Transferable): {engine.get_siblings(test_skill)}")
    
    test_skill2 = "Hadoop"
    print(f"\n--- Diagnostics for '{test_skill2}' ---")
    print(f"Supersets (Broader Knowledge): {engine.get_supersets(test_skill2)}")
    print(f"Subsets (Specific Tools): {engine.get_subsets(test_skill2)}")
    print(f"Siblings (Transferable): {engine.get_siblings(test_skill2)}")
