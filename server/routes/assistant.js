import { Router } from 'express';
import db from '../db.js';
import { resolveBook } from '../seedData.js';
import { getUploadedBookOutlines, searchLibraryChunks } from '../services/ragService.js';
import { lookupExternalLexiconEntry } from '../services/lexiconBookService.js';
import {
  askHermeneuticsAssistant,
  getOllamaStatus,
  streamHermeneuticsAssistant,
} from '../services/ollamaService.js';

const router = Router();

router.get('/status', async (req, res) => {
  const status = await getOllamaStatus();
  res.json(status);
});

const REF_IN_PROMPT_REGEX =
  /\b((?:[1-3]\s*)?[A-Za-z]+(?:\s+of\s+[A-Za-z]+)?)\s+(\d{1,3}):(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\b/gi;

function extractPromptReferences(prompt, activeBookNum, activeChapter) {
  const refs = [];
  let match;
  REF_IN_PROMPT_REGEX.lastIndex = 0;
  while ((match = REF_IN_PROMPT_REGEX.exec(prompt)) !== null) {
    const resolved = resolveBook(match[1]);
    if (!resolved) continue;
    const ch = Number(match[2]);
    const vStart = Number(match[3]);
    const vEnd = match[4] ? Number(match[4]) : vStart;
    if (resolved.book_number === activeBookNum && ch === activeChapter) continue;
    refs.push({ book: resolved, chapter: ch, vStart, vEnd: Math.min(vEnd, vStart + 10) });
    if (refs.length >= 4) break;
  }
  return refs;
}

function searchBibleVersesForPrompt(prompt, translation, excludeBookNum, excludeChapter) {
  const stopWords = new Set([
    'the', 'and', 'for', 'that', 'this', 'with', 'from', 'what', 'when', 'where',
    'which', 'who', 'whom', 'whose', 'why', 'how', 'into', 'upon', 'about',
    'does', 'mean', 'passage', 'verse', 'verses', 'chapter', 'book', 'bible', 'uploaded',
    'books', 'compare', 'available', 'bibles', 'say', 'says', 'stick', 'only',
    'pick', 'relevant', 'hermeneutical', 'concepts', 'concept', 'apply', 'directly',
    'across', 'interpretation', 'principles', 'principle', 'summarize', 'based',
  ]);
  const tokens = String(prompt || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w));
  const unique = Array.from(new Set(tokens)).slice(0, 6);
  if (unique.length === 0) return [];

  const termsExpr = unique.map((t) => `"${t}"`).join(' OR ');
  const safeCode = String(translation || 'BSB').replace(/[^a-zA-Z0-9_-]/g, '');
  const ftsQuery = `translation_code:${safeCode} AND (${termsExpr})`;
  try {
    return db
      .prepare(
        `SELECT v.translation_code, v.book_number, v.book_name, v.chapter, v.verse, v.text
         FROM verses_fts
         JOIN verses v ON v.id = verses_fts.rowid
         WHERE verses_fts MATCH ?
           AND NOT (v.book_number = ? AND v.chapter = ?)
         LIMIT 6`
      )
      .all(ftsQuery, excludeBookNum, excludeChapter);
  } catch {
    return [];
  }
}

