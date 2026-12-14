import db from '../db.js';

const HEB_TO_BW = {
  'א': 'a', 'ב': '[bB]', 'ג': '[gG]', 'ד': '[dD]', 'ה': '[hH]', 'ו': '[wWAO]',
  'ז': '[zZ]', 'ח': '[xX]', 'ט': '[jJ]', 'י': '[yY]',
  'כ': '[kK]', 'ך': '[kK\\$]', 'ל': '[lL]', 'מ': '[mM]', 'ם': '[mM~]',
  'נ': '[nN]', 'ן': '[nN!]', 'ס': '[sS]', 'ע': '\\[',
  'פ': '[pP]', 'ף': '[pP@]', 'צ': '[cC]', 'ץ': '[cC#]', 'ק': '[qQ]',
  'ר': '[rR]', 'ש': '[fFvV]', 'ת': '[tT]',
};

const BW_VOWELS = `[eiuoAEIOU'",.;:/<>\\{\\}\\]ñ\\-]*`;

function stripGreekAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function hebToBwPattern(heb) {
  const letters = String(heb || '')
    .replace(/[\u0591-\u05C7]/g, '')
    .split('')
    .filter((ch) => HEB_TO_BW[ch]);
  if (letters.length === 0) return null;
  return letters.reverse().map((ch) => HEB_TO_BW[ch]).join(BW_VOWELS);
}

function findLexiconBook(language) {
  const books = db.prepare('SELECT id, title, author, file_name FROM library_books').all();
  if (language === 'G') {
    return (
      books.find((b) => /\bbdag\b|danker|greek.*lexicon|new testament and other early christian/i.test(`${b.title} ${b.file_name}`)) ||
      null
    );
  }
  if (language === 'H') {
    return (
      books.find((b) => /\bhalot\b|koehler|baumgartner|hebrew.*aramaic.*lexicon/i.test(`${b.title} ${b.file_name}`)) ||
      null
    );
  }
  return null;
}

const BW_CONSONANT_MAP = {
  a: 'א', b: 'ב', B: 'ב', g: 'ג', G: 'ג', d: 'ד', D: 'ד',
  h: 'ה', H: 'ה', w: 'ו', W: 'ו', O: 'וֹ', A: 'ו',
  z: 'ז', Z: 'ז', x: 'ח', X: 'ח', j: 'ט', J: 'ט',
  y: 'י', Y: 'י', k: 'כ', K: 'כ', $: 'ך', l: 'ל', L: 'ל',
  m: 'מ', M: 'מ', '~': 'ם', n: 'נ', N: 'נ', '!': 'ן',
  s: 'ס', S: 'ס', '[': 'ע', p: 'פ', P: 'פ', '@': 'ף',
  c: 'צ', C: 'צ', '#': 'ץ', q: 'ק', Q: 'ק', r: 'ר', R: 'ר',
  f: 'שׁ', v: 'שׂ', F: 'ש', V: 'ש', t: 'ת', T: 'ת',
};

const BW_VOWEL_MAP = {
  ',': '\u05B6',
  ';': '\u05B5',
  i: '\u05B4',
  I: '\u05B4',
  e: '\u05B0',
  ']': '\u05B1',
  o: '\u05B9',
  u: '\u05BB',
  U: '\u05BB',
  '.': '\u05BC',
};

