import sqlite3
import pandas as pd

with open('schema_output2.txt', 'w', encoding='utf-8') as f:
    conn = sqlite3.connect('bisagn.db')
    cur = conn.cursor()
    cur.execute("SELECT name, sql FROM sqlite_master WHERE type='table';")
    tables = cur.fetchall()

    for t in tables:
        f.write(f"Table: {t[0]}\n")
        f.write(str(t[1]) + "\n")
        f.write('-'*40 + "\n")

    f.write("\n--- CSV Info ---\n")
    pd.set_option('display.max_columns', None)
    df = pd.read_csv('Unified_Role_Skill_Framework.csv', nrows=5)
    f.write("Unified_Role_Skill_Framework.csv columns:\n")
    f.write(str(df.columns) + "\n")
    f.write(str(df.head()) + "\n")
