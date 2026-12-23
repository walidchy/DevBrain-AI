"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bot,
  Copy,
  Cpu,
  FileCode2,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { api, type SourceFile } from "@/lib/catalog";
import AnswerText from "./AnswerText";
import { Dialog } from "./Dialog";
import FilePath from "./FilePath";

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

const prompts = [
  "What does this project do, and where does it start?",
  "Which files validate the data that comes in?",
  "How does this repository handle authentication?",
];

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

  const show = (item: Evidence) => {
    const file = files.find((entry) => entry.id === item.fileId);
    return file && file.hash === item.hash
      ? () => open(file, { start_line: item.startLine, end_line: item.endLine })
      : undefined;
  };
  const indexed = knowledge?.totalChunks
    ? knowledge.indexedChunks / knowledge.totalChunks
    : 0;
  return (
    <section
      className="assistant-layout card"
      aria-label="Repository assistant"
    >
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
                  <Layers /> Knowledge index
                  <b>
                    {knowledge.indexedChunks}/{knowledge.totalChunks}
                  </b>
                </span>
                <i aria-hidden="true">
                  <b style={{ width: 100 * indexed + "%" }} />
                </i>
                <small>
                  {knowledge.pendingChunks > 0
                    ? `${knowledge.pendingChunks} chunks pending. Each batch embeds up to 16 locally.`
                    : "Each batch embeds up to 16 chunks locally."}
                </small>
              </>
            ) : (
              <span>Knowledge index status unavailable</span>
            )}
            <button
              className="button compact"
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
              <MessageSquare />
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
            <small data-available={status.available}>
              <Cpu />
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
              <Bot />
              <h2>Ask about this repository</h2>
              <p>
                Answers can cite indexed source ranges. Check each citation;
                retrieved passages do not automatically support every generated
                claim.
              </p>
              <div className="suggestions">
                {prompts.map((prompt) => (
                  <button
                    key={prompt}
                    className="button"
                    disabled={conversationBusy}
                    onClick={() => {
                      setQuestion(prompt);
                      composer.current?.focus();
                    }}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((message) => (
            <article
              className={"assistant-message " + message.role}
              key={message.id}
            >
              <strong>{message.role === "user" ? "You" : "Assistant"}</strong>
              {message.role === "user" ? (
                <p>{message.content}</p>
              ) : (
                <AnswerText
                  text={message.content}
                  cite={(marker) => {
                    const item = message.evidence?.find(
                      ({ id }) => "E" + id === marker || id === marker,
                    );
                    return item && show(item);
                  }}
                />
              )}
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
                        const go = show(citation);
                        return (
                          <button key={citation.id} disabled={!go} onClick={go}>
                            <FileCode2 />
                            <b>[E{citation.id}]</b>{" "}
                            <FilePath path={citation.path} />
                            <small>
                              L{citation.startLine}–{citation.endLine}
                            </small>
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
                        const go = show(source);
                        return (
                          <article key={source.id}>
                            <button disabled={!go} onClick={go}>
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
              <i aria-hidden="true" />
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
