import fs from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { BIBLE_BOOKS } from '../bibleMetadata.js';

const BOOK_PATTERNS = BIBLE_BOOKS.map((b) => ({
  book: b,
  names: [
    b.name,
    b.abbr,
    ...(b.name === 'Psalms' ? ['Psalm'] : []),
    ...(b.name === 'Song of Solomon' ? ['Song of Songs', 'Canticles'] : []),
  ],
}));

const SCRIPTURE_REF_REGEX = new RegExp(
  `\\b((?:1|2|3|I{1,3})?\\s*(?:Genesis|Gen|Exodus|Exod|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|Samuel|Sam|Kings|Kgs|Chronicles|Chr|Ezra|Nehemiah|Neh|Esther|Esth|Job|Psalms?|Ps|Proverbs|Prov|Ecclesiastes|Eccl|Song of Solomon|Song|Isaiah|Isa|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Obad|Jonah|Micah|Mic|Nahum|Nah|Habakkuk|Hab|Zephaniah|Zeph|Haggai|Hag|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mark|Luke|John|Acts|Romans|Rom|Corinthians|Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|Thessalonians|Thess|Timothy|Tim|Titus|Philemon|Phlm|Hebrews|Heb|James|Jas|Peter|Pet|Jude|Revelation|Rev))\\.?\\s+(\\d{1,3}):(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?`,
  'gi'
);

export function extractScriptureRefs(text) {
  const found = new Set();
  let match;
  SCRIPTURE_REF_REGEX.lastIndex = 0;
  while ((match = SCRIPTURE_REF_REGEX.exec(text)) !== null) {
    found.add(match[0].replace(/\s+/g, ' ').trim());
    if (found.size >= 25) break;
  }
  return Array.from(found).join('; ');
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)));
}

