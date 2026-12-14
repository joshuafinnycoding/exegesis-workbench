import { Router } from 'express';
import db from '../db.js';
import { GENRE_GUIDES } from '../bibleMetadata.js';
import { fetchExternalChapter } from '../services/externalBibleService.js';
import { lookupExternalLexiconEntry } from '../services/lexiconBookService.js';

const router = Router();

router.get('/translations', (req, res) => {
  const rows = db
    .prepare(
      `SELECT t.*, COUNT(v.id) AS verse_count
       FROM translations t
       LEFT JOIN verses v ON v.translation_code = t.code
       GROUP BY t.code
       ORDER BY CASE t.source_type WHEN 'bundled' THEN 1 WHEN 'uploaded_pdf' THEN 2 ELSE 3 END, t.code`
    )
    .all();

  const settings = Object.fromEntries(
    db.prepare('SELECT key, value FROM settings').all().map((r) => [r.key, r.value])
  );

  const list = [...rows];
  if (!list.some((r) => r.code === 'ESV')) {
    list.push({
      code: 'ESV',
      name: 'English Standard Version (API)',
      language: 'en',
      source_type: 'api',
      description: settings.esv_api_key ? 'API key configured' : 'Requires ESV API key in Settings',
      verse_count: 0,
      configured: Boolean(settings.esv_api_key),
    });
  }
  if (!list.some((r) => r.code === 'APIBIBLE')) {
    list.push({
      code: 'APIBIBLE',
      name: settings.apibible_bible_name || 'API.Bible Custom Translation',
      language: 'en',
      source_type: 'api',
      description: settings.apibible_api_key && settings.apibible_bible_id ? 'API.Bible configured' : 'Requires API.Bible key & ID in Settings',
      verse_count: 0,
      configured: Boolean(settings.apibible_api_key && settings.apibible_bible_id),
    });
  }

  res.json(list);
});

router.get('/books', (req, res) => {
  const books = db.prepare('SELECT * FROM books_meta ORDER BY book_number ASC').all();
  res.json(
    books.map((b) => ({
      ...b,
      outline: JSON.parse(b.outline_json || '[]'),
      genreGuide: GENRE_GUIDES[b.genre] || null,
    }))
  );
});

