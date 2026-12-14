import db from '../db.js';

function buildFtsQuery(text) {
  const stopWords = new Set([
    'the', 'and', 'for', 'that', 'this', 'with', 'from', 'what', 'when', 'where',
    'which', 'who', 'whom', 'whose', 'why', 'how', 'into', 'upon', 'about',
    'does', 'mean', 'passage', 'verse', 'verses', 'chapter', 'book', 'bible', 'explain',
    'context', 'historical', 'literary', 'have', 'has', 'had', 'are', 'was', 'were',
    'will', 'would', 'could', 'should', 'can', 'not', 'but', 'all', 'any', 'you', 'your',
    'pick', 'relevant', 'hermeneutical', 'concepts', 'concept', 'apply', 'directly',
    'across', 'available', 'bibles', 'uploaded', 'books', 'summarize', 'compare',
  ]);
  const tokens = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  const unique = Array.from(new Set(tokens)).slice(0, 10);
  if (unique.length === 0) return '';
  return unique.map((t) => `"${t}"`).join(' OR ');
}

function isBibliographyOrEndnotes(text) {
  const s = String(text || '');
  const bibMarkers = (
    s.match(/\b(?:Grand Rapids|Zondervan|Eerdmans|Baker|IVP|InterVarsity|Moody|Crossway|Westminster|Hendrickson|Ibid\.|ed\.|trans\.|pp?\.\s*\d+)\b/g) || []
  ).length;
  const numberedNotes = (s.match(/(?:^|\n)\s*\d{1,3}\.\s+[A-Z]/g) || []).length;
  const pageListDensity = (s.match(/\b\d{1,3},\s*\d{1,3},\s*\d{1,3}/g) || []).length;
  return bibMarkers >= 4 || numberedNotes >= 4 || pageListDensity >= 3;
}

/**
 * Extracts actual Table of Contents / opening heading lines from uploaded study books
 * so the Research AI understands each book's structure verbatim.
 */
export function getUploadedBookOutlines(bookIdFilter = null) {
  const books = bookIdFilter
    ? db.prepare('SELECT id, title, author FROM library_books WHERE id = ?').all(Number(bookIdFilter))
    : db.prepare("SELECT id, title, author FROM library_books WHERE category != 'bible_pdf'").all();

  const outlines = [];
  const stmt = db.prepare(
    `SELECT chunk_index, page_number, content
     FROM library_chunks
     WHERE book_id = ?
     ORDER BY chunk_index ASC
     LIMIT 12`
  );

  for (const b of books.slice(0, 4)) {
    const firstChunks = stmt.all(b.id);
    const tocChunk = firstChunks.find((c) => /\b(?:Contents|Table of Contents|Chapter\s+1)\b/i.test(c.content));
    if (tocChunk) {
      outlines.push({
        bookId: b.id,
        title: b.title,
        author: b.author,
        outlineText: tocChunk.content.slice(0, 550).trim(),
      });
    } else if (firstChunks[0]) {
      outlines.push({
        bookId: b.id,
        title: b.title,
        author: b.author,
        outlineText: firstChunks[0].content.slice(0, 350).trim(),
      });
    }
  }
  return outlines;
}

/**
 * Retrieves top relevant chunks from the user's uploaded PDF/EPUB/book library
 * using SQLite FTS5 BM25 plus Scripture-reference boosting and endnote demotion.
 */
