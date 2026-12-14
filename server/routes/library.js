import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import db, { getDataDirs } from '../db.js';
import { parseBookFile, extractBibleVersesFromSections } from '../parsers/bookParser.js';
import { searchLibraryChunks } from '../services/ragService.js';

const { UPLOADS_DIR } = getDataDirs();

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS_DIR),
  filename: (_, file, cb) => {
    const safe = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    cb(null, safe);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowed = ['.pdf', '.epub', '.docx', '.txt', '.md', '.markdown'];
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error(`Unsupported book format: ${ext}. Supported: PDF, EPUB, DOCX, TXT, MD`));
  },
});

const router = Router();

router.get('/', (req, res) => {
  const books = db.prepare('SELECT * FROM library_books ORDER BY created_at DESC').all();
  res.json(books);
});

const KNOWN_BIBLE_CODES = [
  'NKJV', 'NRSV', 'NASB', 'HCSB', 'ESV', 'NIV', 'NLT', 'CSB', 'ERV',
  'AMP', 'MSG', 'NET', 'GNT', 'CEV', 'LSB', 'YLT', 'RSV', 'KJV', 'ASV', 'WEB', 'BSB',
];

function inferBibleCode(rawCode, title, originalName) {
  if (rawCode && rawCode.trim()) {
    return rawCode.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 10).toUpperCase();
  }
  const haystack = `${title} ${originalName}`.toUpperCase();
  for (const code of KNOWN_BIBLE_CODES) {
    if (new RegExp(`\\b${code}\\b`).test(haystack) || haystack.includes(code)) {
      return code;
    }
  }
  return (
    title
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 8)
      .toUpperCase() || 'BIBLE'
  );
}

