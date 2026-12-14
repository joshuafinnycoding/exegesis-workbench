import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Link2, Sparkles, Tag, X } from 'lucide-react';

const HIGHLIGHT_OPTIONS = [
  { color: 'amber', label: 'Key Term', swatch: '#d97706' },
  { color: 'emerald', label: 'Promise', swatch: '#059669' },
  { color: 'blue', label: 'Command', swatch: '#2563eb' },
  { color: 'rose', label: 'Contrast', swatch: '#e11d48' },
  { color: 'purple', label: 'Theology', swatch: '#9333ea' },
];

export default function ScripturePane({
  chapterData,
  loading,
  chapterError,
  fontSize,
  showParallel,
  showInterlinear,
  selectedRange,
  onSelectVerse,
  onSaveHighlight,
  onDeleteHighlight,
  onSelectStrongs,
  onJumpToContextXrefs,
  onOpenSettings,
}) {
  const [editingNoteVerse, setEditingNoteVerse] = useState(null);
  const [tagDraft, setTagDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    if (!chapterData?.verses?.length || selectedRange.start <= 1) return;
    const el = document.getElementById(`verse-${selectedRange.start}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [chapterData?.book?.book_number, chapterData?.chapter, selectedRange.start]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-sm" style={{ color: 'var(--ink-muted)' }}>
        Loading passage...
      </div>
    );
  }

  if (!chapterData?.book) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-sm" style={{ color: 'var(--ink-muted)' }}>
        Select a book and chapter to begin studying.
      </div>
    );
  }

  const { book, chapter, translation, parallel, verses, parallelVerses, interlinearByVerse, highlights, crossRefs } =
    chapterData;

  const parallelMap = new Map((parallelVerses || []).map((v) => [v.verse, v.text]));
  const xrefCountByVerse = {};
  for (const x of crossRefs || []) {
    xrefCountByVerse[x.from_verse] = (xrefCountByVerse[x.from_verse] || 0) + 1;
  }

  const openNoteEditor = (vNum) => {
    const existing = highlights[vNum];
    setTagDraft(existing?.tag || '');
    setNoteDraft(existing?.note || '');
    setEditingNoteVerse(vNum);
  };

  const commitNote = async (vNum, colorOverride) => {
    const existing = highlights[vNum];
    const color = colorOverride || existing?.color || 'amber';
    await onSaveHighlight({
      book_number: book.book_number,
      chapter,
      verse: vNum,
      color,
      tag: tagDraft,
      note: noteDraft,
    });
    setEditingNoteVerse(null);
  };

  return (
    <section
      className="flex-1 overflow-y-auto px-6 md:px-10 py-7"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className="max-w-4xl mx-auto">
        {/* Editorial Chapter Header */}
        <header className="mb-7 pb-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
            <span
              className="px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider text-[10px]"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
            >
              {book.genre}
            </span>
            <span style={{ color: 'var(--ink-muted)' }}>
              {book.author} · {book.date_written}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-4">
            <h1 className="font-serif-study text-3xl md:text-4xl font-semibold tracking-tight">
              {book.name} {chapter}
            </h1>
            <span className="text-xs font-mono-code" style={{ color: 'var(--ink-muted)' }}>
              {translation}
              {showParallel && parallel ? ` | ${parallel}` : ''}
            </span>
          </div>

          <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {book.theme}
          </p>
        </header>

        {/* Selection Hint */}
        <div
          className="mb-4 px-3 py-2 rounded-lg text-[11px] flex items-center justify-between"
          style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--ink-secondary)' }}
        >
          <span>
            Click a verse to highlight or inspect; <strong>Shift + Click</strong> to select a passage range (currently{' '}
            <strong>
              vv. {selectedRange.start}
              {selectedRange.end > selectedRange.start ? `–${selectedRange.end}` : ''}
            </strong>
            ).
          </span>
        </div>

        {/* Empty / Error State if translation lacks this chapter or needs API key */}
        {chapterError || verses.length === 0 ? (
          <div
            className="p-8 rounded-xl text-center space-y-3 border"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <BookOpenCheck className="w-8 h-8 mx-auto opacity-50" style={{ color: 'var(--accent)' }} />
            <p className="text-sm font-medium">
              {chapterError || `No verses loaded for ${book.name} ${chapter} in ${translation}.`}
            </p>
            <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Switch to BSB, WEB, KJV, or ASV, configure your ESV / API.Bible key in Settings, or upload a Bible PDF/EPUB in the Library tab.
            </p>
            {chapterError && onOpenSettings && (
              <button
                onClick={onOpenSettings}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
              >
                Open Settings
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            {verses.map((v) => {
              const isSelected = v.verse >= selectedRange.start && v.verse <= selectedRange.end;
              const isPrimaryActive = v.verse === selectedRange.start;
              const hl = highlights[v.verse];
              const interlinear = interlinearByVerse?.[v.verse] || [];
              const xrefCount = xrefCountByVerse[v.verse] || 0;
              const hlClass = hl ? `hl-${hl.color}` : '';

              return (
                <div
                  key={v.verse}
                  id={`verse-${v.verse}`}
                  onClick={(e) => onSelectVerse(v.verse, e.shiftKey)}
                  className={`group rounded-lg px-3.5 py-2.5 transition-colors cursor-pointer ${hlClass}`}
                  style={{
                    backgroundColor: !hl && isSelected ? 'var(--accent-soft)' : undefined,
                    outline: isSelected ? '1px solid var(--accent)' : '1px solid transparent',
                  }}
                >
                  <div className={showParallel ? 'grid grid-cols-1 md:grid-cols-2 gap-5' : ''}>
                    {/* Primary Translation Verse */}
                    <div
                      className="font-serif-study leading-relaxed"
                      style={{ fontSize: `${fontSize}px`, lineHeight: 1.7 }}
                    >
                      <sup
                        className="font-mono-code text-[11px] font-semibold mr-1.5 select-none"
                        style={{ color: 'var(--accent)' }}
                      >
                        {v.verse}
                      </sup>
                      <span>{v.text}</span>
                    </div>

                    {/* Parallel Translation Column */}
                    {showParallel && (
                      <div
                        className="font-serif-study leading-relaxed pl-0 md:pl-4 md:border-l"
                        style={{
                          fontSize: `${Math.max(15, fontSize - 1)}px`,
                          lineHeight: 1.7,
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        <sup
                          className="font-mono-code text-[11px] font-semibold mr-1.5 select-none"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {v.verse}
                        </sup>
                        <span>{parallelMap.get(v.verse) || '—'}</span>
                      </div>
                    )}
                  </div>

                  {/* Highlight Tag / Note Pill */}
                  {(hl?.tag || hl?.note) && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {hl.tag && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
                          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
                        >
                          <Tag className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                          {hl.tag}
                        </span>
                      )}
                      {hl.note && (
                        <span className="italic text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
                          “{hl.note}”
                        </span>
                      )}
                    </div>
                  )}

                  {/* Inline Interlinear Greek / Hebrew Words */}
                  {showInterlinear && interlinear.length > 0 && (
                    <div
                      className="mt-3 pt-2.5 border-t flex flex-wrap gap-2"
                      style={{ borderColor: 'var(--border-subtle)' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {interlinear.map((w) => (
                        <button
                          key={w.id}
                          onClick={() => w.strongs_id && onSelectStrongs(w.strongs_id)}
                          className="text-left px-2 py-1.5 rounded-md transition-colors cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid var(--border-subtle)',
                          }}
                          title={w.short_def || w.morph}
                        >
                          <div className="font-serif-study text-base font-semibold" style={{ color: 'var(--ink-primary)' }}>
                            {w.surface}
                          </div>
                          <div className="text-[10px] italic" style={{ color: 'var(--ink-muted)' }}>
                            {w.translit}
                          </div>
                          <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                            {w.gloss}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            {w.strongs_id && (
                              <span
                                className="font-mono-code text-[9px] px-1 rounded"
                                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                              >
                                {w.strongs_id}
                              </span>
                            )}
                            <span className="font-mono-code text-[9px]" style={{ color: 'var(--ink-muted)' }}>
                              {w.morph}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick Inductive Markup Action Bar on Active Verse */}
                  {isPrimaryActive && (
                    <div
                      className="mt-2.5 pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
                      style={{ borderColor: 'var(--border-subtle)' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-medium mr-1" style={{ color: 'var(--ink-muted)' }}>
                          Mark v.{v.verse}:
                        </span>
                        {HIGHLIGHT_OPTIONS.map((opt) => (
                          <button
                            key={opt.color}
                            onClick={() =>
                              onSaveHighlight({
                                book_number: book.book_number,
                                chapter,
                                verse: v.verse,
                                color: opt.color,
                                tag: hl?.tag || opt.label,
                                note: hl?.note || '',
                              })
                            }
                            title={opt.label}
                            className="px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              border: `1px solid ${hl?.color === opt.color ? opt.swatch : 'var(--border-subtle)'}`,
                            }}
                          >
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: opt.swatch }} />
                            {opt.label}
                          </button>
                        ))}
                        {hl && (
                          <button
                            onClick={() => onDeleteHighlight(book.book_number, chapter, v.verse)}
                            title="Clear highlight"
                            className="p-1 rounded hover:opacity-70 cursor-pointer"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openNoteEditor(v.verse)}
                          className="px-2 py-1 rounded text-[11px] font-medium cursor-pointer flex items-center gap-1"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <Sparkles className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                          Note / Tag
                        </button>
                        {xrefCount > 0 && (
                          <button
                            onClick={onJumpToContextXrefs}
                            className="px-2 py-1 rounded text-[11px] font-medium cursor-pointer flex items-center gap-1"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent-strong)',
                            }}
                          >
                            <Link2 className="w-3 h-3" />
                            {xrefCount} X-Ref{xrefCount > 1 ? 's' : ''}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Inline Note Editor */}
                  {editingNoteVerse === v.verse && (
                    <div
                      className="mt-2 p-2.5 rounded-lg space-y-2 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--accent)',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={tagDraft}
                          onChange={(e) => setTagDraft(e.target.value)}
                          placeholder="Inductive tag (e.g. 'Repeated Word', 'Logical Connector')"
                          className="flex-1 px-2 py-1 rounded border text-xs outline-none"
                          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder={`Observation or note on ${book.abbr} ${chapter}:${v.verse}...`}
                        className="w-full px-2 py-1 rounded border text-xs outline-none resize-none"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setEditingNoteVerse(null)}
                          className="px-2.5 py-1 rounded text-xs cursor-pointer"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => commitNote(v.verse)}
                          className="px-3 py-1 rounded text-xs font-semibold cursor-pointer"
                          style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
                        >
                          Save Markup
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
