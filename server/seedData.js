import db from './db.js';
import { BIBLE_BOOKS } from './bibleMetadata.js';

const BOOK_NAME_MAP = new Map();
for (const b of BIBLE_BOOKS) {
  BOOK_NAME_MAP.set(b.name.toLowerCase(), b);
  BOOK_NAME_MAP.set(b.abbr.toLowerCase(), b);
}
// Common aliases in open Bible datasets
const ALIASES = {
  'song of songs': 'Song of Solomon',
  'canticles': 'Song of Solomon',
  'psalm': 'Psalms',
  'revelation of john': 'Revelation',
  'acts of the apostles': 'Acts',
  'i samuel': '1 Samuel',
  'ii samuel': '2 Samuel',
  'i kings': '1 Kings',
  'ii kings': '2 Kings',
  'i chronicles': '1 Chronicles',
  'ii chronicles': '2 Chronicles',
  'i corinthians': '1 Corinthians',
  'ii corinthians': '2 Corinthians',
  'i thessalonians': '1 Thessalonians',
  'ii thessalonians': '2 Thessalonians',
  'i timothy': '1 Timothy',
  'ii timothy': '2 Timothy',
  'i peter': '1 Peter',
  'ii peter': '2 Peter',
  'i john': '1 John',
  'ii john': '2 John',
  'iii john': '3 John',
};

export function resolveBook(nameOrNum) {
  if (typeof nameOrNum === 'number') {
    return BIBLE_BOOKS.find((b) => b.book_number === nameOrNum) || null;
  }
  const clean = String(nameOrNum || '').trim().toLowerCase();
  if (BOOK_NAME_MAP.has(clean)) return BOOK_NAME_MAP.get(clean);
  if (ALIASES[clean]) return BOOK_NAME_MAP.get(ALIASES[clean].toLowerCase()) || null;
  const num = Number(clean);
  if (!Number.isNaN(num) && num >= 1 && num <= 66) {
    return BIBLE_BOOKS.find((b) => b.book_number === num) || null;
  }
  return null;
}