function stripHtml(html, { bibleMode = false } = {}) {
  let out = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    // Remove inline footnote letter/symbol links like <sup><a epub:type="noteref"...>a</a></sup>
    .replace(/<sup[^>]*>\s*<a\b[^>]*>[\s\S]*?<\/a>\s*<\/sup>/gi, '')
    .replace(/<a\b[^>]*epub:type=["'][^"']*noteref[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, '');

  if (bibleMode) {
    out = out
      .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, '\n')
      .replace(/<aside\b[^>]*>[\s\S]*?<\/aside>/gi, '\n')
      .replace(/<p\b[^>]*class=["'][^"']*(?:footnote|endnote|xref|crossref)[^"']*["'][^>]*>[\s\S]*?<\/p>/gi, '\n')
      // Strip section subheadings (e.g. "The Creation", "Deliverance from Bondage") so they don't bleed into preceding verses
      .replace(/<p\b[^>]*class=["'][^"']*head2[^"']*["'][^>]*>[\s\S]*?<\/p>/gi, '\n')
      // Preserve explicit chapter number markers from common EPUB classes
      .replace(/<(?:span|b|strong|div|p|h[1-6])\b[^>]*class=["'][^"']*(?:chapternum|ch-num|chapter-num|chapnum)[^"']*["'][^>]*>\s*(\d{1,3})\s*<\/(?:span|b|strong|div|p|h[1-6])>/gi, '\n@@CHAPTER:$1@@\n')
      // Preserve explicit verse number markers from EPUB markup
      .replace(/<sup[^>]*>\s*(\d{1,3}(?:[-–]\d{1,3})?)\s*<\/sup>/gi, '\n@@VERSE:$1@@ ')
      .replace(/<(?:span|b|strong|a)\b[^>]*class=["'][^"']*(?:\bverse\b|\bv\b|\bver\b|vnum|versenum|v-num|small1)[^"']*["'][^>]*>\s*(?:<b[^>]*>)?\s*(\d{1,3}(?:[-–]\d{1,3})?)\s*(?:<\/b>)?\s*<\/(?:span|b|strong|a)>/gi, '\n@@VERSE:$1@@ ');
  } else {
    out = out.replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, ' $1 ');
  }

  out = out
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|section|article|aside)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    // Preserve word continuity across inline styling tags like <span>L</span><span>ORD</span> or <i>did</i>
    .replace(/<\/?(?:span|i|b|em|strong|u|small|font|a)\b[^>]*>/gi, '')
    .replace(/<[^>]+>/g, ' ');

  out = decodeHtmlEntities(out)
    .replace(/\[(?:Books|Expanded Navigation|Contents|Table of Contents|Top)\]/gi, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return out;
}

function extractXmlAttr(tag, attr) {
  const m = new RegExp(`${attr}\\s*=\\s*["']([^"']+)["']`, 'i').exec(tag);
  return m ? m[1] : '';
}

async function parseEpub(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  let title = '';
  let author = '';
  const sections = [];

  let opfPath = '';
  const containerFile = zip.file('META-INF/container.xml');
  if (containerFile) {
    const containerXml = await containerFile.async('text');
    const m = /full-path\s*=\s*["']([^"']+)["']/i.exec(containerXml);
    if (m) opfPath = m[1];
  }

  if (!opfPath) {
    opfPath = Object.keys(zip.files).find((k) => k.endsWith('.opf')) || '';
  }

  let orderedHrefList = [];
  if (opfPath && zip.file(opfPath)) {
    const opfXml = await zip.file(opfPath).async('text');
    const opfDir = path.posix.dirname(opfPath);
    const titleMatch = /<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i.exec(opfXml);
    if (titleMatch) title = stripHtml(titleMatch[1]);
    const authorMatch = /<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i.exec(opfXml);
    if (authorMatch) author = stripHtml(authorMatch[1]);

    const manifest = new Map();
    const itemRegex = /<item\b[^>]*>/gi;
    let itemMatch;
    while ((itemMatch = itemRegex.exec(opfXml)) !== null) {
      const id = extractXmlAttr(itemMatch[0], 'id');
      const href = extractXmlAttr(itemMatch[0], 'href');
      const mediaType = extractXmlAttr(itemMatch[0], 'media-type');
      if (id && href) manifest.set(id, { href: decodeURIComponent(href), mediaType });
    }

    const spineRegex = /<itemref\b[^>]*>/gi;
    let spineMatch;
    while ((spineMatch = spineRegex.exec(opfXml)) !== null) {
      const idref = extractXmlAttr(spineMatch[0], 'idref');
      const entry = manifest.get(idref);
      if (entry && (!entry.mediaType || entry.mediaType.includes('html') || entry.mediaType.includes('xml'))) {
        const fullPath = opfDir === '.' ? entry.href : path.posix.join(opfDir, entry.href);
        orderedHrefList.push(fullPath);
      }
    }
  }

  if (orderedHrefList.length === 0) {
    orderedHrefList = Object.keys(zip.files)
      .filter((k) => /\.(x?html?|xml)$/i.test(k) && !k.includes('META-INF'))
      .sort();
  }

  let idx = 0;
  for (const filePath of orderedHrefList) {
    const file = zip.file(filePath);
    if (!file) continue;
    const html = await file.async('text');
    const hMatch = /<(?:h1|h2|h3|title)[^>]*>([\s\S]*?)<\/(?:h1|h2|h3|title)>/i.exec(html);
    const chapterTitle = hMatch ? stripHtml(hMatch[1]).slice(0, 120) : `Section ${idx + 1}`;
    const text = stripHtml(html, { bibleMode: false });
    const bibleText = stripHtml(html, { bibleMode: true });
    if (text.length > 20 || bibleText.length > 20) {
      idx++;
      sections.push({
        chapterTitle: chapterTitle || `Section ${idx}`,
        pageNumber: idx,
        text: text.replace(/@@VERSE:\d+@@\s*/g, ''),
        bibleText,
      });
    }
  }

  return { title, author, sections };
}

async function parsePdf(buffer) {
  const parser = new PDFParse({ data: buffer });
  let title = '';
  let author = '';
  try {
    try {
      const info = await parser.getInfo();
      title = info?.info?.Title ? String(info.info.Title).trim() : '';
      author = info?.info?.Author ? String(info.info.Author).trim() : '';
    } catch {
      // Info extraction optional
    }
    const textResult = await parser.getText();
    const sections = (textResult.pages || [])
      .map((p) => {
        const cleaned = String(p.text || '').replace(/\r\n/g, '\n').trim();
        return {
          chapterTitle: `Page ${p.num}`,
          pageNumber: p.num,
          text: cleaned,
          bibleText: cleaned,
        };
      })
      .filter((p) => p.text.length > 0);
    return { title, author, sections };
  } finally {
    await parser.destroy();
  }
}

async function parseDocx(buffer) {
  const res = await mammoth.extractRawText({ buffer });
  const raw = String(res.value || '').replace(/\r\n/g, '\n').trim();
  const paragraphs = raw.split(/\n{2,}/);
  const sections = [];
  let current = [];
  let page = 1;
  for (const para of paragraphs) {
    current.push(para);
    if (current.join('\n\n').length >= 1800) {
      const txt = current.join('\n\n');
      sections.push({ chapterTitle: `Section ${page}`, pageNumber: page, text: txt, bibleText: txt });
      current = [];
      page++;
    }
  }
  if (current.length > 0) {
    const txt = current.join('\n\n');
    sections.push({ chapterTitle: `Section ${page}`, pageNumber: page, text: txt, bibleText: txt });
  }
  return { title: '', author: '', sections };
}

function parsePlainOrMarkdown(text) {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  const lines = normalized.split('\n');
  const sections = [];
  let currentTitle = 'Opening';
  let currentLines = [];
  let secNum = 1;

  for (const line of lines) {
    const mdHeading = /^#{1,3}\s+(.+)$/.exec(line.trim());
    if (mdHeading && currentLines.join('\n').trim().length > 100) {
      const txt = currentLines.join('\n').trim();
      sections.push({
        chapterTitle: currentTitle,
        pageNumber: secNum++,
        text: txt,
        bibleText: txt,
      });
      currentTitle = mdHeading[1].trim();
      currentLines = [line];
    } else {
      currentLines.push(line);
    }
  }
  if (currentLines.join('\n').trim().length > 0) {
    const txt = currentLines.join('\n').trim();
    sections.push({
      chapterTitle: currentTitle,
      pageNumber: secNum,
      text: txt,
      bibleText: txt,
    });
  }
  return { title: '', author: '', sections };
}

export async function parseBookFile(filePath, originalName) {
  const ext = path.extname(originalName || filePath).toLowerCase();
  const buffer = await fs.readFile(filePath);

  let parsed;
  if (ext === '.pdf') {
    parsed = await parsePdf(buffer);
  } else if (ext === '.epub') {
    parsed = await parseEpub(buffer);
  } else if (ext === '.docx') {
    parsed = await parseDocx(buffer);
  } else {
    parsed = parsePlainOrMarkdown(buffer.toString('utf8'));
  }

  const chunks = [];
  const MAX_CHUNK = 1400;
  let chunkIndex = 0;

  for (const sec of parsed.sections) {
    const paragraphs = sec.text.split(/\n{2,}/);
    let buf = '';
    for (const para of paragraphs) {
      const cleanPara = para.trim();
      if (!cleanPara) continue;
      if (buf.length + cleanPara.length + 2 > MAX_CHUNK && buf.length > 200) {
        chunks.push({
          chunkIndex: chunkIndex++,
          chapterTitle: sec.chapterTitle,
          pageNumber: sec.pageNumber,
          content: buf.trim(),
          scriptureRefs: extractScriptureRefs(buf),
        });
        buf = cleanPara;
      } else {
        buf = buf ? `${buf}\n\n${cleanPara}` : cleanPara;
      }
    }
    if (buf.trim().length > 0) {
      chunks.push({
        chunkIndex: chunkIndex++,
        chapterTitle: sec.chapterTitle,
        pageNumber: sec.pageNumber,
        content: buf.trim(),
        scriptureRefs: extractScriptureRefs(buf),
      });
    }
  }

  return {
    title: parsed.title || path.basename(originalName, ext),
    author: parsed.author || 'Unknown',
    fileType: ext.replace('.', '').toUpperCase() || 'TEXT',
    sections: parsed.sections,
    chunks,
  };
}

/**
 * Parses extracted sections from an uploaded Bible (PDF, EPUB, DOCX, TXT, MD)
 * into structured { book_number, book_name, chapter, verse, text } records.
 */
export function extractBibleVersesFromSections(sections) {
  const verses = [];
  let currentBook = null;
  let currentChapter = 1;
  let currentVerse = null;
  let currentText = [];

  const flushVerse = () => {
    if (currentBook && currentChapter >= 1 && currentVerse >= 1 && currentText.length > 0) {
      const text = currentText
        .join(' ')
        .replace(/@@VERSE:\d+@@/g, '')
        .replace(/[*†‡§]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (text.length > 1) {
        verses.push({
          book_number: currentBook.book_number,
          book_name: currentBook.name,
          chapter: currentChapter,
          verse: currentVerse,
          text,
        });
      }
    }
    currentVerse = null;
    currentText = [];
  };

  const matchBookHeader = (line, { allowAbbr = true, rejectSentenceEnd = false } = {}) => {
    const rawTrim = line.trim();
    if (rejectSentenceEnd && /[.!?,;:”"']$/.test(rawTrim)) return null;
    let cleaned = rawTrim
      .replace(/^(?:the\s+(?:first|second|third|fourth|fifth)?\s*(?:book|gospel|epistle|letter)\s+(?:of|according\s+to)\s+(?:moses,?\s+called\s+|paul\s+(?:the\s+apostle\s+)?to\s+(?:the\s+)?)?)/i, '')
      .replace(/\b(?:first|1st)\b/gi, '1')
      .replace(/\b(?:second|2nd)\b/gi, '2')
      .replace(/\b(?:third|3rd)\b/gi, '3')
      .replace(/^iii\s+/i, '3 ')
      .replace(/^ii\s+/i, '2 ')
      .replace(/^i\s+/i, '1 ')
      .replace(/[:.\-—]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    for (const entry of BOOK_PATTERNS) {
      const candidates = allowAbbr
        ? entry.names
        : entry.names.filter((n) => n !== entry.book.abbr || n === entry.book.name);
      for (const n of candidates) {
        if (cleaned === n.toLowerCase()) return entry.book;
      }
    }
    return null;
  };

  let stopBibleParsing = false;

  for (const sec of sections) {
    if (stopBibleParsing) break;
    const rawSecText = sec.bibleText || sec.text || '';
    const lines = rawSecText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) continue;

    // Skip Table of Contents sections listing many book titles (so TOC never jumps currentBook to Revelation)
    let bookHeaderHits = 0;
    for (const l of lines.slice(0, 80)) {
      if (l.length < 40 && matchBookHeader(l)) bookHeaderHits++;
    }
    if (bookHeaderHits >= 8 && lines.length <= 120) {
      continue;
    }

    // Skip Glossary / Word List / Index / TOC / Weights and Measures backmatter pages
    const firstLine = lines[0];
    if (/^(?:Glossary|Word List|Weights and Measures|Concordance|Table of Contents|Contents)\b/i.test(firstLine)) {
      if (/^(?:Glossary|Word List|Weights and Measures)\b/i.test(firstLine) && currentBook?.book_number === 66) {
        flushVerse();
        break;
      }
      continue;
    }

    // Detect PDF running page header e.g. "Exodus 5:4 78 Exodus 6:6" or "1 Corinthians 1:1 1460 1 Corinthians 1:18"
    let pageMaxChapter = null;
    const runningHeaderMatch =
      /^((?:[1-3]\s+)?[A-Za-z]+(?:\s+[A-Za-z]+)?)\s+(\d+):(\d+)(?:-\d+)?\s+\d+\s+((?:[1-3]\s+)?[A-Za-z]+(?:\s+[A-Za-z]+)?)\s+(\d+):(\d+)(?:-\d+)?$/.exec(
        firstLine
      );
    if (runningHeaderMatch) {
      const hdrBook1 = matchBookHeader(runningHeaderMatch[1]);
      const hdrBook2 = matchBookHeader(runningHeaderMatch[4]);
      const hdrCh1 = Number(runningHeaderMatch[2]);
      const hdrVs1 = Number(runningHeaderMatch[3]);
      const hdrCh2 = Number(runningHeaderMatch[5]);
      if (hdrBook2) pageMaxChapter = hdrCh2;
      if (hdrBook1) {
        if (!currentBook || hdrBook1.book_number > currentBook.book_number) {
          flushVerse();
          currentBook = hdrBook1;
          currentChapter = hdrCh1;
          currentVerse = hdrVs1 > 1 ? hdrVs1 - 1 : null;
        } else if (hdrBook1.book_number === currentBook.book_number && hdrCh1 > currentChapter) {
          // Resync chapter if previous page missed a chapter break (e.g. merged drop-cap like 31)
          flushVerse();
          currentChapter = hdrCh1;
          currentVerse = hdrVs1 > 1 ? hdrVs1 - 1 : null;
        }
      }
    }

    let inFootnotes = false;

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];

      // Skip running header line itself
      if (li === 0 && runningHeaderMatch) continue;

      // Stop if backmatter begins mid-page (e.g., Weights and Measures right after Rev 22:21)
      if (/^(?:Weights and Measures|Glossary|Word List)\b/i.test(line) && currentBook?.book_number === 66) {
        flushVerse();
        stopBibleParsing = true;
        break;
      }

      // Skip PDF bottom-of-page footnote blocks: "* 1:2 moved over..." / "† 4:24 ..." / "✡ 7:7 ..."
      if (/^[*†‡§✡]\s+\d+:\d+(?:-\d+)?\b/.test(line)) {
        inFootnotes = true;
        continue;
      }
      if (inFootnotes) continue;

      // Skip chapter navigation link grids like "1 2 3 4 5 6 7 8 9..."
      if (/^(?:\d{1,3}\s+){4,}\d{1,3}$/.test(line)) {
        continue;
      }

      // Explicit @@CHAPTER:N@@ and @@VERSE:N@@ markers from EPUB HTML tags
      const explicitChap = /^@@CHAPTER:(\d{1,3})@@$/.exec(line);
      if (explicitChap && currentBook) {
        const chNum = Number(explicitChap[1]);
        if (chNum >= 1 && chNum <= currentBook.chapters) {
          flushVerse();
          currentChapter = chNum;
          continue;
        }
      }

      const explicitVerse = /^@@VERSE:(\d{1,3})(?:[-–]\d{1,3})?@@\s*(.*)$/.exec(line);
      if (explicitVerse && currentBook) {
        const vNum = Number(explicitVerse[1]);
        if (vNum >= 1 && vNum <= 176) {
          flushVerse();
          currentVerse = vNum;
          if (explicitVerse[2]) currentText.push(explicitVerse[2]);
          continue;
        }
      }

      // Check "Book Chapter" or "Book Chapter N" header e.g. "GENESIS 1", "GENESIS CHAPTER 1", "1 CORINTHIANS 13"
      const bookChapMatch = /^((?:1|2|3|I{1,3}|1st|2nd|3rd)?\s*[A-Za-z]+(?:\s+of\s+[A-Za-z]+)?)\s+(?:CHAPTER\s+)?(\d{1,3})$/i.exec(line);
      if (bookChapMatch) {
        const maybeBook = matchBookHeader(bookChapMatch[1]);
        const chNum = Number(bookChapMatch[2]);
        if (maybeBook && chNum >= 1 && chNum <= maybeBook.chapters) {
          flushVerse();
          currentBook = maybeBook;
          currentChapter = chNum;
          continue;
        }
      }

      // Check standalone Book header (strictly guard against wrapped mid-verse names like "John." or "Dan.")
      if (line.length < 48) {
        const maybeBook = matchBookHeader(line, { allowAbbr: false, rejectSentenceEnd: true });
        if (maybeBook) {
          const lookahead = [lines[li + 1] || '', lines[li + 2] || '', lines[li + 3] || ''];
          const looksLikeBookOpening = lookahead.some((nxt) =>
            /^(?:1\s+|1[A-Za-z“"'‘(\[]|CHAPTER\s+1\b|PSALM\s+1\b|1:1\b|@@VERSE:1@@|@@CHAPTER:1@@)/i.test(nxt)
          );
          const isNextSequentialBook = !currentBook || maybeBook.book_number === currentBook.book_number + 1;
          if (isNextSequentialBook || looksLikeBookOpening) {
            flushVerse();
            currentBook = maybeBook;
            currentChapter = 1;
            continue;
          }
        }
      }

      // Check "Chapter 8" / "CHAPTER 8" / "PSALM 23" or standalone chapter number on its own line
      const chapMatch = /^(?:CHAPTER|Chapter|Psalm|PSALM)\s+(\d{1,3})\b/.exec(line);
      if (chapMatch && currentBook) {
        const chNum = Number(chapMatch[1]);
        if (chNum >= 1 && chNum <= currentBook.chapters) {
          flushVerse();
          currentChapter = chNum;
          continue;
        }
      }

      // Standalone numeric line: could be either a Chapter header (ERV: "5\nHeading\n1 ...")
      // OR a standalone Verse number (NIV: "2\nNow the earth was...")
      if (currentBook && /^\d{1,3}$/.test(line)) {
        const num = Number(line);
        const next1 = lines[li + 1] || '';
        const next2 = lines[li + 2] || '';
        const nextLooksLikeChapterStart =
          /^(?:1\s+|1[A-Za-z“"'‘(\[]|@@VERSE:1@@)/.test(next1) ||
          /^(?:1\s+|1[A-Za-z“"'‘(\[]|@@VERSE:1@@)/.test(next2);

        if (
          currentVerse !== null &&
          num > currentVerse &&
          num <= currentVerse + 5 &&
          !nextLooksLikeChapterStart
        ) {
          flushVerse();
          currentVerse = num;
          continue;
        }

        if (
          num >= 1 &&
          num <= currentBook.chapters &&
          (num === currentChapter + 1 || (num === 1 && currentVerse === null))
        ) {
          flushVerse();
          currentChapter = num;
          continue;
        }
      }

      if (!currentBook) continue;

      // Handle "1:1 In the beginning..."
      const chVerseStart = /^(\d{1,3}):(\d{1,3})\s+(.+)$/.exec(line);
      if (chVerseStart) {
        const ch = Number(chVerseStart[1]);
        const vs = Number(chVerseStart[2]);
        if (ch >= 1 && ch <= currentBook.chapters && vs >= 1 && vs <= 176) {
          flushVerse();
          currentChapter = ch;
          currentVerse = vs;
          currentText.push(chVerseStart[3]);
          continue;
        }
      }

      // Handle glued chapter+verse or verse+text with NO space: e.g. "1In the beginning...", "4Adam lay...", "14Now..."
      let workingLine = line;
      const gluedNumWord = /^(\d{1,3})([A-Za-z“"'‘(\[].*)$/.exec(workingLine);
      if (
        gluedNumWord &&
        !/^(?:st|nd|rd|th)\b/i.test(gluedNumWord[2]) &&
        !/^(?:am|pm|bc|ad|s)\b/.test(gluedNumWord[2]) &&
        gluedNumWord[2].length >= 3
      ) {
        const candNum = Number(gluedNumWord[1]);
        if (candNum === 1 && currentVerse === null) {
          flushVerse();
          currentVerse = 1;
          workingLine = gluedNumWord[2];
        } else if (
          candNum >= 2 &&
          candNum <= currentBook.chapters &&
          candNum === currentChapter + 1 &&
          (currentVerse === null || currentVerse > 1 || candNum !== currentVerse + 1)
        ) {
          flushVerse();
          currentChapter = candNum;
          currentVerse = 1;
          workingLine = gluedNumWord[2];
        } else if (
          currentVerse !== null &&
          candNum > currentVerse &&
          candNum <= currentVerse + 5
        ) {
          flushVerse();
          currentVerse = candNum;
          workingLine = gluedNumWord[2];
        }
      }
      const spacedDropCap = /^(\d{1,3})\s+1\s+([A-Za-z“"'‘(\[].*)$/.exec(workingLine);
      if (spacedDropCap) {
        const candCh = Number(spacedDropCap[1]);
        const allowedMaxCh = pageMaxChapter
          ? Math.max(currentChapter + 1, pageMaxChapter)
          : currentChapter + 2;
        if (candCh >= currentChapter + 1 && candCh <= Math.min(currentBook.chapters, allowedMaxCh)) {
          flushVerse();
          currentChapter = candCh;
          currentVerse = 1;
          workingLine = spacedDropCap[2];
        }
      }

      // Detect PDF drop-cap chapter+verse merge at start of line: e.g. "61 Then the LORD..." => ch 6, v 1
      const mergedDropCap = /^(\d{2,4})\s+([A-Za-z“"'‘(\[].*)$/.exec(workingLine);
      if (mergedDropCap) {
        const numStr = mergedDropCap[1];
        if (numStr.endsWith('1')) {
          const candCh = Number(numStr.slice(0, -1));
          const mergedAsVerse = Number(numStr);
          const pageExpectsNextChapter = pageMaxChapter !== null && candCh <= pageMaxChapter && candCh > currentChapter;
          const looksLikeNextVerse =
            !pageExpectsNextChapter &&
            currentVerse !== null &&
            mergedAsVerse > currentVerse &&
            mergedAsVerse <= currentVerse + 3;
          const allowedMaxCh = pageMaxChapter
            ? Math.max(currentChapter + 1, pageMaxChapter)
            : currentChapter + 2;
          if (
            !looksLikeNextVerse &&
            candCh >= currentChapter + 1 &&
            candCh <= Math.min(currentBook.chapters, allowedMaxCh)
          ) {
            flushVerse();
            currentChapter = candCh;
            currentVerse = 1;
            workingLine = mergedDropCap[2];
          }
        }
      }

      // Split line by inline verse-number boundaries (fallback for PDF/TXT Bibles)
      const tokenRegex = /(?:^|\s)(?:\[?(\d{1,3})(?:[-–]\d{1,3})?\]?\.?)\s+(?=[A-Za-z“"'‘([])/g;
      let lastPos = 0;
      let matchedAny = false;
      let m;
      while ((m = tokenRegex.exec(workingLine)) !== null) {
        const vNum = Number(m[1]);
        const expectedMax = (currentVerse || 0) + 5;
        const validVerse =
          vNum >= 1 &&
          vNum <= 176 &&
          (vNum === 1 || (currentVerse !== null && vNum > currentVerse && vNum <= expectedMax));
        if (!validVerse) continue;

        matchedAny = true;
        const prefix = workingLine.slice(lastPos, m.index).trim();
        if (prefix && currentVerse !== null) {
          currentText.push(prefix);
        }
        flushVerse();
        currentVerse = vNum;
        lastPos = m.index + m[0].length;
      }

      if (matchedAny) {
        const tail = workingLine.slice(lastPos).trim();
        if (tail) currentText.push(tail);
      } else if (currentVerse !== null) {
        currentText.push(workingLine);
      } else if (mergedDropCap && currentVerse === 1) {
        currentText.push(workingLine);
      }
    }
  }

  flushVerse();
  return verses;
}
