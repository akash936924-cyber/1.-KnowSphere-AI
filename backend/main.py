import os

from dotenv import load_dotenv

load_dotenv(override=True)  # backend/.env file ki value sabse upar rahegi

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ollama import chat
from pydantic import BaseModel
from sqlalchemy import URL, ForeignKey, Text, create_engine, delete, select, text, update
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

from tools import calculator, get_current_time, get_weather

# ---------- AI model ----------
# Gemini tabhi chalega jab library, key aur model naam teeno mile; warna Ollama
try:
    from google import genai
    from google.genai import types
except ImportError:
    genai = None

GEMINI_KEY = os.environ.get("GEMINI_API_KEY")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL")
gemini = genai.Client(api_key=GEMINI_KEY) if genai and GEMINI_KEY and GEMINI_MODEL else None

# ---------- Database ----------
# password code mein nahi likhte, warna GitHub pe chala jayega
db_url = URL.create(
    "postgresql+psycopg",
    username="postgres",
    password=os.environ["DB_PASSWORD"],
    host="localhost",
    port=5432,
    database="knowsphere",
)
engine = create_engine(db_url)

class Base(DeclarativeBase):
    pass

class Chat(Base):                 # har nayi chat ki ek row
    __tablename__ = "chats"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str]

class Message(Base):              # ye class = ek table
    __tablename__ = "messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    role: Mapped[str]             # "user" ya "ai"
    text: Mapped[str] = mapped_column(Text)
    chat_id: Mapped[int | None] = mapped_column(ForeignKey("chats.id"))

Base.metadata.create_all(engine)  # table na ho to bana do

# purani messages table mein chat_id column jodo
with engine.begin() as conn:
    conn.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS chat_id INTEGER REFERENCES chats(id)"))

# purane messages ko ek chat mein daalo, taaki wo gum na hon
with Session(engine) as db:
    if db.scalar(select(Message.id).where(Message.chat_id.is_(None)).limit(1)):
        old = Chat(title="Purani chat")
        db.add(old)
        db.flush()
        db.execute(update(Message).where(Message.chat_id.is_(None)).values(chat_id=old.id))
        db.commit()

# ---------- API ----------
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

SYSTEM = (
    "You are KnowSphere AI, a friendly study assistant. "
    "Reply in the user's language, in short and simple words. "
    "If you are not sure, say so."
)

def gemini_reply(messages):
    contents = [
        types.Content(
            role="model" if m["role"] == "assistant" else "user",
            parts=[types.Part(text=m["content"])],
        )
        for m in messages if m["role"] != "system"
    ]
    res = gemini.models.generate_content(
        model=GEMINI_MODEL,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM,
            tools=[calculator, get_current_time, get_weather],  # Gemini zaroorat pe inhe chalata hai
        ),
    )
    return res.text

def get_reply(messages):
    if gemini:
        try:
            return gemini_reply(messages)
        except Exception as e:     # limit khatam, net band, galat model...
            print("Gemini fail hua, Ollama chal raha hai:", str(e)[:200])
    return chat(model="gemma3:1b", messages=messages).message.content

class Question(BaseModel):
    message: str
    chat_id: int | None = None    # None matlab nayi chat

@app.get("/chats")
def list_chats():
    with Session(engine) as db:
        rows = db.scalars(select(Chat).order_by(Chat.id.desc())).all()
        return [{"id": c.id, "title": c.title} for c in rows]

@app.get("/chats/{chat_id}")
def get_messages(chat_id: int):
    with Session(engine) as db:
        query = select(Message).where(Message.chat_id == chat_id).order_by(Message.id)
        return [{"role": m.role, "text": m.text} for m in db.scalars(query)]

@app.delete("/chats/{chat_id}")
def delete_chat(chat_id: int):
    with Session(engine) as db:
        db.execute(delete(Message).where(Message.chat_id == chat_id))
        db.execute(delete(Chat).where(Chat.id == chat_id))
        db.commit()
    return {"ok": True}

@app.post("/chat")
def ask(q: Question):
    with Session(engine) as db:
        if q.chat_id is not None and db.get(Chat, q.chat_id) is None:
            raise HTTPException(404, "Chat nahi mili")

        # sirf isi chat ke aakhri 10 messages
        rows = []
        if q.chat_id is not None:
            query = select(Message).where(Message.chat_id == q.chat_id)
            rows = db.scalars(query.order_by(Message.id.desc()).limit(10)).all()
        messages = [{"role": "system", "content": SYSTEM}]
        for m in reversed(rows):
            role = "assistant" if m.role == "ai" else "user"
            messages.append({"role": role, "content": m.text})
        messages.append({"role": "user", "content": q.message})

        reply = get_reply(messages)

        chat_id = q.chat_id
        if chat_id is None:       # pehla message hi chat ka naam banta hai
            new = Chat(title=q.message[:40])
            db.add(new)
            db.flush()
            chat_id = new.id
        db.add_all([
            Message(role="user", text=q.message, chat_id=chat_id),
            Message(role="ai", text=reply, chat_id=chat_id),
        ])
        db.commit()
    return {"reply": reply, "chat_id": chat_id}
