import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";

const IDEAS = [
  "RAG kya hota hai? Aasaan bhasha mein samjhao",
  "FastAPI ka ek chhota example do",
  "DSA padhne ka 7 din ka plan banao",
];

const API = "http://127.0.0.1:8000";

function Orb({ small }) {
  return (
    <div className={small ? "orb orb-small" : "orb"} aria-hidden="true">
      <span /><span /><span />
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const end = useRef(null);

  const [chats, setChats] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [menu, setMenu] = useState(false); // mobile pe sidebar

  async function loadChats() {
    try {
      const res = await fetch(`${API}/chats`);
      if (res.ok) setChats(await res.json());
    } catch {
      // backend band hai: list jaisi hai waisi rahegi
    }
  }

  useEffect(() => {
    loadChats();
  }, []);

  async function openChat(id) {
    if (loading) return;
    try {
      const res = await fetch(`${API}/chats/${id}`);
      if (!res.ok) return;
      setMessages(await res.json());
      setChatId(id);
      setMenu(false);
    } catch {
      alert("Chat nahi khuli. Backend check karo.");
    }
  }

  function newChat() {
    setChatId(null);
    setMessages([]);
    setMenu(false);
  }

  async function removeChat(id) {
    if (!window.confirm("Ye chat delete karni hai?")) return;
    try {
      const res = await fetch(`${API}/chats/${id}`, { method: "DELETE" });
      if (!res.ok) return;
      if (id === chatId) newChat();
      loadChats();
    } catch {
      alert("Chat delete nahi hui. Backend check karo.");
    }
  }

  // naya message aate hi neeche scroll
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text = input) {
    const question = text.trim();
    if (!question || loading) return;
    setMessages((old) => [...old, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    let answer;
    try {
      const res = await fetch(`${API}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, chat_id: chatId }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      answer = data.reply;
      setChatId(data.chat_id);
      loadChats();
    } catch {
      answer = "Jawab nahi aa paya. Backend aur Ollama chalu hain ya nahi, check karo.";
    }
    setMessages((old) => [...old, { role: "ai", text: answer }]);
    setLoading(false);
  }

  return (
    <div className="flex h-dvh">
      <aside
        className={`${menu ? "flex" : "hidden"} w-64 shrink-0 flex-col border-r border-white/10 p-3 md:flex`}
      >
        <button onClick={newChat} disabled={loading} className="chip disabled:opacity-40">
          + New chat
        </button>
        <nav className="mt-4 flex-1 overflow-y-auto">
          {chats.map((c) => (
            <div
              key={c.id}
              className={`mb-1 flex items-center rounded-xl ${c.id === chatId ? "bg-white/15" : "hover:bg-white/5"}`}
            >
              <button
                onClick={() => openChat(c.id)}
                disabled={loading}
                className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm"
              >
                {c.title}
              </button>
              <button
                onClick={() => removeChat(c.id)}
                disabled={loading}
                aria-label={`Delete ${c.title}`}
                className="px-3 py-2 text-white/50 hover:text-red-300"
              >
                ✕
              </button>
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <div className="flex items-center gap-3">
          <Orb small />
          <span className="display text-lg font-semibold">KnowSphere AI</span>
        </div>
        <button onClick={() => setMenu(!menu)} className="chip md:hidden">
          Chats
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4">
        <div className="mx-auto max-w-3xl py-8">
          {messages.length === 0 ? (
            <section className="flex flex-col items-center text-center">
              <Orb />
              <h1 className="display mt-8 text-4xl font-semibold sm:text-5xl">
                Aaj kya jaanna hai?
              </h1>
              <p className="mt-3 text-indigo-200/80">Your Knowledge. Connected. Intelligent.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {IDEAS.map((idea) => (
                  <button key={idea} onClick={() => send(idea)} className="chip">
                    {idea}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="mb-6 flex justify-end">
                  <p className="bubble max-w-[80%] whitespace-pre-wrap">{m.text}</p>
                </div>
              ) : (
                <div key={i} className="mb-8 flex gap-3">
                  <Orb small />
                  <div className="md min-w-0 flex-1">
                    <Markdown>{m.text}</Markdown>
                  </div>
                </div>
              )
            )
          )}
          {loading && (
            <div className="flex items-center gap-3 text-indigo-200" role="status">
              <Orb small /> Soch raha hoon...
            </div>
          )}
          <div ref={end} />
        </div>
      </main>

      <footer className="px-4 pb-5">
        <div className="composer mx-auto flex max-w-3xl items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && send()}
            placeholder="Apna sawal likho"
            aria-label="Apna sawal likho"
            className="min-w-0 flex-1 bg-transparent px-4 py-2 outline-none"
          />
          <button
            onClick={() => send()}
            disabled={loading || !input.trim()}
            className="rounded-full bg-amber-300 px-5 py-2 font-semibold text-indigo-950 disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </footer>
      </div>
    </div>
  );
}
