 KnowSphere AI

**Your Knowledge. Connected. Intelligent.**

An AI chat assistant that runs on your own computer, built with React, FastAPI and Ollama.

> 🚧 Under development

## Features

- Chat with a local AI model (Gemma 3 1B)
- Remembers recent messages until the page is refreshed
- Markdown formatting for answers and code
- Animated knowledge-sphere UI

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| AI | Ollama (`gemma3:1b`) |

## How it works

```
React  →  FastAPI (/chat)  →  Ollama  →  answer back to React
```

## Run locally

You need Python, Node.js and [Ollama](https://ollama.com). Commands are for Windows PowerShell.

```powershell
git clone https://github.com/akash936924-cyber/1.-KnowSphere-AI.git
cd 1.-KnowSphere-AI
ollama pull gemma3:1b
```

**Backend** (terminal 1):

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python -m pip install fastapi uvicorn ollama
.\venv\Scripts\python -m uvicorn main:app --reload
```

**Frontend** (terminal 2):

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API docs are at http://127.0.0.1:8000/docs.

## Roadmap

- [x] Chat with a local AI model
- [x] React chat interface
- [x] Recent message history
- [ ] Custom AI personality (system prompt)
- [ ] Tool calling and AI agent
- [ ] Streaming responses
- [ ] Document upload and RAG (ChromaDB)
- [ ] Persistent chat history (PostgreSQL)
- [ ] MCP server

## Project structure

```
KnowSphere AI/
├── backend/
│   └── main.py          # FastAPI app and /chat endpoint
├── frontend/
│   ├── src/
│   │   ├── App.jsx      # chat screen
│   │   └── index.css    # theme and animation
│   └── vite.config.js
└── README.md
```

## Author

**Aakash Singh** ([@akash936924-cyber](https://github.com/akash936924-cyber))
