import db from '../db.js';
import { resolveBook } from '../seedData.js';

function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export async function getOllamaStatus() {
  const baseUrl = getSetting('ollama_url', 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const savedModel = getSetting('ollama_model', '');
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const [tagsRes, psRes] = await Promise.all([
      fetch(`${baseUrl}/api/tags`, { signal: controller.signal }),
      fetch(`${baseUrl}/api/ps`, { signal: controller.signal }).catch(() => null),
    ]);
    clearTimeout(timer);

    if (!tagsRes.ok) {
      return { connected: false, baseUrl, selectedModel: savedModel, models: [], error: `HTTP ${tagsRes.status}` };
    }

    const data = await tagsRes.json();
    const models = (data.models || []).map((m) => ({
      name: m.name,
      size: m.size,
      modified_at: m.modified_at,
    }));

    let loadedModel = '';
    if (psRes && psRes.ok) {
      const psData = await psRes.json();
      loadedModel = psData.models?.[0]?.name || '';
    }

    const preferredDefault =
      savedModel ||
      loadedModel ||
      models.find((m) => !m.name.toLowerCase().includes('qwen3.5'))?.name ||
      models[0]?.name ||
      '';

    return {
      connected: true,
      baseUrl,
      selectedModel: preferredDefault,
      loadedModel,
      models,
      error: null,
    };
  } catch (err) {
    return {
      connected: false,
      baseUrl,
      selectedModel: savedModel,
      loadedModel: '',
      models: [],
      error: err.name === 'AbortError' ? 'Connection timed out' : err.message,
    };
  }
}

