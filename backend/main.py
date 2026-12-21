from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from ollama import chat

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class Message(BaseModel):
    role: str
    text: str

class Question(BaseModel):
    message: str
    history: list[Message] = []

@app.post("/chat")
def ask(q: Question):
    # sirf aakhri 10 messages, taaki model pe bojh na pade
    messages = [
        {"role": "assistant" if m.role == "ai" else "user", "content": m.text}
        for m in q.history[-10:]
    ]
    messages.append({"role": "user", "content": q.message})
    res = chat(model="gemma3:1b", messages=messages)
    return {"reply": res.message.content}