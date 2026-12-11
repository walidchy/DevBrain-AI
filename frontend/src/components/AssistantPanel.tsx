"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, Copy, Plus, RefreshCw, Send, Trash2 } from "lucide-react";
import { api, type SourceFile } from "@/lib/catalog";
import { Dialog } from "./Dialog";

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
  sources?: Evidence[];
};
type Conversation = {
  id: string;
  title: string;
  model: string;
  messages: Message[];
};
type Knowledge = {
  model: string;
  dimensions: number;
  totalChunks: number;
  indexedChunks: number;
  pendingChunks: number;
};

export default function AssistantPanel({
  repo,
  files,
  open,
}: {
  repo: string;
  files: SourceFile[];
  open: (
    file: SourceFile,
    span: { start_line: number; end_line: number },
  ) => void;
}) {
  const [status, setStatus] = useState<{
    available: boolean;
    models: string[];
    selected: string;
    error?: string;
  }>({
    available: false,
    models: [],
    selected: "",
  });
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [model, setModel] = useState("");
  const [knowledge, setKnowledge] = useState<Knowledge | null>(null);
  const [busy, setBusy] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState("");
  const composer = useRef<HTMLTextAreaElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const selectedModel = status.models.includes(model)
    ? model
    : status.models.includes(status.selected)
      ? status.selected
      : (status.models[0] ?? "");
  const conversationBusy = busy || deleting;

  async function load() {
    try {
      const [provider, history, indexState] = await Promise.all([
        api<{
          available: boolean;
          models: string[];
          selected: string;
          error?: string;
        }>("/" + repo + "/assistant/status"),
        api<Conversation[]>("/" + repo + "/assistant/conversations"),
        api<Knowledge>("/" + repo + "/assistant/knowledge"),
      ]);
      setStatus(provider);
      setConversations(history);
      setKnowledge(indexState);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
  }, [repo]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy]);

  function selectConversation(item: Conversation) {
    setConversationId(item.id);
    setMessages(item.messages || []);
    setError("");
    setCopyFeedback("");
  }
  function newConversation() {
    setConversationId(null);
    setMessages([]);
    setError("");
    setCopyFeedback("");
  }
  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitted = question.trim();
    if (!submitted || conversationBusy || !status.available || !selectedModel)
      return;
    setError("");
    setBusy(true);
    try {
      const answer = await api<Answer>("/" + repo + "/assistant", "POST", {
        question: submitted,
        model: selectedModel,
        conversationId,
      });
      setConversationId(answer.conversation_id);
      setMessages((old) => [
        ...old,
        {
          id: crypto.randomUUID(),
          role: "user",
          content: submitted,
          evidence: [],
        },
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: answer.answer,
          evidence: answer.citations,
          sources: answer.evidence,
        },
      ]);
      setQuestion("");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function removeConversation() {
    if (!conversationId || conversationBusy) return;
    setDeleting(true);
    setError("");
    try {
      await api(
        "/" + repo + "/assistant/conversations/" + conversationId,
        "DELETE",
      );
      newConversation();
      setConfirmDelete(false);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  async function indexKnowledge() {
    setIndexing(true);
    setError("");
    try {
      setKnowledge(
        await api<Knowledge & { indexedThisRun: number }>(
          "/" + repo + "/assistant/index",
          "POST",
          {},
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIndexing(false);
    }
  }

  return (
    <section className="assistant-layout" aria-label="Repository assistant">
      <aside className="assistant-conversations">
        <div className="assistant-actions">
          <button
            className="button primary"
            disabled={conversationBusy}
            onClick={newConversation}
          >
            <Plus size={15} /> New conversation
          </button>
          <div className="knowledge-status">
            {knowledge ? (
              <>
                <span>
                  Knowledge index · {knowledge.indexedChunks}/
                  {knowledge.totalChunks} chunks
                  {knowledge.pendingChunks > 0 &&
                    ` · ${knowledge.pendingChunks} pending`}
                </span>
                <small>Each batch embeds up to 16 chunks locally.</small>
              </>
            ) : (
              <span>Knowledge index status unavailable</span>
            )}
            <button
              className="button"
              onClick={() => void indexKnowledge()}
              disabled={indexing || !knowledge?.pendingChunks}
            >
              {indexing
                ? "Embedding batch…"
                : knowledge &&
                    knowledge.totalChunks > 0 &&
                    !knowledge.pendingChunks
                  ? "Knowledge up to date"
                  : knowledge?.indexedChunks
                    ? "Continue indexing"
                    : "Index knowledge"}
            </button>
          </div>
        </div>
        <div className="conversation-list">
          {conversations.map((item) => (
            <button
              key={item.id}
              className={item.id === conversationId ? "selected" : ""}
              aria-pressed={item.id === conversationId}
              disabled={conversationBusy}
              onClick={() => selectConversation(item)}
            >
              <Bot size={15} />
              <span>{item.title}</span>
            </button>
          ))}
          {!conversations.length && (
            <p className="quiet">No saved conversations.</p>
          )}
        </div>
      </aside>
      <div className="assistant-thread">
        <header className="assistant-toolbar">
          <div>
            <strong>Repository assistant</strong>
            <small>
              {status.available
                ? "Local Ollama available"
                : status.error || "Provider unavailable"}
            </small>
          </div>
          <label>
            Model
            <select
              value={selectedModel}
              onChange={(event) => setModel(event.target.value)}
              disabled={!status.available || conversationBusy || !selectedModel}
            >
              {!status.models.length && (
                <option value="">No local models</option>
              )}
              {status.models.map((item) => (
                <option key={item}>{item}</option>
              ))}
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
              disabled={conversationBusy}
              onClick={() => {
                setError("");
                setConfirmDelete(true);
              }}
            >
              <Trash2 size={16} />
            </button>
          )}
        </header>
        <div className="assistant-messages" aria-live="polite">
          {!messages.length && (
            <div className="assistant-empty">
              <h2>Ask about this repository</h2>
              <p>
                Answers can cite indexed source ranges. Check each citation;
                retrieved passages do not automatically support every generated
                claim.
              </p>
              <button
                disabled={conversationBusy}
                onClick={() => {
                  setQuestion(
                    "How does this repository handle authentication?",
                  );
                  composer.current?.focus();
                }}
              >
                How does this repository handle authentication?
              </button>
            </div>
          )}
          {messages.map((message) => (
            <article
              className={"assistant-message " + message.role}
              key={message.id}
            >
              <strong>{message.role === "user" ? "You" : "Assistant"}</strong>
              <div className="assistant-copy">
                <pre>{message.content}</pre>
              </div>
              {message.role === "assistant" && (
                <>
                  {message.evidence?.length > 0 && (
                    <div className="assistant-citations">
                      <strong>
                        {message.sources
                          ? "Sources named by the model (location only)"
                          : "Stored references · citation provenance unavailable"}
                      </strong>
                      {message.evidence.map((citation) => {
                        const file = files.find(
                          (item) => item.id === citation.fileId,
                        );
                        return (
                          <button
                            key={citation.id}
                            disabled={!file || file.hash !== citation.hash}
                            onClick={() =>
                              file &&
                              open(file, {
                                start_line: citation.startLine,
                                end_line: citation.endLine,
                              })
                            }
                          >
                            [E{citation.id}] {citation.path} · L
                            {citation.startLine}–{citation.endLine}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {!message.evidence?.length && (
                    <p className="assistant-uncited" role="status">
                      This answer did not cite any sources. Treat its claims as
                      unverified.
                    </p>
                  )}
                  {!!message.sources?.length && (
                    <details className="assistant-sources">
                      <summary>
                        Retrieved evidence (not necessarily cited) ·{" "}
                        {message.sources.length}
                      </summary>
                      {message.sources.map((source) => {
                        const file = files.find(
                          (item) => item.id === source.fileId,
                        );
                        return (
                          <article key={source.id}>
                            <button
                              disabled={!file || file.hash !== source.hash}
                              onClick={() =>
                                file &&
                                open(file, {
                                  start_line: source.startLine,
                                  end_line: source.endLine,
                                })
                              }
                            >
                              [E{source.id}] {source.path} · L{source.startLine}
                              –{source.endLine}
                            </button>
                            <pre>{source.preview}</pre>
                          </article>
                        );
                      })}
                    </details>
                  )}
                  <button
                    className="icon-button copy-answer"
                    title="Copy answer"
                    aria-label="Copy answer"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(message.content);
                        setCopyFeedback("Answer copied.");
                      } catch {
                        setCopyFeedback("Clipboard unavailable.");
                      }
                    }}
                  >
                    <Copy size={15} />
                  </button>
                </>
              )}
            </article>
          ))}
          {busy && (
            <p role="status" className="assistant-loading">
              Retrieving evidence and generating a response…
            </p>
          )}
          {error && !confirmDelete && (
            <p role="alert" className="notice">
              {error}
            </p>
          )}
          {copyFeedback && <p role="status">{copyFeedback}</p>}
          <div ref={bottom} />
        </div>
        <form className="assistant-composer" onSubmit={ask}>
          <label htmlFor="assistant-question">Question</label>
          <textarea
            ref={composer}
            id="assistant-question"
            name="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            readOnly={conversationBusy}
            required
            maxLength={600}
            placeholder="Ask a repository question"
          />
          <button
            className="button primary"
            disabled={
              conversationBusy ||
              !status.available ||
              !selectedModel ||
              !question.trim()
            }
          >
            <Send size={15} /> Ask
          </button>
        </form>
      </div>
      {confirmDelete && (
        <Dialog
          title="Delete conversation"
          onClose={() => {
            if (!deleting) setConfirmDelete(false);
          }}
        >
          <div className="dialog-body">
            <p>
              Delete this conversation and its saved messages from the local
              catalog?
            </p>
            {error && <p role="alert">{error}</p>}
            <div className="hero-actions">
              <button
                className="button"
                data-dialog-initial-focus
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
              >
                Keep conversation
              </button>
              <button
                className="button danger"
                disabled={deleting}
                onClick={() => void removeConversation()}
              >
                Confirm delete
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}
