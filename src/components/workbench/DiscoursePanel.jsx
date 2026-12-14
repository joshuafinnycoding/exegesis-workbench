import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, GitBranch, Plus, Trash2 } from 'lucide-react';

const RELATIONS = [
  'Main Claim',
  'Ground',
  'Explanation',
  'Purpose',
  'Result',
  'Inference',
  'Contrast',
  'Conditional',
  'Series',
  'Action-Manner',
];

const COLORS = [
  { id: 'amber', hex: '#d97706' },
  { id: 'emerald', hex: '#059669' },
  { id: 'blue', hex: '#2563eb' },
  { id: 'rose', hex: '#e11d48' },
  { id: 'purple', hex: '#9333ea' },
];

export default function DiscoursePanel({
  units,
  bookNumber,
  chapter,
  selectedRange,
  onSaveUnit,
  onDeleteUnit,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [label, setLabel] = useState('');
  const [vStart, setVStart] = useState(selectedRange.start || 1);
  const [vEnd, setVEnd] = useState(selectedRange.end || 1);
  const [relation, setRelation] = useState('Main Claim');
  const [indent, setIndent] = useState(0);
  const [color, setColor] = useState('amber');
  const [summary, setSummary] = useState('');

  const handleOpenAdd = () => {
    setVStart(selectedRange.start || 1);
    setVEnd(selectedRange.end || selectedRange.start || 1);
    setShowAdd((v) => !v);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!label.trim()) return;
    await onSaveUnit({
      book_number: bookNumber,
      chapter,
      verse_start: Number(vStart),
      verse_end: Number(vEnd),
      label: label.trim(),
      relation_type: relation,
      indent_level: indent,
      summary: summary.trim(),
      color,
    });
    setLabel('');
    setSummary('');
    setShowAdd(false);
  };

  const adjustIndent = async (unit, delta) => {
    const next = Math.max(0, Math.min(4, (unit.indent_level || 0) + delta));
    if (next === unit.indent_level) return;
    await onSaveUnit({ ...unit, indent_level: next });
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
            Discourse &amp; Arcing Flow
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            Map logical relationships (Ground, Inference, Contrast) across verses.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
        >
          <Plus className="w-3.5 h-3.5" />
          Add Unit
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="p-3 rounded-lg space-y-2 text-xs"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--accent)' }}
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] mb-0.5" style={{ color: 'var(--ink-muted)' }}>
                Start Verse
              </label>
              <input
                type="number"
                min={1}
                value={vStart}
                onChange={(e) => setVStart(e.target.value)}
                className="w-full px-2 py-1 rounded border outline-none"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
            </div>
            <div>
              <label className="block text-[10px] mb-0.5" style={{ color: 'var(--ink-muted)' }}>
                End Verse
              </label>
              <input
                type="number"
                min={1}
                value={vEnd}
                onChange={(e) => setVEnd(e.target.value)}
                className="w-full px-2 py-1 rounded border outline-none"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
            </div>
          </div>

          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Thought unit title (e.g. 'Spirit frees from sin & death')"
            required
            className="w-full px-2 py-1.5 rounded border outline-none"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className="px-2 py-1 rounded border outline-none"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            >
              {RELATIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={indent}
              onChange={(e) => setIndent(Number(e.target.value))}
              className="px-2 py-1 rounded border outline-none"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            >
              <option value={0}>Level 0 (Main)</option>
              <option value={1}>Level 1 (Subordinate)</option>
              <option value={2}>Level 2 (Nested)</option>
              <option value={3}>Level 3 (Deep)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              Color:
            </span>
            {COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setColor(c.id)}
                className="w-4 h-4 rounded-full cursor-pointer"
                style={{
                  backgroundColor: c.hex,
                  outline: color === c.id ? '2px solid var(--ink-primary)' : 'none',
                  outlineOffset: '2px',
                }}
              />
            ))}
          </div>

          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="How does this proposition connect to the surrounding flow?"
            className="w-full px-2 py-1 rounded border outline-none resize-none"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-2.5 py-1 rounded cursor-pointer"
              style={{ color: 'var(--ink-muted)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 rounded font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
            >
              Add to Flow
            </button>
          </div>
        </form>
      )}

      <div className="flex-1 overflow-y-auto space-y-2">
        {units.length === 0 ? (
          <div className="text-center py-8 px-4 text-xs space-y-2" style={{ color: 'var(--ink-muted)' }}>
            <GitBranch className="w-7 h-7 mx-auto opacity-50" />
            <p>No discourse units mapped for this chapter yet.</p>
            <p className="text-[11px]">
              Select verses in the Scripture pane and click <strong>Add Unit</strong> to trace the author’s argument structure.
            </p>
          </div>
        ) : (
          units.map((u) => {
            const swatch = COLORS.find((c) => c.id === u.color)?.hex || '#d97706';
            return (
              <div
                key={u.id}
                style={{
                  marginLeft: `${(u.indent_level || 0) * 14}px`,
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderLeft: `4px solid ${swatch}`,
                }}
                className="p-2.5 rounded-lg text-xs transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono-code text-[10px] font-bold" style={{ color: swatch }}>
                        vv. {u.verse_start}
                        {u.verse_end > u.verse_start ? `–${u.verse_end}` : ''}
                      </span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
                      >
                        {u.relation_type}
                      </span>
                    </div>
                    <div className="font-semibold mt-1" style={{ color: 'var(--ink-primary)' }}>
                      {u.label}
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={() => adjustIndent(u, -1)}
                      title="Outdent"
                      className="p-1 rounded hover:opacity-75 cursor-pointer"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => adjustIndent(u, 1)}
                      title="Indent"
                      className="p-1 rounded hover:opacity-75 cursor-pointer"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onDeleteUnit(u.id)}
                      title="Delete"
                      className="p-1 rounded hover:opacity-75 cursor-pointer"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {u.summary && (
                  <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {u.summary}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
