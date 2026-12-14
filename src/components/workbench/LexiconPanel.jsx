import React, { useEffect, useState } from 'react';
import { BookA, BookOpen, Search } from 'lucide-react';
import { api } from '../../api.js';

export default function LexiconPanel({
  activeVerse,
  interlinearWords,
  selectedStrongsId,
  onSelectStrongsId,
  onOpenConcordance,
  onOpenBookReader,
  onNavigate,
}) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [lexDetail, setLexDetail] = useState(null);
  const [occurrences, setOccurrences] = useState([]);
  const [externalLexicon, setExternalLexicon] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detailTab, setDetailTab] = useState('external');

  useEffect(() => {
    if (!selectedStrongsId) {
      setLexDetail(null);
      setOccurrences([]);
      setExternalLexicon(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    api
      .lookupLexicon({ id: selectedStrongsId })
      .then((data) => {
        if (cancelled) return;
        setLexDetail(data.entry || null);
        setOccurrences(data.occurrences || []);
        setExternalLexicon(data.externalLexicon || null);
        setDetailTab(data.externalLexicon ? 'external' : 'strongs');
      })
      .catch(() => {
        if (cancelled) return;
        setLexDetail(null);
        setOccurrences([]);
        setExternalLexicon(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedStrongsId]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    const data = await api.lookupLexicon({ q: query });
    setSearchResults(data.entries || []);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-3 text-xs">
      {/* Strong's Search */}
      <form onSubmit={handleSearch}>
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 absolute left-2.5" style={{ color: 'var(--ink-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Strong's (G3056, H2617, logos, grace...)"
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          />
        </div>
      </form>

      <div className="flex-1 overflow-y-auto space-y-3">
        {/* Search Hits */}
        {searchResults.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-[11px]">
              <span className="font-semibold uppercase" style={{ color: 'var(--ink-muted)' }}>
                Lexicon Matches ({searchResults.length})
              </span>
              <button
                onClick={() => {
                  setSearchResults([]);
                  setQuery('');
                }}
                className="underline cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                Clear
              </button>
            </div>
            {searchResults.map((entry) => (
              <button
                key={entry.strongs_id}
                onClick={() => onSelectStrongsId(entry.strongs_id)}
                className="w-full text-left p-2 rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif-study text-base font-semibold">
                    {entry.lemma}{' '}
                    <span className="text-xs font-sans italic" style={{ color: 'var(--ink-muted)' }}>
                      ({entry.translit})
                    </span>
                  </span>
                  <span
                    className="font-mono-code text-[10px] px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                  >
                    {entry.strongs_id}
                  </span>
                </div>
                <div className="text-[11px] line-clamp-2 mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                  {entry.short_def}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Selected Word Header & Scholarly / Strong's / Occurrences Tabs */}
        {loading && (
          <div
            className="p-3 rounded-lg text-[11px] font-medium"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--ink-muted)' }}
          >
            Loading BDAG / HALOT &amp; Strong’s entry...
          </div>
        )}

        {lexDetail && (
          <div
            className="p-3 rounded-lg space-y-2.5"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--accent)', opacity: loading ? 0.65 : 1 }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-serif-study text-2xl font-bold">{lexDetail.lemma}</div>
                <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  {lexDetail.translit} {lexDetail.pronunciation ? `· /${lexDetail.pronunciation}/` : ''}{' '}
                  {lexDetail.pos ? `· ${lexDetail.pos}` : ''}
                </div>
              </div>
              <span
                className="font-mono-code text-xs font-bold px-2 py-0.5 rounded shrink-0"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
              >
                {lexDetail.strongs_id}
              </span>
            </div>

            {lexDetail.short_def && (
              <p className="text-[11px] leading-snug" style={{ color: 'var(--ink-secondary)' }}>
                {lexDetail.short_def}
              </p>
            )}

            {/* Sub-tabs: Scholarly Lexicon (BDAG/HALOT) | Strong's | Occurrences */}
            <div className="flex items-center gap-1 pt-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => setDetailTab('external')}
                className="px-2 py-1 text-[11px] font-semibold rounded-t cursor-pointer transition-colors"
                style={{
                  backgroundColor: detailTab === 'external' ? 'var(--accent-soft)' : 'transparent',
                  color: detailTab === 'external' ? 'var(--accent-strong)' : 'var(--ink-muted)',
                  borderBottom: detailTab === 'external' ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                {externalLexicon?.source || (lexDetail.strongs_id?.startsWith('G') ? 'BDAG' : 'HALOT')}
                {externalLexicon ? ` · p.${externalLexicon.pageNumber}` : ''}
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('strongs')}
                className="px-2 py-1 text-[11px] font-semibold rounded-t cursor-pointer transition-colors"
                style={{
                  backgroundColor: detailTab === 'strongs' ? 'var(--accent-soft)' : 'transparent',
                  color: detailTab === 'strongs' ? 'var(--accent-strong)' : 'var(--ink-muted)',
                  borderBottom: detailTab === 'strongs' ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                Strong’s
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('occurrences')}
                className="px-2 py-1 text-[11px] font-semibold rounded-t cursor-pointer transition-colors"
                style={{
                  backgroundColor: detailTab === 'occurrences' ? 'var(--accent-soft)' : 'transparent',
                  color: detailTab === 'occurrences' ? 'var(--accent-strong)' : 'var(--ink-muted)',
                  borderBottom: detailTab === 'occurrences' ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                Occurrences ({occurrences.length})
              </button>
            </div>

            {/* Active Sub-tab Content */}
            {detailTab === 'external' && (
              externalLexicon ? (
                <div className="space-y-2 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold text-[11px]" style={{ color: 'var(--accent-strong)' }}>
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {externalLexicon.source} Lexicon · p. {externalLexicon.pageNumber}
                      </span>
                    </div>
                    {onOpenBookReader && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenBookReader(
                            externalLexicon.bookId,
                            Math.floor(externalLexicon.chunkIndex / 25),
                            externalLexicon.chunkId
                          )
                        }
                        className="text-[11px] font-semibold underline cursor-pointer shrink-0"
                        style={{ color: 'var(--accent)' }}
                      >
                        Open Page →
                      </button>
                    )}
                  </div>
                  <div
                    className="text-[11.5px] leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto pr-1"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {externalLexicon.excerpt}
                  </div>
                </div>
              ) : (
                <div className="text-[11px] py-2" style={{ color: 'var(--ink-muted)' }}>
                  No direct {lexDetail.strongs_id?.startsWith('G') ? 'BDAG' : 'HALOT'} headword entry matched for{' '}
                  <span className="font-semibold">{lexDetail.lemma}</span>. Check the Strong’s tab or search the lexicon
                  book in Library.
                </div>
              )
            )}

            {detailTab === 'strongs' && (
              <div className="space-y-2 pt-0.5">
                {lexDetail.short_def && (
                  <div>
                    <span className="font-semibold text-[11px] block" style={{ color: 'var(--ink-muted)' }}>
                      Strong’s Definition
                    </span>
                    <p className="leading-relaxed" style={{ color: 'var(--ink-primary)' }}>
                      {lexDetail.short_def}
                    </p>
                  </div>
                )}

                {lexDetail.long_def && lexDetail.long_def !== lexDetail.short_def && (
                  <div>
                    <span className="font-semibold text-[11px] block" style={{ color: 'var(--ink-muted)' }}>
                      Usage &amp; Glosses
                    </span>
                    <p className="leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {lexDetail.long_def}
                    </p>
                  </div>
                )}

                {lexDetail.derivation && (
                  <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    <strong>Root / Derivation:</strong> {lexDetail.derivation}
                  </div>
                )}
              </div>
            )}

            {detailTab === 'occurrences' && (
              <div className="pt-0.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    Sample Occurrences
                  </span>
                  {onOpenConcordance && (
                    <button
                      type="button"
                      onClick={() => onOpenConcordance(lexDetail.strongs_id)}
                      className="text-[11px] font-semibold underline cursor-pointer"
                      style={{ color: 'var(--accent)' }}
                    >
                      Full Concordance →
                    </button>
                  )}
                </div>
                {occurrences.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {occurrences.map((o, idx) => (
                      <button
                        key={idx}
                        onClick={() => onNavigate(o.book_number, o.chapter, o.verse)}
                        className="px-2 py-0.5 rounded text-[11px] cursor-pointer"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                      >
                        {o.book_name} {o.chapter}:{o.verse} ({o.surface})
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    No indexed occurrences found.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Active Verse Interlinear Words */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            <BookA className="w-3.5 h-3.5" />
            Verse {activeVerse} Word Breakdown
          </div>

          {(!interlinearWords || interlinearWords.length === 0) ? (
            <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              No interlinear data found for verse {activeVerse}. Use the search box above to inspect any of the 14,197 Strong’s Greek &amp; Hebrew entries.
            </p>
          ) : (
            <div className="space-y-1.5">
              {interlinearWords.map((w) => (
                <button
                  key={w.id}
                  onClick={() => w.strongs_id && onSelectStrongsId(w.strongs_id)}
                  className="w-full text-left p-2 rounded-lg flex items-center justify-between gap-2 cursor-pointer"
                  style={{
                    backgroundColor:
                      w.strongs_id && w.strongs_id === selectedStrongsId
                        ? 'var(--accent-soft)'
                        : 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div className="font-serif-study text-base font-semibold">
                      {w.surface}{' '}
                      <span className="text-xs font-sans italic" style={{ color: 'var(--ink-muted)' }}>
                        ({w.translit})
                      </span>
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      “{w.gloss}” · <span className="font-mono-code text-[10px]">{w.morph}</span>
                    </div>
                  </div>
                  {w.strongs_id && (
                    <span
                      className="font-mono-code text-[10px] px-1.5 py-0.5 rounded shrink-0"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                    >
                      {w.strongs_id}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
