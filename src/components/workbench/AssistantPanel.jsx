import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Eye,
  Library,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
} from 'lucide-react';
import { api } from '../../api.js';

const PASSAGE_PROMPTS = [
  {
    label: 'Apply Book Concepts',
    prompt: 'Pick the relevant hermeneutical concepts or interpretation principles from my uploaded books and apply them directly to these Bible verses, citing both the book sources and Bible translations.',
  },
  {
    label: 'Compare Available Bibles',
    prompt: 'Compare how the available Bible translations render this passage and highlight key wording differences strictly from the texts.',
  },
  {
    label: 'Summarize Uploaded Books',
    prompt: 'What do my uploaded books say related to this passage or its themes? Cite specific sources and page numbers only.',
  },
  {
    label: 'Key Terms in Passage',
    prompt: 'List the key repeated words, contrasts, and logical connectors directly observable in the available Bible texts for this passage.',
  },
];

const BOOKS_ONLY_PROMPTS = [
  {
    label: 'Summarize Books',
    prompt: 'Summarize the main thesis and key points found in these uploaded book excerpts, citing each source.',
  },
  {
    label: 'Interpretation Rules',
    prompt: 'What rules or principles of biblical interpretation are taught in my uploaded books? Cite sources and page numbers.',
  },
  {
    label: 'Compare Authors',
    prompt: 'Compare what the uploaded books say about language, context, or literal interpretation.',
  },
  {
    label: 'Common Mistakes',
    prompt: 'What interpretive errors or fallacies do my uploaded books warn against?',
  },
];

