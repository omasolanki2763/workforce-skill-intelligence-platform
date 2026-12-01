import os
import pandas as pd
from rich.console import Console
from rich.table import Table
from rich import box

import sys

def display_skill_gap_matrix():
    # Force utf-8 encoding for Windows terminals
    console = Console(file=sys.stdout)
    
    # Determine which file to use
    file_to_load = "Workforce_Skill_Gap_Matrix_v2.csv"
    if not os.path.exists(file_to_load):
        file_to_load = "Workforce_Skill_Gap_Matrix.csv"
        
    if not os.path.exists(file_to_load):
        console.print(f"[red]Error: Neither Workforce_Skill_Gap_Matrix_v2.csv nor Workforce_Skill_Gap_Matrix.csv found.[/red]")
        return
        
    try:
        df = pd.read_csv(file_to_load)
    except Exception as e:
        console.print(f"[red]Error reading CSV: {e}[/red]")
        return
        
    # We will display a nice summary matrix in the terminal
    # Selecting columns that fit nicely
    display_cols = ['Employee_Name', 'Current_Role', 'Skill_Deficiency_Score', 'Employee_Readiness_%', 'Training_Recommendations']
    
    # Drop rows with missing values in important columns just for safe display
    df_display = df.dropna(subset=['Employee_Name']).head(15) # Show top 15 rows
    
    # Create Rich Table
    table = Table(
        title="🏢 Workforce Skill Gap Matrix (Terminal View)",
        box=box.ROUNDED,
        header_style="bold cyan",
        title_style="bold magenta",
        show_lines=True
    )
    
    table.add_column("Employee", style="bold white")
    table.add_column("Current Role", style="dim")
    table.add_column("Readiness %", justify="center", style="bold green")
    table.add_column("Existing Skills", style="cyan", max_width=40)
    table.add_column("Missing Skills (Training Needed)", style="yellow", max_width=40)
    
    for _, row in df_display.iterrows():
        # Handle NA 
        exist = str(row['Existing_Skills'])
        if exist == 'nan' or not exist.strip():
            exist = "[dim]None mapped[/dim]"
            
        missing = str(row['Training_Recommendations'])
        if missing == 'nan' or not missing.strip():
            missing = "[green]Fully Equipped[/green]"
            
        readiness = float(row['Employee_Readiness_%'])
        if readiness >= 80:
            readiness_str = f"[green]{readiness}%[/green]"
        elif readiness >= 50:
            readiness_str = f"[yellow]{readiness}%[/yellow]"
        else:
            readiness_str = f"[red]{readiness}%[/red]"
            
        score = int(row['Skill_Deficiency_Score']) if pd.notna(row['Skill_Deficiency_Score']) else 0
        score_str = f"[red]{score}[/red]" if score > 0 else "[green]0[/green]"
        
        table.add_row(
            str(row['Employee_Name']),
            str(row['Current_Role']),
            readiness_str,
            exist,
            missing
        )
        
    console.print("\n")
    console.print(table)
    console.print(f"\n[dim]Showing top 15 employees. Full dataset contains {len(df)} records. Saved in {file_to_load}.[/dim]\n")

if __name__ == "__main__":
    display_skill_gap_matrix()