router.get('/chapter', async (req, res) => {
  try {
    const translation = String(req.query.translation || 'BSB');
    const parallel = req.query.parallel ? String(req.query.parallel) : '';
    const bookNumber = Number(req.query.book || 45);
    const chapter = Number(req.query.chapter || 8);

    const bookMeta = db.prepare('SELECT * FROM books_meta WHERE book_number = ?').get(bookNumber);
    if (!bookMeta) return res.status(404).json({ error: 'Book not found' });

    const loadTranslationVerses = async (code) => {
      if (code === 'ESV' || code === 'APIBIBLE') {
        return await fetchExternalChapter(code, bookNumber, chapter);
      }
      return db
        .prepare(
          'SELECT verse, text FROM verses WHERE translation_code = ? AND book_number = ? AND chapter = ? ORDER BY verse ASC'
        )
        .all(code, bookNumber, chapter);
    };

    const verses = await loadTranslationVerses(translation);
    let parallelVerses = [];
    if (parallel && parallel !== translation) {
      try {
        parallelVerses = await loadTranslationVerses(parallel);
      } catch (err) {
        parallelVerses = [{ verse: 1, text: `[${parallel} unavailable: ${err.message}]` }];
      }
    }

    const interlinearRows = db
      .prepare(
        `SELECT w.*, l.short_def, l.long_def, l.pronunciation, l.derivation
         FROM interlinear_words w
         LEFT JOIN lexicon l ON l.strongs_id = w.strongs_id
         WHERE w.book_number = ? AND w.chapter = ?
         ORDER BY w.verse ASC, w.word_pos ASC`
      )
      .all(bookNumber, chapter);

    const interlinearByVerse = {};
    for (const w of interlinearRows) {
      if (!interlinearByVerse[w.verse]) interlinearByVerse[w.verse] = [];
      interlinearByVerse[w.verse].push(w);
    }

    const highlights = db
      .prepare('SELECT verse, color, tag, note FROM verse_highlights WHERE book_number = ? AND chapter = ?')
      .all(bookNumber, chapter);
    const highlightMap = Object.fromEntries(highlights.map((h) => [h.verse, h]));

    const crossRefs = db
      .prepare(
        `SELECT x.*, b.name AS to_book_name, b.abbr AS to_book_abbr
         FROM cross_references x
         JOIN books_meta b ON b.book_number = x.to_book
         WHERE x.from_book = ? AND x.from_chapter = ?
         ORDER BY x.from_verse ASC, x.votes DESC`
      )
      .all(bookNumber, chapter);

    res.json({
      book: {
        ...bookMeta,
        outline: JSON.parse(bookMeta.outline_json || '[]'),
        genreGuide: GENRE_GUIDES[bookMeta.genre] || null,
      },
      chapter,
      translation,
      parallel,
      verses,
      parallelVerses,
      interlinearByVerse,
      highlights: highlightMap,
      crossRefs,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/preview', (req, res) => {
  const bookNumber = Number(req.query.book);
  const chapter = Number(req.query.chapter);
  const verseStart = Number(req.query.verseStart || 1);
  const verseEnd = Number(req.query.verseEnd || verseStart);
  const translation = String(req.query.translation || 'BSB');

  const verses = db
    .prepare(
      `SELECT book_name, chapter, verse, text
       FROM verses
       WHERE translation_code = ? AND book_number = ? AND chapter = ? AND verse BETWEEN ? AND ?
       ORDER BY verse ASC`
    )
    .all(translation, bookNumber, chapter, verseStart, verseEnd);

  res.json({ verses });
});

router.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  const translation = String(req.query.translation || 'BSB');
  if (!q) return res.json({ results: [] });

  // Clean query for FTS5
  const cleaned = q
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => `"${t}"`)
    .join(' ');

  if (!cleaned) return res.json({ results: [] });

  const safeCode = translation.replace(/[^a-zA-Z0-9_-]/g, '');
  const ftsQuery = `translation_code:${safeCode} AND (${cleaned})`;

  try {
    const results = db
      .prepare(
        `SELECT v.book_number, v.book_name, v.chapter, v.verse, v.text
         FROM verses_fts
         JOIN verses v ON v.id = verses_fts.rowid
         WHERE verses_fts MATCH ?
         LIMIT 60`
      )
      .all(ftsQuery);
    res.json({ results });
  } catch {
    const results = db
      .prepare(
        `SELECT book_number, book_name, chapter, verse, text
         FROM verses
         WHERE translation_code = ? AND text LIKE ?
         LIMIT 60`
      )
      .all(translation, `%${q}%`);
    res.json({ results });
  }
});

router.get('/lexicon', (req, res) => {
  const id = String(req.query.id || '').trim().toUpperCase();
  const q = String(req.query.q || '').trim();

  if (id) {
    const entry = db.prepare('SELECT * FROM lexicon WHERE strongs_id = ?').get(id);
    if (!entry) return res.status(404).json({ error: 'Strong’s entry not found' });

    const occurrences = db
      .prepare(
        `SELECT DISTINCT w.book_number, b.name AS book_name, w.chapter, w.verse, w.surface, w.gloss, w.morph
         FROM interlinear_words w
         JOIN books_meta b ON b.book_number = w.book_number
         WHERE w.strongs_id = ?
         ORDER BY w.book_number, w.chapter, w.verse
         LIMIT 30`
      )
      .all(id);

    const externalLexicon = lookupExternalLexiconEntry({
      language: entry.language,
      lemma: entry.lemma,
      translit: entry.translit,
    });

    return res.json({ entry, occurrences, externalLexicon });
  }

  if (!q) {
    const sample = db.prepare('SELECT * FROM lexicon LIMIT 25').all();
    return res.json({ entries: sample });
  }

  try {
    const clean = q
      .replace(/[^a-zA-Z0-9\s\u0370-\u03FF\u0590-\u05FF]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => `"${t}"*`)
      .join(' OR ');
    const entries = db
      .prepare(
        `SELECT l.*
         FROM lexicon_fts
         JOIN lexicon l ON l.rowid = lexicon_fts.rowid
         WHERE lexicon_fts MATCH ?
         LIMIT 30`
      )
      .all(clean);
    return res.json({ entries });
  } catch {
    const entries = db
      .prepare(
        `SELECT * FROM lexicon
         WHERE strongs_id LIKE ? OR translit LIKE ? OR short_def LIKE ? OR lemma LIKE ?
         LIMIT 30`
      )
      .all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    return res.json({ entries });
  }
});

