const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, options);
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const data = await res.json();
      msg = data.error || msg;
    } else {
      msg = await res.text();
    }
    throw new Error(msg);
  }
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res.text();
}

export const api = {
  getTranslations: () => request('/bibles/translations'),
  getBooks: () => request('/bibles/books'),
  getChapter: ({ book, chapter, translation, parallel }) => {
    const params = new URLSearchParams({ book, chapter, translation });
    if (parallel) params.set('parallel', parallel);
    return request(`/bibles/chapter?${params.toString()}`);
  },
  getPreview: ({ book, chapter, verseStart, verseEnd, translation }) => {
    const params = new URLSearchParams({ book, chapter, verseStart, verseEnd, translation });
    return request(`/bibles/preview?${params.toString()}`);
  },
  searchBible: (q, translation) =>
    request(`/bibles/search?q=${encodeURIComponent(q)}&translation=${encodeURIComponent(translation)}`),
  lookupLexicon: ({ id, q }) => {
    const params = new URLSearchParams();
    if (id) params.set('id', id);
    if (q) params.set('q', q);
    return request(`/bibles/lexicon?${params.toString()}`);
  },
  getConcordance: ({ mode = 'english', q, translation = 'BSB', scope = 'all', bookFilter, prefix = false, limit = 100, offset = 0 }) => {
    const params = new URLSearchParams({ mode, q, translation, scope, prefix: String(prefix), limit, offset });
    if (bookFilter) params.set('bookFilter', bookFilter);
    return request(`/bibles/concordance?${params.toString()}`);
  },

  // Study sessions, highlights, discourse
  getSessions: (book, chapter) => {
    const params = new URLSearchParams();
    if (book) params.set('book', book);
    if (chapter) params.set('chapter', chapter);
    const qs = params.toString();
    return request(`/study/sessions${qs ? `?${qs}` : ''}`);
  },
  saveSession: (payload) =>
    request('/study/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteSession: (id) => request(`/study/sessions/${id}`, { method: 'DELETE' }),
  saveHighlight: (payload) =>
    request('/study/highlights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteHighlight: (book_number, chapter, verse) =>
    request(`/study/highlights?book_number=${book_number}&chapter=${chapter}&verse=${verse}`, {
      method: 'DELETE',
    }),
  getDiscourse: (book, chapter) => request(`/study/discourse?book=${book}&chapter=${chapter}`),
  saveDiscourse: (payload) =>
    request('/study/discourse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteDiscourse: (id) => request(`/study/discourse/${id}`, { method: 'DELETE' }),
  getExportUrl: ({ book, chapter, translation, sessionId }) => {
    const params = new URLSearchParams({ book, chapter, translation });
    if (sessionId) params.set('sessionId', sessionId);
    return `${BASE}/study/export?${params.toString()}`;
  },

  // Library (PDF, EPUB, DOCX, TXT, MD + Bible PDFs)
  getLibraryBooks: () => request('/library'),
  uploadLibraryBook: (formData) =>
    request('/library/upload', {
      method: 'POST',
      body: formData,
    }),
  searchLibrary: (q, bookId) => {
    const params = new URLSearchParams({ q });
    if (bookId) params.set('bookId', bookId);
    return request(`/library/search?${params.toString()}`);
  },
  getBookChunks: (bookId, page = 0, limit = 25) =>
    request(`/library/${bookId}/chunks?page=${page}&limit=${limit}`),
  reindexBibleBook: (bookId, payload = {}) =>
    request(`/library/${bookId}/reindex-bible`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteLibraryBook: (bookId) => request(`/library/${bookId}`, { method: 'DELETE' }),

  // Ollama Assistant
  getAssistantStatus: () => request('/assistant/status'),
  askAssistant: (payload) =>
    request('/assistant/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  streamAssistant: async (payload, { signal, onEvent }) => {
    const res = await fetch(`${BASE}/assistant/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    if (!res.ok) {
      throw new Error(`Stream request failed (${res.status})`);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          onEvent(JSON.parse(trimmed));
        } catch {
          // Ignore malformed chunk
        }
      }
    }
  },

  // Settings
  getSettings: () => request('/settings'),
  saveSettings: (payload) =>
    request('/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  importDatasets: (translations) =>
    request('/settings/import-datasets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ translations }),
    }),
};
