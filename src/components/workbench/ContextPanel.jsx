import React, { useState } from 'react';
import { Compass, ExternalLink, Link2, ScrollText } from 'lucide-react';
import { api } from '../../api.js';

export default function ContextPanel({ book, crossRefs, translation, onNavigate }) {
  const [previewMap, setPreviewMap] = useState({});
  const [loadingId, setLoadingId] = useState(null);

  if (!book) return null;

  const togglePreview = async (xref) => {
    if (previewMap[xref.id]) {
      const next = { ...previewMap };
      delete next[xref.id];
      setPreviewMap(next);
      return;
    }
    setLoadingId(xref.id);
    try {
      const data = await api.getPreview({
        book: xref.to_book,
        chapter: xref.to_chapter,
        verseStart: xref.to_verse_start,
        verseEnd: xref.to_verse_end,
        translation,
      });
      setPreviewMap((prev) => ({ ...prev, [xref.id]: data.verses || [] }));
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
      {/* Historical & Literary Context Card */}
      <div
        className="p-3 rounded-lg space-y-2.5"
        style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-1.5 font-semibold text-sm" style={{ color: 'var(--accent-strong)' }}>
          <Compass className="w-4 h-4" />
          Historical &amp; Literary Context: {book.name}
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div>
            <span className="font-semibold block" style={{ color: 'var(--ink-muted)' }}>
              Author
            </span>
            <span>{book.author}</span>
          </div>
          <div>
            <span className="font-semibold block" style={{ color: 'var(--ink-muted)' }}>
              Date Written
            </span>
            <span>{book.date_written}</span>
          </div>
          <div className="col-span-2">
            <span className="font-semibold block" style={{ color: 'var(--ink-muted)' }}>
              Original Audience
            </span>
            <span>{book.audience}</span>
          </div>
          <div className="col-span-2">
            <span className="font-semibold block" style={{ color: 'var(--ink-muted)' }}>
              Historical Setting
            </span>
            <span>{book.setting}</span>
          </div>
        </div>

        {book.hermeneutic_tips && (
          <div className="p-2 rounded text-[11px]" style={{ backgroundColor: 'var(--accent-soft)' }}>
            <strong style={{ color: 'var(--accent-strong)' }}>Book Key: </strong>
            <span>{book.hermeneutic_tips}</span>
          </div>
        )}

        {book.outline?.length > 0 && (
          <div>
            <span className="font-semibold block text-[11px] mb-1" style={{ color: 'var(--ink-muted)' }}>
              Book Structure Outline
            </span>
            <ul className="space-y-1 text-[11px] list-disc pl-4" style={{ color: 'var(--ink-secondary)' }}>
              {book.outline.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Genre Hermeneutics Guide */}
      {book.genreGuide && (
        <div
          className="p-3 rounded-lg space-y-2"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--accent-strong)' }}>
            <ScrollText className="w-4 h-4" />
            Genre Rules: {book.genre}
          </div>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {book.genreGuide.summary}
          </p>
          <ul className="space-y-1 text-[11px] list-disc pl-4" style={{ color: 'var(--ink-secondary)' }}>
            {book.genreGuide.principles.map((p, idx) => (
              <li key={idx}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Cross-References */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
          <Link2 className="w-3.5 h-3.5" />
          Chapter Cross-References ({crossRefs?.length || 0})
        </div>

        {(!crossRefs || crossRefs.length === 0) && (
          <p className="text-[11px] py-2" style={{ color: 'var(--ink-muted)' }}>
            No curated cross-references seeded for this chapter yet. Ask the Research Assistant to discover thematic OT/NT parallels!
          </p>
        )}

        {crossRefs?.map((x) => {
          const preview = previewMap[x.id];
          return (
            <div
              key={x.id}
              className="p-2.5 rounded-lg space-y-1.5"
              style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => togglePreview(x)}
                  className="text-left font-semibold cursor-pointer hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  From v.{x.from_verse} → {x.to_book_name} {x.to_chapter}:{x.to_verse_start}
                  {x.to_verse_end > x.to_verse_start ? `–${x.to_verse_end}` : ''}
                </button>
                <div className="flex items-center gap-1.5">
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px]"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                  >
                    {x.category}
                  </span>
                  <button
                    onClick={() => onNavigate(x.to_book, x.to_chapter)}
                    title="Jump to passage"
                    className="p-1 rounded hover:opacity-75 cursor-pointer"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {loadingId === x.id && (
                <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  Loading verse preview...
                </div>
              )}

              {preview && (
                <div
                  className="pt-1.5 border-t space-y-1 font-serif-study text-sm"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
                >
                  {preview.length === 0 ? (
                    <span className="text-[11px] font-sans">Verse text unavailable in {translation}.</span>
                  ) : (
                    preview.map((pv) => (
                      <div key={pv.verse}>
                        <strong className="font-mono-code text-[10px] mr-1">{pv.verse}</strong>
                        {pv.text}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