router.get('/concordance', (req, res) => {
  const mode = String(req.query.mode || 'english'); // 'english' | 'strongs'
  const q = String(req.query.q || '').trim();
  const translation = String(req.query.translation || 'BSB');
  const scope = String(req.query.scope || 'all'); // 'all' | 'OT' | 'NT' | '<book_number>'
  const bookFilter = req.query.bookFilter ? Number(req.query.bookFilter) : null;
  const prefix = req.query.prefix === 'true';
  const limit = Math.min(Number(req.query.limit || 100), 250);
  const offset = Math.max(Number(req.query.offset || 0), 0);

  if (!q) {
    return res.json({ mode, q, totalOccurrences: 0, bookDistribution: [], results: [], entry: null, candidates: [] });
  }

  if (mode === 'strongs') {
    let strongsId = '';
    let candidates = [];
    const upper = q.toUpperCase();

    if (/^[GH]\d+$/.test(upper)) {
      strongsId = upper;
    } else {
      // Search lexicon for matching Strong's candidates by translit, lemma, or definition
      try {
        const cleanLex = q
          .replace(/[^a-zA-Z0-9\s\u0370-\u03FF\u0590-\u05FF]/g, ' ')
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map((t) => `"${t}"*`)
          .join(' AND ');
        candidates = db
          .prepare(
            `SELECT l.*
             FROM lexicon_fts
             JOIN lexicon l ON l.rowid = lexicon_fts.rowid
             WHERE lexicon_fts MATCH ?
             LIMIT 12`
          )
          .all(cleanLex);
      } catch {
        candidates = db
          .prepare(
            `SELECT * FROM lexicon
             WHERE translit LIKE ? OR short_def LIKE ? OR lemma LIKE ?
             LIMIT 12`
          )
          .all(`%${q}%`, `%${q}%`, `%${q}%`);
      }
      strongsId = candidates[0]?.strongs_id || '';
    }

    if (!strongsId) {
      return res.json({ mode, q, totalOccurrences: 0, bookDistribution: [], results: [], entry: null, candidates: [] });
    }

    const entry = db.prepare('SELECT * FROM lexicon WHERE strongs_id = ?').get(strongsId) || null;

    // Book-by-book occurrence counts across all 66 books
    let scopeSql = '';
    const scopeParams = [strongsId];
    if (scope === 'OT' || scope === 'NT') {
      scopeSql = 'AND b.testament = ?';
      scopeParams.push(scope);
    } else if (/^\d+$/.test(scope)) {
      scopeSql = 'AND w.book_number = ?';
      scopeParams.push(Number(scope));
    }

    const distRows = db
      .prepare(
        `SELECT w.book_number, b.name AS book_name, b.abbr, b.testament, COUNT(*) AS count
         FROM interlinear_words w
         JOIN books_meta b ON b.book_number = w.book_number
         WHERE w.strongs_id = ? ${scopeSql}
         GROUP BY w.book_number
         ORDER BY w.book_number ASC`
      )
      .all(...scopeParams);

    const totalOccurrences = distRows.reduce((acc, r) => acc + r.count, 0);

    const filterParams = [translation, strongsId];
    let filterSql = '';
    if (scope === 'OT' || scope === 'NT') {
      filterSql += ' AND b.testament = ?';
      filterParams.push(scope);
    } else if (/^\d+$/.test(scope)) {
      filterSql += ' AND w.book_number = ?';
      filterParams.push(Number(scope));
    }
    if (bookFilter) {
      filterSql += ' AND w.book_number = ?';
      filterParams.push(bookFilter);
    }
    filterParams.push(limit, offset);

    const results = db
      .prepare(
        `SELECT w.book_number, b.name AS book_name, b.abbr, b.testament, w.chapter, w.verse,
                w.surface, w.translit, w.morph, w.gloss, v.text AS verse_text
         FROM interlinear_words w
         JOIN books_meta b ON b.book_number = w.book_number
         LEFT JOIN verses v
           ON v.translation_code = ?
          AND v.book_number = w.book_number
          AND v.chapter = w.chapter
          AND v.verse = w.verse
         WHERE w.strongs_id = ? ${filterSql}
         ORDER BY w.book_number ASC, w.chapter ASC, w.verse ASC, w.word_pos ASC
         LIMIT ? OFFSET ?`
      )
      .all(...filterParams);

    return res.json({
      mode,
      q: strongsId,
      entry,
      candidates,
      totalOccurrences,
      bookDistribution: distRows,
      results,
    });
  }

  // English Word / Phrase Concordance across selected translation
  const safeCode = translation.replace(/[^a-zA-Z0-9_-]/g, '');
  const words = q
    .replace(/[^a-zA-Z0-9\s'-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) {
    return res.json({ mode, q, totalOccurrences: 0, bookDistribution: [], results: [] });
  }

  const termExpr =
    words.length > 1
      ? `"${words.join(' ')}"`
      : prefix
      ? `"${words[0]}"*`
      : `"${words[0]}"`;
  const ftsQuery = `translation_code:${safeCode} AND text:${termExpr}`;

  try {
    let scopeSql = '';
    const scopeParams = [ftsQuery];
    if (scope === 'OT' || scope === 'NT') {
      scopeSql = 'AND b.testament = ?';
      scopeParams.push(scope);
    } else if (/^\d+$/.test(scope)) {
      scopeSql = 'AND v.book_number = ?';
      scopeParams.push(Number(scope));
    }

    const distRows = db
      .prepare(
        `SELECT v.book_number, v.book_name, b.abbr, b.testament, COUNT(*) AS count
         FROM verses_fts
         JOIN verses v ON v.id = verses_fts.rowid
         JOIN books_meta b ON b.book_number = v.book_number
         WHERE verses_fts MATCH ? ${scopeSql}
         GROUP BY v.book_number
         ORDER BY v.book_number ASC`
      )
      .all(...scopeParams);

    const totalOccurrences = distRows.reduce((acc, r) => acc + r.count, 0);

    const resParams = [ftsQuery];
    let resSql = '';
    if (scope === 'OT' || scope === 'NT') {
      resSql += ' AND b.testament = ?';
      resParams.push(scope);
    } else if (/^\d+$/.test(scope)) {
      resSql += ' AND v.book_number = ?';
      resParams.push(Number(scope));
    }
    if (bookFilter) {
      resSql += ' AND v.book_number = ?';
      resParams.push(bookFilter);
    }
    resParams.push(limit, offset);

    const results = db
      .prepare(
        `SELECT v.book_number, v.book_name, b.abbr, b.testament, v.chapter, v.verse, v.text AS verse_text
         FROM verses_fts
         JOIN verses v ON v.id = verses_fts.rowid
         JOIN books_meta b ON b.book_number = v.book_number
         WHERE verses_fts MATCH ? ${resSql}
         ORDER BY v.book_number ASC, v.chapter ASC, v.verse ASC
         LIMIT ? OFFSET ?`
      )
      .all(...resParams);

    return res.json({
      mode,
      q,
      translation: safeCode,
      totalOccurrences,
      bookDistribution: distRows,
      results,
    });
  } catch (err) {
    return res.status(400).json({ error: `Invalid concordance query: ${err.message}` });
  }
});

export default router;
