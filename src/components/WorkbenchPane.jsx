import React from 'react';
import { BookA, BookOpenCheck, Bot, Compass, GitBranch, NotebookPen } from 'lucide-react';
import OiaPanel from './workbench/OiaPanel.jsx';
import DiscoursePanel from './workbench/DiscoursePanel.jsx';
import ContextPanel from './workbench/ContextPanel.jsx';
import LexiconPanel from './workbench/LexiconPanel.jsx';
import ConcordancePanel from './workbench/ConcordancePanel.jsx';
import AssistantPanel from './workbench/AssistantPanel.jsx';

const TABS = [
  { id: 'oia', label: 'OIA', icon: NotebookPen },
  { id: 'discourse', label: 'Discourse', icon: GitBranch },
  { id: 'context', label: 'Context', icon: Compass },
  { id: 'lexicon', label: 'Lexicon', icon: BookA },
  { id: 'concordance', label: 'Concord.', icon: BookOpenCheck },
  { id: 'ai', label: 'AI', icon: Bot },
];

export default function WorkbenchPane({
  activeTab,
  onChangeTab,
  chapterData,
  selectedRange,
  translation,
  translations,
  session,
  onChangeSession,
  onSaveSession,
  onDeleteSession,
  savingSession,
  savedNotice,
  discourseUnits,
  onSaveDiscourse,
  onDeleteDiscourse,
  selectedStrongsId,
  onSelectStrongsId,
  concordanceRequest,
  onOpenConcordance,
  libraryBooks,
  onOpenBookReader,
  onNavigate,
}) {
  const book = chapterData?.book;
  const chapter = chapterData?.chapter || 1;
  const activeVerse = selectedRange.start || 1;
  const interlinearWords = chapterData?.interlinearByVerse?.[activeVerse] || [];

  return (
    <aside
      className="w-[410px] xl:w-[460px] shrink-0 border-l flex flex-col h-full overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Workbench Tabs */}
      <div className="grid grid-cols-6 border-b text-[10px] font-medium" style={{ borderColor: 'var(--border-subtle)' }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onChangeTab(id)}
            className="flex flex-col items-center justify-center gap-1 py-2 px-1 cursor-pointer transition-colors border-b-2"
            style={{
              borderBottomColor: activeTab === id ? 'var(--accent)' : 'transparent',
              color: activeTab === id ? 'var(--accent-strong)' : 'var(--ink-secondary)',
              backgroundColor: activeTab === id ? 'var(--bg-canvas)' : 'transparent',
            }}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      {activeTab === 'oia' && (
        <OiaPanel
          session={session}
          onChangeSession={onChangeSession}
          onSave={onSaveSession}
          onDelete={onDeleteSession}
          saving={savingSession}
          savedNotice={savedNotice}
          bookName={book?.name || ''}
          chapter={chapter}
        />
      )}

      {activeTab === 'discourse' && (
        <DiscoursePanel
          units={discourseUnits}
          bookNumber={book?.book_number || 45}
          chapter={chapter}
          selectedRange={selectedRange}
          onSaveUnit={onSaveDiscourse}
          onDeleteUnit={onDeleteDiscourse}
        />
      )}

      {activeTab === 'context' && (
        <ContextPanel
          book={book}
          crossRefs={chapterData?.crossRefs || []}
          translation={translation}
          onNavigate={onNavigate}
        />
      )}

      {activeTab === 'lexicon' && (
        <LexiconPanel
          activeVerse={activeVerse}
          interlinearWords={interlinearWords}
          selectedStrongsId={selectedStrongsId}
          onSelectStrongsId={onSelectStrongsId}
          onOpenConcordance={onOpenConcordance}
          onOpenBookReader={onOpenBookReader}
          onNavigate={onNavigate}
        />
      )}

      {activeTab === 'concordance' && (
        <ConcordancePanel
          translation={translation}
          translations={translations}
          currentBookNumber={book?.book_number}
          currentBookName={book?.name}
          externalRequest={concordanceRequest}
          onNavigate={onNavigate}
        />
      )}

      {activeTab === 'ai' && (
        <AssistantPanel
          bookNumber={book?.book_number || 45}
          bookName={book?.name || ''}
          chapter={chapter}
          selectedRange={selectedRange}
          translation={translation}
          libraryBooks={libraryBooks}
          onOpenBookReader={onOpenBookReader}
        />
      )}
    </aside>
  );
}
