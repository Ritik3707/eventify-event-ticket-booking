import sqlite3
import json

conn = sqlite3.connect("prisma/dev.db")
conn.row_factory = sqlite3.Row

data = {}

for table in ["User", "Event", "Booking"]:
    rows = conn.execute(f'SELECT * FROM "{table}"').fetchall()
    data[table] = [dict(row) for row in rows]

with open("sqlite-export.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)

print("Export successful!")
for table, rows in data.items():
    print(f"{table}: {len(rows)} records")

conn.close()