export function searchLibraryChunks({
  query,
  bookName,
  chapter,
  limit = 6,
  bookIdFilter = null,
  excludeBibleImports = false,
}) {
  const totalBooks = db.prepare('SELECT COUNT(*) AS c FROM library_books').get().c;
  if (totalBooks === 0) return [];

  const passageTerms = [];
  if (bookName) {
    passageTerms.push(bookName);
    if (chapter) passageTerms.push(`${bookName} ${chapter}`);
  }
  const ftsQuery = buildFtsQuery(`${query || ''} ${passageTerms.join(' ')}`);

  const categoryClause =
    !bookIdFilter && excludeBibleImports ? "AND b.category != 'bible_pdf'" : '';

  let rows = [];
  if (ftsQuery) {
    const sql = `
      SELECT
        c.id AS chunk_id,
        c.book_id,
        b.title AS book_title,
        b.author AS book_author,
        b.category AS book_category,
        b.file_type,
        c.chunk_index,
        c.chapter_title,
        c.page_number,
        c.content,
        c.scripture_refs,
        bm25(library_chunks_fts, 0.5, 2.0, 1.0) AS rank
      FROM library_chunks_fts
      JOIN library_chunks c ON c.id = library_chunks_fts.rowid
      JOIN library_books b ON b.id = c.book_id
      WHERE library_chunks_fts MATCH ?
      ${bookIdFilter ? 'AND c.book_id = ?' : ''}
      ${categoryClause}
      ORDER BY rank ASC
      LIMIT ?
    `;
    try {
      rows = bookIdFilter
        ? db.prepare(sql).all(ftsQuery, Number(bookIdFilter), limit * 3)
        : db.prepare(sql).all(ftsQuery, limit * 3);
    } catch {
      rows = [];
    }
  }

  // Fallback LIKE search for exact passage reference if FTS yielded few
  if (rows.length < limit && bookName && chapter) {
    const refPattern = `%${bookName} ${chapter}%`;
    const fallbackRows = db
      .prepare(
        `
        SELECT
          c.id AS chunk_id,
          c.book_id,
          b.title AS book_title,
          b.author AS book_author,
          b.category AS book_category,
          b.file_type,
          c.chunk_index,
          c.chapter_title,
          c.page_number,
          c.content,
          c.scripture_refs,
          0.0 AS rank
        FROM library_chunks c
        JOIN library_books b ON b.id = c.book_id
        WHERE (c.scripture_refs LIKE ? OR c.content LIKE ?)
        ${bookIdFilter ? 'AND c.book_id = ?' : ''}
        ${categoryClause}
        LIMIT ?
      `
      )
      .all(
        ...(bookIdFilter
          ? [refPattern, refPattern, Number(bookIdFilter), limit]
          : [refPattern, refPattern, limit])
      );

    const seen = new Set(rows.map((r) => r.chunk_id));
    for (const r of fallbackRows) {
      if (!seen.has(r.chunk_id)) rows.push(r);
    }
  }

  // If still empty and user has uploaded study books, sample distributed chunks of filtered/study books
  // so general questions like "summarize my uploaded books" still see representative sections
  if (rows.length === 0) {
    const allBookChunks = db
      .prepare(
        `
        SELECT
          c.id AS chunk_id,
          c.book_id,
          b.title AS book_title,
          b.author AS book_author,
          b.category AS book_category,
          b.file_type,
          c.chunk_index,
          c.chapter_title,
          c.page_number,
          c.content,
          c.scripture_refs,
          0.0 AS rank
        FROM library_chunks c
        JOIN library_books b ON b.id = c.book_id
        WHERE 1=1
        ${bookIdFilter ? 'AND c.book_id = ?' : ''}
        ${categoryClause}
        ORDER BY c.book_id ASC, c.chunk_index ASC
      `
      )
      .all(...(bookIdFilter ? [Number(bookIdFilter)] : []));

    if (allBookChunks.length <= limit) {
      rows = allBookChunks;
    } else {
      // Sample evenly across the book(s) (intro/TOC + middle + later sections)
      const step = allBookChunks.length / limit;
      for (let i = 0; i < limit; i++) {
        rows.push(allBookChunks[Math.floor(i * step)]);
      }
    }
  }

  // Boost chunks that explicitly mention the current book & chapter; demote endnotes/bibliographies
  const refNeedle = bookName && chapter ? new RegExp(`\\b${bookName}\\.?\\s+${chapter}\\b`, 'i') : null;
  const scored = rows.map((r) => {
    let score = -(r.rank || 0);
    if (refNeedle && (refNeedle.test(r.scripture_refs) || refNeedle.test(r.content))) {
      score += 5.0;
    }
    if (r.book_category === 'commentary' || r.book_category === 'hermeneutics') {
      score += 0.5;
    }
    if (isBibliographyOrEndnotes(r.content)) {
      score -= 4.5;
    }
    return { ...r, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((r) => ({
    chunkId: r.chunk_id,
    bookId: r.book_id,
    bookTitle: r.book_title,
    author: r.book_author,
    category: r.book_category,
    fileType: r.file_type,
    chunkIndex: r.chunk_index,
    chapterTitle: r.chapter_title,
    pageNumber: r.page_number,
    scriptureRefs: r.scripture_refs,
    content: r.content,
    excerpt: r.content.slice(0, 320).trim() + (r.content.length > 320 ? '…' : ''),
  }));
}