function normalizeForMatch(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/-\s*\n\s*/g, '') // de-hyphenate PDF line breaks
    .replace(/[,;:()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const REF_SCAN_REGEX =
  /\b((?:[1-3]\s*)?[A-Za-z]+(?:\s+of\s+[A-Za-z]+)?)\.?\s+(\d{1,3}):(\d{1,3})\b/gi;

function extractNormalizedBibleRefs(text) {
  const refs = new Map();
  let m;
  REF_SCAN_REGEX.lastIndex = 0;
  while ((m = REF_SCAN_REGEX.exec(String(text || ''))) !== null) {
    const book = resolveBook(m[1]);
    if (!book) continue;
    const key = `${book.book_number}:${m[2]}:${m[3]}`;
    if (!refs.has(key)) {
      refs.set(key, `${book.name} ${m[2]}:${m[3]}`);
    }
  }
  return refs;
}

/**
 * Deterministically audits the LLM output against the exact texts sent in the prompt:
 * 1) Verifies every quoted phrase (>= 18 chars) exists verbatim in the sent texts.
 * 2) Verifies every [Source N] citation index exists.
 * 3) Flags any Bible verse reference mentioned by the AI that was NOT in the sent Bibles or book excerpts.
 */
export function verifyGrounding(answer, { combinedContextText, ragChunks, scope, passageRef }) {
  const normContext = normalizeForMatch(combinedContextText);

  // 1. Check verbatim quotes in "..." or “...”
  const quoteRegex = /["“]([^"”]{18,320})["”]/g;
  const verifiedQuotes = [];
  const unverifiedQuotes = [];
  let qm;
  while ((qm = quoteRegex.exec(String(answer || ''))) !== null) {
    const rawQuote = qm[1].trim();
    // Split on ellipsis (...) if model elided middle words, check each >=15-char segment
    const segments = rawQuote
      .split(/\s*(?:\.\.\.|…)\s*/)
      .map((s) => normalizeForMatch(s).replace(/^[.,;:!?'"\s]+|[.,;:!?'"\s]+$/g, ''))
      .filter((s) => s.length >= 15);

    if (segments.length === 0) continue;
    const allMatched = segments.every((seg) => normContext.includes(seg));
    if (allMatched) {
      verifiedQuotes.push(rawQuote);
    } else {
      unverifiedQuotes.push(rawQuote);
    }
  }

  // 2. Check [Source N] citation indices
  const invalidSources = [];
  const srcRegex = /\[Source\s+(\d+)\]/gi;
  const usedSources = new Set();
  let sm;
  while ((sm = srcRegex.exec(String(answer || ''))) !== null) {
    const idx = Number(sm[1]);
    if (idx < 1 || idx > ragChunks.length) {
      invalidSources.push(`[Source ${idx}]`);
    } else {
      usedSources.add(idx);
    }
  }

  // 3. Check Bible references mentioned in answer against refs present in prompt context
  const allowedRefs = extractNormalizedBibleRefs(
    `${passageRef || ''}\n${combinedContextText}`
  );
  // Also allow chapter-level match for active passage (e.g. Romans 8:1-2 -> Romans 8:1, 8:2)
  const answerRefs = extractNormalizedBibleRefs(answer);
  const ungroundedRefs = [];
  for (const [key, label] of answerRefs.entries()) {
    if (!allowedRefs.has(key)) {
      // If scope === 'both' and passageRef is e.g. Romans 8:1-4, check range
      const parts = key.split(':').map(Number);
      const rangeMatch = /^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/.exec(String(passageRef || ''));
      let inActiveRange = false;
      if (scope === 'both' && rangeMatch) {
        const activeBook = resolveBook(rangeMatch[1]);
        const aCh = Number(rangeMatch[2]);
        const aStart = Number(rangeMatch[3]);
        const aEnd = Number(rangeMatch[4] || aStart);
        if (activeBook && parts[0] === activeBook.book_number && parts[1] === aCh && parts[2] >= aStart && parts[2] <= aEnd) {
          inActiveRange = true;
        }
      }
      if (!inActiveRange) {
        ungroundedRefs.push(label);
      }
    }
  }

  const passed =
    unverifiedQuotes.length === 0 &&
    invalidSources.length === 0 &&
    ungroundedRefs.length === 0;

  return {
    passed,
    verifiedQuoteCount: verifiedQuotes.length,
    unverifiedQuotes,
    invalidSources,
    ungroundedRefs,
    citedSourceCount: usedSources.size,
  };
}

function buildStrictGroundedMessages({
  prompt,
  scope = 'both',
  passageRef,
  availableBibleCodes,
  uploadedBookTitles,
  bookOutlines = [],
  biblePassagesByTranslation,
  referencedPassages,
  keywordVerses,
  ragChunks,
}) {
  const uploadedBookInventory =
    uploadedBookTitles.length > 0
      ? uploadedBookTitles.map((b) => `"${b.title}" (${b.author})`).join(', ')
      : 'None';

  const outlineBlock =
    bookOutlines.length > 0
      ? bookOutlines
          .map((o) => `- **${o.title}** (${o.author}): ${o.outlineText.replace(/\s+/g, ' ').slice(0, 260)}`)
          .join('\n')
      : 'None';

  if (scope === 'books_only') {
    const bookChunksSent = ragChunks.slice(0, 5).map((c, i) => {
      const snippet = String(c.content || '').slice(0, 850).trim();
      return `[Source ${i + 1}: "${c.bookTitle}" by ${c.author}, ${c.chapterTitle}${
        c.pageNumber ? ` (p. ${c.pageNumber})` : ''
      }]\n${snippet}`;
    });
    const bookOnlyBlock =
      bookChunksSent.length > 0
        ? bookChunksSent.join('\n\n---\n\n')
        : 'None (no uploaded book excerpts matched or no study books are uploaded).';

    const booksOnlySystem = `You are a strictly grounded Personal Library Research Assistant.

ZERO-HALLUCINATION RULES (MANDATORY):
1. Answer ONLY using facts, arguments, and wording explicitly present in the **BOOK OUTLINES** and **UPLOADED BOOK EXCERPTS** below. Nothing more, nothing less.
2. Quote exact verbatim phrases in quotation marks ("...") copied character-for-character from [Source N] to prove every key point, followed by [Source N].
3. NEVER add outside commentary, external Scripture references not written inside the excerpts, or training-memory knowledge.
4. If the excerpts do not contain the answer, reply ONLY with: "This is not found in the uploaded books provided for this query."`;

    const booksOnlyUser = `### Uploaded Study Books Inventory
${uploadedBookInventory}

### BOOK OUTLINES (Verbatim Structure)
${outlineBlock}

### UPLOADED BOOK EXCERPTS
${bookOnlyBlock}

---
### Question (Quote verbatim from the excerpts above and cite [Source N])
${prompt}`;

    return {
      messages: [
        { role: 'system', content: booksOnlySystem },
        { role: 'user', content: booksOnlyUser },
      ],
      contextText: `${outlineBlock}\n\n${bookOnlyBlock}`,
      sentPreview: bookOnlyBlock,
    };
  }

  // Budget characters carefully across translations and book chunks for local 4B models
  const bibleSections = biblePassagesByTranslation
    .slice(0, 4)
    .map((b) => `#### [${b.code} — ${b.name}]\n${b.text.slice(0, 750)}`)
    .join('\n\n');

  const extraRefSection =
    referencedPassages.length > 0
      ? referencedPassages
          .slice(0, 2)
          .map((r) => `#### [Referenced: ${r.ref}]\n${r.text.slice(0, 600)}`)
          .join('\n\n')
      : '';

  const keywordSection =
    keywordVerses.length > 0
      ? keywordVerses
          .slice(0, 4)
          .map((v) => `- [${v.translation_code} ${v.book_name} ${v.chapter}:${v.verse}] ${v.text}`)
          .join('\n')
      : '';

  const libraryChunksSent = ragChunks.slice(0, 3).map((c, i) => {
    const snippet = String(c.content || '').slice(0, 650).trim();
    return `[Source ${i + 1}: "${c.bookTitle}" by ${c.author}, ${c.chapterTitle}${
      c.pageNumber ? ` (p. ${c.pageNumber})` : ''
    }]\n${snippet}`;
  });
  const libraryBlock =
    libraryChunksSent.length > 0
      ? libraryChunksSent.join('\n\n---\n\n')
      : 'None (no matching uploaded book excerpts were found).';

  const systemPrompt = `You are a strictly grounded Bible & Personal Library Research Assistant.

ZERO-HALLUCINATION RULES (MANDATORY):
1. Answer ONLY using the **AVAILABLE BIBLE TEXTS** and **UPLOADED BOOK EXCERPTS** provided below. Nothing more, nothing less.
2. NEVER introduce outside theological terms, historical facts, commentators, or Bible verses from memory that are not written in the texts below.
3. Structure every answer clearly:
   - **Book Concept(s)**: Quote exact verbatim phrase(s) ("...") copied from [Source N] and cite [Source N].
   - **Passage Text**: Quote exact wording from the available Bible translations ([BSB], [NASB], [ERV], [KJV], etc.).
   - **Direct Application**: Apply ONLY the quoted book concept(s) directly to the quoted verse wording.
4. If the provided texts do not contain enough information, state clearly: "This is not found in the available Bible texts or uploaded books provided for this query."`;

  const allBibleText = `${bibleSections}\n${extraRefSection}\n${keywordSection}`.trim();

  const userContext = `### Grounding Inventory
- Available Bible Translations: ${availableBibleCodes.join(', ') || 'None'}
- Uploaded Study Books: ${uploadedBookInventory}

### BOOK OUTLINES (Verbatim Structure)
${outlineBlock}

### AVAILABLE BIBLE TEXTS — Active Passage: ${passageRef}
${bibleSections || '(No verses available for this passage in the database.)'}
${extraRefSection ? `\n### AVAILABLE BIBLE TEXTS — Explicitly Referenced\n${extraRefSection}` : ''}
${keywordSection ? `\n### AVAILABLE BIBLE TEXTS — Matching Verses\n${keywordSection}` : ''}

### UPLOADED BOOK EXCERPTS
${libraryBlock}

---
### Question (Quote verbatim from the sources above; apply ONLY those concepts to ONLY the verses above)
${prompt}`;

  return {
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContext },
    ],
    contextText: `${allBibleText}\n\n${outlineBlock}\n\n${libraryBlock}`,
    sentPreview: `### AVAILABLE BIBLE TEXTS (${passageRef})\n${allBibleText}\n\n### UPLOADED BOOK EXCERPTS\n${libraryBlock}`,
  };
}

export async function streamHermeneuticsAssistant({
  modelOverride,
  thinkMode = false,
  signal,
  onEvent,
  ...contextData
}) {
  const status = await getOllamaStatus();
  if (!status.connected) {
    onEvent({
      type: 'error',
      error: `Ollama is not reachable at ${status.baseUrl}. Start Ollama (e.g., \`ollama serve\`).`,
      citations: contextData.ragChunks || [],
    });
    return;
  }

  const model = modelOverride || status.selectedModel;
  if (!model) {
    onEvent({
      type: 'error',
      error: 'No Ollama model found. Pull one with `ollama pull gemma3:4b`.',
      citations: contextData.ragChunks || [],
    });
    return;
  }

  const { messages, contextText, sentPreview } = buildStrictGroundedMessages(contextData);

  onEvent({
    type: 'meta',
    model,
    citations: contextData.ragChunks || [],
    contextPreview: sentPreview,
  });

  const body = {
    model,
    stream: true,
    think: Boolean(thinkMode),
    messages,
    options: {
      temperature: 0.0,
      top_p: 0.1,
      repeat_penalty: 1.05,
      num_ctx: 4096,
      num_predict: 700,
    },
  };

  const resp = await fetch(`${status.baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!resp.ok) {
    const errText = await resp.text();
    onEvent({
      type: 'error',
      error: `Ollama returned ${resp.status}: ${errText}`,
      citations: contextData.ragChunks || [],
    });
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullAnswer = '';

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
        const chunk = JSON.parse(trimmed);
        if (chunk.error) {
          onEvent({ type: 'error', error: chunk.error });
          return;
        }
        if (chunk.message?.thinking) {
          onEvent({ type: 'thinking', text: chunk.message.thinking });
        }
        if (chunk.message?.content) {
          fullAnswer += chunk.message.content;
          onEvent({ type: 'token', text: chunk.message.content });
        }
        if (chunk.done) {
          const audit = verifyGrounding(fullAnswer, {
            combinedContextText: contextText,
            ragChunks: contextData.ragChunks || [],
            scope: contextData.scope || 'both',
            passageRef: contextData.passageRef,
          });
          onEvent({ type: 'audit', audit });
          onEvent({ type: 'done' });
        }
      } catch {
        // Ignore partial line
      }
    }
  }
  const finalAudit = verifyGrounding(fullAnswer, {
    combinedContextText: contextText,
    ragChunks: contextData.ragChunks || [],
    scope: contextData.scope || 'both',
    passageRef: contextData.passageRef,
  });
  onEvent({ type: 'audit', audit: finalAudit });
  onEvent({ type: 'done' });
}

export async function askHermeneuticsAssistant(params) {
  let answer = '';
  let model = params.modelOverride || '';
  let errorMsg = null;
  let audit = null;

  await streamHermeneuticsAssistant({
    ...params,
    onEvent: (ev) => {
      if (ev.type === 'meta') model = ev.model;
      else if (ev.type === 'token') answer += ev.text;
      else if (ev.type === 'audit') audit = ev.audit;
      else if (ev.type === 'error') errorMsg = ev.error;
    },
  });

  if (errorMsg) {
    return { ok: false, error: errorMsg, citations: params.ragChunks || [] };
  }
  return { ok: true, model, answer, audit, citations: params.ragChunks || [] };
}
