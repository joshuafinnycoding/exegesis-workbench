import React, { useEffect, useState } from 'react';
import { Database, RefreshCw, Save, X } from 'lucide-react';
import { api } from '../api.js';

export default function SettingsModal({ open, onClose, fontSize, onChangeFontSize, onSaved }) {
  const [form, setForm] = useState({
    ollama_url: 'http://127.0.0.1:11434',
    ollama_model: '',
    esv_api_key: '',
    apibible_api_key: '',
    apibible_bible_id: '',
    apibible_bible_name: 'API.Bible Custom',
  });
  const [stats, setStats] = useState(null);
  const [ollamaModels, setOllamaModels] = useState([]);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    api.getSettings().then((res) => {
      setForm((prev) => ({ ...prev, ...res.settings }));
      setStats(res.stats);
    });
    api.getAssistantStatus().then((st) => {
      setOllamaModels(st.models || []);
    });
  }, [open]);

  if (!open) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await api.saveSettings(form);
      setMsg('Settings saved successfully.');
      onSaved?.();
    } catch (err) {
      setMsg(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleImportDatasets = async () => {
    setImporting(true);
    setMsg('Downloading full KJV, ASV, BSB & Strong’s Lexicon...');
    try {
      const res = await api.importDatasets(['KJV', 'ASV', 'BSB']);
      const summary = Object.entries(res.translations || {})
        .map(([k, v]) => `${k}: ${v} verses`)
        .join(', ');
      setMsg(`Imported ${summary} · Strong's entries: ${res.lexicon}`);
      const refreshed = await api.getSettings();
      setStats(refreshed.stats);
      onSaved?.();
    } catch (err) {
      setMsg(`Dataset import failed: ${err.message}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="w-full max-w-xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
      >
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between"
          style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="font-serif-study font-bold text-lg">Workspace Settings &amp; Data Sources</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Typography */}
          <div className="space-y-1.5">
            <label className="font-semibold block">Scripture Reading Font Size ({fontSize}px)</label>
            <input
              type="range"
              min={15}
              max={26}
              value={fontSize}
              onChange={(e) => onChangeFontSize(Number(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Ollama */}
          <div
            className="p-3.5 rounded-xl space-y-2.5"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <h3 className="font-semibold text-sm" style={{ color: 'var(--accent-strong)' }}>
              Local AI via Ollama
            </h3>
            <div>
              <label className="block mb-1 font-medium">Ollama Endpoint URL</label>
              <input
                type="text"
                value={form.ollama_url}
                onChange={(e) => setForm({ ...form, ollama_url: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border outline-none"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">Default Ollama Model</label>
              {ollamaModels.length > 0 ? (
                <select
                  value={form.ollama_model}
                  onChange={(e) => setForm({ ...form, ollama_model: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border outline-none"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <option value="">Auto-select first available</option>
                  {ollamaModels.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={form.ollama_model}
                  onChange={(e) => setForm({ ...form, ollama_model: e.target.value })}
                  placeholder="e.g. llama3.2, qwen2.5:7b"
                  className="w-full px-2.5 py-1.5 rounded border outline-none"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                />
              )}
            </div>
          </div>

          {/* External Bible APIs */}
          <div
            className="p-3.5 rounded-xl space-y-2.5"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <h3 className="font-semibold text-sm" style={{ color: 'var(--accent-strong)' }}>
              External Bible APIs (Optional)
            </h3>
            <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              Connect your own ESV API or API.Bible key, or upload any PDF/EPUB Bible directly in the Library tab.
            </p>
            <div>
              <label className="block mb-1 font-medium">ESV API Token (api.esv.org)</label>
              <input
                type="password"
                value={form.esv_api_key}
                onChange={(e) => setForm({ ...form, esv_api_key: e.target.value })}
                placeholder="Paste your ESV API token..."
                className="w-full px-2.5 py-1.5 rounded border outline-none"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block mb-1 font-medium">API.Bible Key</label>
                <input
                  type="password"
                  value={form.apibible_api_key}
                  onChange={(e) => setForm({ ...form, apibible_api_key: e.target.value })}
                  placeholder="api.scripture.api.bible key"
                  className="w-full px-2.5 py-1.5 rounded border outline-none"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">API.Bible Bible ID</label>
                <input
                  type="text"
                  value={form.apibible_bible_id}
                  onChange={(e) => setForm({ ...form, apibible_bible_id: e.target.value })}
                  placeholder="e.g. de4e12af7f28f599-02"
                  className="w-full px-2.5 py-1.5 rounded border outline-none"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                />
              </div>
            </div>
          </div>

          {/* Local SQLite Dataset Stats */}
          <div
            className="p-3.5 rounded-xl space-y-2"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-sm" style={{ color: 'var(--accent-strong)' }}>
                <Database className="w-4 h-4" />
                Local SQLite Library Stats
              </div>
              <button
                type="button"
                onClick={handleImportDatasets}
                disabled={importing}
                className="flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
              >
                <RefreshCw className={`w-3 h-3 ${importing ? 'animate-spin' : ''}`} />
                {importing ? 'Downloading...' : 'Sync Full Public Bibles'}
              </button>
            </div>
            {stats && (
              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                <div>Translations: <strong>{stats.translations}</strong></div>
                <div>Verses: <strong>{stats.verses.toLocaleString()}</strong></div>
                <div>Strong’s: <strong>{stats.lexicon.toLocaleString()}</strong></div>
                <div>Books Uploaded: <strong>{stats.libraryBooks}</strong></div>
                <div>OIA Studies: <strong>{stats.studySessions}</strong></div>
              </div>
            )}
          </div>

          {msg && (
            <div className="p-2.5 rounded-lg text-xs" style={{ backgroundColor: 'var(--accent-soft)' }}>
              {msg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg cursor-pointer"
              style={{ color: 'var(--ink-muted)' }}
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