function decodeBwhebbToken(rawToken) {
  // Separate leading/trailing wrappers like parentheses, trailing colons or sentence periods after Hebrew final letters
  const match = /^([("]*)(.+?)([)"]*)$/.exec(rawToken);
  if (!match) return rawToken;
  const [, prefix, core, suffix] = match;

  // Reverse visual LTR BWHEBB chars into logical RTL Hebrew order
  const chars = [...core].reverse();
  let out = '';
  for (const ch of chars) {
    if (BW_CONSONANT_MAP[ch]) {
      out += BW_CONSONANT_MAP[ch];
    } else if (BW_VOWEL_MAP[ch] && out.length > 0) {
      out += BW_VOWEL_MAP[ch];
    }
  }
  if (!out) return rawToken;
  return `${prefix}${out}${suffix}`;
}

function formatHalotExcerpt(rawText) {
  // 1. Decode headwords ONLY on genuine line-start entry numbers BEFORE unwrapping line wraps
  //    (so mid-sentence counts/verse refs like "Ex 1511 and", "234 x", "Ps 10645 and" are never touched)
  let text = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(
      /(^|\n)\s*(\d{3,5})\s+(\*?)(\S+)/g,
      (full, lead, num, star, tok) => {
        if (/^(?:and|or|x|in|of|to|with|for|the|by|from|on|at|as|is|are|was|were|Sir|Ps|Ex|Gn|Lv|Nu|Dt|cf\.?)$/i.test(tok.replace(/[.,:;()]+$/, ''))) {
          return full;
        }
        const trailingColon = tok.endsWith(':') ? ':' : '';
        const coreTok = trailingColon ? tok.slice(0, -1) : tok;
        const decoded = decodeBwhebbToken(coreTok);
        return `${lead}${num} ${star}${decoded}${trailingColon}`;
      }
    );

  // 2. Preserve HALOT numbered entry boundaries & paragraph breaks, unwrap mid-sentence PDF line wraps
  text = text
    .replace(/([a-z])-\n([a-z])/g, '$1$2')
    .replace(/\n{2,}/g, '\n\n')
    .replace(/\n(?=\s*\d{3,5}\s+)/g, '\n\n')
    .replace(/(?<!\n)\n(?!\n)/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  // 3. Decode unambiguous inline BWHEBB tokens (containing BWHEBB-only symbols or mid-word marks),
  // strictly leaving plain ASCII words/Bible abbreviations (Ps, Lv, Dt, etc.) untouched.
  text = text.replace(/\S+/g, (tok) => {
    if (/^[0-9.,:;()[\]-]+$/.test(tok)) return tok;
    if (/^(?:\d{1,3}:\d{1,3}|p\.|cf\.|esp\.)$/i.test(tok)) return tok;
    const hasBwSymbol = /[~[\]$@#{}><ñÅ!]/.test(tok);
    const hasMidBwPunct =
      /[a-zA-Z]['";][a-zA-Z]/.test(tok) && !/(?:'s|'t|'re|'ve|'ll|'d|'m)\b/i.test(tok);
    if (!hasBwSymbol && !hasMidBwPunct) return tok;
    return decodeBwhebbToken(tok);
  });

  return text;
}

function formatBdagExcerpt(rawText) {
  return String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/([a-z\u03b1-\u03c9])-\n([a-z\u03b1-\u03c9])/g, '$1$2')
    .replace(/\n{2,}/g, '\n\n')
    .replace(/\n(?=\s*(?:[•●]|[1-9]\d?\.\s|[a-d]\.\s))/g, '\n')
    .replace(/(?<!\n)\n(?!\n|\s*(?:[•●]|[1-9]\d?\.\s|[a-d]\.\s))/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function buildJoinedExcerpt(bookId, hit, startIdx, maxChars = 3600) {
  let excerpt = hit.content.slice(startIdx).trim();
  let nextOffset = 1;
  while (excerpt.length < maxChars && nextOffset <= 2) {
    const nextChunk = db
      .prepare('SELECT content FROM library_chunks WHERE book_id = ? AND chunk_index = ?')
      .get(bookId, hit.chunk_index + nextOffset);
    if (!nextChunk) break;
    excerpt = `${excerpt}\n${nextChunk.content.trim()}`;
    nextOffset += 1;
  }
  if (excerpt.length > maxChars) {
    const slice = excerpt.slice(0, maxChars);
    const lastSpace = slice.lastIndexOf(' ');
    excerpt = `${(lastSpace > maxChars - 120 ? slice.slice(0, lastSpace) : slice).trim()} …`;
  }
  return excerpt;
}

/**
 * Looks up a Greek (BDAG) or Hebrew (HALOT) headword entry from uploaded lexicon books.
 */
export function lookupExternalLexiconEntry({ language, lemma, translit }) {
  if (!lemma || (language !== 'G' && language !== 'H')) return null;

  const book = findLexiconBook(language);
  if (!book) return null;

  if (language === 'G') {
    const cleanLemma = stripGreekAccents(lemma).split(/[\s,;/]/)[0].trim();
    if (!cleanLemma || cleanLemma.length < 1) return null;

    const chunks = db
      .prepare(
        'SELECT id, chunk_index, page_number, chapter_title, content FROM library_chunks WHERE book_id = ? AND COALESCE(page_number, chunk_index) > 50 ORDER BY chunk_index ASC'
      )
      .all(book.id);

    const escaped = cleanLemma.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match BDAG dictionary entry line: "<lemma>, ... ⟦" or "<lemma> ⟦"
    const exactRx =
      cleanLemma.length === 1
        ? new RegExp(`(?:^|\\n)\\s*${escaped}\\s*,[^\\n]{0,45}⟦`, 'm')
        : new RegExp(`(?:^|\\n)\\s*${escaped}(?:\\s*,[^\\n]{0,45}|\\s+)⟦`, 'm');
    // Fallback for page-top entries where PDF letter banner is joined to the lemma (e.g. "Οοὁ, ἡ, τό ⟦ho⟧")
    const bannerRx =
      cleanLemma.length === 1
        ? new RegExp(`(?:^|\\n)\\s*[α-ω]{2}${escaped}\\s*,[^\\n]{0,45}⟦`, 'm')
        : new RegExp(`(?:^|\\n)\\s*[α-ω]{2}${escaped}(?:\\s*,[^\\n]{0,45}|\\s+)⟦`, 'm');

    let usedRx = exactRx;
    let hit = chunks.find((c) => exactRx.test(stripGreekAccents(c.content)));
    if (!hit) {
      hit = chunks.find((c) => bannerRx.test(stripGreekAccents(c.content)));
      if (hit) usedRx = bannerRx;
    }

    if (!hit && translit) {
      const cleanTr = translit.replace(/[^a-zA-Z]/g, '').toLowerCase();
      if (cleanTr.length >= 3) {
        const trRx = new RegExp(`⟦${cleanTr.slice(0, 5)}`, 'i');
        hit = chunks.find((c) => trRx.test(stripGreekAccents(c.content)));
        if (hit) usedRx = trRx;
      }
    }
    if (!hit) return null;

    const normContent = stripGreekAccents(hit.content);
    const match = usedRx.exec(normContent);
    const startIdx = match ? Math.max(0, match.index) : 0;

    const rawExcerpt = buildJoinedExcerpt(book.id, hit, startIdx, 3200);
    const excerpt = formatBdagExcerpt(rawExcerpt);

    return {
      source: 'BDAG',
      bookId: book.id,
      bookTitle: book.title,
      author: book.author,
      chunkId: hit.id,
      chunkIndex: hit.chunk_index,
      pageNumber: hit.page_number,
      chapterTitle: hit.chapter_title,
      excerpt,
    };
  }

  // Hebrew -> HALOT lookup via BWHEBB encoding
  const cleanHeb = String(lemma).split(/[\s,;/]/)[0].trim();
  const pat = hebToBwPattern(cleanHeb);
  if (!pat) return null;

  const chunks = db
    .prepare(
      'SELECT id, chunk_index, page_number, chapter_title, content FROM library_chunks WHERE book_id = ? AND COALESCE(page_number, chunk_index) > 200 ORDER BY chunk_index ASC'
    )
    .all(book.id);

  const entryRx = new RegExp(`(?:^|\\n)\\s*\\d{3,5}\\s+\\*?${pat}${BW_VOWELS}(?:\\s|,|:|\\n|$)`);
  let hit = chunks.find((c) => entryRx.test(c.content));

  // Fallback for "I <root>" / "II <root>" or unnumbered sub-entries
  const fallbackRx = new RegExp(`(?:^|\\n)\\s*(?:\\d{1,5}\\s+)?[*I ]*${pat}${BW_VOWELS}(?:\\s|,|:|\\n|$)`);
  if (!hit) {
    hit = chunks.find((c) => fallbackRx.test(c.content));
  }
  if (!hit) return null;

  const usedRx = entryRx.test(hit.content) ? entryRx : fallbackRx;
  const match = usedRx.exec(hit.content);
  const startIdx = match ? Math.max(0, match.index) : 0;

  const rawExcerpt = buildJoinedExcerpt(book.id, hit, startIdx, 3600);
  const excerpt = formatHalotExcerpt(rawExcerpt);

  return {
    source: 'HALOT',
    bookId: book.id,
    bookTitle: book.title,
    author: book.author,
    chunkId: hit.id,
    chunkIndex: hit.chunk_index,
    pageNumber: hit.page_number,
    chapterTitle: hit.chapter_title,
    excerpt,
  };
}
