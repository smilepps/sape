import sqlite3
conn = sqlite3.connect(r'C:\ml\sape\db\sape.db')
c = conn.cursor()
c.execute("SELECT id, host, title, brand, topics FROM sites WHERE host = 'xn---24-5cdkt0dfvpe9b.xn--p1ai'")
print(c.fetchall())
conn.close()