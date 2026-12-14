import React, { useState } from 'react';
import { Check, HelpCircle, Save, Trash2 } from 'lucide-react';

const STAGE_PROMPTS = {
  observation: [
    'Who are the people/audience, and where/when does this happen?',
    'What words, contrasts, or commands are repeated?',
    'What logical connectors appear ("therefore", "for", "but", "so that", "if")?',
    'What verb tenses or figures of speech stand out?',
  ],
  interpretation: [
    'What did the human author intend the original audience to understand?',
    'How does the surrounding paragraph and book argument shape this verse?',
    'How does the genre (Epistle, Narrative, Poetry, Prophecy) govern meaning?',
    'What cross-references or OT background clarify the theology here?',
  ],
  application: [
    'What timeless theological principle bridges the original context to today?',
    'What belief, attitude, or action does this passage challenge or comfort?',
    'How does this point to Christ and the gospel rather than mere moralism?',
  ],
};

export default function OiaPanel({
  session,
  onChangeSession,
  onSave,
  onDelete,
  saving,
  savedNotice,
  bookName,
  chapter,
}) {
  const [stage, setStage] = useState('observation');
  const [showPrompts, setShowPrompts] = useState(true);

  if (!session) return null;

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-3">
      {/* Study Title + Verse Range */}
      <div className="space-y-2">
        <input
          type="text"
          value={session.title}
          onChange={(e) => onChangeSession({ ...session, title: e.target.value })}
          placeholder={`${bookName} ${chapter} Study Title`}
          className="w-full px-2.5 py-1.5 rounded-lg text-sm font-semibold outline-none"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--ink-primary)',
          }}
        />
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
            <span>
              {bookName} {chapter}:
            </span>
            <input
              type="number"
              min={1}
              value={session.verse_start}
              onChange={(e) => onChangeSession({ ...session, verse_start: Number(e.target.value) })}
              className="w-12 px-1.5 py-0.5 rounded border text-center outline-none"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
            />
            <span>–</span>
            <input
              type="number"
              min={1}
              value={session.verse_end}
              onChange={(e) => onChangeSession({ ...session, verse_end: Number(e.target.value) })}
              className="w-12 px-1.5 py-0.5 rounded border text-center outline-none"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
            />
          </div>

          <div className="flex items-center gap-1.5">
            {session.id && (
              <button
                onClick={() => onDelete(session.id)}
                title="Delete study"
                className="p-1.5 rounded hover:opacity-75 cursor-pointer"
                style={{ color: 'var(--ink-muted)' }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={onSave}
              disabled={saving}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
            >
              {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {saving ? 'Saving...' : savedNotice ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* OIA Stage Selector */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg" style={{ backgroundColor: 'var(--bg-panel)' }}>
        {[
          { id: 'observation', label: '1. Observation', sub: 'What it says' },
          { id: 'interpretation', label: '2. Interpretation', sub: 'What it meant' },
          { id: 'application', label: '3. Application', sub: 'What it means now' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setStage(item.id)}
            className="py-1.5 px-2 rounded-md text-center cursor-pointer transition-colors"
            style={{
              backgroundColor: stage === item.id ? 'var(--bg-elevated)' : 'transparent',
              boxShadow: stage === item.id ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            <div
              className="text-xs font-semibold"
              style={{ color: stage === item.id ? 'var(--accent-strong)' : 'var(--ink-secondary)' }}
            >
              {item.label}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
              {item.sub}
            </div>
          </button>
        ))}
      </div>

      {/* Collapsible Hermeneutics Guiding Prompts */}
      <div
        className="rounded-lg p-2.5 text-xs"
        style={{ backgroundColor: 'var(--accent-soft)', border: '1px solid var(--border-subtle)' }}
      >
        <button
          onClick={() => setShowPrompts((v) => !v)}
          className="w-full flex items-center justify-between font-semibold cursor-pointer"
          style={{ color: 'var(--accent-strong)' }}
        >
          <span className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" />
            Hermeneutical Prompts ({stage})
          </span>
          <span className="text-[10px]">{showPrompts ? 'Hide' : 'Show'}</span>
        </button>
        {showPrompts && (
          <ul className="mt-2 space-y-1 list-disc pl-4 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            {STAGE_PROMPTS[stage].map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Stage Editor */}
      <div className="flex-1 flex flex-col min-h-0">
        {stage === 'observation' && (
          <textarea
            value={session.observation_md}
            onChange={(e) => onChangeSession({ ...session, observation_md: e.target.value })}
            placeholder="Record raw observations: repeated words, contrasts, connectors ('therefore', 'for'), grammar, structure..."
            className="flex-1 w-full p-3 rounded-lg text-sm leading-relaxed outline-none resize-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          />
        )}
        {stage === 'interpretation' && (
          <textarea
            value={session.interpretation_md}
            onChange={(e) => onChangeSession({ ...session, interpretation_md: e.target.value })}
            placeholder="Synthesize historical context, literary flow, Greek/Hebrew word nuances, and the author's main point to the original readers..."
            className="flex-1 w-full p-3 rounded-lg text-sm leading-relaxed outline-none resize-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          />
        )}
        {stage === 'application' && (
          <textarea
            value={session.application_md}
            onChange={(e) => onChangeSession({ ...session, application_md: e.target.value })}
            placeholder="Extract the timeless theological principle and apply it concretely to worship, beliefs, relationships, and obedience..."
            className="flex-1 w-full p-3 rounded-lg text-sm leading-relaxed outline-none resize-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          />
        )}
      </div>
    </div>
  );
}
