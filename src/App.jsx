import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import TopBar from './components/TopBar.jsx';
import LeftSidebar from './components/LeftSidebar.jsx';
import ScripturePane from './components/ScripturePane.jsx';
import WorkbenchPane from './components/WorkbenchPane.jsx';
import BookReaderModal from './components/BookReaderModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';

export default function App() {
  const [books, setBooks] = useState([]);
  const [translations, setTranslations] = useState([]);
  const [bookNumber, setBookNumber] = useState(45); // Romans
  const [chapter, setChapter] = useState(8);
  const [translation, setTranslation] = useState('BSB');
  const [parallel, setParallel] = useState('KJV');
  const [showParallel, setShowParallel] = useState(false);
  const [showInterlinear, setShowInterlinear] = useState(false);

  const [chapterData, setChapterData] = useState(null);
  const [loadingChapter, setLoadingChapter] = useState(true);
  const [chapterError, setChapterError] = useState('');
  const [selectedRange, setSelectedRange] = useState({ start: 1, end: 1 });

  // Workbench & UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [workbenchTab, setWorkbenchTab] = useState('oia');
  const [theme, setTheme] = useState(() => localStorage.getItem('herm_theme') || 'light');
  const [fontSize, setFontSize] = useState(() => Number(localStorage.getItem('herm_font_size') || 19));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [readerState, setReaderState] = useState(null);

  // Study sessions & discourse
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [savingSession, setSavingSession] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [discourseUnits, setDiscourseUnits] = useState([]);
  const [selectedStrongsId, setSelectedStrongsId] = useState('G2632');
  const [concordanceRequest, setConcordanceRequest] = useState(null);

  // Personal Book Library
  const [libraryBooks, setLibraryBooks] = useState([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('herm_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('herm_font_size', String(fontSize));
  }, [fontSize]);

  const loadMetadata = useCallback(async () => {
    const [bList, tList, sList, lList] = await Promise.all([
      api.getBooks(),
      api.getTranslations(),
      api.getSessions(),
      api.getLibraryBooks(),
    ]);
    setBooks(bList);
    setTranslations(tList);
    setSessions(sList);
    setLibraryBooks(lList);
    return { bList, sList };
  }, []);

  const loadChapterAndStudy = useCallback(
    async (bNum, chNum, transCode, parCode, useParallel) => {
      setLoadingChapter(true);
      setChapterError('');
      try {
        const [chData, disc, chSessions] = await Promise.all([
          api.getChapter({
            book: bNum,
            chapter: chNum,
            translation: transCode,
            parallel: useParallel ? parCode : '',
          }),
          api.getDiscourse(bNum, chNum),
          api.getSessions(bNum, chNum),
        ]);
        setChapterData(chData);
        setDiscourseUnits(disc);
        if (chSessions.length > 0) {
          setActiveSession(chSessions[0]);
        } else {
          setActiveSession({
            id: null,
            title: `${chData.book?.name || 'Study'} ${chNum} Study`,
            book_number: bNum,
            chapter: chNum,
            verse_start: 1,
            verse_end: Math.min(chData.verses?.length || 1, 10),
            observation_md: '',
            interpretation_md: '',
            application_md: '',
          });
        }
      } catch (err) {
        setChapterError(err.message || 'Failed to load chapter');
        setChapterData((prev) =>
          prev ? { ...prev, translation: transCode, verses: [] } : null
        );
      } finally {
        setLoadingChapter(false);
      }
    },
    []
  );

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadChapterAndStudy(bookNumber, chapter, translation, parallel, showParallel);
  }, [bookNumber, chapter, translation, parallel, showParallel, loadChapterAndStudy]);

  // Auto-sync Lexicon Strong's selection whenever the selected verse or chapter changes
  useEffect(() => {
    const words = chapterData?.interlinearByVerse?.[selectedRange.start] || [];
    const commonParticles = new Set([
      'G3588', 'G2532', 'G1161', 'G1722', 'G1519', 'G4314', 'G1063', 'G846', 'G3739', 'G3754', 'G3361', 'G3756',
      'H853', 'H413', 'H5921', 'H3588', 'H834', 'H4480', 'H3605', 'H3808',
    ]);
    const preferred =
      words.find((w) => w.strongs_id && !commonParticles.has(w.strongs_id)) ||
      words.find((w) => Boolean(w.strongs_id));
    setSelectedStrongsId(preferred ? preferred.strongs_id : '');
  }, [chapterData, selectedRange.start]);

  const handleNavigate = (bNum, chNum, vNum = 1) => {
    setBookNumber(bNum);
    setChapter(chNum);
    setSelectedRange({ start: vNum, end: vNum });
  };

  const handleSelectVerse = (vNum, shiftKey) => {
    if (shiftKey) {
      const start = Math.min(selectedRange.start, vNum);
      const end = Math.max(selectedRange.start, vNum);
      setSelectedRange({ start, end });
      setActiveSession((prev) =>
        prev ? { ...prev, verse_start: start, verse_end: end } : prev
      );
    } else {
      setSelectedRange({ start: vNum, end: vNum });
    }
  };

  const handleSaveHighlight = async (payload) => {
    const saved = await api.saveHighlight(payload);
    setChapterData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        highlights: { ...prev.highlights, [payload.verse]: saved },
      };
    });
  };

  const handleDeleteHighlight = async (bNum, chNum, vNum) => {
    await api.deleteHighlight(bNum, chNum, vNum);
    setChapterData((prev) => {
      if (!prev) return prev;
      const next = { ...prev.highlights };
      delete next[vNum];
      return { ...prev, highlights: next };
    });
  };

  const handleSaveSession = async () => {
    if (!activeSession) return;
    setSavingSession(true);
    try {
      const saved = await api.saveSession(activeSession);
      setActiveSession(saved);
      const allSessions = await api.getSessions();
      setSessions(allSessions);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSavingSession(false);
    }
  };

  const handleDeleteSession = async (id) => {
    if (!confirm('Delete this study notebook?')) return;
    await api.deleteSession(id);
    const allSessions = await api.getSessions();
    setSessions(allSessions);
    handleNewSession();
  };

  const handleNewSession = () => {
    const bookName = chapterData?.book?.name || 'Passage';
    setActiveSession({
      id: null,
      title: `${bookName} ${chapter}:${selectedRange.start}–${selectedRange.end} Study`,
      book_number: bookNumber,
      chapter,
      verse_start: selectedRange.start,
      verse_end: selectedRange.end,
      observation_md: '',
      interpretation_md: '',
      application_md: '',
    });
    setWorkbenchTab('oia');
  };

  const handleSelectSession = (s) => {
    setBookNumber(s.book_number);
    setChapter(s.chapter);
    setSelectedRange({ start: s.verse_start, end: s.verse_end });
    setActiveSession(s);
    setWorkbenchTab('oia');
  };

  const handleSaveDiscourse = async (payload) => {
    await api.saveDiscourse(payload);
    const updated = await api.getDiscourse(bookNumber, chapter);
    setDiscourseUnits(updated);
  };

  const handleDeleteDiscourse = async (id) => {
    await api.deleteDiscourse(id);
    const updated = await api.getDiscourse(bookNumber, chapter);
    setDiscourseUnits(updated);
  };

  const handleSelectStrongs = (id) => {
    setSelectedStrongsId(id);
    setWorkbenchTab('lexicon');
  };

  const currentBook = books.find((b) => b.book_number === bookNumber) || chapterData?.book;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      <TopBar
        books={books}
        currentBook={currentBook}
        chapter={chapter}
        onNavigate={handleNavigate}
        translations={translations}
        translation={translation}
        onChangeTranslation={setTranslation}
        parallel={parallel}
        onChangeParallel={setParallel}
        showParallel={showParallel}
        onToggleParallel={() => setShowParallel((v) => !v)}
        showInterlinear={showInterlinear}
        onToggleInterlinear={() => setShowInterlinear((v) => !v)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onOpenSettings={() => setSettingsOpen(true)}
        exportUrl={api.getExportUrl({
          book: bookNumber,
          chapter,
          translation,
          sessionId: activeSession?.id,
        })}
      />

      <main className="flex-1 flex min-h-0 overflow-hidden">
        {sidebarOpen && (
          <LeftSidebar
            books={books}
            currentBookNumber={bookNumber}
            currentChapter={chapter}
            translation={translation}
            onNavigate={handleNavigate}
            sessions={sessions}
            activeSessionId={activeSession?.id}
            onSelectSession={handleSelectSession}
            onNewSession={handleNewSession}
            libraryBooks={libraryBooks}
            onRefreshLibrary={async (newTranslationCode) => {
              const [lList, tList] = await Promise.all([api.getLibraryBooks(), api.getTranslations()]);
              setLibraryBooks(lList);
              setTranslations(tList);
              if (newTranslationCode) {
                setTranslation(newTranslationCode);
              }
            }}
            onOpenBookReader={(bookId, page = 0, highlightChunkId = null) =>
              setReaderState({ bookId, page, highlightChunkId })
            }
          />
        )}

        <ScripturePane
          chapterData={chapterData}
          loading={loadingChapter}
          chapterError={chapterError}
          fontSize={fontSize}
          showParallel={showParallel}
          showInterlinear={showInterlinear}
          selectedRange={selectedRange}
          onSelectVerse={handleSelectVerse}
          onSaveHighlight={handleSaveHighlight}
          onDeleteHighlight={handleDeleteHighlight}
          onSelectStrongs={handleSelectStrongs}
          onJumpToContextXrefs={() => setWorkbenchTab('context')}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <WorkbenchPane
          activeTab={workbenchTab}
          onChangeTab={setWorkbenchTab}
          chapterData={chapterData}
          selectedRange={selectedRange}
          translation={translation}
          translations={translations}
          session={activeSession}
          onChangeSession={setActiveSession}
          onSaveSession={handleSaveSession}
          onDeleteSession={handleDeleteSession}
          savingSession={savingSession}
          savedNotice={savedNotice}
          discourseUnits={discourseUnits}
          onSaveDiscourse={handleSaveDiscourse}
          onDeleteDiscourse={handleDeleteDiscourse}
          selectedStrongsId={selectedStrongsId}
          onSelectStrongsId={setSelectedStrongsId}
          concordanceRequest={concordanceRequest}
          onOpenConcordance={(strongsId) => {
            setConcordanceRequest({ mode: 'strongs', q: strongsId, ts: Date.now() });
            setWorkbenchTab('concordance');
          }}
          libraryBooks={libraryBooks}
          onOpenBookReader={(bookId, page = 0, highlightChunkId = null) =>
            setReaderState({ bookId, page, highlightChunkId })
          }
          onNavigate={handleNavigate}
        />
      </main>

      <BookReaderModal readerState={readerState} onClose={() => setReaderState(null)} />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        fontSize={fontSize}
        onChangeFontSize={setFontSize}
        onSaved={loadMetadata}
      />
    </div>
  );
}
