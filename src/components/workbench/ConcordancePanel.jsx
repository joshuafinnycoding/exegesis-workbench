import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Filter, Search } from 'lucide-react';
import { api } from '../../api.js';

function HighlightText({ text, query, prefix }) {
  if (!text || !query) return <span>{text}</span>;
  const clean = query.replace(/[^a-zA-Z0-9\s'-]/g, ' ').trim();
  if (!clean) return <span>{text}</span>;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = prefix && !clean.includes(' ') ? `(${escaped}[a-zA-Z]*)` : `(${escaped})`;
  try {
    const parts = String(text).split(new RegExp(pattern, 'gi'));
    return (
      <span>
        {parts.map((part, i) =>
          i % 2 === 1 ? (
            <mark
              key={i}
              className="px-0.5 rounded font-semibold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
            >
              {part}
            </mark>
          ) : (
            <React.Fragment key={i}>{part}</React.Fragment>
          )
        )}
      </span>
    );
  } catch {
    return <span>{text}</span>;
  }
}

export default function ConcordancePanel({
  translation,
  translations = [],
  currentBookNumber,
  currentBookName,
  externalRequest,
  onNavigate,
}) {
  const [mode, setMode] = useState('english'); // 'english' | 'strongs'
  const [query, setQuery] = useState('');
  const [concTranslation, setConcTranslation] = useState(translation || 'BSB');
  const [scope, setScope] = useState('all'); // 'all' | 'OT' | 'NT' | '<bookNumber>'
  const [bookFilter, setBookFilter] = useState(null);
  const [prefix, setPrefix] = useState(false);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setConcTranslation(translation || 'BSB');
  }, [translation]);

  const runSearch = async ({
    nextMode = mode,
    nextQuery = query,
    nextTrans = concTranslation,
    nextScope = scope,
    nextBookFilter = bookFilter,
    nextPrefix = prefix,
    offset = 0,
    append = false,
  } = {}) => {
    const q = String(nextQuery || '').trim();
    if (!q) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getConcordance({
        mode: nextMode,
        q,
        translation: nextTrans,
        scope: nextScope,
        bookFilter: nextBookFilter,
        prefix: nextPrefix,
        limit: 100,
        offset,
      });
      if (append && data) {
        setData({ ...res, results: [...data.results, ...res.results] });
      } else {
        setData(res);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Triggered when user clicks "Full Concordance" from Lexicon
  useEffect(() => {
    if (!externalRequest?.q) return;
    const nextMode = externalRequest.mode || 'strongs';
    setMode(nextMode);
    setQuery(externalRequest.q);
    setScope('all');
    setConcTranslation(translation || 'BSB');
    setBookFilter(null);
    runSearch({
      nextMode,
      nextQuery: externalRequest.q,
      nextTrans: translation || 'BSB',
      nextScope: 'all',
      nextBookFilter: null,
    });
  }, [externalRequest?.ts]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setBookFilter(null);
    runSearch({ nextBookFilter: null });
  };

  const handleSelectBookChip = (bNum) => {
    const next = bookFilter === bNum ? null : bNum;
    setBookFilter(next);
    runSearch({ nextBookFilter: next });
  };

  const otCount = (data?.bookDistribution || [])
    .filter((b) => b.testament === 'OT')
    .reduce((a, b) => a + b.count, 0);
  const ntCount = (data?.bookDistribution || [])
    .filter((b) => b.testament === 'NT')
    .reduce((a, b) => a + b.count, 0);

  const readyTranslations = translations.filter(
    (t) => !(t.source_type === 'api' && t.configured === false)
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-2.5 text-xs">
      {/* Mode Switch */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-lg"
        style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={() => {
            setMode('english');
            setData(null);
            setBookFilter(null);
          }}
          className="py-1.5 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: mode === 'english' ? 'var(--accent-soft)' : 'transparent',
            color: mode === 'english' ? 'var(--accent-strong)' : 'var(--ink-secondary)',
          }}
        >
          English Word
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('strongs');
            setData(null);
            setBookFilter(null);
          }}
          className="py-1.5 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: mode === 'strongs' ? 'var(--accent-soft)' : 'transparent',
            color: mode === 'strongs' ? 'var(--accent-strong)' : 'var(--ink-secondary)',
          }}
        >
          Strong’s / Original
        </button>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex gap-1.5">
          <div className="relative flex-1 flex items-center">
            <Search className="w-3.5 h-3.5 absolute left-2.5 pointer-events-none" style={{ color: 'var(--ink-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === 'english'
                  ? 'Word or phrase (e.g. adoption, grace)...'
                  : 'Strong’s ID or word (G5485, H2617, logos)...'
              }
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs outline-none"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-3 py-1.5 rounded-lg font-semibold cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
          >
            {loading ? '...' : 'Find'}
          </button>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={scope}
            onChange={(e) => {
              const nextScope = e.target.value;
              setScope(nextScope);
              setBookFilter(null);
              if (query.trim()) runSearch({ nextScope, nextBookFilter: null });
            }}
            className="px-2 py-1 rounded border text-[11px] outline-none"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <option value="all">All 66 Books</option>
            <option value="OT">Old Testament</option>
            <option value="NT">New Testament</option>
            {currentBookNumber && (
              <option value={String(currentBookNumber)}>Only: {currentBookName}</option>
            )}
          </select>

          {mode === 'english' && (
            <>
              <select
                value={concTranslation}
                onChange={(e) => {
                  const nextTrans = e.target.value;
                  setConcTranslation(nextTrans);
                  if (query.trim()) runSearch({ nextTrans });
                }}
                className="px-2 py-1 rounded border text-[11px] outline-none"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
              >
                {readyTranslations.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.code}
                  </option>
                ))}
              </select>

              <label
                title="Match word stems (e.g. justif matches justify, justified, justification)"
                className="flex items-center gap-1 px-2 py-1 rounded border text-[11px] cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
              >
                <input
                  type="checkbox"
                  checked={prefix}
                  onChange={(e) => {
                    const nextP = e.target.checked;
                    setPrefix(nextP);
                    if (query.trim()) runSearch({ nextPrefix: nextP });
                  }}
                />
                Stem (*)
              </label>
            </>
          )}
        </div>
      </form>

      {/* Scrollable Results Area */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
        {error && (
          <div className="p-2.5 rounded-lg border text-xs" style={{ borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)' }}>
            {error}
          </div>
        )}

        {!data && !loading && (
          <div className="text-center py-8 px-3 space-y-3" style={{ color: 'var(--ink-muted)' }}>
            <BookOpenCheck className="w-7 h-7 mx-auto opacity-50" />
            <p className="font-medium text-xs">Biblical Concordance</p>
            <p className="text-[11px] leading-relaxed">
              Trace every occurrence of an English word across your Bibles, or trace any Hebrew/Greek Strong’s lemma across all 66 books.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5 pt-1">
              {[
                { label: 'grace (BSB)', m: 'english', val: 'grace' },
                { label: 'covenant', m: 'english', val: 'covenant' },
                { label: 'G2631 (katakrima)', m: 'strongs', val: 'G2631' },
                { label: 'H2617 (hesed)', m: 'strongs', val: 'H2617' },
              ].map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setMode(ex.m);
                    setQuery(ex.val);
                    setBookFilter(null);
                    runSearch({ nextMode: ex.m, nextQuery: ex.val, nextBookFilter: null });
                  }}
                  className="px-2 py-1 rounded-full text-[11px] cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Strong's Candidate Pills if user searched a word instead of ID */}
        {data?.candidates?.length > 1 && (
          <div className="space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              Matching Strong’s Entries
            </div>
            <div className="flex flex-wrap gap-1">
              {data.candidates.slice(0, 8).map((c) => (
                <button
                  key={c.strongs_id}
                  type="button"
                  onClick={() => {
                    setQuery(c.strongs_id);
                    setBookFilter(null);
                    runSearch({ nextMode: 'strongs', nextQuery: c.strongs_id, nextBookFilter: null });
                  }}
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium cursor-pointer"
                  style={{
                    backgroundColor:
                      data.entry?.strongs_id === c.strongs_id ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: data.entry?.strongs_id === c.strongs_id ? '#fff' : 'var(--ink-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {c.strongs_id} {c.lemma} ({c.translit})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Strong's Active Lemma Banner */}
        {data?.entry && (
          <div
            className="p-2.5 rounded-lg space-y-1"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--accent)' }}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif-study text-lg font-bold">
                {data.entry.lemma}{' '}
                <span className="text-xs font-sans font-normal italic" style={{ color: 'var(--ink-muted)' }}>
                  ({data.entry.translit})
                </span>
              </span>
              <span
                className="font-mono-code text-[10px] font-bold px-1.5 py-0.5 rounded"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
              >
                {data.entry.strongs_id}
              </span>
            </div>
            <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
              {data.entry.short_def}
            </p>
          </div>
        )}

        {/* Summary & Book Frequency Distribution */}
        {data && (
          <div
            className="p-2.5 rounded-lg space-y-2"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                {data.totalOccurrences.toLocaleString()} occurrence{data.totalOccurrences === 1 ? '' : 's'} across{' '}
                {data.bookDistribution.length} book{data.bookDistribution.length === 1 ? '' : 's'}
              </span>
              <span style={{ color: 'var(--ink-muted)' }}>
                OT: {otCount} · NT: {ntCount}
              </span>
            </div>

            {data.bookDistribution.length > 0 && (
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pt-1">
                {bookFilter && (
                  <button
                    type="button"
                    onClick={() => handleSelectBookChip(null)}
                    className="px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer flex items-center gap-1"
                    style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
                  >
                    <Filter className="w-2.5 h-2.5" />
                    All Books
                  </button>
                )}
                {data.bookDistribution.map((b) => (
                  <button
                    key={b.book_number}
                    type="button"
                    onClick={() => handleSelectBookChip(b.book_number)}
                    className="px-1.5 py-0.5 rounded text-[10px] cursor-pointer"
                    style={{
                      backgroundColor:
                        bookFilter === b.book_number ? 'var(--accent)' : 'var(--accent-soft)',
                      color: bookFilter === b.book_number ? '#fff' : 'var(--accent-strong)',
                    }}
                  >
                    {b.abbr} ({b.count})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Occurrence List */}
        {data?.results?.map((r, idx) => (
          <button
            key={`${r.book_number}-${r.chapter}-${r.verse}-${idx}`}
            type="button"
            onClick={() => onNavigate(r.book_number, r.chapter, r.verse)}
            className="w-full text-left p-2.5 rounded-lg space-y-1 cursor-pointer transition-colors hover:opacity-90"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                {r.book_name} {r.chapter}:{r.verse}
              </span>
              {mode === 'strongs' && r.surface && (
                <span className="text-[11px] flex items-center gap-1" style={{ color: 'var(--ink-secondary)' }}>
                  <span className="font-serif-study font-semibold text-sm">{r.surface}</span>
                  <span>“{r.gloss}”</span>
                  <span className="font-mono-code text-[9px]" style={{ color: 'var(--ink-muted)' }}>
                    {r.morph}
                  </span>
                </span>
              )}
            </div>
            <div className="font-serif-study text-sm leading-relaxed" style={{ color: 'var(--ink-primary)' }}>
              {r.verse_text ? (
                mode === 'english' ? (
                  <HighlightText text={r.verse_text} query={data.q} prefix={prefix} />
                ) : (
                  r.verse_text
                )
              ) : (
                <span className="text-[11px] font-sans italic" style={{ color: 'var(--ink-muted)' }}>
                  (Verse text unavailable in {concTranslation})
                </span>
              )}
            </div>
          </button>
        ))}

        {data && data.results.length > 0 && data.results.length < data.totalOccurrences && !bookFilter && (
          <button
            type="button"
            disabled={loading}
            onClick={() => runSearch({ offset: data.results.length, append: true })}
            className="w-full py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--accent)',
            }}
          >
            {loading ? 'Loading...' : `Load More (${data.results.length} of ${data.totalOccurrences})`}
          </button>
        )}
      </div>
    </div>
  );
}
