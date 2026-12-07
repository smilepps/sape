import sqlite3
conn = sqlite3.connect(r'C:\ml\sape\db\sape.db')
c = conn.cursor()
c.execute("SELECT name FROM sqlite_master WHERE type='table'")
print(c.fetchall())
conn.close()