router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const {
      title: customTitle,
      author: customAuthor,
      category = 'commentary',
      importAsBible = 'false',
      translationCode: rawCode = '',
      translationName: rawTransName = '',
    } = req.body;

    const parsed = await parseBookFile(req.file.path, req.file.originalname);
    const finalTitle = (customTitle || parsed.title || req.file.originalname).trim();
    const finalAuthor = (customAuthor || parsed.author || 'Unknown').trim();
    const explicitBible = importAsBible === 'true' || importAsBible === true || category === 'bible_pdf';

    // Always try extracting Bible verses if explicitly marked OR if file has enough sections to be a Bible
    let extractedVerses = [];
    let bookSet = new Set();
    if (explicitBible || parsed.sections.length >= 15 || /\bbible\b/i.test(`${finalTitle} ${req.file.originalname}`)) {
      extractedVerses = extractBibleVersesFromSections(parsed.sections);
      for (const v of extractedVerses) bookSet.add(v.book_number);
    }

    const autoDetectedBible = !explicitBible && extractedVerses.length >= 500 && bookSet.size >= 10;
    const isBible = explicitBible || autoDetectedBible;

    let finalTransCode = null;
    let versesImported = 0;
    let booksDetected = 0;

    if (isBible) {
      const cleanCode = inferBibleCode(rawCode, finalTitle, req.file.originalname);
      finalTransCode = cleanCode;
      const transName = (rawTransName || finalTitle).trim();

      if (extractedVerses.length > 0) {
        db.prepare('DELETE FROM verses WHERE translation_code = ?').run(cleanCode);
        db.prepare(
          `INSERT OR REPLACE INTO translations (code, name, language, source_type, description)
           VALUES (?, ?, 'en', 'uploaded_pdf', ?)`
        ).run(cleanCode, transName, `Imported from ${req.file.originalname}`);

        const insVerse = db.prepare(
          `INSERT OR REPLACE INTO verses (translation_code, book_number, book_name, chapter, verse, text)
           VALUES (?, ?, ?, ?, ?, ?)`
        );
        db.exec('BEGIN');
        try {
          for (const v of extractedVerses) {
            insVerse.run(cleanCode, v.book_number, v.book_name, v.chapter, v.verse, v.text);
          }
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        versesImported = extractedVerses.length;
        booksDetected = bookSet.size;
      }
    }

    const info = db
      .prepare(
        `INSERT INTO library_books
         (title, author, category, file_name, file_path, file_type, file_size, total_chunks, parsed_translation_code)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        finalTitle,
        finalAuthor,
        isBible ? 'bible_pdf' : category,
        req.file.originalname,
        req.file.path,
        parsed.fileType,
        req.file.size,
        parsed.chunks.length,
        finalTransCode
      );

    const bookId = Number(info.lastInsertRowid);
    const insChunk = db.prepare(
      `INSERT INTO library_chunks (book_id, chunk_index, chapter_title, page_number, content, scripture_refs)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    db.exec('BEGIN');
    try {
      for (const ch of parsed.chunks) {
        insChunk.run(bookId, ch.chunkIndex, ch.chapterTitle, ch.pageNumber, ch.content, ch.scriptureRefs);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const savedBook = db.prepare('SELECT * FROM library_books WHERE id = ?').get(bookId);
    res.status(201).json({
      book: savedBook,
      versesImported,
      booksDetected,
      translationCode: finalTransCode,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  const bookId = req.query.bookId ? Number(req.query.bookId) : null;
  if (!q) return res.json({ results: [] });

  const results = searchLibraryChunks({
    query: q,
    bookIdFilter: bookId,
    limit: 20,
  });
  res.json({ results });
});

router.get('/:id/chunks', (req, res) => {
  const bookId = Number(req.params.id);
  const book = db.prepare('SELECT * FROM library_books WHERE id = ?').get(bookId);
  if (!book) return res.status(404).json({ error: 'Book not found' });

  const page = Number(req.query.page || 0);
  const limit = Number(req.query.limit || 25);
  const offset = page * limit;

  const chunks = db
    .prepare(
      `SELECT id, chunk_index, chapter_title, page_number, content, scripture_refs
       FROM library_chunks
       WHERE book_id = ?
       ORDER BY chunk_index ASC
       LIMIT ? OFFSET ?`
    )
    .all(bookId, limit, offset);

  res.json({ book, chunks });
});

router.post('/:id/reindex-bible', async (req, res) => {
  try {
    const bookId = Number(req.params.id);
    const book = db.prepare('SELECT * FROM library_books WHERE id = ?').get(bookId);
    if (!book) return res.status(404).json({ error: 'Book not found' });

    const parsed = await parseBookFile(book.file_path, book.file_name);
    const cleanCode = (
      req.body?.translationCode ||
      book.parsed_translation_code ||
      book.title.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) ||
      'PDFBIBLE'
    ).toUpperCase();
    const transName = (req.body?.translationName || book.title).trim();

    const extractedVerses = extractBibleVersesFromSections(parsed.sections);
    if (extractedVerses.length === 0) {
      return res.status(400).json({ error: 'No Bible book/chapter/verse structure detected in this file.' });
    }

    // Replace existing verses for this translation code
    db.prepare('DELETE FROM verses WHERE translation_code = ?').run(cleanCode);
    db.prepare(
      `INSERT OR REPLACE INTO translations (code, name, language, source_type, description)
       VALUES (?, ?, 'en', 'uploaded_pdf', ?)`
    ).run(cleanCode, transName, `Imported from ${book.file_name}`);

    const insVerse = db.prepare(
      `INSERT OR REPLACE INTO verses (translation_code, book_number, book_name, chapter, verse, text)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const bookSet = new Set();
    db.exec('BEGIN');
    try {
      for (const v of extractedVerses) {
        insVerse.run(cleanCode, v.book_number, v.book_name, v.chapter, v.verse, v.text);
        bookSet.add(v.book_number);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    db.prepare(
      `UPDATE library_books SET category = 'bible_pdf', parsed_translation_code = ? WHERE id = ?`
    ).run(cleanCode, bookId);

    res.json({
      translationCode: cleanCode,
      versesImported: extractedVerses.length,
      booksDetected: bookSet.size,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  const bookId = Number(req.params.id);
  const book = db.prepare('SELECT * FROM library_books WHERE id = ?').get(bookId);
  if (!book) return res.status(404).json({ error: 'Book not found' });

  if (book.parsed_translation_code) {
    db.prepare('DELETE FROM verses WHERE translation_code = ?').run(book.parsed_translation_code);
    db.prepare('DELETE FROM translations WHERE code = ?').run(book.parsed_translation_code);
  }
  db.prepare('DELETE FROM library_books WHERE id = ?').run(bookId);

  try {
    await fs.unlink(book.file_path);
  } catch {
    // Ignore missing file on disk
  }

  res.json({ deleted: true });
});

export default router;