export function seedBooksMetadata() {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO books_meta
    (book_number, name, abbr, testament, chapters, genre, author, date_written, audience, setting, theme, outline_json, hermeneutic_tips)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec('BEGIN');
  try {
    for (const b of BIBLE_BOOKS) {
      stmt.run(
        b.book_number,
        b.name,
        b.abbr,
        b.testament,
        b.chapters,
        b.genre,
        b.author,
        b.date_written,
        b.audience,
        b.setting,
        b.theme,
        JSON.stringify(b.outline),
        b.hermeneutic_tips
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const STARTER_LEXICON = [
  ['G3056', 'G', 'λόγος', 'logos', 'log\'-os', 'Noun', 'word, message, reason, divine Word', 'From G3004 (lego); something said (including the thought); by implication, a topic, reasoning, or the Divine Expression (Christ).', 'From lego (to speak)'],
  ['G746', 'G', 'ἀρχή', 'archē', 'ar-khay\'', 'Noun', 'beginning, origin, ruler', 'Commencement, or (concrete) chief (in various applications of order, time, place, or rank). Echoes Genesis 1:1 (LXX en arche).', 'From archomai (to begin)'],
  ['G2316', 'G', 'θεός', 'theos', 'theh\'-os', 'Noun', 'God, deity', 'A deity, especially the supreme Divinity; in John 1:1c anarthrous qualitative predicate ("what God was, the Word was").', 'Primary word'],
  ['G4561', 'G', 'σάρξ', 'sarx', 'sarx', 'Noun', 'flesh, human nature, bodily existence', 'Flesh (as stripped of the skin), human nature with its frailty, or in Paul, unredeemed human orientation apart from the Spirit.', 'Primary word'],
  ['G5485', 'G', 'χάρις', 'charis', 'khar\'-ece', 'Noun', 'grace, unmerited favor, gift', 'Graciousness of manner or act, especially the divine influence upon the heart and its reflection in life; unmerited covenant favor.', 'From chairo (to rejoice)'],
  ['G225', 'G', 'ἀλήθεια', 'alētheia', 'al-ay\'-thi-a', 'Noun', 'truth, faithfulness, reality', 'What is true in any matter under consideration; in John, often linked with OT "emet" (covenant faithfulness and reality revealed in Christ).', 'From alethes (true)'],
  ['G2632', 'G', 'κατάκριμα', 'katakrima', 'kat-ak\'-ree-mah', 'Noun', 'condemnation, judicial sentence', 'An adverse sentence (the verdict and penalty of condemnation). Used only 3 times in NT (Rom 5:16, 18; 8:1).', 'From katakrino (to judge against)'],
  ['G4151', 'G', 'πνεῦμα', 'pneuma', 'pnyoo\'-mah', 'Noun', 'Spirit, wind, breath', 'A current of air, breath, or spirit; in Romans 8, predominantly the Holy Spirit empowering new-covenant life.', 'From pneo (to breathe)'],
  ['G3551', 'G', 'νόμος', 'nomos', 'nom\'-os', 'Noun', 'law, principle, Torah', 'Anything established, usage, custom, or specifically Mosaic Law; Paul also uses it figuratively for a governing "principle" or "order".', 'From nemo (to parcel out)'],
  ['G5206', 'G', 'υἱοθεσία', 'huiothesia', 'hwee-oth-es-ee\'-ah', 'Noun', 'adoption as sons/heirs', 'Legal placing as an adult son/heir with full family privileges in Roman/Greco-Roman law (Rom 8:15, 23; Gal 4:5; Eph 1:5).', 'From huios (son) + tithemi (to place)'],
  ['G5', 'G', 'Ἀββά', 'Abba', 'ab-bah\'', 'Noun (Aramaic)', 'Abba, Father', 'Aramaic emphatic form meaning "Father" expressing intimate filial trust, echoing Jesus’ own prayer in Gethsemane (Mark 14:36).', 'Aramaic origin'],
  ['G4102', 'G', 'πίστις', 'pistis', 'pis\'-tis', 'Noun', 'faith, trust, faithfulness', 'Persuasion, conviction of truth, personal reliance/trust in Christ, and faithful allegiance.', 'From peitho (to persuade)'],
  ['G1343', 'G', 'δικαιοσύνη', 'dikaiosynē', 'dik-ah-yos-oo\'-nay', 'Noun', 'righteousness, justice, right standing', 'Integrity, virtue, judicial acquittal, or covenant faithfulness; God’s saving righteousness imputed and transformative.', 'From dikaios (just)'],
  ['G26', 'G', 'ἀγάπη', 'agapē', 'ag-ah\'-pay', 'Noun', 'love, self-giving covenant love', 'Benevolent, self-sacrificing love grounded in covenant commitment rather than mere emotion.', 'From agapao (to love)'],
  ['G2758', 'G', 'κενόω', 'kenoō', 'ken-o\'-o', 'Verb', 'to empty, make of no effect', 'In Phil 2:7, "emptied himself" — explained contextually by the following participles ("taking the form of a servant...").', 'From kenos (empty)'],
  ['G3444', 'G', 'μορφή', 'morphē', 'mor-fay\'', 'Noun', 'form, essential nature/appearance', 'Outward manifestation that genuinely corresponds to inward reality (Phil 2:6–7: "form of God" / "form of a servant").', 'Perhaps from meros'],
  ['H7225', 'H', 'רֵאשִׁית', 'rēʾšîṯ', 'ray-sheeth\'', 'Noun', 'beginning, firstfruits, chief', 'The first in place, time, order, or rank; opening word of Genesis ("Bereshit").', 'From rosh (head)'],
  ['H1254', 'H', 'בָּרָא', 'bārāʾ', 'baw-raw\'', 'Verb', 'to create (exclusively of God)', 'To create, shape, fashion; in Qal stem in the OT, God is ALWAYS the subject—denoting effortless divine origination.', 'Primitive root'],
  ['H430', 'H', 'אֱלֹהִים', 'ʾĕlōhîm', 'el-o-heem\'', 'Noun', 'God, gods, mighty ones', 'Plural intensive form used with singular verbs when referring to the one true God of Israel (majesty/fullness).', 'Plural of eloah'],
  ['H7363', 'H', 'רָחַף', 'rāḥap̄', 'raw-khaf\'', 'Verb', 'to hover, brood, flutter', 'To brood/hover protectively like a bird over its young (cf. Deut 32:11); Spirit hovering over the primordial waters (Gen 1:2).', 'Primitive root'],
  ['H3068', 'H', 'יְהוָה', 'YHWH', 'yeh-ho-waw\'', 'Proper Noun', 'LORD (Yahweh)', 'The covenantal personal name of God revealed in Exodus 3:14 ("I AM WHO I AM"), rendered "LORD" in small caps.', 'From hayah (to be)'],
  ['H7462', 'H', 'רָעָה', 'rāʿâ', 'raw-aw\'', 'Verb', 'to shepherd, pasture, tend', 'To tend a flock, feed, guide, and protect (Ps 23:1: "The LORD is my shepherd").', 'Primitive root'],
  ['H2617', 'H', 'חֶסֶד', 'ḥeseḏ', 'kheh\'-sed', 'Noun', 'steadfast love, covenant loyalty, mercy', 'Unfailing, loyal covenant kindness and devotion—one of the richest theological words in the OT (Ps 23:6; Exod 34:6).', 'From chasad'],
];

const STARTER_VERSES = [
  // Genesis 1:1-5 (BSB, WEB, KJV, ASV)
  ['BSB', 1, 'Genesis', 1, 1, 'In the beginning God created the heavens and the earth.'],
  ['BSB', 1, 'Genesis', 1, 2, 'Now the earth was formless and void, and darkness was over the surface of the deep. And the Spirit of God was hovering over the surface of the waters.'],
  ['BSB', 1, 'Genesis', 1, 3, 'And God said, “Let there be light,” and there was light.'],
  ['BSB', 1, 'Genesis', 1, 4, 'And God saw that the light was good, and He separated the light from the darkness.'],
  ['BSB', 1, 'Genesis', 1, 5, 'God called the light “day,” and the darkness He called “night.” And there was evening, and there was morning—the first day.'],
  ['WEB', 1, 'Genesis', 1, 1, 'In the beginning, God created the heavens and the earth.'],
  ['WEB', 1, 'Genesis', 1, 2, 'The earth was formless and empty. Darkness was on the surface of the deep and God’s Spirit was hovering over the surface of the waters.'],
  ['WEB', 1, 'Genesis', 1, 3, 'God said, “Let there be light,” and there was light.'],
  ['WEB', 1, 'Genesis', 1, 4, 'God saw the light, and saw that it was good. God divided the light from the darkness.'],
  ['WEB', 1, 'Genesis', 1, 5, 'God called the light “day”, and the darkness he called “night”. There was evening and there was morning, the first day.'],
  ['KJV', 1, 'Genesis', 1, 1, 'In the beginning God created the heaven and the earth.'],
  ['KJV', 1, 'Genesis', 1, 2, 'And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.'],
  ['KJV', 1, 'Genesis', 1, 3, 'And God said, Let there be light: and there was light.'],
  ['KJV', 1, 'Genesis', 1, 4, 'And God saw the light, that it was good: and God divided the light from the darkness.'],
  ['KJV', 1, 'Genesis', 1, 5, 'And God called the light Day, and the darkness he called Night. And the evening and the morning were the first day.'],
  ['ASV', 1, 'Genesis', 1, 1, 'In the beginning God created the heavens and the earth.'],
  ['ASV', 1, 'Genesis', 1, 2, 'And the earth was waste and void; and darkness was upon the face of the deep: and the Spirit of God moved upon the face of the waters.'],
  ['ASV', 1, 'Genesis', 1, 3, 'And God said, Let there be light: and there was light.'],
  ['ASV', 1, 'Genesis', 1, 4, 'And God saw the light, that it was good: and God divided the light from the darkness.'],
  ['ASV', 1, 'Genesis', 1, 5, 'And God called the light Day, and the darkness he called Night. And there was evening and there was morning, one day.'],

  // Psalm 23 (BSB, WEB, KJV, ASV)
  ['BSB', 19, 'Psalms', 23, 1, 'The LORD is my shepherd; I shall not want.'],
  ['BSB', 19, 'Psalms', 23, 2, 'He makes me lie down in green pastures; He leads me beside quiet waters.'],
  ['BSB', 19, 'Psalms', 23, 3, 'He restores my soul; He guides me in the paths of righteousness for the sake of His name.'],
  ['BSB', 19, 'Psalms', 23, 4, 'Even though I walk through the valley of the shadow of death, I will fear no evil, for You are with me; Your rod and Your staff, they comfort me.'],
  ['BSB', 19, 'Psalms', 23, 5, 'You prepare a table before me in the presence of my enemies. You anoint my head with oil; my cup overflows.'],
  ['BSB', 19, 'Psalms', 23, 6, 'Surely goodness and mercy will follow me all the days of my life, and I will dwell in the house of the LORD forever.'],
  ['KJV', 19, 'Psalms', 23, 1, 'The LORD is my shepherd; I shall not want.'],
  ['KJV', 19, 'Psalms', 23, 2, 'He maketh me to lie down in green pastures: he leadeth me beside the still waters.'],
  ['KJV', 19, 'Psalms', 23, 3, 'He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.'],
  ['KJV', 19, 'Psalms', 23, 4, 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.'],
  ['KJV', 19, 'Psalms', 23, 5, 'Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.'],
  ['KJV', 19, 'Psalms', 23, 6, 'Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.'],

  // John 1:1-5, 14 (BSB, WEB, KJV, ASV)
  ['BSB', 43, 'John', 1, 1, 'In the beginning was the Word, and the Word was with God, and the Word was God.'],
  ['BSB', 43, 'John', 1, 2, 'He was with God in the beginning.'],
  ['BSB', 43, 'John', 1, 3, 'Through Him all things were made, and without Him nothing was made that has been made.'],
  ['BSB', 43, 'John', 1, 4, 'In Him was life, and that life was the light of men.'],
  ['BSB', 43, 'John', 1, 5, 'The Light shines in the darkness, and the darkness has not overcome it.'],
  ['BSB', 43, 'John', 1, 14, 'The Word became flesh and made His dwelling among us. We have seen His glory, the glory of the one and only Son from the Father, full of grace and truth.'],
  ['WEB', 43, 'John', 1, 1, 'In the beginning was the Word, and the Word was with God, and the Word was God.'],
  ['WEB', 43, 'John', 1, 2, 'The same was in the beginning with God.'],
  ['WEB', 43, 'John', 1, 3, 'All things were made through him. Without him, nothing was made that has been made.'],
  ['WEB', 43, 'John', 1, 4, 'In him was life, and the life was the light of men.'],
  ['WEB', 43, 'John', 1, 5, 'The light shines in the darkness, and the darkness hasn’t overcome it.'],
  ['WEB', 43, 'John', 1, 14, 'The Word became flesh, and lived among us. We saw his glory, such glory as of the one and only Son of the Father, full of grace and truth.'],
  ['KJV', 43, 'John', 1, 1, 'In the beginning was the Word, and the Word was with God, and the Word was God.'],
  ['KJV', 43, 'John', 1, 2, 'The same was in the beginning with God.'],
  ['KJV', 43, 'John', 1, 3, 'All things were made by him; and without him was not any thing made that was made.'],
  ['KJV', 43, 'John', 1, 4, 'In him was life; and the life was the light of men.'],
  ['KJV', 43, 'John', 1, 5, 'And the light shineth in darkness; and the darkness comprehended it not.'],
  ['KJV', 43, 'John', 1, 14, 'And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth.'],

  // Romans 8:1-17 (BSB, WEB, KJV, ASV)
  ['BSB', 45, 'Romans', 8, 1, 'Therefore there is now no condemnation for those who are in Christ Jesus.'],
  ['BSB', 45, 'Romans', 8, 2, 'For in Christ Jesus the law of the Spirit of life has set you free from the law of sin and death.'],
  ['BSB', 45, 'Romans', 8, 3, 'For what the law was powerless to do in that it was weakened by the flesh, God did by sending His own Son in the likeness of sinful man, as an offering for sin. He thus condemned sin in the flesh,'],
  ['BSB', 45, 'Romans', 8, 4, 'so that the righteous standard of the law might be fulfilled in us, who do not walk according to the flesh but according to the Spirit.'],
  ['BSB', 45, 'Romans', 8, 5, 'Those who live according to the flesh set their minds on the things of the flesh; but those who live according to the Spirit set their minds on the things of the Spirit.'],
  ['BSB', 45, 'Romans', 8, 6, 'The mind of the flesh is death, but the mind of the Spirit is life and peace,'],
  ['BSB', 45, 'Romans', 8, 7, 'because the mind of the flesh is hostile to God: It does not submit to God’s law, nor can it do so.'],
  ['BSB', 45, 'Romans', 8, 8, 'Those controlled by the flesh cannot please God.'],
  ['BSB', 45, 'Romans', 8, 9, 'You, however, are controlled not by the flesh, but by the Spirit, if the Spirit of God lives in you. And if anyone does not have the Spirit of Christ, he does not belong to Christ.'],
  ['BSB', 45, 'Romans', 8, 10, 'But if Christ is in you, your body is dead because of sin, yet your spirit is alive because of righteousness.'],
  ['BSB', 45, 'Romans', 8, 11, 'And if the Spirit of Him who raised Jesus from the dead is living in you, He who raised Christ Jesus from the dead will also give life to your mortal bodies through His Spirit, who lives in you.'],
  ['BSB', 45, 'Romans', 8, 12, 'Therefore, brothers, we have an obligation, but it is not to the flesh, to live according to it.'],
  ['BSB', 45, 'Romans', 8, 13, 'For if you live according to the flesh, you will die; but if by the Spirit you put to death the deeds of the body, you will live.'],
  ['BSB', 45, 'Romans', 8, 14, 'For all who are led by the Spirit of God are sons of God.'],
  ['BSB', 45, 'Romans', 8, 15, 'For you did not receive a spirit of slavery that returns you to fear, but you received the Spirit of sonship, by whom we cry, “Abba! Father!”'],
  ['BSB', 45, 'Romans', 8, 16, 'The Spirit Himself testifies with our spirit that we are God’s children.'],
  ['BSB', 45, 'Romans', 8, 17, 'And if we are children, then we are heirs: heirs of God and co-heirs with Christ—if indeed we suffer with Him, so that we may also be glorified with Him.'],

  ['WEB', 45, 'Romans', 8, 1, 'There is therefore now no condemnation to those who are in Christ Jesus, who don’t walk according to the flesh, but according to the Spirit.'],
  ['WEB', 45, 'Romans', 8, 2, 'For the law of the Spirit of life in Christ Jesus made me free from the law of sin and of death.'],
  ['WEB', 45, 'Romans', 8, 3, 'For what the law couldn’t do, in that it was weak through the flesh, God did, sending his own Son in the likeness of sinful flesh and for sin, he condemned sin in the flesh;'],
  ['WEB', 45, 'Romans', 8, 4, 'that the ordinance of the law might be fulfilled in us, who walk not after the flesh, but after the Spirit.'],
  ['WEB', 45, 'Romans', 8, 5, 'For those who live according to the flesh set their minds on the things of the flesh, but those who live according to the Spirit, the things of the Spirit.'],
  ['WEB', 45, 'Romans', 8, 6, 'For the mind of the flesh is death, but the mind of the Spirit is life and peace;'],
  ['WEB', 45, 'Romans', 8, 7, 'because the mind of the flesh is hostile toward God; for it is not subject to God’s law, neither indeed can it be.'],
  ['WEB', 45, 'Romans', 8, 8, 'Those who are in the flesh can’t please God.'],
  ['WEB', 45, 'Romans', 8, 9, 'But you are not in the flesh but in the Spirit, if it is so that the Spirit of God dwells in you. But if any man doesn’t have the Spirit of Christ, he is not his.'],
  ['WEB', 45, 'Romans', 8, 10, 'If Christ is in you, the body is dead because of sin, but the spirit is alive because of righteousness.'],
  ['WEB', 45, 'Romans', 8, 11, 'But if the Spirit of him who raised up Jesus from the dead dwells in you, he who raised up Christ Jesus from the dead will also give life to your mortal bodies through his Spirit who dwells in you.'],
  ['WEB', 45, 'Romans', 8, 12, 'So then, brothers, we are debtors, not to the flesh, to live after the flesh.'],
  ['WEB', 45, 'Romans', 8, 13, 'For if you live after the flesh, you must die; but if by the Spirit you put to death the deeds of the body, you will live.'],
  ['WEB', 45, 'Romans', 8, 14, 'For as many as are led by the Spirit of God, these are children of God.'],
  ['WEB', 45, 'Romans', 8, 15, 'For you didn’t receive the spirit of bondage again to fear, but you received the Spirit of adoption, by whom we cry, “Abba! Father!”'],
  ['WEB', 45, 'Romans', 8, 16, 'The Spirit himself testifies with our spirit that we are children of God;'],
  ['WEB', 45, 'Romans', 8, 17, 'and if children, then heirs; heirs of God, and joint heirs with Christ; if indeed we suffer with him, that we may also be glorified with him.'],

  ['KJV', 45, 'Romans', 8, 1, 'There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.'],
  ['KJV', 45, 'Romans', 8, 2, 'For the law of the Spirit of life in Christ Jesus hath made me free from the law of sin and death.'],
  ['KJV', 45, 'Romans', 8, 3, 'For what the law could not do, in that it was weak through the flesh, God sending his own Son in the likeness of sinful flesh, and for sin, condemned sin in the flesh:'],
  ['KJV', 45, 'Romans', 8, 4, 'That the righteousness of the law might be fulfilled in us, who walk not after the flesh, but after the Spirit.'],
  ['KJV', 45, 'Romans', 8, 14, 'For as many as are led by the Spirit of God, they are the sons of God.'],
  ['KJV', 45, 'Romans', 8, 15, 'For ye have not received the spirit of bondage again to fear; but ye have received the Spirit of adoption, whereby we cry, Abba, Father.'],

  ['ASV', 45, 'Romans', 8, 1, 'There is therefore now no condemnation to them that are in Christ Jesus.'],
  ['ASV', 45, 'Romans', 8, 2, 'For the law of the Spirit of life in Christ Jesus made me free from the law of sin and of death.'],
  ['ASV', 45, 'Romans', 8, 15, 'For ye received not the spirit of bondage again unto fear; but ye received the spirit of adoption, whereby we cry, Abba, Father.'],

  // Philippians 2:5-11 (BSB, KJV)
  ['BSB', 50, 'Philippians', 2, 5, 'Let this mind be in you which was also in Christ Jesus:'],
  ['BSB', 50, 'Philippians', 2, 6, 'Who, existing in the form of God, did not consider equality with God something to be grasped,'],
  ['BSB', 50, 'Philippians', 2, 7, 'but emptied Himself, taking the form of a servant, being made in human likeness.'],
  ['BSB', 50, 'Philippians', 2, 8, 'And being found in appearance as a man, He humbled Himself and became obedient to death—even death on a cross.'],
  ['BSB', 50, 'Philippians', 2, 9, 'Therefore God exalted Him to the highest place and gave Him the name above all names,'],
  ['BSB', 50, 'Philippians', 2, 10, 'that at the name of Jesus every knee should bow, in heaven and on earth and under the earth,'],
  ['BSB', 50, 'Philippians', 2, 11, 'and every tongue confess that Jesus Christ is Lord, to the glory of God the Father.'],
];

const STARTER_INTERLINEAR = [
  // Genesis 1:1
  [1, 1, 1, 1, 'בְּרֵאשִׁית', 'bərēʾšîṯ', 'רֵאשִׁית', 'H7225', 'Prep-b | N-fs', 'In the beginning'],
  [1, 1, 1, 2, 'בָּרָא', 'bārāʾ', 'בָּרָא', 'H1254', 'V-Qal-Perf-3ms', 'created'],
  [1, 1, 1, 3, 'אֱלֹהִים', 'ʾĕlōhîm', 'אֱלֹהִים', 'H430', 'N-mp', 'God'],
  [1, 1, 1, 4, 'אֵת', 'ʾēṯ', 'אֵת', '', 'DirObj', '[the]'],
  [1, 1, 1, 5, 'הַשָּׁמַיִם', 'haššāmayim', 'שָׁמַיִם', '', 'Art | N-mp', 'the heavens'],
  [1, 1, 1, 6, 'וְאֵת', 'wəʾēṯ', 'אֵת', '', 'Conj-w | DirObj', 'and [the]'],
  [1, 1, 1, 7, 'הָאָרֶץ', 'hāʾāreṣ', 'אֶרֶץ', '', 'Art | N-fs', 'the earth'],

  // John 1:1
  [43, 1, 1, 1, 'Ἐν', 'En', 'ἐν', '', 'Prep', 'In'],
  [43, 1, 1, 2, 'ἀρχῇ', 'archē', 'ἀρχή', 'G746', 'N-DFS', 'beginning'],
  [43, 1, 1, 3, 'ἦν', 'ēn', 'εἰμί', '', 'V-IAI-3S', 'was'],
  [43, 1, 1, 4, 'ὁ', 'ho', 'ὁ', '', 'Art-NMS', 'the'],
  [43, 1, 1, 5, 'Λόγος', 'Logos', 'λόγος', 'G3056', 'N-NMS', 'Word'],
  [43, 1, 1, 6, 'καὶ', 'kai', 'καί', '', 'Conj', 'and'],
  [43, 1, 1, 7, 'ὁ', 'ho', 'ὁ', '', 'Art-NMS', 'the'],
  [43, 1, 1, 8, 'Λόγος', 'Logos', 'λόγος', 'G3056', 'N-NMS', 'Word'],
  [43, 1, 1, 9, 'ἦν', 'ēn', 'εἰμί', '', 'V-IAI-3S', 'was'],
  [43, 1, 1, 10, 'πρὸς', 'pros', 'πρός', '', 'Prep', 'with'],
  [43, 1, 1, 11, 'τὸν', 'ton', 'ὁ', '', 'Art-AMS', 'the'],
  [43, 1, 1, 12, 'Θεόν', 'Theon', 'θεός', 'G2316', 'N-AMS', 'God'],
  [43, 1, 1, 13, 'καὶ', 'kai', 'καί', '', 'Conj', 'and'],
  [43, 1, 1, 14, 'Θεὸς', 'Theos', 'θεός', 'G2316', 'N-NMS', 'God'],
  [43, 1, 1, 15, 'ἦν', 'ēn', 'εἰμί', '', 'V-IAI-3S', 'was'],
  [43, 1, 1, 16, 'ὁ', 'ho', 'ὁ', '', 'Art-NMS', 'the'],
  [43, 1, 1, 17, 'Λόγος', 'Logos', 'λόγος', 'G3056', 'N-NMS', 'Word'],

  // Romans 8:1
  [45, 8, 1, 1, 'Οὐδὲν', 'Ouden', 'οὐδείς', '', 'Adj-NNS', 'No'],
  [45, 8, 1, 2, 'ἄρα', 'ara', 'ἄρα', '', 'Conj', 'therefore'],
  [45, 8, 1, 3, 'νῦν', 'nyn', 'νῦν', '', 'Adv', 'now'],
  [45, 8, 1, 4, 'κατάκριμα', 'katakrima', 'κατάκριμα', 'G2632', 'N-NNS', 'condemnation'],
  [45, 8, 1, 5, 'τοῖς', 'tois', 'ὁ', '', 'Art-DMP', 'to those'],
  [45, 8, 1, 6, 'ἐν', 'en', 'ἐν', '', 'Prep', 'in'],
  [45, 8, 1, 7, 'Χριστῷ', 'Christō', 'Χριστός', '', 'N-DMS', 'Christ'],
  [45, 8, 1, 8, 'Ἰησοῦ', 'Iēsou', 'Ἰησοῦς', '', 'N-DMS', 'Jesus'],

  // Romans 8:15
  [45, 8, 15, 1, 'οὐ', 'ou', 'οὐ', '', 'Adv', 'Not'],
  [45, 8, 15, 2, 'γὰρ', 'gar', 'γάρ', '', 'Conj', 'for'],
  [45, 8, 15, 3, 'ἐλάβετε', 'elabete', 'λαμβάνω', '', 'V-AIA-2P', 'you received'],
  [45, 8, 15, 4, 'πνεῦμα', 'pneuma', 'πνεῦμα', 'G4151', 'N-ANS', 'a spirit'],
  [45, 8, 15, 5, 'δουλείας', 'douleias', 'δουλεία', '', 'N-GFS', 'of slavery'],
  [45, 8, 15, 6, 'ἀλλὰ', 'alla', 'ἀλλά', '', 'Conj', 'but'],
  [45, 8, 15, 7, 'ἐλάβετε', 'elabete', 'λαμβάνω', '', 'V-AIA-2P', 'you received'],
  [45, 8, 15, 8, 'πνεῦμα', 'pneuma', 'πνεῦμα', 'G4151', 'N-ANS', 'a Spirit'],
  [45, 8, 15, 9, 'υἱοθεσίας', 'huiothesias', 'υἱοθεσία', 'G5206', 'N-GFS', 'of adoption'],
  [45, 8, 15, 10, 'ἐν', 'en', 'ἐν', '', 'Prep', 'by'],
  [45, 8, 15, 11, 'ᾧ', 'hō', 'ὅς', '', 'RelPro-DMS', 'whom'],
  [45, 8, 15, 12, 'κράζομεν', 'krazomen', 'κράζω', '', 'V-PIA-1P', 'we cry out'],
  [45, 8, 15, 13, 'Ἀββά', 'Abba', 'Ἀββά', 'G5', 'N-Voc', 'Abba'],
  [45, 8, 15, 14, 'ὁ', 'ho', 'ὁ', '', 'Art-VMS', 'the'],
  [45, 8, 15, 15, 'Πατήρ', 'Patēr', 'πατήρ', '', 'N-VMS', 'Father'],

  // Philippians 2:6-7
  [50, 2, 6, 1, 'ὃς', 'hos', 'ὅς', '', 'RelPro-NMS', 'Who'],
  [50, 2, 6, 2, 'ἐν', 'en', 'ἐν', '', 'Prep', 'in'],
  [50, 2, 6, 3, 'μορφῇ', 'morphē', 'μορφή', 'G3444', 'N-DFS', 'form'],
  [50, 2, 6, 4, 'Θεοῦ', 'Theou', 'θεός', 'G2316', 'N-GMS', 'of God'],
  [50, 2, 6, 5, 'ὑπάρχων', 'hyparchōn', 'ὑπάρχω', '', 'V-PPA-NMS', 'existing'],
  [50, 2, 7, 1, 'ἀλλὰ', 'alla', 'ἀλλά', '', 'Conj', 'but'],
  [50, 2, 7, 2, 'ἑαυτὸν', 'heauton', 'ἑαυτοῦ', '', 'RefPro-AMS', 'Himself'],
  [50, 2, 7, 3, 'ἐκένωσεν', 'ekenōsen', 'κενόω', 'G2758', 'V-AIA-3S', 'emptied'],
  [50, 2, 7, 4, 'μορφὴν', 'morphēn', 'μορφή', 'G3444', 'N-AFS', 'form'],
  [50, 2, 7, 5, 'δούλου', 'doulou', 'δοῦλος', '', 'N-GMS', 'of a servant'],
  [50, 2, 7, 6, 'λαβών', 'labōn', 'λαμβάνω', '', 'V-APA-NMS', 'having taken'],
];

const STARTER_XREFS = [
  [1, 1, 1, 43, 1, 1, 3, 95, 'allusion'],
  [1, 1, 1, 19, 33, 6, 9, 75, 'parallel'],
  [1, 1, 1, 58, 11, 3, 3, 80, 'thematic'],
  [43, 1, 1, 1, 1, 1, 1, 98, 'allusion'],
  [43, 1, 1, 50, 2, 6, 7, 82, 'christology'],
  [43, 1, 14, 2, 25, 8, 9, 76, 'typology'],
  [45, 8, 1, 45, 5, 1, 2, 92, 'context'],
  [45, 8, 1, 45, 8, 31, 34, 88, 'bracket'],
  [45, 8, 3, 45, 3, 21, 26, 85, 'thematic'],
  [45, 8, 15, 48, 4, 5, 7, 95, 'parallel'],
  [45, 8, 15, 41, 14, 36, 36, 87, 'allusion'],
  [19, 23, 1, 43, 10, 11, 14, 90, 'typology'],
  [50, 2, 6, 43, 1, 1, 14, 84, 'christology'],
];

export function seedStarterData() {
  seedBooksMetadata();

  const insertTrans = db.prepare(`
    INSERT OR IGNORE INTO translations (code, name, language, source_type, description)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertTrans.run('BSB', 'Berean Standard Bible', 'en', 'bundled', 'Modern literal-readable public domain English translation');
  insertTrans.run('WEB', 'World English Bible', 'en', 'bundled', 'Updated public domain English translation based on ASV');
  insertTrans.run('KJV', 'King James Version (1769)', 'en', 'bundled', 'Classic formal-equivalence public domain English translation');
  insertTrans.run('ASV', 'American Standard Version (1901)', 'en', 'bundled', 'Highly literal classic English study translation');

  const verseCount = db.prepare('SELECT COUNT(*) AS c FROM verses').get().c;
  if (verseCount === 0) {
    const insertVerse = db.prepare(`
      INSERT OR IGNORE INTO verses (translation_code, book_number, book_name, chapter, verse, text)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const v of STARTER_VERSES) insertVerse.run(...v);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }

  const lexCount = db.prepare('SELECT COUNT(*) AS c FROM lexicon').get().c;
  if (lexCount === 0) {
    const insertLex = db.prepare(`
      INSERT OR IGNORE INTO lexicon
      (strongs_id, language, lemma, translit, pronunciation, pos, short_def, long_def, derivation)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const l of STARTER_LEXICON) insertLex.run(...l);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }

  const interCount = db.prepare('SELECT COUNT(*) AS c FROM interlinear_words').get().c;
  if (interCount === 0) {
    const insertInter = db.prepare(`
      INSERT INTO interlinear_words
      (book_number, chapter, verse, word_pos, surface, translit, lemma, strongs_id, morph, gloss)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const w of STARTER_INTERLINEAR) insertInter.run(...w);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }

  const xrefCount = db.prepare('SELECT COUNT(*) AS c FROM cross_references').get().c;
  if (xrefCount === 0) {
    const insertXref = db.prepare(`
      INSERT INTO cross_references
      (from_book, from_chapter, from_verse, to_book, to_chapter, to_verse_start, to_verse_end, votes, category)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const x of STARTER_XREFS) insertXref.run(...x);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }

  // Seed one sample study session and discourse units for Romans 8:1-17 so the user sees how OIA & Arcing work
  const studyCount = db.prepare('SELECT COUNT(*) AS c FROM study_sessions').get().c;
  if (studyCount === 0) {
    db.prepare(`
      INSERT INTO study_sessions (title, book_number, chapter, verse_start, verse_end, observation_md, interpretation_md, application_md)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Romans 8:1–11 — Life in the Spirit',
      45,
      8,
      1,
      11,
      '- **Connector**: "Therefore" (v. 1) links back to Romans 5–7 (justification and struggle under the law).\n- **Repeated contrasts**: "flesh" vs. "Spirit", "death" vs. "life and peace".\n- **Key term**: *katakrima* ("condemnation", v. 1) — forensic/legal verdict.',
      'Paul opens the climax of his letter by declaring total freedom from judicial condemnation for those united to Christ Jesus. Notice the Trinitarian flow in v. 3–4: God the Father sent the Son to condemn sin in the flesh so the Spirit fulfills the law’s righteous requirement in believers.',
      'When guilt or condemnation surfaces, anchor assurance not in flawless self-effort, but in union with Christ (v. 1) and active dependence on the indwelling Spirit (v. 9, 13).'
    );

    const discCount = db.prepare('SELECT COUNT(*) AS c FROM discourse_units').get().c;
    if (discCount === 0) {
      const insDisc = db.prepare(`
        INSERT INTO discourse_units (book_number, chapter, verse_start, verse_end, label, relation_type, indent_level, summary, color, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insDisc.run(45, 8, 1, 1, 'No Condemnation Verdict', 'Main Claim', 0, 'Summary thesis of chapters 5–8: zero condemnation in Christ Jesus.', 'amber', 1);
      insDisc.run(45, 8, 2, 2, 'Liberation by the Spirit', 'Ground', 1, 'Why no condemnation: the Spirit of life freed believers from sin/death.', 'emerald', 2);
      insDisc.run(45, 8, 3, 4, 'How God Accomplished It', 'Explanation', 2, 'What the law could not do, God did by sending His Son as a sin offering.', 'blue', 3);
      insDisc.run(45, 8, 5, 8, 'Contrast: Flesh vs. Spirit Mindsets', 'Contrast', 1, 'Two opposing orientations—hostility & death vs. life & peace.', 'rose', 4);
      insDisc.run(45, 8, 9, 11, 'Assurance of Indwelling Spirit', 'Inference', 0, 'Believers are in the Spirit and will be raised bodily.', 'purple', 5);
    }
  }
}

/**
 * Downloads full public-domain Bible datasets (KJV, WEB, ASV, BSB) + Strong's Lexicon
 * from open-source GitHub repositories (scrollmapper/bible_databases & openscriptures/strongs).
 */
export async function importFullDatasets(translationsToFetch = ['KJV', 'WEB', 'ASV', 'BSB']) {
  const results = { translations: {}, lexicon: 0, errors: [] };

  const SCROLLMAPPER_SOURCES = {
    KJV: {
      name: 'King James Version (1769)',
      url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/KJV.json',
      desc: 'Classic formal-equivalence public domain English translation',
    },
    WEB: {
      name: 'World English Bible',
      url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/WEB.json',
      desc: 'Updated public domain English translation based on ASV',
    },
    ASV: {
      name: 'American Standard Version (1901)',
      url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/ASV.json',
      desc: 'Highly literal classic English study translation',
    },
    BSB: {
      name: 'Berean Standard Bible',
      url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/BSB.json',
      desc: 'Modern literal-readable public domain English translation',
    },
  };

  const insertVerse = db.prepare(`
    INSERT OR REPLACE INTO verses (translation_code, book_number, book_name, chapter, verse, text)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const code of translationsToFetch) {
    if (code === 'WEB') {
      try {
        db.prepare(`
          INSERT OR REPLACE INTO translations (code, name, language, source_type, description)
          VALUES ('WEB', 'World English Bible', 'en', 'bundled', 'Updated public domain English translation based on ASV')
        `).run();

        let webCount = 0;
        for (const b of BIBLE_BOOKS) {
          const slug = b.name.toLowerCase().replace(/\s+/g, '');
          const url = `https://raw.githubusercontent.com/TehShrike/world-english-bible/master/json/${slug}.json`;
          const resp = await fetch(url);
          if (!resp.ok) throw new Error(`HTTP ${resp.status} for WEB/${slug}`);
          const items = await resp.json();

          // Group verse fragments by (chapterNumber, verseNumber)
          const verseMap = new Map();
          for (const item of items) {
            if (item.chapterNumber && item.verseNumber && item.value) {
              const key = `${item.chapterNumber}:${item.verseNumber}`;
              const prev = verseMap.get(key) || '';
              verseMap.set(key, prev ? `${prev} ${item.value.trim()}` : item.value.trim());
            }
          }

          db.exec('BEGIN');
          try {
            for (const [key, txt] of verseMap.entries()) {
              const [chStr, vStr] = key.split(':');
              const cleanTxt = txt.replace(/\s+/g, ' ').trim();
              if (!cleanTxt) continue;
              insertVerse.run('WEB', b.book_number, b.name, Number(chStr), Number(vStr), cleanTxt);
              webCount++;
            }
            db.exec('COMMIT');
          } catch (innerErr) {
            db.exec('ROLLBACK');
            throw innerErr;
          }
        }
        results.translations.WEB = webCount;
      } catch (err) {
        results.errors.push(`WEB: ${err.message}`);
      }
      continue;
    }

    const src = SCROLLMAPPER_SOURCES[code];
    if (!src) continue;
    try {
      const resp = await fetch(src.url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${code}`);
      const json = await resp.json();

      db.prepare(`
        INSERT OR REPLACE INTO translations (code, name, language, source_type, description)
        VALUES (?, ?, 'en', 'bundled', ?)
      `).run(code, src.name, src.desc);

      let count = 0;
      db.exec('BEGIN');
      try {
        // scrollmapper format: { translation: ..., books: [ { name, chapters: [ { chapter, verses: [ { verse, text } ] } ] } ] }
        const booksArr = Array.isArray(json) ? json : json.books || [];
        for (let bi = 0; bi < booksArr.length; bi++) {
          const bObj = booksArr[bi];
          const resolved = resolveBook(bObj.name || bi + 1);
          if (!resolved) continue;
          const chapters = bObj.chapters || [];
          for (const chObj of chapters) {
            const chNum = Number(chObj.chapter);
            const verses = chObj.verses || [];
            for (const vObj of verses) {
              const vNum = Number(vObj.verse);
              const vText = String(vObj.text || '').trim();
              if (!chNum || !vNum || !vText) continue;
              insertVerse.run(code, resolved.book_number, resolved.name, chNum, vNum, vText);
              count++;
            }
          }
        }
        db.exec('COMMIT');
        results.translations[code] = count;
      } catch (innerErr) {
        db.exec('ROLLBACK');
        throw innerErr;
      }
    } catch (err) {
      results.errors.push(`${code}: ${err.message}`);
    }
  }

  // Fetch Strong's Greek & Hebrew from openscriptures/strongs
  const STRONGS_URLS = [
    { lang: 'G', url: 'https://raw.githubusercontent.com/openscriptures/strongs/master/greek/strongs-greek-dictionary.js' },
    { lang: 'H', url: 'https://raw.githubusercontent.com/openscriptures/strongs/master/hebrew/strongs-hebrew-dictionary.js' },
  ];

  const insertLex = db.prepare(`
    INSERT OR REPLACE INTO lexicon
    (strongs_id, language, lemma, translit, pronunciation, pos, short_def, long_def, derivation)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of STRONGS_URLS) {
    try {
      const resp = await fetch(s.url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} for Strong's ${s.lang}`);
      const raw = await resp.text();
      // File starts with `var strongsGreekDictionary = { ... };` or `var strongsHebrewDictionary = { ... };`
      const startIdx = raw.indexOf('{');
      const endIdx = raw.lastIndexOf('}');
      if (startIdx === -1 || endIdx === -1) throw new Error('Unexpected JS dictionary format');
      const dict = JSON.parse(raw.slice(startIdx, endIdx + 1));

      db.exec('BEGIN');
      try {
        for (const [id, entry] of Object.entries(dict)) {
          insertLex.run(
            id,
            s.lang,
            entry.lemma || '',
            entry.xlit || entry.translit || '',
            entry.pron || '',
            '',
            entry.strongs_def || '',
            entry.kjv_def || entry.strongs_def || '',
            entry.derivation || ''
          );
          results.lexicon++;
        }
        db.exec('COMMIT');
      } catch (innerErr) {
        db.exec('ROLLBACK');
        throw innerErr;
      }
    } catch (err) {
      results.errors.push(`Strong's ${s.lang}: ${err.message}`);
    }
  }

  return results;
}

const USFM_TO_BOOK_NUM = {
  Gen: 1, Exo: 2, Lev: 3, Num: 4, Deu: 5, Jos: 6, Jdg: 7, Rut: 8, '1Sa': 9, '2Sa': 10,
  '1Ki': 11, '2Ki': 12, '1Ch': 13, '2Ch': 14, Ezr: 15, Neh: 16, Est: 17, Job: 18, Psa: 19, Pro: 20,
  Ecc: 21, Sng: 22, Isa: 23, Jer: 24, Lam: 25, Ezk: 26, Dan: 27, Hos: 28, Jol: 29, Amo: 30,
  Oba: 31, Jon: 32, Mic: 33, Nam: 34, Hab: 35, Zep: 36, Hag: 37, Zec: 38, Mal: 39,
  Mat: 40, Mrk: 41, Luk: 42, Jhn: 43, Act: 44, Rom: 45, '1Co': 46, '2Co': 47, Gal: 48, Eph: 49,
  Php: 50, Col: 51, '1Th': 52, '2Th': 53, '1Ti': 54, '2Ti': 55, Tit: 56, Phm: 57, Heb: 58, Jas: 59,
  '1Pe': 60, '2Pe': 61, '1Jn': 62, '2Jn': 63, '3Jn': 64, Jud: 65, Rev: 66,
};

function normalizeStrongsId(raw) {
  const m = /([GH])0*(\d+)/i.exec(String(raw || ''));
  if (!m) return '';
  const num = Number(m[2]);
  if (m[1].toUpperCase() === 'H' && num >= 9000) return ''; // STEPBible grammatical prefix codes
  return `${m[1].toUpperCase()}${num}`;
}

/**
 * Downloads STEPBible Translators Amalgamated Greek NT (TAGNT) & Hebrew OT (TAHOT)
 * to populate word-by-word interlinear + Strong's + morphology across all 66 books.
 */
export async function importFullInterlinear() {
  const FILES = [
    { type: 'TAGNT', url: 'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAGNT%20Mat-Jhn%20-%20Translators%20Amalgamated%20Greek%20NT%20-%20STEPBible.org%20CC-BY.txt' },
    { type: 'TAGNT', url: 'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAGNT%20Act-Rev%20-%20Translators%20Amalgamated%20Greek%20NT%20-%20STEPBible.org%20CC-BY.txt' },
    { type: 'TAHOT', url: 'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Gen-Deu%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt' },
    { type: 'TAHOT', url: 'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Jos-Est%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt' },
    { type: 'TAHOT', url: 'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Job-Sng%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt' },
    { type: 'TAHOT', url: 'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Isa-Mal%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt' },
  ];

  // Clear starter interlinear before full replacement
  db.exec('DELETE FROM interlinear_words;');

  const ins = db.prepare(`
    INSERT INTO interlinear_words
    (book_number, chapter, verse, word_pos, surface, translit, lemma, strongs_id, morph, gloss)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let totalWords = 0;
  const errors = [];

  for (const file of FILES) {
    try {
      const resp = await fetch(file.url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${file.type}`);
      const text = await resp.text();
      const lines = text.split('\n');

      db.exec('BEGIN');
      try {
        for (const line of lines) {
          const refMatch = /^([1-3A-Za-z]{3})\.(\d+)\.(\d+)#(\d+)=/.exec(line);
          if (!refMatch) continue;
          const bookNum = USFM_TO_BOOK_NUM[refMatch[1]];
          if (!bookNum) continue;
          const chapter = Number(refMatch[2]);
          const verse = Number(refMatch[3]);
          const wordPos = Number(refMatch[4]);
          const cols = line.split('\t');

          if (file.type === 'TAGNT') {
            // col[1]: "Βίβλος (Biblos)", col[2]: "[The] book", col[3]: "G0976=N-NSF", col[4]: "βίβλος=book"
            const rawSurface = (cols[1] || '').trim();
            const parenMatch = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(rawSurface);
            const surface = parenMatch ? parenMatch[1].trim() : rawSurface;
            const translit = parenMatch ? parenMatch[2].trim() : '';
            const gloss = (cols[2] || '').trim();
            const [rawStrongs = '', morph = ''] = (cols[3] || '').split('=');
            const strongsId = normalizeStrongsId(rawStrongs);
            const lemma = ((cols[4] || '').split('=')[0] || '').trim();

            if (!surface) continue;
            ins.run(bookNum, chapter, verse, wordPos, surface, translit, lemma, strongsId, morph.trim(), gloss);
            totalWords++;
          } else {
            // TAHOT: col[1]: hebrew, col[2]: translit, col[3]: gloss, col[4]: dStrongs, col[5]: morph, col[11]: expanded
            const surface = (cols[1] || '').replace(/\\.*$/, '').replace(/\//g, '').trim();
            const translit = (cols[2] || '').replace(/\//g, '').trim();
            const gloss = (cols[3] || '').replace(/\//g, ' ').replace(/\s+/g, ' ').trim();
            const dStrongs = cols[4] || '';
            const rootMatch = /\{([^}]+)\}/.exec(dStrongs);
            const strongsId = normalizeStrongsId(rootMatch ? rootMatch[1] : dStrongs);
            const morph = (cols[5] || '').trim();
            const expMatch = /\{[^=]+=([^=]+)=/.exec(cols[11] || '');
            const lemma = expMatch ? expMatch[1].trim() : '';

            if (!surface) continue;
            ins.run(bookNum, chapter, verse, wordPos, surface, translit, lemma, strongsId, morph, gloss);
            totalWords++;
          }
        }
        db.exec('COMMIT');
      } catch (innerErr) {
        db.exec('ROLLBACK');
        throw innerErr;
      }
    } catch (err) {
      errors.push(`${file.type}: ${err.message}`);
    }
  }

  return { totalWords, errors };
}
