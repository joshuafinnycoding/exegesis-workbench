import { Router } from 'express';
import db from '../db.js';

const router = Router();

// --- OIA Study Sessions ---
router.get('/sessions', (req, res) => {
  const book = req.query.book ? Number(req.query.book) : null;
  const chapter = req.query.chapter ? Number(req.query.chapter) : null;

  let rows;
  if (book && chapter) {
    rows = db
      .prepare(
        `SELECT s.*, b.name AS book_name
         FROM study_sessions s
         JOIN books_meta b ON b.book_number = s.book_number
         WHERE s.book_number = ? AND s.chapter = ?
         ORDER BY s.updated_at DESC`
      )
      .all(book, chapter);
  } else {
    rows = db
      .prepare(
        `SELECT s.*, b.name AS book_name
         FROM study_sessions s
         JOIN books_meta b ON b.book_number = s.book_number
         ORDER BY s.updated_at DESC`
      )
      .all();
  }
  res.json(rows);
});

router.post('/sessions', (req, res) => {
  const {
    id,
    title,
    book_number,
    chapter,
    verse_start = 1,
    verse_end = 1,
    observation_md = '',
    interpretation_md = '',
    application_md = '',
    structural_notes = '',
  } = req.body;

  if (id) {
    db.prepare(
      `UPDATE study_sessions
       SET title = ?, book_number = ?, chapter = ?, verse_start = ?, verse_end = ?,
           observation_md = ?, interpretation_md = ?, application_md = ?, structural_notes = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      title,
      Number(book_number),
      Number(chapter),
      Number(verse_start),
      Number(verse_end),
      observation_md,
      interpretation_md,
      application_md,
      structural_notes,
      Number(id)
    );
    const updated = db
      .prepare(
        `SELECT s.*, b.name AS book_name FROM study_sessions s JOIN books_meta b ON b.book_number = s.book_number WHERE s.id = ?`
      )
      .get(Number(id));
    return res.json(updated);
  }

  const info = db
    .prepare(
      `INSERT INTO study_sessions
       (title, book_number, chapter, verse_start, verse_end, observation_md, interpretation_md, application_md, structural_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      title || 'Untitled Study',
      Number(book_number),
      Number(chapter),
      Number(verse_start),
      Number(verse_end),
      observation_md,
      interpretation_md,
      application_md,
      structural_notes
    );

  const created = db
    .prepare(
      `SELECT s.*, b.name AS book_name FROM study_sessions s JOIN books_meta b ON b.book_number = s.book_number WHERE s.id = ?`
    )
    .get(info.lastInsertRowid);
  res.status(201).json(created);
});

router.delete('/sessions/:id', (req, res) => {
  db.prepare('DELETE FROM study_sessions WHERE id = ?').run(Number(req.params.id));
  res.json({ deleted: true });
});

// --- Markdown Export for a Chapter or Study Session ---
router.get('/export', (req, res) => {
  const bookNumber = Number(req.query.book || 45);
  const chapter = Number(req.query.chapter || 8);
  const translation = String(req.query.translation || 'BSB');
  const sessionId = req.query.sessionId ? Number(req.query.sessionId) : null;

  const bookMeta = db.prepare('SELECT * FROM books_meta WHERE book_number = ?').get(bookNumber);
  if (!bookMeta) return res.status(404).json({ error: 'Book not found' });

  const session = sessionId
    ? db.prepare('SELECT * FROM study_sessions WHERE id = ?').get(sessionId)
    : db
        .prepare(
          'SELECT * FROM study_sessions WHERE book_number = ? AND chapter = ? ORDER BY updated_at DESC LIMIT 1'
        )
        .get(bookNumber, chapter);

  const verses = db
    .prepare(
      'SELECT verse, text FROM verses WHERE translation_code = ? AND book_number = ? AND chapter = ? ORDER BY verse ASC'
    )
    .all(translation, bookNumber, chapter);

  const highlights = db
    .prepare('SELECT verse, color, tag, note FROM verse_highlights WHERE book_number = ? AND chapter = ? ORDER BY verse ASC')
    .all(bookNumber, chapter);

  const discourse = db
    .prepare('SELECT * FROM discourse_units WHERE book_number = ? AND chapter = ? ORDER BY sort_order ASC, verse_start ASC')
    .all(bookNumber, chapter);

  const lines = [
    `# ${session?.title || `${bookMeta.name} ${chapter} — Hermeneutical Study`}`,
    ``,
    `- **Passage**: ${bookMeta.name} ${chapter} (${translation})`,
    `- **Genre**: ${bookMeta.genre} | **Author**: ${bookMeta.author} (${bookMeta.date_written})`,
    `- **Theme**: ${bookMeta.theme}`,
    `- **Exported**: ${new Date().toISOString()}`,
    ``,
    `## Scripture Text (${translation})`,
    ...verses.map((v) => `**${v.verse}** ${v.text}`),
    ``,
  ];

  if (highlights.length > 0) {
    lines.push(`## Verse Markup & Notes`);
    for (const h of highlights) {
      lines.push(`- **v. ${h.verse}** [${h.color}${h.tag ? ` • ${h.tag}` : ''}]: ${h.note || '(highlighted)'}`);
    }
    lines.push('');
  }

  if (discourse.length > 0) {
    lines.push(`## Discourse Structure / Arcing`);
    for (const d of discourse) {
      const indent = '  '.repeat(d.indent_level || 0);
      lines.push(
        `${indent}- **vv. ${d.verse_start}–${d.verse_end}** [${d.relation_type}] *${d.label}*${d.summary ? ` — ${d.summary}` : ''}`
      );
    }
    lines.push('');
  }

  if (session) {
    lines.push(
      `## 1. Observation (What does the text say?)`,
      session.observation_md || '_No observation notes yet._',
      ``,
      `## 2. Interpretation (What did it mean to the original audience?)`,
      session.interpretation_md || '_No interpretation notes yet._',
      ``,
      `## 3. Application (How does the timeless principle apply today?)`,
      session.application_md || '_No application notes yet._',
      ``
    );
  }

  const markdown = lines.join('\n');
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${bookMeta.abbr}-${chapter}-study.md"`
  );
  res.send(markdown);
});

// --- Verse Highlights & Inductive Markup ---
router.post('/highlights', (req, res) => {
  const { book_number, chapter, verse, color = 'amber', tag = '', note = '' } = req.body;
  if (!color && !tag && !note) {
    db.prepare('DELETE FROM verse_highlights WHERE book_number = ? AND chapter = ? AND verse = ?').run(
      Number(book_number),
      Number(chapter),
      Number(verse)
    );
    return res.json({ deleted: true });
  }
  db.prepare(
    `INSERT INTO verse_highlights (book_number, chapter, verse, color, tag, note, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(book_number, chapter, verse) DO UPDATE SET
       color = excluded.color,
       tag = excluded.tag,
       note = excluded.note,
       updated_at = datetime('now')`
  ).run(Number(book_number), Number(chapter), Number(verse), color, tag, note);

  const saved = db
    .prepare('SELECT verse, color, tag, note FROM verse_highlights WHERE book_number = ? AND chapter = ? AND verse = ?')
    .get(Number(book_number), Number(chapter), Number(verse));
  res.json(saved);
});

router.delete('/highlights', (req, res) => {
  const { book_number, chapter, verse } = req.query;
  db.prepare('DELETE FROM verse_highlights WHERE book_number = ? AND chapter = ? AND verse = ?').run(
    Number(book_number),
    Number(chapter),
    Number(verse)
  );
  res.json({ deleted: true });
});

// --- Discourse Analysis / Arcing Units ---
router.get('/discourse', (req, res) => {
  const bookNumber = Number(req.query.book || 45);
  const chapter = Number(req.query.chapter || 8);
  const rows = db
    .prepare(
      'SELECT * FROM discourse_units WHERE book_number = ? AND chapter = ? ORDER BY sort_order ASC, verse_start ASC'
    )
    .all(bookNumber, chapter);
  res.json(rows);
});

router.post('/discourse', (req, res) => {
  const {
    id,
    book_number,
    chapter,
    verse_start,
    verse_end,
    label,
    relation_type = 'Main Claim',
    indent_level = 0,
    summary = '',
    color = 'amber',
    sort_order = 0,
  } = req.body;

  if (id) {
    db.prepare(
      `UPDATE discourse_units
       SET verse_start = ?, verse_end = ?, label = ?, relation_type = ?, indent_level = ?, summary = ?, color = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      Number(verse_start),
      Number(verse_end),
      label,
      relation_type,
      Number(indent_level),
      summary,
      color,
      Number(sort_order),
      Number(id)
    );
    return res.json(db.prepare('SELECT * FROM discourse_units WHERE id = ?').get(Number(id)));
  }

  const maxOrder =
    db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM discourse_units WHERE book_number = ? AND chapter = ?')
      .get(Number(book_number), Number(chapter)).m + 1;

  const info = db
    .prepare(
      `INSERT INTO discourse_units (book_number, chapter, verse_start, verse_end, label, relation_type, indent_level, summary, color, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(book_number),
      Number(chapter),
      Number(verse_start),
      Number(verse_end),
      label || 'Thought Unit',
      relation_type,
      Number(indent_level),
      summary,
      color,
      sort_order || maxOrder
    );

  res.status(201).json(db.prepare('SELECT * FROM discourse_units WHERE id = ?').get(info.lastInsertRowid));
});

router.delete('/discourse/:id', (req, res) => {
  db.prepare('DELETE FROM discourse_units WHERE id = ?').run(Number(req.params.id));
  res.json({ deleted: true });
});

export default router;
