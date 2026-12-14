import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { api } from '../api.js';

export default function BookReaderModal({ readerState, onClose }) {
  const [book, setBook] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);

  const limit = 25;

  useEffect(() => {
    if (!readerState?.bookId) return;
    setPage(readerState.page || 0);
  }, [readerState]);

  useEffect(() => {
    if (!readerState?.bookId) return;
    setLoading(true);
    api
      .getBookChunks(readerState.bookId, page, limit)
      .then((data) => {
        setBook(data.book);
        setChunks(data.chunks || []);
      })
      .finally(() => setLoading(false));
  }, [readerState?.bookId, page]);

  useEffect(() => {
    if (loading || !readerState?.highlightChunkId || chunks.length === 0) return;
    const el = document.getElementById(`book-chunk-${readerState.highlightChunkId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [loading, chunks, readerState?.highlightChunkId]);

  if (!readerState?.bookId) return null;

  const totalPages = book ? Math.max(1, Math.ceil(book.total_chunks / limit)) : 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="w-full max-w-3xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
      >
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <div className="min-w-0">
              <h2 className="font-serif-study font-bold text-lg truncate">
                {book?.title || 'Loading Book...'}
              </h2>
              {book && (
                <p className="text-[11px] truncate" style={{ color: 'var(--ink-muted)' }}>
                  {book.author} · {book.file_type} · {book.total_chunks} indexed sections
                </p>
              )}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg cursor-pointer hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading ? (
            <div className="text-center py-12 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Loading book sections...
            </div>
          ) : (
            chunks.map((c) => {
              const highlighted = readerState.highlightChunkId === c.id;
              return (
                <div
                  key={c.id}
                  id={`book-chunk-${c.id}`}
                  className="p-4 rounded-xl space-y-2"
                  style={{
                    backgroundColor: highlighted ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    border: `1px solid ${highlighted ? 'var(--accent)' : 'var(--border-subtle)'}`,
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--accent-strong)' }}>
                    <span className="font-semibold">
                      {c.chapter_title} {c.page_number ? `(p. ${c.page_number})` : ''}
                    </span>
                    <span className="font-mono-code text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                      #{c.chunk_index + 1}
                    </span>
                  </div>
                  <div className="font-serif-study text-[17px] leading-relaxed whitespace-pre-wrap">
                    {c.content}
                  </div>
                  {c.scripture_refs && (
                    <div className="text-[11px] pt-1" style={{ color: 'var(--ink-muted)' }}>
                      <strong>Detected References:</strong> {c.scripture_refs}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div
          className="px-5 py-3 border-t flex items-center justify-between text-xs"
          style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
        >
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </button>
          <span style={{ color: 'var(--ink-secondary)' }}>
            Section Batch {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => (p + 1 < totalPages ? p + 1 : p))}
            disabled={page + 1 >= totalPages}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
