import { useEffect, useRef, useState, type FormEvent } from "react";

import { api, type ChatMessage, type ChatSession, type Fact } from "../api";
import { ErrorNote, RowsTable, Spinner } from "../components/ui";
import { fmtCell, fmtRelative } from "../format";
import { useDataset } from "./DatasetLayout";

function suggestions(numeric: string[], categorical: string[]): string[] {
  const out: string[] = [];
  const metric = numeric[numeric.length - 1];
  const dimension = categorical.find((c) => !/(^|_)id$/i.test(c));
  if (metric && dimension) {
    out.push(`Which ${dimension} has the highest ${metric}?`, `What is the total ${metric} by ${dimension}?`);
  }
  if (metric) out.push(`What is the average ${metric}?`);
  out.push("Summarize the dataset", "Are there unusual patterns in the data?");
  if (numeric.length > 1) out.push("Explain the correlation between the numerical variables.");
  return out.slice(0, 6);
}

function Facts({ facts }: { facts: Fact[] }) {
  if (!facts.length) return null;
  return (
    <dl className="mt-3 grid gap-x-4 gap-y-1 rounded-lg bg-paper/80 p-3 text-xs sm:grid-cols-2">
      {facts.map((f, i) => (
        <div key={i} className="flex justify-between gap-2">
          <dt className="text-ink-faint">{f.label}</dt>
          <dd className="text-right font-medium tabular-nums">
            {fmtCell(f.value)}
            {f.method && <span className="ml-1 font-normal text-ink-faint">({f.method})</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function AssistantTab() {
  const { dataset } = useDataset();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  const numeric = dataset.columns.filter((c) => c.kind === "numeric").map((c) => c.name);
  const categorical = dataset.columns.filter((c) => c.kind === "categorical").map((c) => c.name);

  useEffect(() => {
    api.chatSessions(dataset.id).then((r) => {
      setSessions(r.items);
      setSessionId(r.items[0]?.id ?? null);
    });
  }, [dataset.id]);

  useEffect(() => {
    if (!sessionId) {
      setMessages([]);
      return;
    }
    api
      .chatHistory(dataset.id, sessionId)
      .then((r) => setMessages(r.messages))
      .catch((e) => setError(e.message));
  }, [dataset.id, sessionId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy]);

  async function ask(text: string, e?: FormEvent) {
    e?.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    setBusy(true);
    setError(null);
    setQuestion("");
    setMessages((m) => [...m, { id: -Date.now(), role: "user", content: q, created_at: new Date().toISOString(), message_metadata: {} }]);
    try {
      const answer = await api.ask(dataset.id, q, sessionId);
      const history = await api.chatHistory(dataset.id, answer.session_id);
      setMessages(history.messages);
      if (answer.session_id !== sessionId) {
        setSessionId(answer.session_id);
        setSessions((await api.chatSessions(dataset.id)).items);
      }
    } catch (err) {
      setError((err as Error).message);
      setMessages((m) => m.filter((x) => x.id > 0));
      setQuestion(q);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
      <aside className="space-y-2">
        <button type="button" className="btn w-full" onClick={() => setSessionId(null)}>
          New conversation
        </button>
        <ul className="space-y-1" aria-label="Conversations">
          {sessions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSessionId(s.id)}
                aria-current={s.id === sessionId}
                className={`w-full rounded-lg px-3 py-2 text-left text-sm ${s.id === sessionId ? "bg-brand/10 text-brand" : "hover:bg-card"}`}
              >
                <span className="block truncate font-medium">{s.title}</span>
                <span className="text-xs text-ink-faint">{fmtRelative(s.updated_at)}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="card flex min-h-[32rem] min-w-0 flex-col" aria-label="Conversation">
        <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
          {messages.length === 0 && !busy && (
            <div className="mx-auto max-w-xl py-6 text-center">
              <p className="font-semibold">Ask a question about {dataset.original_filename}</p>
              <p className="mt-1 text-sm text-ink-soft">
                Answers are calculated directly from the data with pandas; the method and figures used are shown with each answer.
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {suggestions(numeric, categorical).map((s) => (
                  <button key={s} type="button" className="btn justify-start text-left text-xs" onClick={() => void ask(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) =>
            m.role === "user" ? (
              <p key={m.id} className="brand-gradient ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm px-4 py-2 text-sm text-white">
                {m.content}
              </p>
            ) : (
              <div key={m.id} className="max-w-[92%] rounded-2xl rounded-bl-sm border border-rule bg-card px-4 py-3">
                <p className="text-sm leading-relaxed whitespace-pre-line">{m.content}</p>
                <Facts facts={m.message_metadata.facts ?? []} />
                {m.message_metadata.table && m.message_metadata.table.length > 0 && (
                  <div className="mt-3 max-h-64 overflow-auto rounded-lg border border-rule">
                    <RowsTable columns={Object.keys(m.message_metadata.table[0])} rows={m.message_metadata.table} />
                  </div>
                )}
                <p className="mt-2 text-[11px] text-ink-faint">
                  {m.message_metadata.mode === "calculations_only" ? "Calculated answer" : m.message_metadata.mode ?? ""}
                  {m.message_metadata.columns_used?.length ? ` · columns: ${m.message_metadata.columns_used.join(", ")}` : ""}
                </p>
              </div>
            ),
          )}
          {busy && <Spinner label="Calculating" />}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => void ask(question, e)} className="border-t border-rule p-3">
          <ErrorNote message={error} />
          <div className="flex gap-2">
            <label htmlFor="question" className="sr-only">
              Question
            </label>
            <input
              id="question"
              className="field"
              placeholder="e.g. Which category has the highest revenue?"
              value={question}
              maxLength={2000}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={busy}
            />
            <button type="submit" className="btn btn-primary" disabled={busy || !question.trim()}>
              Ask
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
