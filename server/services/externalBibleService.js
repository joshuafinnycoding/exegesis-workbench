import db from '../db.js';
import { BIBLE_BOOKS } from '../bibleMetadata.js';

function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value.trim() : '';
}

// USFM book abbreviations for API.Bible
const USFM_CODES = [
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA',
  '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
  'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
  'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
  'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH',
  'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS',
  '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
];

export async function fetchExternalChapter(translationCode, bookNumber, chapter) {
  const book = BIBLE_BOOKS.find((b) => b.book_number === Number(bookNumber));
  if (!book) throw new Error('Invalid book number');

  // Check local SQLite cache first
  const cached = db
    .prepare(
      'SELECT verse, text FROM verses WHERE translation_code = ? AND book_number = ? AND chapter = ? ORDER BY verse ASC'
    )
    .all(translationCode, book.book_number, Number(chapter));
  if (cached.length > 0) {
    return cached;
  }

  if (translationCode === 'ESV') {
    const apiKey = getSetting('esv_api_key');
    if (!apiKey) {
      throw new Error('ESV API key not configured. Add your ESV API key in Settings.');
    }
    const query = encodeURIComponent(`${book.name} ${chapter}`);
    const url = `https://api.esv.org/v3/passage/text/?q=${query}&include-headings=false&include-footnotes=false&include-verse-numbers=true&include-short-copyright=false&include-passage-references=false`;
    const resp = await fetch(url, {
      headers: { Authorization: `Token ${apiKey}` },
    });
    if (!resp.ok) {
      throw new Error(`ESV API error (${resp.status}). Check your ESV API key in Settings.`);
    }
    const data = await resp.json();
    const rawText = (data.passages || []).join('\n').trim();
    const parsedVerses = parseBracketedVerses(rawText);
    cacheVerses('ESV', 'English Standard Version (API)', book, chapter, parsedVerses);
    return parsedVerses;
  }

  if (translationCode === 'APIBIBLE') {
    const apiKey = getSetting('apibible_api_key');
    const bibleId = getSetting('apibible_bible_id');
    const bibleName = getSetting('apibible_bible_name') || 'API.Bible Translation';
    if (!apiKey || !bibleId) {
      throw new Error('API.Bible key or Bible ID not configured in Settings.');
    }
    const usfm = USFM_CODES[book.book_number - 1];
    const chapterId = `${usfm}.${chapter}`;
    const url = `https://api.scripture.api.bible/v1/bibles/${encodeURIComponent(bibleId)}/chapters/${chapterId}?content-type=text&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=true`;
    const resp = await fetch(url, {
      headers: { 'api-key': apiKey },
    });
    if (!resp.ok) {
      throw new Error(`API.Bible error (${resp.status}). Check your API key and Bible ID.`);
    }
    const data = await resp.json();
    const rawText = String(data?.data?.content || '').trim();
    const parsedVerses = parseBracketedVerses(rawText);
    cacheVerses('APIBIBLE', bibleName, book, chapter, parsedVerses);
    return parsedVerses;
  }

  throw new Error(`Unsupported external translation: ${translationCode}`);
}

function parseBracketedVerses(rawText) {
  // Matches "[1] In the beginning... [2] And..." or "1 In the beginning..."
  const normalized = rawText.replace(/\s+/g, ' ').trim();
  const verses = [];
  const regex = /\[(\d{1,3})\]\s*([^[]+)/g;
  let match;
  while ((match = regex.exec(normalized)) !== null) {
    verses.push({
      verse: Number(match[1]),
      text: match[2].trim(),
    });
  }
  if (verses.length === 0 && normalized.length > 0) {
    verses.push({ verse: 1, text: normalized });
  }
  return verses;
}

function cacheVerses(code, name, book, chapter, verses) {
  db.prepare(`
    INSERT OR IGNORE INTO translations (code, name, language, source_type, description)
    VALUES (?, ?, 'en', 'api', 'Cached external Bible API translation')
  `).run(code, name);

  const stmt = db.prepare(`
    INSERT OR REPLACE INTO verses (translation_code, book_number, book_name, chapter, verse, text)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  db.exec('BEGIN');
  try {
    for (const v of verses) {
      stmt.run(code, book.book_number, book.name, Number(chapter), v.verse, v.text);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
