import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  Languages,
  Moon,
  PanelLeft,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { api } from '../api.js';

function parsePassageQuery(raw, books) {
  const cleaned = raw.trim().toLowerCase().replace(/\./g, ' ');
  if (!cleaned) return null;

  // Matches "1 cor 13:4", "1cor 13", "rom 8:1-4", "psalm 23", "john 1"
  const m = /^((?:[1-3]\s*)?[a-z]+(?:\s+[a-z]+)*?)\s*(\d+)?(?::(\d+)(?:-(\d+))?)?$/i.exec(cleaned);
  if (!m) return null;

  const bookQuery = m[1].replace(/\s+/g, ' ').trim();
  const compactQuery = bookQuery.replace(/\s+/g, '');
  const targetChapter = m[2] ? Number(m[2]) : null;
  const targetVerse = m[3] ? Number(m[3]) : 1;

  const matches = books.filter((b) => {
    const name = b.name.toLowerCase();
    const abbr = b.abbr.toLowerCase();
    const compactName = name.replace(/\s+/g, '');
    return (
      name === bookQuery ||
      abbr === bookQuery ||
      compactName === compactQuery ||
      name.startsWith(bookQuery) ||
      compactName.startsWith(compactQuery)
    );
  });

  if (matches.length === 0) return null;
  return {
    matches: matches.slice(0, 6),
    chapter: targetChapter,
    verse: targetVerse,
  };
}

