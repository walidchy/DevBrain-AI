"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bot,
  Copy,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { api, type SourceFile } from "@/lib/catalog";

type Evidence = {
  id: string;
  fileId: string;
  path: string;
  language: string;
  startLine: number;
  endLine: number;
  hash: string;
  preview: string;
};
type Answer = {
  answer: string;
  model: string;
  provider: string;
  conversation_id: string;
  citations: Evidence[];
  evidence: Evidence[];
};
type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  evidence: Evidence[];
};
type Conversation = {
  id: string;
  title: string;
  model: string;
  messages: Message[];
};

export default function AssistantPanel({
  repo,
  files,
  open,
}: {
  repo: string;
  files: SourceFile[];
  open: (file: SourceFile, span: { start_line: number; end_line: number }) => void;
}) {
  const [status, setStatus] = useState<{available:boolean;models:string[];selected:string;error?:string}>({
    available: false,
    models: [],
    selected: "",
  });
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      setStatus(await api("/" + repo + "/assistant/status"));
      setConversations(await api("/" + repo + "/assistant/conversations"));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => { void load(); }, [repo]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy]);

  function selectConversation(item: Conversation) {
    setConversationId(item.id);
    setMessages(item.messages || []);
  }
  function newConversation() {
    setConversationId(null);
    setMessages([]);
  }
  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const question = String(form.get("question") || "").trim();
    if (!question || busy) return;
    setError("");
    setBusy(true);
    setMessages((old) => [
      ...old,
      { id: crypto.randomUUID(), role: "user", content: question, evidence: [] },
    ]);
    (event.currentTarget.elements.namedItem("question") as HTMLTextAreaElement).value = "";
    try {
      const answer = await api<Answer>(
        "/" + repo + "/assistant",
        "POST",
        {
          question,
          model: model || status.selected,
          conversationId,
        },
      );
      setConversationId(answer.conversation_id);
      setMessages((old) => [
        ...old,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: answer.answer,
          evidence: answer.citations,
        },
      ]);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function removeConversation() {
    if (!conversationId) return;
    try {
      await api("/" + repo + "/assistant/conversations/" + conversationId, "DELETE");
      newConversation();
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <section className="assistant-layout" aria-label="Repository assistant">
      <aside className="assistant-conversations">
        <div className="assistant-actions">
          <button className="button primary" onClick={newConversation}>
            <Plus size={15} /> New conversation
          </button>
        </div>
        <div className="conversation-list">
          {conversations.map((item) => (
            <button
              key={item.id}
              className={item.id === conversationId ? "selected" : ""}
              onClick={() => selectConversation(item)}
            >
              <Bot size={15} />
              <span>{item.title}</span>
            </button>
          ))}
          {!conversations.length && <p className="quiet">No saved conversations.</p>}
        </div>
      </aside>
      <div className="assistant-thread">
        <header className="assistant-toolbar">
          <div>
            <strong>Repository assistant</strong>
            <small>{status.available ? "Local Ollama available" : status.error || "Provider unavailable"}</small>
          </div>
          <label>
            Model
            <select
              value={model || status.selected}
              onChange={(event) => setModel(event.target.value)}
              disabled={!status.available}
            >
              {!status.models.length && <option value="">No local models</option>}
              {status.models.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <button
            className="icon-button"
            title="Refresh provider"
            aria-label="Refresh provider"
            onClick={() => void load()}
          >
            <RefreshCw size={16} />
          </button>
          {conversationId && (
            <button
              className="icon-button"
              title="Delete conversation"
              aria-label="Delete conversation"
              onClick={() => void removeConversation()}
            >
              <Trash2 size={16} />
            </button>
          )}
        </header>
        <div className="assistant-messages" aria-live="polite">
          {!messages.length && (
            <div className="assistant-empty">
              <h2>Ask about this repository</h2>
              <p>Answers use verified indexed source ranges. Source text is never executed.</p>
              <button onClick={() => {
                const input = document.querySelector<HTMLTextAreaElement>('textarea[name="question"]');
                if (input) { input.value = "How does this repository handle authentication?"; input.focus(); }
              }}>How does this repository handle authentication?</button>
            </div>
          )}
          {messages.map((message) => (
            <article className={"assistant-message " + message.role} key={message.id}>
              <strong>{message.role === "user" ? "You" : "Assistant"}</strong>
              <div className="assistant-copy">
                <pre>{message.content}</pre>
              </div>
              {message.role === "assistant" && (
                <>
                  {message.evidence?.length > 0 && (
                    <div className="assistant-citations">
                      <small>Verified citations</small>
                      {message.evidence.map((citation) => {
                        const file = files.find((item) => item.id === citation.fileId);
                        return (
                          <button
                            key={citation.id}
                            disabled={!file}
                            onClick={() => file && open(file, {
                              start_line: citation.startLine,
                              end_line: citation.endLine,
                            })}
                          >
                            [E{citation.id}] {citation.path} · L{citation.startLine}–{citation.endLine}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <button
                    className="icon-button copy-answer"
                    title="Copy answer"
                    aria-label="Copy answer"
                    onClick={() => void navigator.clipboard.writeText(message.content)}
                  >
                    <Copy size={15} />
                  </button>
                </>
              )}
            </article>
          ))}
          {busy && <p role="status" className="assistant-loading">Retrieving evidence and generating a response…</p>}
          {error && <p role="alert" className="notice">{error}</p>}
          <div ref={bottom} />
        </div>
        <form className="assistant-composer" onSubmit={ask}>
          <label htmlFor="assistant-question">Question</label>
          <textarea
            id="assistant-question"
            name="question"
            required
            maxLength={600}
            placeholder="Ask a repository question"
          />
          <button className="button primary" disabled={busy || !status.available}>
            <Send size={15} /> Ask
          </button>
        </form>
      </div>
    </section>
  );
}