export default function AssistantPanel({
  bookNumber,
  bookName,
  chapter,
  selectedRange,
  translation,
  libraryBooks,
  onOpenBookReader,
}) {
  const [status, setStatus] = useState(null);
  const [selectedModel, setSelectedModel] = useState('');
  const [thinkMode, setThinkMode] = useState(false);
  const [scope, setScope] = useState('both'); // 'books_only' | 'both'
  const [bookFilter, setBookFilter] = useState('');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const stickToBottomRef = useRef(true);

  const studyBooks = libraryBooks.filter((b) => b.category !== 'bible_pdf');
  const displayBooks = studyBooks.length > 0 ? studyBooks : libraryBooks;

  const checkStatus = async () => {
    try {
      const s = await api.getAssistantStatus();
      setStatus(s);
      if (s.selectedModel) {
        setSelectedModel((prev) => prev || s.selectedModel);
      }
    } catch {
      setStatus({ connected: false, error: 'Unable to query backend Ollama status' });
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !stickToBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distanceFromBottom < 80;
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  const sendPrompt = async (textToSend) => {
    const q = (textToSend ?? prompt).trim();
    if (!q || loading) return;

    const selectedBookObj = displayBooks.find((b) => String(b.id) === String(bookFilter));
    const scopeLabel =
      scope === 'books_only'
        ? selectedBookObj
          ? `Book: ${selectedBookObj.title}`
          : 'Books Only'
        : `${bookName} ${chapter}:${selectedRange.start}${
            selectedRange.end > selectedRange.start ? `-${selectedRange.end}` : ''
          }`;

    const userMsg = { role: 'user', text: q, passage: scopeLabel };
    const assistantIndex = messages.length + 1;
    stickToBottomRef.current = true;

    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        role: 'assistant',
        text: '',
        thinking: '',
        model: selectedModel || 'Ollama',
        citations: [],
        contextPreview: '',
        audit: null,
      },
    ]);
    if (!textToSend) setPrompt('');
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await api.streamAssistant(
        {
          prompt: q,
          scope,
          ...(scope === 'both'
            ? {
                bookNumber,
                chapter,
                verseStart: selectedRange.start,
                verseEnd: selectedRange.end,
                translation,
              }
            : {}),
          model: selectedModel || undefined,
          thinkMode,
          bookIdFilter: bookFilter ? Number(bookFilter) : null,
        },
        {
          signal: controller.signal,
          onEvent: (ev) => {
            setMessages((prev) => {
              const next = [...prev];
              const current = next[assistantIndex];
              if (!current) return prev;

              if (ev.type === 'meta') {
                next[assistantIndex] = {
                  ...current,
                  model: ev.model || current.model,
                  citations: ev.citations || [],
                  contextPreview: ev.contextPreview || '',
                };
              } else if (ev.type === 'thinking') {
                next[assistantIndex] = {
                  ...current,
                  thinking: (current.thinking || '') + (ev.text || ''),
                };
              } else if (ev.type === 'token') {
                next[assistantIndex] = {
                  ...current,
                  text: (current.text || '') + (ev.text || ''),
                };
              } else if (ev.type === 'audit') {
                next[assistantIndex] = {
                  ...current,
                  audit: ev.audit,
                };
              } else if (ev.type === 'error') {
                next[assistantIndex] = {
                  ...current,
                  role: 'error',
                  text: ev.error || 'Unknown Ollama error',
                  citations: ev.citations || current.citations || [],
                };
              }
              return next;
            });
          },
        }
      );
    } catch (err) {
      if (err.name === 'AbortError') {
        setMessages((prev) => {
          const next = [...prev];
          const current = next[assistantIndex];
          if (current && !current.text) {
            next[assistantIndex] = { ...current, text: '_(Generation stopped)_' };
          }
          return next;
        });
      } else {
        setMessages((prev) => {
          const next = [...prev];
          next[assistantIndex] = { role: 'error', text: err.message, citations: [] };
          return next;
        });
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const activeQuickPrompts = scope === 'books_only' ? BOOKS_ONLY_PROMPTS : PASSAGE_PROMPTS;

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-2.5 text-xs">
      {/* Ollama Status & Model Selector */}
      <div
        className="p-2.5 rounded-lg flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: status?.connected ? '#10b981' : '#ef4444' }}
          />
          <span className="font-semibold">
            {status?.connected ? 'Ollama Connected' : 'Ollama Offline'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {status?.models?.length > 0 && (
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="px-2 py-1 rounded border text-[11px] outline-none"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            >
              {status.models.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          )}
          <label
            title="Enable extended thinking on reasoning models like qwen3.5 (slower)"
            className="flex items-center gap-1 px-1.5 py-1 rounded border text-[10px] cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
          >
            <input
              type="checkbox"
              checked={thinkMode}
              onChange={(e) => setThinkMode(e.target.checked)}
            />
            Think
          </label>
          <button
            onClick={checkStatus}
            title="Refresh Ollama connection"
            className="p-1 rounded hover:opacity-75 cursor-pointer"
            style={{ color: 'var(--ink-muted)' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {!status?.connected && (
          <p className="w-full text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            Start Ollama locally (`ollama serve`) with a model like `gemma3:4b` or `llama3.2`, or adjust the Ollama URL in Settings.
          </p>
        )}
      </div>

      {/* Mode Switch: Books Only (Independent) vs Passage + Books */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-lg"
        style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={() => setScope('books_only')}
          className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: scope === 'books_only' ? 'var(--accent-soft)' : 'transparent',
            color: scope === 'books_only' ? 'var(--accent-strong)' : 'var(--ink-secondary)',
          }}
        >
          <Library className="w-3.5 h-3.5" />
          Books Only
        </button>
        <button
          type="button"
          onClick={() => setScope('both')}
          className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: scope === 'both' ? 'var(--accent-soft)' : 'transparent',
            color: scope === 'both' ? 'var(--accent-strong)' : 'var(--ink-secondary)',
          }}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Passage + Books
        </button>
      </div>

      {/* Library Filter + Quick Grounded Prompts */}
      <div className="space-y-2">
        {displayBooks.length > 0 && (
          <select
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
            className="w-full px-2 py-1.5 rounded-md border text-[11px] outline-none"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <option value="">
              Book Scope: All Study Books ({displayBooks.length})
            </option>
            {displayBooks.map((b) => (
              <option key={b.id} value={b.id}>
                Only: {b.title}
              </option>
            ))}
          </select>
        )}

        <div className="flex flex-wrap gap-1.5">
          {activeQuickPrompts.map((qp) => (
            <button
              key={qp.label}
              onClick={() => sendPrompt(qp.prompt)}
              disabled={loading}
              className="px-2 py-1 rounded-full text-[11px] font-medium cursor-pointer flex items-center gap-1 transition-colors disabled:opacity-50"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-strong)',
              }}
            >
              <Sparkles className="w-3 h-3" />
              {qp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation History */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-0"
      >
        {messages.length === 0 && (
          <div className="text-center py-6 px-3 space-y-2" style={{ color: 'var(--ink-muted)' }}>
            <Bot className="w-7 h-7 mx-auto opacity-50" />
            <p className="text-xs font-medium">
              {scope === 'books_only'
                ? 'Independent Books Research'
                : 'Grounded Passage + Books Research'}
            </p>
            <p className="text-[11px] leading-relaxed">
              {scope === 'books_only' ? (
                <>
                  Runs <strong>independently on your uploaded books only</strong> with no verse association. Ask any question about your uploaded books.
                </>
              ) : (
                <>
                  Answers strictly from your <strong>available Bibles</strong> and <strong>uploaded books</strong> for{' '}
                  <strong>
                    {bookName} {chapter}:{selectedRange.start}–{selectedRange.end}
                  </strong>
                  .
                </>
              )}
            </p>
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className="p-3 rounded-lg space-y-2"
            style={{
              backgroundColor:
                m.role === 'user'
                  ? 'var(--accent-soft)'
                  : m.role === 'error'
                  ? 'rgba(239,68,68,0.1)'
                  : 'var(--bg-elevated)',
              border: `1px solid ${m.role === 'error' ? '#ef4444' : 'var(--border-subtle)'}`,
            }}
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              <span>
                {m.role === 'user'
                  ? `You · ${m.passage}`
                  : m.role === 'error'
                  ? 'Assistant Notice'
                  : `Research Assistant (${m.model || 'Ollama'})`}
              </span>
              {loading && idx === messages.length - 1 && m.role === 'assistant' && (
                <span className="animate-pulse font-semibold" style={{ color: 'var(--accent)' }}>
                  Generating…
                </span>
              )}
            </div>

            {m.thinking && (
              <details className="text-[11px] rounded p-2" style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--ink-muted)' }}>
                <summary className="cursor-pointer font-medium">Model reasoning</summary>
                <div className="mt-1 whitespace-pre-wrap">{m.thinking}</div>
              </details>
            )}

            <div className="whitespace-pre-wrap leading-relaxed text-xs select-text" style={{ color: 'var(--ink-primary)' }}>
              {m.text || (loading && idx === messages.length - 1 ? 'Retrieving sources and generating response…' : '')}
            </div>

            {/* Deterministic Grounding Audit Badge */}
            {m.audit && (
              <div
                className="p-2 rounded-md border text-[11px] space-y-1"
                style={{
                  backgroundColor: m.audit.passed ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.12)',
                  borderColor: m.audit.passed ? 'rgba(16,185,129,0.35)' : 'rgba(245,158,11,0.45)',
                }}
              >
                <div className="flex items-center gap-1.5 font-semibold" style={{ color: m.audit.passed ? '#059669' : '#d97706' }}>
                  {m.audit.passed ? (
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {m.audit.passed
                      ? `Grounding Verified · ${m.audit.verifiedQuoteCount} verbatim quote(s) matched · 0 outside refs`
                      : 'Grounding Warning — Review Flagged Details'}
                  </span>
                </div>
                {!m.audit.passed && (
                  <div className="space-y-0.5 text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                    {m.audit.ungroundedRefs?.length > 0 && (
                      <div>
                        <strong>Outside Bible ref(s) not in context:</strong> {m.audit.ungroundedRefs.join(', ')}
                      </div>
                    )}
                    {m.audit.invalidSources?.length > 0 && (
                      <div>
                        <strong>Invalid citation(s):</strong> {m.audit.invalidSources.join(', ')}
                      </div>
                    )}
                    {m.audit.unverifiedQuotes?.length > 0 && (
                      <div>
                        <strong>Non-verbatim quote(s):</strong>{' '}
                        {m.audit.unverifiedQuotes.map((q) => `“${q.slice(0, 70)}”`).join('; ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Collapsible Library Citations & Exact Context Inspector */}
            {(m.citations?.length > 0 || m.contextPreview) && (
              <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-subtle)' }}>
                {m.citations && m.citations.length > 0 && (
                  <details>
                    <summary
                      className="text-[11px] font-semibold cursor-pointer select-none flex items-center gap-1.5"
                      style={{ color: 'var(--accent)' }}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Cited Library Excerpts ({m.citations.length})
                    </summary>
                    <div className="mt-2 space-y-1.5">
                      {m.citations.map((c, ci) => (
                        <button
                          key={`${c.chunkId}-${ci}`}
                          onClick={() => onOpenBookReader(c.bookId, Math.floor(c.chunkIndex / 25), c.chunkId)}
                          className="w-full text-left p-2 rounded border text-[11px] cursor-pointer hover:opacity-90"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--accent)' }}>
                            <BookOpen className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              [Source {ci + 1}] {c.bookTitle} · {c.chapterTitle}
                            </span>
                          </div>
                          <div className="line-clamp-2 mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                            {c.excerpt}
                          </div>
                        </button>
                      ))}
                    </div>
                  </details>
                )}

                {m.contextPreview && (
                  <details>
                    <summary
                      className="text-[11px] font-medium cursor-pointer select-none flex items-center gap-1.5"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect Exact Context Sent to AI
                    </summary>
                    <pre
                      className="mt-2 p-2 rounded border text-[10px] whitespace-pre-wrap max-h-56 overflow-y-auto font-mono-code"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      {m.contextPreview}
                    </pre>
                  </details>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt();
        }}
        className="flex gap-1.5 pt-1"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            scope === 'books_only'
              ? 'Ask strictly about your uploaded books...'
              : `Ask about ${bookName} ${chapter}:${selectedRange.start}...`
          }
          className="flex-1 px-3 py-2 rounded-lg text-xs outline-none"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--ink-primary)',
          }}
        />
        {loading ? (
          <button
            type="button"
            onClick={stopGeneration}
            title="Stop generating"
            className="px-3 py-2 rounded-lg cursor-pointer flex items-center gap-1 text-xs font-semibold"
            style={{ backgroundColor: '#ef4444', color: '#fff' }}
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!prompt.trim()}
            className="px-3 py-2 rounded-lg cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        )}
      </form>
    </div>
  );
}
