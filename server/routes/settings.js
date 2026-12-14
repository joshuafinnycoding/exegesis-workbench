import { Router } from 'express';
import db from '../db.js';
import { importFullDatasets } from '../seedData.js';

const router = Router();

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const obj = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const stats = {
    translations: db.prepare('SELECT COUNT(*) AS c FROM translations').get().c,
    verses: db.prepare('SELECT COUNT(*) AS c FROM verses').get().c,
    lexicon: db.prepare('SELECT COUNT(*) AS c FROM lexicon').get().c,
    libraryBooks: db.prepare('SELECT COUNT(*) AS c FROM library_books').get().c,
    studySessions: db.prepare('SELECT COUNT(*) AS c FROM study_sessions').get().c,
  };
  res.json({ settings: obj, stats });
});

router.put('/', (req, res) => {
  const updates = req.body || {};
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  db.exec('BEGIN');
  try {
    for (const [k, v] of Object.entries(updates)) {
      stmt.run(String(k), String(v ?? ''));
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  const rows = db.prepare('SELECT key, value FROM settings').all();
  res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
});

router.post('/import-datasets', async (req, res) => {
  try {
    const translations = req.body?.translations || ['KJV', 'ASV', 'BSB'];
    const result = await importFullDatasets(translations);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
