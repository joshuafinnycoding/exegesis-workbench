import React, { useState } from 'react';
import {
  BookMarked,
  FileText,
  FolderUp,
  Library,
  NotebookPen,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../api.js';

const KNOWN_BIBLE_CODES = [
  'NKJV', 'NRSV', 'NASB', 'HCSB', 'ESV', 'NIV', 'NLT', 'CSB', 'ERV',
  'AMP', 'MSG', 'NET', 'GNT', 'CEV', 'LSB', 'YLT', 'RSV',
];

function detectBibleFilename(filename) {
  const upper = filename.toUpperCase();
  const matchedCode = KNOWN_BIBLE_CODES.find((c) => new RegExp(`\\b${c}\\b`).test(upper) || upper.includes(c));
  const looksLikeBible = Boolean(matchedCode) || /\bbible\b/i.test(filename);
  return { looksLikeBible, matchedCode: matchedCode || '' };
}

export default function LeftSidebar({
  books,
  currentBookNumber,
  currentChapter,
  translation,
  onNavigate,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  libraryBooks,
  onRefreshLibrary,
  onOpenBookReader,
}) {
  const [tab, setTab] = useState('books'); // books | notebooks | library
  const [testamentFilter, setTestamentFilter] = useState('ALL');
  const [bibleQuery, setBibleQuery] = useState('');
  const [bibleResults, setBibleResults] = useState([]);
  const [bibleSearched, setBibleSearched] = useState(false);
  const [searchingBible, setSearchingBible] = useState(false);

  // Library state
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadAuthor, setUploadAuthor] = useState('');
  const [uploadCategory, setUploadCategory] = useState('commentary');
  const [importAsBible, setImportAsBible] = useState(false);
  const [translationCode, setTranslationCode] = useState('');
  const [translationName, setTranslationName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState('');

  const [libQuery, setLibQuery] = useState('');
  const [libSearchResults, setLibSearchResults] = useState([]);
  const [libSearched, setLibSearched] = useState(false);
  const [reindexingId, setReindexingId] = useState(null);

  const handleBibleSearch = async (e) => {
    e.preventDefault();
    if (!bibleQuery.trim()) {
      setBibleResults([]);
      setBibleSearched(false);
      return;
    }
    setSearchingBible(true);
    try {
      const data = await api.searchBible(bibleQuery, translation);
      setBibleResults(data.results || []);
      setBibleSearched(true);
    } finally {
      setSearchingBible(false);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFile) return;
    setUploading(true);
    setUploadFeedback('');
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      if (uploadTitle.trim()) fd.append('title', uploadTitle.trim());
      if (uploadAuthor.trim()) fd.append('author', uploadAuthor.trim());
      fd.append('category', importAsBible ? 'bible_pdf' : uploadCategory);
      fd.append('importAsBible', String(importAsBible));
      if (importAsBible && translationCode.trim()) fd.append('translationCode', translationCode.trim());
      if (importAsBible && translationName.trim()) fd.append('translationName', translationName.trim());

      const res = await api.uploadLibraryBook(fd);
      let msg = `Added "${res.book.title}" (${res.book.total_chunks} indexed sections).`;
      if (res.versesImported > 0) {
        msg += ` Ready in Reader: [${res.translationCode}] (${res.versesImported.toLocaleString()} verses across ${res.booksDetected} books).`;
      } else if (importAsBible) {
        msg += ' Note: No standard chapter/verse structure was auto-detected; it remains searchable in your Library.';
      }
      setUploadFeedback(msg);
      setUploadFile(null);
      setUploadTitle('');
      setUploadAuthor('');
      setTranslationCode('');
      setTranslationName('');
      setImportAsBible(false);
      await onRefreshLibrary(res.versesImported > 0 ? res.translationCode : null);
    } catch (err) {
      setUploadFeedback(`Upload error: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleLibSearch = async (e) => {
    e.preventDefault();
    if (!libQuery.trim()) {
      setLibSearchResults([]);
      setLibSearched(false);
      return;
    }
    const res = await api.searchLibrary(libQuery);
    setLibSearchResults(res.results || []);
    setLibSearched(true);
  };

  const handleDeleteBook = async (id, title) => {
    if (!confirm(`Remove "${title}" from your library?`)) return;
    await api.deleteLibraryBook(id);
    await onRefreshLibrary();
  };

  const handleReindexBible = async (book) => {
    setReindexingId(book.id);
    setUploadFeedback('');
    try {
      const res = await api.reindexBibleBook(book.id, {
        translationCode: book.parsed_translation_code || undefined,
      });
      setUploadFeedback(
        `Re-indexed [${res.translationCode}]: ${res.versesImported.toLocaleString()} verses across ${res.booksDetected} books.`
      );
      await onRefreshLibrary(res.translationCode);
    } catch (err) {
      setUploadFeedback(`Re-index error: ${err.message}`);
    } finally {
      setReindexingId(null);
    }
  };

  const filteredBooks = books.filter((b) =>
    testamentFilter === 'ALL' ? true : b.testament === testamentFilter
  );

  return (
    <aside
      className="w-72 shrink-0 border-r flex flex-col h-full overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Tabs */}
      <div className="grid grid-cols-3 border-b text-xs font-medium" style={{ borderColor: 'var(--border-subtle)' }}>
        {[
          { id: 'books', label: 'Scripture', icon: BookMarked },
          { id: 'notebooks', label: 'Studies', icon: NotebookPen },
          { id: 'library', label: 'Library', icon: Library },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="flex items-center justify-center gap-1.5 py-2.5 cursor-pointer transition-colors border-b-2"
            style={{
              borderBottomColor: tab === id ? 'var(--accent)' : 'transparent',
              color: tab === id ? 'var(--accent-strong)' : 'var(--ink-secondary)',
              backgroundColor: tab === id ? 'var(--bg-canvas)' : 'transparent',
            }}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: SCRIPTURE BROWSER & KEYWORD SEARCH */}
      {tab === 'books' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <form onSubmit={handleBibleSearch} className="p-2.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-2.5" style={{ color: 'var(--ink-muted)' }} />
              <input
                type="text"
                value={bibleQuery}
                onChange={(e) => setBibleQuery(e.target.value)}
                placeholder={`Search ${translation} text...`}
                className="w-full pl-8 pr-2 py-1.5 rounded-md text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--ink-primary)',
                }}
              />
            </div>
          </form>

          {bibleSearched ? (
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                  {searchingBible ? 'Searching...' : `${bibleResults.length} Matches`}
                </span>
                <button
                  onClick={() => {
                    setBibleResults([]);
                    setBibleSearched(false);
                    setBibleQuery('');
                  }}
                  className="text-[11px] underline cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  Clear
                </button>
              </div>
              {bibleResults.length === 0 && !searchingBible && (
                <p className="text-xs text-center py-6 px-2" style={{ color: 'var(--ink-muted)' }}>
                  No verses matched “{bibleQuery.trim()}” in {translation}.
                </p>
              )}
              {bibleResults.map((r, idx) => (
                <button
                  key={`${r.book_number}-${r.chapter}-${r.verse}-${idx}`}
                  onClick={() => onNavigate(r.book_number, r.chapter)}
                  className="w-full text-left p-2 rounded-lg text-xs transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="font-semibold mb-0.5" style={{ color: 'var(--accent)' }}>
                    {r.book_name} {r.chapter}:{r.verse}
                  </div>
                  <div className="line-clamp-3 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {r.text}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex gap-1 p-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                {['ALL', 'OT', 'NT'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTestamentFilter(t)}
                    className="flex-1 py-1 rounded text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: testamentFilter === t ? 'var(--accent-soft)' : 'transparent',
                      color: testamentFilter === t ? 'var(--accent-strong)' : 'var(--ink-muted)',
                    }}
                  >
                    {t === 'ALL' ? 'All (66)' : t}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filteredBooks.map((b) => {
                  const active = b.book_number === currentBookNumber;
                  return (
                    <div key={b.book_number}>
                      <button
                        onClick={() => onNavigate(b.book_number, 1)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                          color: active ? 'var(--accent-strong)' : 'var(--ink-primary)',
                          fontWeight: active ? 600 : 400,
                        }}
                      >
                        <span>{b.name}</span>
                        <span className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                          {b.genre} · {b.chapters}c
                        </span>
                      </button>
                      {active && (
                        <div className="grid grid-cols-6 gap-1 px-2 py-2">
                          {Array.from({ length: b.chapters }, (_, i) => i + 1).map((c) => (
                            <button
                              key={c}
                              onClick={() => onNavigate(b.book_number, c)}
                              className="py-1 rounded text-[11px] font-medium cursor-pointer"
                              style={{
                                backgroundColor:
                                  c === currentChapter ? 'var(--accent)' : 'var(--bg-elevated)',
                                color: c === currentChapter ? '#fff' : 'var(--ink-secondary)',
                                border: '1px solid var(--border-subtle)',
                              }}
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OIA STUDY NOTEBOOKS */}
      {tab === 'notebooks' && (
        <div className="flex-1 flex flex-col overflow-hidden p-2.5">
          <button
            onClick={onNewSession}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold mb-3 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              color: '#fff',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            New Study for Current Chapter
          </button>

          <div className="flex-1 overflow-y-auto space-y-2">
            {sessions.length === 0 && (
              <p className="text-xs text-center py-6" style={{ color: 'var(--ink-muted)' }}>
                No saved OIA studies yet. Click above to start one.
              </p>
            )}
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => onSelectSession(s)}
                className="w-full text-left p-2.5 rounded-lg text-xs cursor-pointer transition-all"
                style={{
                  backgroundColor:
                    s.id === activeSessionId ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  border: `1px solid ${s.id === activeSessionId ? 'var(--accent)' : 'var(--border-subtle)'}`,
                }}
              >
                <div className="font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                  {s.title}
                </div>
                <div className="text-[11px] mt-0.5 flex justify-between" style={{ color: 'var(--ink-muted)' }}>
                  <span>
                    {s.book_name} {s.chapter}:{s.verse_start}–{s.verse_end}
                  </span>
                  <span>{new Date(s.updated_at).toLocaleDateString()}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PERSONAL BOOK & BIBLE PDF/EPUB LIBRARY */}
      {tab === 'library' && (
        <div className="flex-1 flex flex-col overflow-hidden p-2.5">
          <button
            onClick={() => setShowUpload((v) => !v)}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold mb-2.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              color: '#fff',
            }}
          >
            <FolderUp className="w-3.5 h-3.5" />
            {showUpload ? 'Close Uploader' : 'Upload Book or Bible (PDF / EPUB)'}
          </button>

          {showUpload && (
            <form
              onSubmit={handleUploadSubmit}
              className="p-2.5 rounded-lg mb-3 space-y-2 text-xs"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div>
                <label className="block font-medium mb-1">Book File (.pdf, .epub, .docx, .txt, .md)</label>
                <input
                  type="file"
                  accept=".pdf,.epub,.docx,.txt,.md,.markdown"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setUploadFile(f);
                    if (f) {
                      const { looksLikeBible, matchedCode } = detectBibleFilename(f.name);
                      setImportAsBible(looksLikeBible);
                      if (looksLikeBible && matchedCode) setTranslationCode(matchedCode);
                    }
                  }}
                  className="w-full text-[11px]"
                  required
                />
              </div>

              <input
                type="text"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Book Title (optional — auto-detected)"
                className="w-full px-2 py-1.5 rounded border text-xs outline-none"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
              <input
                type="text"
                value={uploadAuthor}
                onChange={(e) => setUploadAuthor(e.target.value)}
                placeholder="Author (optional)"
                className="w-full px-2 py-1.5 rounded border text-xs outline-none"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />

              <label className="flex items-start gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={importAsBible}
                  onChange={(e) => setImportAsBible(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong>Index as Bible Translation</strong>
                  <span className="block text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    Parses chapters/verses so it appears in the Bible reader &amp; parallel pane
                  </span>
                </span>
              </label>

              {importAsBible ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={translationCode}
                    onChange={(e) => setTranslationCode(e.target.value.toUpperCase())}
                    placeholder="Code e.g. NIV"
                    className="px-2 py-1 rounded border text-xs outline-none"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  />
                  <input
                    type="text"
                    value={translationName}
                    onChange={(e) => setTranslationName(e.target.value)}
                    placeholder="Full Name"
                    className="px-2 py-1 rounded border text-xs outline-none"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  />
                </div>
              ) : (
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full px-2 py-1.5 rounded border text-xs outline-none"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <option value="commentary">Commentary</option>
                  <option value="hermeneutics">Hermeneutics Textbook</option>
                  <option value="theology">Theology / Background</option>
                  <option value="other">Other Study Book</option>
                </select>
              )}

              <button
                type="submit"
                disabled={uploading || !uploadFile}
                className="w-full py-1.5 rounded font-semibold cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
              >
                {uploading ? 'Parsing & Indexing...' : 'Import into Library'}
              </button>
            </form>
          )}

          {uploadFeedback && (
            <div className="text-[11px] p-2 rounded mb-2.5" style={{ backgroundColor: 'var(--accent-soft)' }}>
              {uploadFeedback}
            </div>
          )}

          {/* Full-text search across uploaded books */}
          <form onSubmit={handleLibSearch} className="mb-2.5">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-2.5" style={{ color: 'var(--ink-muted)' }} />
              <input
                type="text"
                value={libQuery}
                onChange={(e) => setLibQuery(e.target.value)}
                placeholder="Search all uploaded books..."
                className="w-full pl-8 pr-2 py-1.5 rounded-md text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--ink-primary)',
                }}
              />
            </div>
          </form>

          <div className="flex-1 overflow-y-auto space-y-2">
            {libSearched ? (
              <>
                <div className="flex justify-between items-center text-[11px]">
                  <span style={{ color: 'var(--ink-muted)' }}>{libSearchResults.length} library hits</span>
                  <button
                    onClick={() => {
                      setLibSearchResults([]);
                      setLibSearched(false);
                      setLibQuery('');
                    }}
                    className="underline cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    Back to books
                  </button>
                </div>
                {libSearchResults.length === 0 && (
                  <p className="text-xs text-center py-6 px-2" style={{ color: 'var(--ink-muted)' }}>
                    No library sections matched “{libQuery.trim()}”.
                  </p>
                )}
                {libSearchResults.map((hit) => (
                  <button
                    key={hit.chunkId}
                    onClick={() => onOpenBookReader(hit.bookId, Math.floor(hit.chunkIndex / 25), hit.chunkId)}
                    className="w-full text-left p-2 rounded-lg text-xs cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="font-semibold truncate" style={{ color: 'var(--accent)' }}>
                      {hit.bookTitle} · {hit.chapterTitle}
                    </div>
                    <div className="text-[11px] line-clamp-3 mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                      {hit.excerpt}
                    </div>
                  </button>
                ))}
              </>
            ) : libraryBooks.length === 0 ? (
              <div className="text-center py-6 px-2 text-xs space-y-2" style={{ color: 'var(--ink-muted)' }}>
                <FileText className="w-7 h-7 mx-auto opacity-50" />
                <p>No personal books uploaded yet.</p>
                <p className="text-[11px]">
                  Upload PDF or EPUB commentaries, hermeneutics textbooks, or Bible translations so the AI Research Assistant can cite them!
                </p>
              </div>
            ) : (
              libraryBooks.map((b) => (
                <div
                  key={b.id}
                  className="p-2.5 rounded-lg text-xs flex items-start justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <button
                    onClick={() => onOpenBookReader(b.id, 0)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                      {b.title}
                    </div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--ink-muted)' }}>
                      {b.author} · {b.file_type} · {b.total_chunks} sections
                    </div>
                    {b.parsed_translation_code && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                        >
                          Bible: {b.parsed_translation_code}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReindexBible(b);
                          }}
                          disabled={reindexingId === b.id}
                          title="Re-index Bible verses"
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] cursor-pointer hover:opacity-80"
                          style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--ink-secondary)' }}
                        >
                          <RefreshCw className={`w-2.5 h-2.5 ${reindexingId === b.id ? 'animate-spin' : ''}`} />
                          {reindexingId === b.id ? 'Indexing...' : 'Re-index'}
                        </button>
                      </div>
                    )}
                  </button>
                  <button
                    onClick={() => handleDeleteBook(b.id, b.title)}
                    title="Delete book"
                    className="p-1 rounded hover:opacity-70 cursor-pointer"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