function gatherPassageContext(body) {
  const {
    prompt,
    scope = 'both', // 'books_only' | 'both'
    bookNumber = 45,
    chapter = 8,
    verseStart = 1,
    verseEnd = 17,
    translation = 'BSB',
    model,
    thinkMode = false,
    bookIdFilter = null,
  } = body;

  const uploadedBookTitles = db
    .prepare("SELECT title, author, category FROM library_books WHERE category != 'bible_pdf'")
    .all();

  if (scope === 'books_only') {
    const ragChunks = searchLibraryChunks({
      query: prompt,
      bookName: null,
      chapter: null,
      limit: 5,
      bookIdFilter,
      excludeBibleImports: true,
    });
    const bookOutlines = getUploadedBookOutlines(bookIdFilter);

    return {
      prompt,
      scope: 'books_only',
      passageRef: null,
      activeTranslation: null,
      availableBibleCodes: [],
      uploadedBookTitles,
      bookOutlines,
      biblePassagesByTranslation: [],
      referencedPassages: [],
      keywordVerses: [],
      ragChunks,
      modelOverride: model,
      thinkMode,
    };
  }

  const bookMeta = db.prepare('SELECT * FROM books_meta WHERE book_number = ?').get(Number(bookNumber));
  const passageRef = `${bookMeta?.name || 'Book'} ${chapter}:${verseStart}${
    verseEnd > verseStart ? `-${verseEnd}` : ''
  }`;

  // Gather active passage across all available Bible translations in the database
  const availableTranslations = db
    .prepare(
      `SELECT t.code, t.name, t.source_type
       FROM translations t
       WHERE EXISTS (
         SELECT 1 FROM verses v
         WHERE v.translation_code = t.code AND v.book_number = ? AND v.chapter = ?
       )
       ORDER BY CASE WHEN t.code = ? THEN 0 WHEN t.source_type = 'uploaded_pdf' THEN 1 ELSE 2 END, t.code`
    )
    .all(Number(bookNumber), Number(chapter), translation)
    .slice(0, 6);

  const fetchVersesStmt = db.prepare(
    `SELECT verse, text FROM verses
     WHERE translation_code = ? AND book_number = ? AND chapter = ? AND verse BETWEEN ? AND ?
     ORDER BY verse ASC`
  );

  const biblePassagesByTranslation = [];
  for (const t of availableTranslations) {
    const rows = fetchVersesStmt.all(
      t.code,
      Number(bookNumber),
      Number(chapter),
      Number(verseStart),
      Number(verseEnd)
    );
    if (rows.length > 0) {
      biblePassagesByTranslation.push({
        code: t.code,
        name: t.name,
        text: rows.map((v) => `${v.verse}. ${v.text}`).join('\n'),
      });
    }
  }

  // Gather any other Bible passages explicitly referenced in the user's question
  const extraRefs = extractPromptReferences(prompt, Number(bookNumber), Number(chapter));
  const referencedPassages = [];
  for (const ref of extraRefs) {
    const rows = fetchVersesStmt.all(
      translation,
      ref.book.book_number,
      ref.chapter,
      ref.vStart,
      ref.vEnd
    );
    if (rows.length > 0) {
      referencedPassages.push({
        ref: `${ref.book.name} ${ref.chapter}:${ref.vStart}${ref.vEnd > ref.vStart ? `-${ref.vEnd}` : ''} (${translation})`,
        text: rows.map((v) => `${v.verse}. ${v.text}`).join('\n'),
      });
    }
  }

  // Search available Bible verses for query keywords
  const keywordVerses = searchBibleVersesForPrompt(
    prompt,
    translation,
    Number(bookNumber),
    Number(chapter)
  );

  // Retrieve excerpts strictly from uploaded books (excluding Bible PDF/EPUB translations unless explicitly filtered)
  const samplePassageText = biblePassagesByTranslation[0]?.text?.slice(0, 260) || '';
  const ragChunks = searchLibraryChunks({
    query: `${prompt} ${bookMeta?.genre || ''} ${samplePassageText}`,
    bookName: bookMeta?.name,
    chapter: Number(chapter),
    limit: 4,
    bookIdFilter,
    excludeBibleImports: true,
  });

  // If user asks about Greek/Hebrew words, BDAG, HALOT, or filters to BDAG/HALOT, inject matching lexicon headword entry
  const wantsLexiconBook =
    /\b(?:bdag|halot|lexicon|greek|hebrew|meaning|word study|definition|lemma)\b/i.test(prompt) ||
    Boolean(bookIdFilter);
  if (wantsLexiconBook) {
    const commonParticles = new Set([
      'G3588', 'G2532', 'G1161', 'G1722', 'G1519', 'G4314', 'G1063', 'G846', 'G3739', 'G3754', 'G3361', 'G3756',
      'H853', 'H413', 'H5921', 'H3588', 'H834', 'H4480', 'H3605', 'H3808',
    ]);
    const verseWords = db
      .prepare(
        `SELECT DISTINCT w.strongs_id, l.language, l.lemma, l.translit
         FROM interlinear_words w
         JOIN lexicon l ON l.strongs_id = w.strongs_id
         WHERE w.book_number = ? AND w.chapter = ? AND w.verse BETWEEN ? AND ? AND w.strongs_id != ''
         LIMIT 12`
      )
      .all(Number(bookNumber), Number(chapter), Number(verseStart), Number(verseEnd));
    const targetWord =
      verseWords.find((w) => !commonParticles.has(w.strongs_id)) || verseWords[0];
    if (targetWord) {
      const extLex = lookupExternalLexiconEntry(targetWord);
      if (extLex && (!bookIdFilter || Number(bookIdFilter) === extLex.bookId)) {
        if (!ragChunks.some((c) => c.chunkId === extLex.chunkId)) {
          ragChunks.unshift({
            ...extLex,
            category: 'lexicon',
            fileType: 'PDF',
            content: extLex.excerpt,
            scriptureRefs: '',
          });
        }
      }
    }
  }

  const bookOutlines = getUploadedBookOutlines(bookIdFilter);

  const availableBibleCodes = db
    .prepare('SELECT DISTINCT translation_code FROM verses ORDER BY translation_code')
    .all()
    .map((r) => r.translation_code);

  return {
    prompt,
    scope: 'both',
    passageRef,
    activeTranslation: translation,
    availableBibleCodes,
    uploadedBookTitles,
    bookOutlines,
    biblePassagesByTranslation,
    referencedPassages,
    keywordVerses,
    ragChunks,
    modelOverride: model,
    thinkMode,
  };
}

router.post('/ask', async (req, res) => {
  try {
    if (!req.body?.prompt || !String(req.body.prompt).trim()) {
      return res.status(400).json({ error: 'Prompt is required' });
    }
    const ctx = gatherPassageContext(req.body);
    const result = await askHermeneuticsAssistant(ctx);
    res.json(result);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/stream', async (req, res) => {
  if (!req.body?.prompt || !String(req.body.prompt).trim()) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const abortController = new AbortController();
  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableFinished) {
      clientClosed = true;
      abortController.abort();
    }
  });

  const writeEvent = (obj) => {
    if (!clientClosed && !res.writableEnded) {
      res.write(`${JSON.stringify(obj)}\n`);
    }
  };

  try {
    const ctx = gatherPassageContext(req.body);
    await streamHermeneuticsAssistant({
      ...ctx,
      signal: abortController.signal,
      onEvent: writeEvent,
    });
  } catch (err) {
    if (err.name !== 'AbortError') {
      writeEvent({ type: 'error', error: err.message });
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
});

export default router;
