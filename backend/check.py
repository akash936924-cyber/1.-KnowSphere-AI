import os
from dotenv import load_dotenv
load_dotenv()

# 1. Database
try:
    import psycopg
    psycopg.connect(host="localhost", user="postgres",
                    password=os.environ["DB_PASSWORD"], dbname="knowsphere",
                    connect_timeout=5).close()
    print("DATABASE: connected ✅")
except Exception as e:
    print("DATABASE: fail ❌ ->", str(e).strip().splitlines()[-1])

# 2. Gemini
try:
    from google import genai
    client = genai.Client()
    r = client.models.generate_content(
        model=os.environ["GEMINI_MODEL"], contents="Say OK")
    print("GEMINI: connected ✅ ->", r.text.strip()[:40])
except Exception as e:
    print("GEMINI: fail ❌ ->", str(e)[:200])