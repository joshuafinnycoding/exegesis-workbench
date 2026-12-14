import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.resolve(DATA_DIR, 'hermeneutics.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS translations (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      source_type TEXT NOT NULL DEFAULT 'bundled', -- bundled | api | uploaded_pdf
      description TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS books_meta (
      book_number INTEGER PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      abbr TEXT NOT NULL,
      testament TEXT NOT NULL, -- OT | NT
      chapters INTEGER NOT NULL,
      genre TEXT NOT NULL,
      author TEXT NOT NULL,
      date_written TEXT NOT NULL,
      audience TEXT NOT NULL,
      setting TEXT NOT NULL,
      theme TEXT NOT NULL,
      outline_json TEXT NOT NULL DEFAULT '[]',
      hermeneutic_tips TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS verses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      translation_code TEXT NOT NULL,
      book_number INTEGER NOT NULL,
      book_name TEXT NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      text TEXT NOT NULL,
      UNIQUE(translation_code, book_number, chapter, verse)
    );

    CREATE INDEX IF NOT EXISTS idx_verses_lookup
      ON verses(translation_code, book_number, chapter, verse);

    CREATE VIRTUAL TABLE IF NOT EXISTS verses_fts USING fts5(
      translation_code,
      book_name,
      chapter UNINDEXED,
      verse UNINDEXED,
      text,
      content='verses',
      content_rowid='id'
    );

    CREATE TRIGGER IF NOT EXISTS verses_ai AFTER INSERT ON verses BEGIN
      INSERT INTO verses_fts(rowid, translation_code, book_name, chapter, verse, text)
      VALUES (new.id, new.translation_code, new.book_name, new.chapter, new.verse, new.text);
    END;

    CREATE TRIGGER IF NOT EXISTS verses_ad AFTER DELETE ON verses BEGIN
      INSERT INTO verses_fts(verses_fts, rowid, translation_code, book_name, chapter, verse, text)
      VALUES ('delete', old.id, old.translation_code, old.book_name, old.chapter, old.verse, old.text);
    END;

    CREATE TRIGGER IF NOT EXISTS verses_au AFTER UPDATE ON verses BEGIN
      INSERT INTO verses_fts(verses_fts, rowid, translation_code, book_name, chapter, verse, text)
      VALUES ('delete', old.id, old.translation_code, old.book_name, old.chapter, old.verse, old.text);
      INSERT INTO verses_fts(rowid, translation_code, book_name, chapter, verse, text)
      VALUES (new.id, new.translation_code, new.book_name, new.chapter, new.verse, new.text);
    END;

    CREATE TABLE IF NOT EXISTS lexicon (
      strongs_id TEXT PRIMARY KEY,
      language TEXT NOT NULL, -- H | G
      lemma TEXT NOT NULL,
      translit TEXT NOT NULL DEFAULT '',
      pronunciation TEXT NOT NULL DEFAULT '',
      pos TEXT NOT NULL DEFAULT '',
      short_def TEXT NOT NULL DEFAULT '',
      long_def TEXT NOT NULL DEFAULT '',
      derivation TEXT NOT NULL DEFAULT ''
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS lexicon_fts USING fts5(
      strongs_id,
      lemma,
      translit,
      short_def,
      long_def,
      content='lexicon',
      content_rowid='rowid'
    );

    CREATE TRIGGER IF NOT EXISTS lexicon_ai AFTER INSERT ON lexicon BEGIN
      INSERT INTO lexicon_fts(rowid, strongs_id, lemma, translit, short_def, long_def)
      VALUES (new.rowid, new.strongs_id, new.lemma, new.translit, new.short_def, new.long_def);
    END;

    CREATE TRIGGER IF NOT EXISTS lexicon_ad AFTER DELETE ON lexicon BEGIN
      INSERT INTO lexicon_fts(lexicon_fts, rowid, strongs_id, lemma, translit, short_def, long_def)
      VALUES ('delete', old.rowid, old.strongs_id, old.lemma, old.translit, old.short_def, old.long_def);
    END;

    CREATE TABLE IF NOT EXISTS interlinear_words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_number INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      word_pos INTEGER NOT NULL,
      surface TEXT NOT NULL,
      translit TEXT NOT NULL DEFAULT '',
      lemma TEXT NOT NULL DEFAULT '',
      strongs_id TEXT NOT NULL DEFAULT '',
      morph TEXT NOT NULL DEFAULT '',
      gloss TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_interlinear_lookup
      ON interlinear_words(book_number, chapter, verse, word_pos);
    CREATE INDEX IF NOT EXISTS idx_interlinear_strongs
      ON interlinear_words(strongs_id);

    CREATE TABLE IF NOT EXISTS cross_references (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_book INTEGER NOT NULL,
      from_chapter INTEGER NOT NULL,
      from_verse INTEGER NOT NULL,
      to_book INTEGER NOT NULL,
      to_chapter INTEGER NOT NULL,
      to_verse_start INTEGER NOT NULL,
      to_verse_end INTEGER NOT NULL,
      votes INTEGER NOT NULL DEFAULT 1,
      category TEXT NOT NULL DEFAULT 'parallel'
    );

    CREATE INDEX IF NOT EXISTS idx_xref_from
      ON cross_references(from_book, from_chapter, from_verse);

    CREATE TABLE IF NOT EXISTS study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      book_number INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse_start INTEGER NOT NULL DEFAULT 1,
      verse_end INTEGER NOT NULL DEFAULT 1,
      observation_md TEXT NOT NULL DEFAULT '',
      interpretation_md TEXT NOT NULL DEFAULT '',
      application_md TEXT NOT NULL DEFAULT '',
      structural_notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS verse_highlights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_number INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      color TEXT NOT NULL DEFAULT 'amber',
      tag TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(book_number, chapter, verse)
    );

    CREATE TABLE IF NOT EXISTS discourse_units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_number INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse_start INTEGER NOT NULL,
      verse_end INTEGER NOT NULL,
      label TEXT NOT NULL,
      relation_type TEXT NOT NULL DEFAULT 'Main Claim',
      indent_level INTEGER NOT NULL DEFAULT 0,
      summary TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT 'amber',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_discourse_chapter
      ON discourse_units(book_number, chapter, sort_order);

    CREATE TABLE IF NOT EXISTS library_books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'Unknown',
      category TEXT NOT NULL DEFAULT 'commentary', -- commentary | hermeneutics | theology | bible_pdf | other
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_type TEXT NOT NULL,
      file_size INTEGER NOT NULL DEFAULT 0,
      total_chunks INTEGER NOT NULL DEFAULT 0,
      parsed_translation_code TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS library_chunks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL REFERENCES library_books(id) ON DELETE CASCADE,
      chunk_index INTEGER NOT NULL,
      chapter_title TEXT NOT NULL DEFAULT '',
      page_number INTEGER DEFAULT NULL,
      content TEXT NOT NULL,
      scripture_refs TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_library_chunks_book
      ON library_chunks(book_id, chunk_index);

    CREATE VIRTUAL TABLE IF NOT EXISTS library_chunks_fts USING fts5(
      book_id UNINDEXED,
      chapter_title,
      scripture_refs,
      content,
      content='library_chunks',
      content_rowid='id'
    );

    CREATE TRIGGER IF NOT EXISTS library_chunks_ai AFTER INSERT ON library_chunks BEGIN
      INSERT INTO library_chunks_fts(rowid, book_id, chapter_title, scripture_refs, content)
      VALUES (new.id, new.book_id, new.chapter_title, new.scripture_refs, new.content);
    END;

    CREATE TRIGGER IF NOT EXISTS library_chunks_ad AFTER DELETE ON library_chunks BEGIN
      INSERT INTO library_chunks_fts(library_chunks_fts, rowid, book_id, chapter_title, scripture_refs, content)
      VALUES ('delete', old.id, old.book_id, old.chapter_title, old.scripture_refs, old.content);
    END;

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const defaultSettings = [
    ['ollama_url', 'http://127.0.0.1:11434'],
    ['ollama_model', ''],
    ['esv_api_key', ''],
    ['apibible_api_key', ''],
    ['apibible_bible_id', ''],
    ['apibible_bible_name', 'API.Bible Custom'],
    ['theme', 'light'],
    ['font_size', '18'],
  ];

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  );
  for (const [key, value] of defaultSettings) {
    insertSetting.run(key, value);
  }
}

export function getDataDirs() {
  return { DATA_DIR, UPLOADS_DIR, DB_PATH };
}

export default db;
