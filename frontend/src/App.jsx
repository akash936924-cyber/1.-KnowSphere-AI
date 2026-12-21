import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";

const IDEAS = [
  "RAG kya hota hai? Aasaan bhasha mein samjhao",
  "FastAPI ka ek chhota example do",
  "DSA padhne ka 7 din ka plan banao",
];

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
      const res = await fetch("http://127.0.0.1:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, history: messages }),
      });
      if (!res.ok) throw new Error();
      answer = (await res.json()).reply;
    } catch {
      answer = "Jawab nahi aa paya. Backend aur Ollama chalu hain ya nahi, check karo.";
    }
    setMessages((old) => [...old, { role: "ai", text: answer }]);
    setLoading(false);
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <div className="flex items-center gap-3">
          <Orb small />
          <span className="display text-lg font-semibold">KnowSphere AI</span>
        </div>
        <button
          onClick={() => setMessages([])}
          disabled={loading}
          className="rounded-full border border-white/20 px-4 py-1.5 text-sm hover:bg-white/10 disabled:opacity-40"
        >
          New chat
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
  );
}