export default function TopBar({
  books,
  currentBook,
  chapter,
  onNavigate,
  translations,
  translation,
  onChangeTranslation,
  parallel,
  onChangeParallel,
  showParallel,
  onToggleParallel,
  showInterlinear,
  onToggleInterlinear,
  theme,
  onToggleTheme,
  sidebarOpen,
  onToggleSidebar,
  onOpenSettings,
  exportUrl,
}) {
  const [jumpInput, setJumpInput] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [textHits, setTextHits] = useState([]);
  const [searchingText, setSearchingText] = useState(false);

  const [transMenuOpen, setTransMenuOpen] = useState(false);
  const [parallelMenuOpen, setParallelMenuOpen] = useState(false);

  const searchWrapRef = useRef(null);
  const transWrapRef = useRef(null);
  const parallelWrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (transWrapRef.current && !transWrapRef.current.contains(e.target)) {
        setTransMenuOpen(false);
      }
      if (parallelWrapRef.current && !parallelWrapRef.current.contains(e.target)) {
        setParallelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const parsedJump = parsePassageQuery(jumpInput, books);

  const runTextSearch = async (query) => {
    const q = query.trim();
    if (q.length < 2) {
      setTextHits([]);
      return;
    }
    setSearchingText(true);
    try {
      const res = await api.searchBible(q, translation);
      setTextHits((res.results || []).slice(0, 8));
    } catch {
      setTextHits([]);
    } finally {
      setSearchingText(false);
    }
  };

  const handleJumpSubmit = async (e) => {
    e.preventDefault();
    if (!jumpInput.trim()) return;

    if (parsedJump?.matches?.length) {
      const best = parsedJump.matches[0];
      const ch = Math.min(Math.max(1, parsedJump.chapter || 1), best.chapters);
      onNavigate(best.book_number, ch, parsedJump.verse || 1);
      setJumpInput('');
      setSearchOpen(false);
      setTextHits([]);
      return;
    }

    setSearchOpen(true);
    await runTextSearch(jumpInput);
  };

  const handlePrevChapter = () => {
    if (!currentBook) return;
    if (chapter > 1) {
      onNavigate(currentBook.book_number, chapter - 1);
    } else if (currentBook.book_number > 1) {
      const prevBook = books.find((b) => b.book_number === currentBook.book_number - 1);
      if (prevBook) onNavigate(prevBook.book_number, prevBook.chapters);
    }
  };

  const handleNextChapter = () => {
    if (!currentBook) return;
    if (chapter < currentBook.chapters) {
      onNavigate(currentBook.book_number, chapter + 1);
    } else if (currentBook.book_number < 66) {
      onNavigate(currentBook.book_number + 1, 1);
    }
  };

  const activeTransObj = translations.find((t) => t.code === translation);

  return (
    <header
      className="min-h-14 shrink-0 border-b px-3 py-2 flex flex-wrap items-center justify-between gap-2 select-none relative z-30"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Left: Brand + Sidebar Toggle + Book/Chapter Picker + Search */}
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <button
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          className="p-2 rounded-lg transition-colors hover:opacity-80 cursor-pointer shrink-0"
          style={{ backgroundColor: sidebarOpen ? 'var(--accent-soft)' : 'transparent' }}
        >
          <PanelLeft className="w-4 h-4" style={{ color: 'var(--accent)' }} />
        </button>

        <div
          className="hidden xl:flex items-center gap-2 pr-2 border-r shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <BookOpen className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <span className="font-serif-study font-bold text-base tracking-tight whitespace-nowrap">
            Exegesis Workbench
          </span>
        </div>

        {/* Book & Chapter Navigation */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handlePrevChapter}
            title="Previous Chapter"
            className="p-1.5 rounded-md hover:opacity-80 cursor-pointer"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            value={currentBook?.book_number || 45}
            onChange={(e) => onNavigate(Number(e.target.value), 1)}
            aria-label="Bible Book"
            className="px-2 py-1.5 max-w-[135px] rounded-md text-xs sm:text-sm font-medium outline-none cursor-pointer truncate"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            {books.map((b) => (
              <option key={b.book_number} value={b.book_number}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={chapter}
            onChange={(e) => onNavigate(currentBook?.book_number || 45, Number(e.target.value))}
            aria-label="Chapter"
            className="px-2 py-1.5 w-[70px] rounded-md text-xs sm:text-sm font-medium outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            {Array.from({ length: currentBook?.chapters || 1 }, (_, i) => i + 1).map((c) => (
              <option key={c} value={c}>
                Ch. {c}
              </option>
            ))}
          </select>

          <button
            onClick={handleNextChapter}
            title="Next Chapter"
            className="p-1.5 rounded-md hover:opacity-80 cursor-pointer"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Passage Jump & Keyword Search Box */}
        <div ref={searchWrapRef} className="relative">
          <form onSubmit={handleJumpSubmit} className="flex items-center relative">
            <Search
              className="w-3.5 h-3.5 absolute left-2.5 pointer-events-none"
              style={{ color: 'var(--ink-muted)' }}
            />
            <input
              type="text"
              value={jumpInput}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setJumpInput(e.target.value);
                setSearchOpen(true);
                setTextHits([]);
              }}
              placeholder="Jump (Rom 8:1) or search..."
              className="pl-8 pr-7 py-1.5 w-48 sm:w-56 rounded-md text-xs outline-none"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: `1px solid ${searchOpen ? 'var(--accent)' : 'var(--border-subtle)'}`,
                color: 'var(--ink-primary)',
              }}
            />
            {jumpInput && (
              <button
                type="button"
                onClick={() => {
                  setJumpInput('');
                  setTextHits([]);
                }}
                className="absolute right-2 p-0.5 rounded hover:opacity-75 cursor-pointer"
                style={{ color: 'var(--ink-muted)' }}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </form>

          {searchOpen && jumpInput.trim().length > 0 && (
            <div
              className="absolute left-0 top-full mt-1.5 w-80 max-h-80 overflow-y-auto rounded-xl shadow-xl border p-2 space-y-1.5 z-50 text-xs"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {parsedJump?.matches?.length > 0 && (
                <div className="space-y-1">
                  <div className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                    Go to Passage
                  </div>
                  {parsedJump.matches.map((b) => {
                    const ch = Math.min(Math.max(1, parsedJump.chapter || 1), b.chapters);
                    const vs = parsedJump.verse || 1;
                    return (
                      <button
                        key={b.book_number}
                        type="button"
                        onClick={() => {
                          onNavigate(b.book_number, ch, vs);
                          setJumpInput('');
                          setSearchOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer hover:opacity-90"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                      >
                        <span className="font-semibold">
                          {b.name} {ch}
                          {parsedJump.chapter && vs > 1 ? `:${vs}` : ''}
                        </span>
                        <span className="text-[10px]">{b.genre}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => runTextSearch(jumpInput)}
                className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer border"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-primary)' }}
              >
                <span>
                  Search <strong>{translation}</strong> verses for “{jumpInput.trim()}”
                </span>
                <span className="text-[10px]" style={{ color: 'var(--accent)' }}>
                  {searchingText ? 'Searching...' : 'Enter'}
                </span>
              </button>

              {textHits.length > 0 && (
                <div className="space-y-1 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                    Verse Matches ({textHits.length})
                  </div>
                  {textHits.map((r, i) => (
                    <button
                      key={`${r.book_number}-${r.chapter}-${r.verse}-${i}`}
                      type="button"
                      onClick={() => {
                        onNavigate(r.book_number, r.chapter, r.verse);
                        setSearchOpen(false);
                      }}
                      className="w-full text-left p-2 rounded-lg cursor-pointer hover:opacity-85"
                      style={{ backgroundColor: 'var(--bg-canvas)' }}
                    >
                      <div className="font-semibold" style={{ color: 'var(--accent)' }}>
                        {r.book_name} {r.chapter}:{r.verse}
                      </div>
                      <div className="line-clamp-2 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                        {r.text}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Compact Bible Selector + Parallel + Interlinear + Actions */}
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {/* Custom Popover Bible Translation Selector */}
        <div ref={transWrapRef} className="relative">
          <button
            type="button"
            onClick={() => setTransMenuOpen((v) => !v)}
            title={activeTransObj ? `${activeTransObj.code} — ${activeTransObj.name}` : translation}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: `1px solid ${transMenuOpen ? 'var(--accent)' : 'var(--border-subtle)'}`,
              color: 'var(--ink-primary)',
            }}
          >
            <span>{translation}</span>
            {activeTransObj?.source_type === 'uploaded_pdf' && (
              <span
                className="px-1 py-0.2 rounded text-[9px] font-semibold"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
              >
                Imported
              </span>
            )}
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          {transMenuOpen && (
            <div
              className="absolute right-0 top-full mt-1.5 w-72 max-h-80 overflow-y-auto rounded-xl shadow-xl border p-1.5 space-y-1 z-50 text-xs"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                Select Bible Translation
              </div>
              {translations.map((t) => {
                const isSelected = t.code === translation;
                const needsKey = t.source_type === 'api' && t.configured === false;
                return (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => {
                      onChangeTranslation(t.code);
                      setTransMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg flex items-start justify-between gap-2 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold">{t.code}</span>
                        {t.source_type === 'uploaded_pdf' && (
                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-semibold"
                            style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--accent-strong)' }}
                          >
                            Imported
                          </span>
                        )}
                        {needsKey && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400">
                            API Key Needed
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--ink-secondary)' }}>
                        {t.name}
                      </div>
                      {t.verse_count > 0 && (
                        <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                          {t.verse_count.toLocaleString()} verses
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          onClick={onToggleParallel}
          title="Compare Parallel Translation"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: showParallel ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            border: `1px solid ${showParallel ? 'var(--accent)' : 'var(--border-subtle)'}`,
            color: showParallel ? 'var(--accent-strong)' : 'var(--ink-secondary)',
          }}
        >
          <Columns2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Parallel</span>
        </button>

        {showParallel && (
          <div ref={parallelWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setParallelMenuOpen((v) => !v)}
              title="Select Parallel Translation"
              className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--accent)',
                color: 'var(--ink-primary)',
              }}
            >
              <span>{parallel}</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {parallelMenuOpen && (
              <div
                className="absolute right-0 top-full mt-1.5 w-56 max-h-72 overflow-y-auto rounded-xl shadow-xl border p-1.5 space-y-1 z-50 text-xs"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {translations.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => {
                      onChangeParallel(t.code);
                      setParallelMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer"
                    style={{
                      backgroundColor: t.code === parallel ? 'var(--accent-soft)' : 'transparent',
                    }}
                  >
                    <span className="font-semibold">{t.code}</span>
                    <span className="text-[10px] truncate ml-2" style={{ color: 'var(--ink-muted)' }}>
                      {t.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <button
          onClick={onToggleInterlinear}
          title="Toggle Greek/Hebrew Interlinear"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: showInterlinear ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            border: `1px solid ${showInterlinear ? 'var(--accent)' : 'var(--border-subtle)'}`,
            color: showInterlinear ? 'var(--accent-strong)' : 'var(--ink-secondary)',
          }}
        >
          <Languages className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Interlinear</span>
        </button>

        <a
          href={exportUrl}
          title="Export Study & Notes as Markdown"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--ink-secondary)',
          }}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Export .md</span>
        </a>

        <button
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Switch to Scholar’s Slate (Dark)' : 'Switch to Warm Paper (Light)'}
          className="p-1.5 rounded-md cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--ink-secondary)',
          }}
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <button
          onClick={onOpenSettings}
          title="Settings, API Keys & Datasets"
          className="p-1.5 rounded-md cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--ink-secondary)',
          }}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
