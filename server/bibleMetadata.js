export const GENRE_GUIDES = {
  Law: {
    summary: 'Covenantal instruction (Torah) combining narrative with apodictic ("You shall...") and casuistic ("If...") legal stipulations.',
    principles: [
      'Read laws within their Ancient Near Eastern (ANE) covenant context, not as an isolated modern legal code.',
      'Distinguish moral principles reflecting God’s character from civil/ceremonial stipulations tied to Israel’s theocracy.',
      'Trace how New Testament fulfillment (Matt 5:17; Gal 3; Heb 8–10) reshapes application for the church.',
    ],
  },
  Narrative: {
    summary: 'Theological history that teaches through plot, character contrast, repetition, and dialogue rather than direct commands.',
    principles: [
      'Distinguish descriptive events (what happened) from prescriptive norms (what God commands for all believers).',
      'Watch for narrator commentary, speech pairs, inclusios, and recurring motifs.',
      'Locate each story within the overarching redemptive arc (Creation–Fall–Redemption–Consummation).',
    ],
  },
  Poetry: {
    summary: 'Hebrew poetry built on parallelism (synonymous, antithetic, synthetic), vivid imagery, and emotional candor.',
    principles: [
      'Identify the parallel lines—the second line often sharpens, intensifies, or contrasts the first.',
      'Interpret metaphors and hyperbole poetically rather than woodenly literally.',
      'Note the psalm type (lament, praise, thanksgiving, royal, wisdom) and superscription.',
    ],
  },
  Wisdom: {
    summary: 'General observations about God’s moral order (Proverbs), existential tensions (Job, Ecclesiastes), and covenant love.',
    principles: [
      'Proverbs are general principles of wisdom, not unconditional ironclad guarantees.',
      'In Job and Ecclesiastes, identify who is speaking—not every speaker’s claim represents final orthodoxy.',
      'Interpret individual sayings alongside the book’s framing conclusion (e.g., Prov 1:7; Eccl 12:13).',
    ],
  },
  Prophecy: {
    summary: 'Covenant lawsuits and oracle collections calling Israel/Judah to faithfulness while announcing judgment and future hope.',
    principles: [
      'Anchor each oracle in its historical crisis (Assyrian, Babylonian, or Persian period).',
      'Recognize prophetic telescoping—near-term historical fulfillment often foreshadows ultimate messianic fulfillment.',
      'Account for poetic parallelism, symbolic actions, and covenant blessings/curses (Deut 28).',
    ],
  },
  Gospel: {
    summary: 'Theological biographies proclaiming the person, kingdom, death, and resurrection of Jesus the Messiah.',
    principles: [
      'Compare parallel accounts (Synoptics) to observe each Evangelist’s distinct theological emphasis.',
      'Understand Jesus’ parables around their main point and shocking reversal rather than allegorizing every detail.',
      'Pay attention to Old Testament echoes and audience reactions (crowds, disciples, religious leaders).',
    ],
  },
  Epistle: {
    summary: 'Occasional pastoral letters addressing concrete situations, doctrines, and ethics in early churches.',
    principles: [
      'Reconstruct the historical occasion—what problem, question, or false teaching prompted the letter?',
      'Trace logical connectors ("therefore", "for", "because", "so that") across paragraphs before isolating a single verse.',
      'Separate timeless theological truth from culturally specific expressions.',
    ],
  },
  Apocalyptic: {
    summary: 'Highly symbolic visionary literature unveiling heavenly realities to comfort and exhort a persecuted church.',
    principles: [
      'Treat numbers, beasts, and cosmic imagery as symbolic signs rooted in Old Testament prophecy (Daniel, Ezekiel, Zechariah).',
      'Focus on the central theological message (God’s sovereignty and the Lamb’s victory) rather than speculative timelines.',
      'Read within its first-century context (e.g., the seven churches of Asia Minor under Roman pressure).',
    ],
  },
};

export const BIBLE_BOOKS = [
  {
    book_number: 1, name: 'Genesis', abbr: 'Gen', testament: 'OT', chapters: 50,
    genre: 'Narrative', author: 'Traditionally Moses', date_written: 'c. 1440–1400 BC',
    audience: 'Israel entering the Promised Land',
    setting: 'Ancient Near East from Creation to Israel’s descent into Egypt',
    theme: 'Creation, Fall, and God’s covenant promise to bless all nations through Abraham’s seed',
    outline: ['1–11: Primeval History (Creation, Fall, Flood, Babel)', '12–25: Abraham & the Covenant Promise', '26–36: Isaac & Jacob', '37–50: Joseph & Preservation in Egypt'],
    hermeneutic_tips: 'Follow the "toledot" ("These are the generations of...") structure; note how chapters 1–11 set the global problem that chapters 12–50 begin to answer.'
  },
  {
    book_number: 2, name: 'Exodus', abbr: 'Exod', testament: 'OT', chapters: 40,
    genre: 'Law', author: 'Traditionally Moses', date_written: 'c. 1440–1400 BC',
    audience: 'Redeemed Israel at Sinai and wilderness generation',
    setting: 'Egypt, Red Sea, and Mount Sinai',
    theme: 'Redemption from bondage, covenant at Sinai, and God dwelling among His people',
    outline: ['1–15: Deliverance from Egypt & Passover', '16–18: Wilderness Provision', '19–24: Sinai Covenant & Ten Commandments', '25–40: Tabernacle Instructions & Glory Filling the Tent'],
    hermeneutic_tips: 'Notice the order: grace/redemption (ch. 1–15) precedes law/obedience (ch. 19–24). The Tabernacle echoes Eden.'
  },
  {
    book_number: 3, name: 'Leviticus', abbr: 'Lev', testament: 'OT', chapters: 27,
    genre: 'Law', author: 'Traditionally Moses', date_written: 'c. 1440–1400 BC',
    audience: 'Israelite priests and congregation',
    setting: 'Encampment at Mount Sinai',
    theme: 'Holiness: how a sinful people can dwell near a holy God through atonement',
    outline: ['1–7: Sacrificial System', '8–10: Priesthood Ordained', '11–16: Clean/Unclean & Day of Atonement', '17–27: Holiness Code'],
    hermeneutic_tips: 'Read alongside Hebrews 7–10. Distinguish Israel’s ritual purity boundaries from enduring moral holiness.'
  },
  {
    book_number: 4, name: 'Numbers', abbr: 'Num', testament: 'OT', chapters: 36,
    genre: 'Narrative', author: 'Traditionally Moses', date_written: 'c. 1400 BC',
    audience: 'Second generation of Israel preparing to enter Canaan',
    setting: 'Sinai to the plains of Moab over 38+ years',
    theme: 'God’s faithfulness despite Israel’s unbelief and grumbling in the wilderness',
    outline: ['1–10: Preparation at Sinai', '11–25: Rebellion & 40 Years Wandering', '26–36: New Generation on Moab’s Plains'],
    hermeneutic_tips: 'Notice the contrast between the first census generation (rebellion) and the second generation (renewal); compare 1 Cor 10:1–13.'
  },
  {
    book_number: 5, name: 'Deuteronomy', abbr: 'Deut', testament: 'OT', chapters: 34,
    genre: 'Law', author: 'Traditionally Moses', date_written: 'c. 1400 BC',
    audience: 'New generation of Israel on the border of Canaan',
    setting: 'Plains of Moab before crossing the Jordan',
    theme: 'Covenant renewal: loving Yahweh wholeheartedly in the land',
    outline: ['1–4: Historical Prologue', '5–11: Core Covenant Stipulations (Shema)', '12–26: Detailed Statutes', '27–34: Blessings, Curses & Moses’ Farewell'],
    hermeneutic_tips: 'Structured like a Hittite suzerain-vassal treaty (preamble, prologue, stipulations, witnesses, blessings/curses).'
  },
  {
    book_number: 6, name: 'Joshua', abbr: 'Josh', testament: 'OT', chapters: 24,
    genre: 'Narrative', author: 'Anonymous (traditionally Joshua/scribes)', date_written: 'c. 1400–1350 BC / compiled later',
    audience: 'Israel settled in the land',
    setting: 'Canaan conquest and tribal allotment',
    theme: 'God keeps every promise to give Israel rest in the land',
    outline: ['1–5: Crossing & Consecration', '6–12: Conquest Campaigns', '13–21: Land Allotment', '22–24: Covenant Renewal at Shechem'],
    hermeneutic_tips: 'Read the conquest within the long-delayed judgment of Canaanite iniquity (Gen 15:16; Deut 9:4–5) and holy-war typology.'
  },
  {
    book_number: 7, name: 'Judges', abbr: 'Judg', testament: 'OT', chapters: 21,
    genre: 'Narrative', author: 'Anonymous (possibly Samuel)', date_written: 'c. 1050–1000 BC',
    audience: 'Israel under early monarchy',
    setting: 'Tribal period between Joshua and Saul',
    theme: 'Downward spiral of apostasy when "everyone did what was right in his own eyes"',
    outline: ['1–2: Incomplete Conquest & Cycle Pattern', '3–16: Twelve Judges (Downward Spiral)', '17–21: Moral & Social Chaos'],
    hermeneutic_tips: 'The judges are flawed deliverers, not moral ideals. Watch the repeated 4-part cycle: sin, servitude, supplication, salvation.'
  },
  {
    book_number: 8, name: 'Ruth', abbr: 'Ruth', testament: 'OT', chapters: 4,
    genre: 'Narrative', author: 'Anonymous', date_written: 'c. 1000–950 BC',
    audience: 'Israel',
    setting: 'Bethlehem during the period of the Judges',
    theme: 'Covenant kindness (hesed) and kinsman-redemption leading to King David’s line',
    outline: ['1: Emptiness in Moab', '2: Ruth Gleans in Boaz’s Field', '3: Threshing Floor Appeal', '4: Redemption & Davidic Genealogy'],
    hermeneutic_tips: 'Pay close attention to the Hebrew concept of "hesed" (loyal love) and "goel" (kinsman-redeemer).'
  },
  {
    book_number: 9, name: '1 Samuel', abbr: '1Sam', testament: 'OT', chapters: 31,
    genre: 'Narrative', author: 'Anonymous (compiled from prophetic records)', date_written: 'c. 930–722 BC',
    audience: 'Israelite kingdom',
    setting: 'Transition from Judges to United Monarchy',
    theme: 'God humbles the proud and exalts His anointed king according to His own heart',
    outline: ['1–7: Samuel the Prophet-Judge', '8–15: Rise & Rejection of Saul', '16–31: Anointing & Preservation of David'],
    hermeneutic_tips: 'Hannah’s song (ch. 2) serves as the theological lens for both Samuel books: God reverses human pride and establishes His Messiah.'
  },
  {
    book_number: 10, name: '2 Samuel', abbr: '2Sam', testament: 'OT', chapters: 24,
    genre: 'Narrative', author: 'Anonymous', date_written: 'c. 930–722 BC',
    audience: 'Israelite kingdom',
    setting: 'David’s reign from Hebron and Jerusalem',
    theme: 'The Davidic covenant (ch. 7) juxtaposed with the devastating consequences of royal sin',
    outline: ['1–10: David’s Triumphs & Covenant (ch. 7)', '11–12: Sin with Bathsheba & Nathan’s Rebuke', '13–20: Family & Kingdom Turmoil', '21–24: Final Reflections'],
    hermeneutic_tips: 'Chapter 7 is a cornerstone of biblical theology—trace how 2 Sam 7 feeds Ps 89, Isa 9/11, and Luke 1:32–33.'
  },
  {
    book_number: 11, name: '1 Kings', abbr: '1Kgs', testament: 'OT', chapters: 22,
    genre: 'Narrative', author: 'Anonymous (Deuteronomistic historian)', date_written: 'c. 560–540 BC',
    audience: 'Exilic Judah',
    setting: 'Solomon’s glory to the divided kingdoms of Israel and Judah',
    theme: 'Covenant faithfulness determines the rise and fall of kings and temple',
    outline: ['1–11: Solomon’s Wisdom, Temple & Compromise', '12–16: Kingdom Divided', '17–22: Elijah vs. Ahab & Baalism'],
    hermeneutic_tips: 'Evaluate kings by the book’s own standard: loyalty to Yahweh and exclusive worship in Jerusalem (Deut 12).'
  },
  {
    book_number: 12, name: '2 Kings', abbr: '2Kgs', testament: 'OT', chapters: 25,
    genre: 'Narrative', author: 'Anonymous', date_written: 'c. 560–540 BC',
    audience: 'Judah in Babylonian exile',
    setting: 'Divided monarchy down to the fall of Samaria (722 BC) and Jerusalem (586 BC)',
    theme: 'Persistent covenant rebellion leads to exile, yet God preserves David’s lamp',
    outline: ['1–8: Elisha’s Ministry', '9–17: Jehu to Fall of Northern Israel', '18–25: Hezekiah, Josiah & Fall of Jerusalem'],
    hermeneutic_tips: 'Read 2 Kings alongside the writing prophets (Amos, Hosea, Isaiah, Jeremiah) who preached during these exact reigns.'
  },
  {
    book_number: 13, name: '1 Chronicles', abbr: '1Chr', testament: 'OT', chapters: 29,
    genre: 'Narrative', author: 'Traditionally Ezra', date_written: 'c. 450–400 BC',
    audience: 'Post-exilic community back in Judah',
    setting: 'Genealogical roots and David’s preparations for temple worship',
    theme: 'Continuity of God’s people around Davidic kingship and true temple worship',
    outline: ['1–9: Genealogies from Adam to Post-Exile', '10–21: David’s Kingdom & Covenant', '22–29: Temple Preparations'],
    hermeneutic_tips: 'Compare what Chronicles emphasizes vs. Samuel-Kings (e.g., worship, Levites, repentance) to see its post-exilic encouragement.'
  },
  {
    book_number: 14, name: '2 Chronicles', abbr: '2Chr', testament: 'OT', chapters: 36,
    genre: 'Narrative', author: 'Traditionally Ezra', date_written: 'c. 450–400 BC',
    audience: 'Post-exilic community',
    setting: 'Solomon’s Temple to Cyrus’s decree to rebuild',
    theme: 'Seeking Yahweh brings renewal; forsaking Him brings judgment, yet restoration awaits',
    outline: ['1–9: Solomon & Temple Dedication', '10–36: Kings of Judah & Temple Reforms', '36:22–23: Cyrus’s Decree'],
    hermeneutic_tips: 'Notice the recurring theme of "seeking the LORD" (e.g., 2 Chr 7:14; 15:2) addressed to a returned remnant needing hope.'
  },
  {
    book_number: 15, name: 'Ezra', abbr: 'Ezra', testament: 'OT', chapters: 10,
    genre: 'Narrative', author: 'Traditionally Ezra', date_written: 'c. 450–400 BC',
    audience: 'Post-exilic Jews in Jerusalem',
    setting: 'Persian Empire (538–457 BC)',
    theme: 'Rebuilding the temple and restoring covenant identity around God’s Word',
    outline: ['1–6: First Return & Rebuilding the Temple', '7–10: Ezra’s Return & Community Reformation'],
    hermeneutic_tips: 'Observe the bilingual shift (Hebrew + Aramaic in 4:8–6:18; 7:12–26) for official Persian correspondence.'
  },
  {
    book_number: 16, name: 'Nehemiah', abbr: 'Neh', testament: 'OT', chapters: 13,
    genre: 'Narrative', author: 'Nehemiah & chronicler', date_written: 'c. 430–400 BC',
    audience: 'Post-exilic community',
    setting: 'Jerusalem under Persian rule (445–430 BC)',
    theme: 'Rebuilding Jerusalem’s walls and renewing covenant faithfulness',
    outline: ['1–7: Wall Rebuilt Despite Opposition', '8–10: Reading the Law & Covenant Renewal', '11–13: Resettlement & Reforms'],
    hermeneutic_tips: 'Chapter 8 shows a model of hermeneutics in action: reading clearly and explaining the sense so people understand.'
  },
  {
    book_number: 17, name: 'Esther', abbr: 'Esth', testament: 'OT', chapters: 10,
    genre: 'Narrative', author: 'Anonymous', date_written: 'c. 460–350 BC',
    audience: 'Diaspora Jews',
    setting: 'Susa, capital of the Persian Empire',
    theme: 'God’s unseen providence protecting His covenant people',
    outline: ['1–2: Vashti Replaced, Esther Crowned', '3–5: Haman’s Plot & Esther’s Risk', '6–10: Great Reversal & Feast of Purim'],
    hermeneutic_tips: 'Even though God’s name isn’t explicitly stated, ironic reversals and fasting point unmistakably to divine providence.'
  },
  {
    book_number: 18, name: 'Job', abbr: 'Job', testament: 'OT', chapters: 42,
    genre: 'Wisdom', author: 'Anonymous', date_written: 'Uncertain (patriarchal setting)',
    audience: 'God’s people wrestling with suffering',
    setting: 'Land of Uz',
    theme: 'Trusting God’s wisdom and sovereignty amid unexplained righteous suffering',
    outline: ['1–2: Heavenly Scene & Testing', '3–31: Job & Three Friends Debate', '32–37: Elihu’s Speeches', '38–42: Yahweh’s Whirlwind Answer & Restoration'],
    hermeneutic_tips: 'CRITICAL: Do not quote Job’s friends (Eliphaz, Bildad, Zophar) as universal truth—God explicitly rebukes them in 42:7!'
  },
  {
    book_number: 19, name: 'Psalms', abbr: 'Ps', testament: 'OT', chapters: 150,
    genre: 'Poetry', author: 'David, Asaph, Sons of Korah, Moses, Solomon, et al.', date_written: 'c. 1400–400 BC',
    audience: 'Israel’s worshiping community',
    setting: 'Five-book compilation spanning Israel’s history',
    theme: 'Honest prayer, lament, praise, and messianic hope under Yahweh’s reign',
    outline: ['Book I (1–41)', 'Book II (42–72)', 'Book III (73–89)', 'Book IV (90–106)', 'Book V (107–150)'],
    hermeneutic_tips: 'Identify the psalm genre (lament, hymn, royal, wisdom, imprecatory) and analyze Hebrew parallelism line by line.'
  },
  {
    book_number: 20, name: 'Proverbs', abbr: 'Prov', testament: 'OT', chapters: 31,
    genre: 'Wisdom', author: 'Solomon, Agur, Lemuel, wise men', date_written: 'c. 950–700 BC',
    audience: 'Young people and all seekers of wisdom',
    setting: 'Royal court and Israelite family instruction',
    theme: 'The fear of the LORD is the beginning of wisdom in everyday life',
    outline: ['1–9: Lectures on Wisdom vs. Folly', '10–22:16: Solomon’s Proverbs', '22:17–24: Sayings of the Wise', '25–29: Hezekiah’s Collection', '30–31: Agur & Noble Wife'],
    hermeneutic_tips: 'Proverbs express probabilities ("generally speaking"), not unconditional promises (e.g., Prov 22:6).'
  },
  {
    book_number: 21, name: 'Ecclesiastes', abbr: 'Eccl', testament: 'OT', chapters: 12,
    genre: 'Wisdom', author: 'Qoheleth ("The Preacher", traditionally Solomon)', date_written: 'c. 935 BC or post-exilic',
    audience: 'Thinkers confronting life’s brevity',
    setting: 'Reflections on life "under the sun"',
    theme: 'Life "under the sun" is vapor (hebel) apart from fearing God and enjoying His gifts',
    outline: ['1–2: Futility of Pleasure, Wisdom, Work', '3–6: Time, Injustice & Wealth', '7–11: Living Wisely in an Uncertain World', '12: Remember Creator & Final Conclusion'],
    hermeneutic_tips: 'Read everything through the frame of "hebel" (vapor/enigma) and the narrator’s verdict in 12:13–14.'
  },
  {
    book_number: 22, name: 'Song of Solomon', abbr: 'Song', testament: 'OT', chapters: 8,
    genre: 'Poetry', author: 'Solomon', date_written: 'c. 950 BC',
    audience: 'Israel',
    setting: 'Pastoral gardens and royal court',
    theme: 'Celebration of faithful, passionate marital love as God’s good gift',
    outline: ['1–3:5: Courtship & Longing', '3:6–5:1: Wedding & Union', '5:2–8:4: Separation & Reunion', '8:5–14: Strength of Love'],
    hermeneutic_tips: 'Read first as wisdom poetry celebrating human marriage, before seeing any analogical resonance with Christ and the church.'
  },
  {
    book_number: 23, name: 'Isaiah', abbr: 'Isa', testament: 'OT', chapters: 66,
    genre: 'Prophecy', author: 'Isaiah son of Amoz', date_written: 'c. 740–680 BC',
    audience: 'Judah facing Assyria and future Babylonian exile',
    setting: 'Jerusalem during Uzziah, Jotham, Ahaz, Hezekiah',
    theme: 'The Holy One of Israel judges pride and brings global salvation through the Servant-King',
    outline: ['1–39: Judgment & Trust Amid Assyria', '40–55: Comfort, Return & Suffering Servant', '56–66: New Heavens & New Earth'],
    hermeneutic_tips: 'Track the "Servant" songs (42, 49, 50, 52–53) and the tension between present Zion and eschatological Zion.'
  },
  {
    book_number: 24, name: 'Jeremiah', abbr: 'Jer', testament: 'OT', chapters: 52,
    genre: 'Prophecy', author: 'Jeremiah (with Baruch)', date_written: 'c. 627–580 BC',
    audience: 'Judah before and after Jerusalem’s fall',
    setting: 'Last decades of Judah before Babylonian exile',
    theme: 'Certain judgment on unrepentant Judah, yet hope in a New Covenant written on the heart',
    outline: ['1–25: Oracles Against Judah', '26–29: Conflict with False Prophets', '30–33: Book of Consolation (New Covenant)', '34–45: Fall of Jerusalem', '46–52: Nations & Epilogue'],
    hermeneutic_tips: 'Note that Jeremiah is arranged thematically rather than strictly chronologically—check king names in chapter headings!'
  },
  {
    book_number: 25, name: 'Lamentations', abbr: 'Lam', testament: 'OT', chapters: 5,
    genre: 'Poetry', author: 'Anonymous (traditionally Jeremiah)', date_written: 'c. 586–570 BC',
    audience: 'Survivors of Jerusalem’s destruction',
    setting: 'Ruins of Jerusalem',
    theme: 'Grief over judgment balanced by stubborn hope in God’s steadfast mercies (3:22–23)',
    outline: ['1: Widow Jerusalem', '2: Day of the LORD’s Anger', '3: Central Hope Amid Affliction', '4: Horror of the Siege', '5: Prayer for Restoration'],
    hermeneutic_tips: 'Chapters 1–4 are Hebrew alphabetic acrostics—form mirrors structured grief.'
  },
  {
    book_number: 26, name: 'Ezekiel', abbr: 'Ezek', testament: 'OT', chapters: 48,
    genre: 'Prophecy', author: 'Ezekiel (priest-prophet)', date_written: 'c. 593–571 BC',
    audience: 'Jewish exiles in Babylon',
    setting: 'By the Chebar Canal in Babylonia',
    theme: 'God’s glory departs from a corrupt temple but returns to dwell with a renewed, Spirit-filled people',
    outline: ['1–24: Judgment on Jerusalem', '25–32: Oracles Against Nations', '33–39: Restoration & Dry Bones (ch. 37)', '40–48: New Temple Vision'],
    hermeneutic_tips: 'Notice the repeated refrain: "Then they will know that I am the LORD." Interpret chapters 40–48 symbolically/apocalyptically.'
  },
  {
    book_number: 27, name: 'Daniel', abbr: 'Dan', testament: 'OT', chapters: 12,
    genre: 'Apocalyptic', author: 'Daniel', date_written: '6th century BC (setting)',
    audience: 'Exiles and oppressed saints',
    setting: 'Babylonian and Medo-Persian courts',
    theme: 'The Most High rules over human kingdoms and gives an everlasting dominion to the Son of Man',
    outline: ['1–6: Court Tales of Faithfulness', '7–12: Four Visions of Kingdoms & Vindication'],
    hermeneutic_tips: 'Chapters 2:4b–7:28 are in Aramaic (lingua franca of empires). Chapter 7 mirrors chapter 2 from heaven’s perspective.'
  },
  {
    book_number: 28, name: 'Hosea', abbr: 'Hos', testament: 'OT', chapters: 14,
    genre: 'Prophecy', author: 'Hosea', date_written: 'c. 755–715 BC',
    audience: 'Northern Kingdom (Israel/Ephraim)',
    setting: 'Prosperity before Assyrian collapse',
    theme: 'Israel’s spiritual adultery contrasted with God’s unbreakable covenant love',
    outline: ['1–3: Hosea’s Marriage as Sign-Act', '4–13: Covenant Lawsuit', '14: Call to Repentance & Healing'],
    hermeneutic_tips: 'Look for agricultural and marital metaphors; compare Hos 11:1 with Matt 2:15 for typological fulfillment.'
  },
  {
    book_number: 29, name: 'Joel', abbr: 'Joel', testament: 'OT', chapters: 3,
    genre: 'Prophecy', author: 'Joel', date_written: 'Uncertain (pre- or post-exilic)',
    audience: 'Judah & Jerusalem',
    setting: 'Devastating locust plague',
    theme: 'The Day of the LORD demands heart-rending repentance and promises the outpouring of the Spirit',
    outline: ['1:1–2:17: Locust Plague & Call to Fast', '2:18–32: Restoration & Spirit Outpouring', '3: Judgment of Nations'],
    hermeneutic_tips: 'Compare Joel 2:28–32 with Peter’s Pentecost sermon in Acts 2:16–21.'
  },
  {
    book_number: 30, name: 'Amos', abbr: 'Amos', testament: 'OT', chapters: 9,
    genre: 'Prophecy', author: 'Amos (shepherd from Tekoa)', date_written: 'c. 760–750 BC',
    audience: 'Northern Kingdom (Israel)',
    setting: 'Prosperity under Jeroboam II',
    theme: 'Religious ritual without social justice and righteousness invites judgment',
    outline: ['1–2: Oracles Against Nations & Israel', '3–6: Sermons Against Injustice', '7–9: Five Visions & Davidic Restoration'],
    hermeneutic_tips: 'Watch the "For three transgressions... and for four" rhetorical pattern in chapters 1–2.'
  },
  {
    book_number: 31, name: 'Obadiah', abbr: 'Obad', testament: 'OT', chapters: 1,
    genre: 'Prophecy', author: 'Obadiah', date_written: 'c. 586 BC (after Edom aided Babylon)',
    audience: 'Judah & Edom',
    setting: 'After Jerusalem’s fall',
    theme: 'Pride leads to Edom’s fall; the kingdom shall be the LORD’s',
    outline: ['1–9: Edom’s Humbling', '10–14: Edom’s Treachery', '15–21: Day of the LORD & Zion’s Deliverance'],
    hermeneutic_tips: 'Trace the ancient sibling rivalry (Jacob and Esau) from Gen 25–27 through Obadiah.'
  },
  {
    book_number: 32, name: 'Jonah', abbr: 'Jonah', testament: 'OT', chapters: 4,
    genre: 'Narrative', author: 'Anonymous', date_written: 'c. 760 BC (setting)',
    audience: 'Israel',
    setting: 'Joppa, sea, and Nineveh (Assyria)',
    theme: 'God’s compassion extends even to Israel’s enemies, exposing the prophet’s narrow heart',
    outline: ['1: Fleeing the Call', '2: Prayer in the Fish', '3: Nineveh Repents', '4: God Rebukes Jonah’s Anger'],
    hermeneutic_tips: 'Note the book ends on an unanswered question (4:11), inviting the reader to examine their own heart.'
  },
  {
    book_number: 33, name: 'Micah', abbr: 'Mic', testament: 'OT', chapters: 7,
    genre: 'Prophecy', author: 'Micah of Moresheth', date_written: 'c. 735–700 BC',
    audience: 'Samaria and Jerusalem',
    setting: 'Rural prophet confronting urban corruption',
    theme: 'Do justice, love kindness, walk humbly—and hope in the Bethlehem ruler',
    outline: ['1–2: Judgment on Samaria & Judah', '3–5: Corrupt Leaders vs. Bethlehem Ruler', '6–7: Courtroom Trial & Pardon'],
    hermeneutic_tips: 'Alternates strictly between judgment oracles and salvation promises across three cycles (1–2, 3–5, 6–7).'
  },
  {
    book_number: 34, name: 'Nahum', abbr: 'Nah', testament: 'OT', chapters: 3,
    genre: 'Prophecy', author: 'Nahum', date_written: 'c. 663–612 BC',
    audience: 'Judah under Assyrian oppression',
    setting: 'Before Nineveh’s fall in 612 BC',
    theme: 'The LORD is slow to anger yet will certainly judge cruel Nineveh and comfort Judah',
    outline: ['1: Hymn of God’s Majesty', '2: Siege & Fall of Nineveh', '3: Woe to the Bloody City'],
    hermeneutic_tips: 'Read as a sequel to Jonah—a century later Nineveh returned to brutality.'
  },
  {
    book_number: 35, name: 'Habakkuk', abbr: 'Hab', testament: 'OT', chapters: 3,
    genre: 'Prophecy', author: 'Habakkuk', date_written: 'c. 612–605 BC',
    audience: 'Judah',
    setting: 'Rise of Babylon',
    theme: 'Wrestling with God’s justice until faith learns: "the righteous shall live by faith"',
    outline: ['1–2: Dialogue of Complaints & Five Woes', '3: Prayer of Trust & Joy'],
    hermeneutic_tips: 'Unique structure: prophet questions God rather than preaching to people. Hab 2:4 is pivotal in Rom 1:17, Gal 3:11, Heb 10:38.'
  },
  {
    book_number: 36, name: 'Zephaniah', abbr: 'Zeph', testament: 'OT', chapters: 3,
    genre: 'Prophecy', author: 'Zephaniah', date_written: 'c. 640–625 BC',
    audience: 'Judah before Josiah’s reforms',
    setting: 'Pre-reform Jerusalem',
    theme: 'The sweeping Day of the LORD purifies a humble remnant over whom God rejoices',
    outline: ['1:1–2:3: Cosmic Judgment & Call to Seek Humility', '2:4–3:8: Nations & Jerusalem', '3:9–20: Purified Remnant'],
    hermeneutic_tips: 'Contrast the terror of chapter 1 with the tender singing of God over His redeemed in 3:17.'
  },
  {
    book_number: 37, name: 'Haggai', abbr: 'Hag', testament: 'OT', chapters: 2,
    genre: 'Prophecy', author: 'Haggai', date_written: '520 BC',
    audience: 'Returned exiles in Jerusalem',
    setting: '16 years of stalled temple reconstruction',
    theme: 'Put God’s house first; His Spirit remains with you',
    outline: ['1: Call to Rebuild', '2:1–9: Future Glory Greater', '2:10–23: Purity & Zerubbabel Signet'],
    hermeneutic_tips: 'Dated precisely to specific days in 520 BC under Darius I—check Ezra 5–6 for historical context.'
  },
  {
    book_number: 38, name: 'Zechariah', abbr: 'Zech', testament: 'OT', chapters: 14,
    genre: 'Prophecy', author: 'Zechariah', date_written: '520–480 BC',
    audience: 'Post-exilic Judah',
    setting: 'Temple rebuilding and later messianic hope',
    theme: 'Return to Me and behold your humble, pierced, conquering King',
    outline: ['1–6: Eight Night Visions', '7–8: True Fasting & Joy', '9–14: Two Burdens of the Messiah & Kingdom'],
    hermeneutic_tips: 'Most quoted OT Minor Prophet in the Passion narratives and Revelation—compare Zech 9:9, 11:12–13, 12:10, 13:7.'
  },
  {
    book_number: 39, name: 'Malachi', abbr: 'Mal', testament: 'OT', chapters: 4,
    genre: 'Prophecy', author: 'Malachi', date_written: 'c. 450–420 BC',
    audience: 'Disillusioned post-exilic community',
    setting: 'After temple completion, widespread cynicism',
    theme: 'Six disputations confronting apathy and announcing the coming Messenger',
    outline: ['1:1–5: Love Questioned', '1:6–2:9: Corrupt Priests', '2:10–16: Unfaithful Marriages', '2:17–3:5: Refining Messenger', '3:6–4:6: Tithing, Fearers & Elijah'],
    hermeneutic_tips: 'Watch the disputation pattern: (1) God’s claim, (2) People’s skeptical question ("How have we...?"), (3) God’s evidence.'
  },
  {
    book_number: 40, name: 'Matthew', abbr: 'Matt', testament: 'NT', chapters: 28,
    genre: 'Gospel', author: 'Matthew (Levi)', date_written: 'c. AD 55–70',
    audience: 'Primarily Jewish-Christian churches',
    setting: 'First-century Judea/Galilee & Syrian Antioch',
    theme: 'Jesus is the promised Son of David and Son of Abraham who fulfills Scripture and commissions the nations',
    outline: ['1–4: Birth & Preparation', '5–7: Sermon on the Mount', '8–10: Miracles & Mission', '11–13: Opposition & Parables', '14–20: Kingdom Community', '21–28: Passion, Resurrection & Great Commission'],
    hermeneutic_tips: 'Organized around five major teaching discourses ending with "When Jesus had finished these sayings..." (mirroring the 5 books of Moses).'
  },
  {
    book_number: 41, name: 'Mark', abbr: 'Mark', testament: 'NT', chapters: 16,
    genre: 'Gospel', author: 'John Mark (with Peter’s testimony)', date_written: 'c. AD 55–68',
    audience: 'Roman believers facing suffering',
    setting: 'Fast-paced Galilean ministry toward Jerusalem',
    theme: 'Jesus is the mighty Son of God who came not to be served, but to serve and give His life as a ransom',
    outline: ['1:1–8:26: Who Is Jesus? (Power in Galilee)', '8:27–10:52: Way of the Cross', '11–16: Jerusalem, Cross & Empty Tomb'],
    hermeneutic_tips: 'Watch Markan "sandwiches" (intercalations—e.g., 5:21–43; 11:12–25) where an inner story interprets the outer story.'
  },
  {
    book_number: 42, name: 'Luke', abbr: 'Luke', testament: 'NT', chapters: 24,
    genre: 'Gospel', author: 'Luke the physician', date_written: 'c. AD 60–65',
    audience: 'Theophilus and Gentile seekers/believers',
    setting: 'Ordered historical account from Judea to Jerusalem',
    theme: 'The Savior of the world seeks and saves the lost—including outcasts, women, Samaritans, and Gentiles',
    outline: ['1–4:13: Infancy & Preparation', '4:14–9:50: Galilean Ministry', '9:51–19:27: Travel Narrative to Jerusalem', '19:28–24: Passion, Resurrection & Ascension'],
    hermeneutic_tips: 'Read Luke and Acts together as a two-volume work. Note the "Travel Narrative" (9:51–19:27) packed with unique parables.'
  },
  {
    book_number: 43, name: 'John', abbr: 'John', testament: 'NT', chapters: 21,
    genre: 'Gospel', author: 'John the Apostle ("beloved disciple")', date_written: 'c. AD 80–95',
    audience: 'Broad church / seekers',
    setting: 'Judea and Galilee around Jewish festivals',
    theme: 'Jesus is the eternal Word made flesh; by believing in His signs and words, readers have eternal life (20:31)',
    outline: ['1:1–18: Prologue', '1:19–12: Book of Signs', '13–17: Book of Glory (Upper Room)', '18–21: Passion, Resurrection & Restoration'],
    hermeneutic_tips: 'Notice John’s double-meaning words ("born from above/again", "lifted up"), seven signs, and seven "I AM" statements.'
  },
  {
    book_number: 44, name: 'Acts', abbr: 'Acts', testament: 'NT', chapters: 28,
    genre: 'Narrative', author: 'Luke', date_written: 'c. AD 62–65',
    audience: 'Theophilus & early church',
    setting: 'Jerusalem, Judea, Samaria, Asia Minor, Greece, Rome',
    theme: 'The risen Jesus builds His church by the Holy Spirit from Jerusalem to the ends of the earth (1:8)',
    outline: ['1–7: Witness in Jerusalem', '8–12: Judea, Samaria & Cornelius', '13–21: Paul’s Three Missionary Journeys', '21–28: Arrest & Witness to Rome'],
    hermeneutic_tips: 'Be careful with descriptive vs. prescriptive practice in Acts; trace the six summary progress reports (e.g., 6:7; 9:31; 12:24).'
  },
  {
    book_number: 45, name: 'Romans', abbr: 'Rom', testament: 'NT', chapters: 16,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 57 (from Corinth)',
    audience: 'Jewish and Gentile Christians in Rome',
    setting: 'Preparing for Paul’s mission to Spain while addressing Jew-Gentile unity',
    theme: 'The gospel is God’s power for salvation—revealing righteousness by faith for Jew and Gentile alike',
    outline: ['1:1–17: Theme', '1:18–3:20: Universal Sin', '3:21–5: Justification by Faith', '6–8: Union with Christ & Life in the Spirit', '9–11: God’s Faithfulness to Israel', '12–16: Transformed Living & Unity'],
    hermeneutic_tips: 'Follow Paul’s logical connectors ("Therefore", "For", "What then shall we say?") and his diatribe style (imaginary objector).'
  },
  {
    book_number: 46, name: '1 Corinthians', abbr: '1Cor', testament: 'NT', chapters: 16,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 55 (from Ephesus)',
    audience: 'Divided, status-conscious church in Corinth',
    setting: 'Cosmopolitan Greco-Roman port city',
    theme: 'The cross subverts worldly wisdom and heals church divisions, immorality, and misuse of spiritual gifts',
    outline: ['1–4: Divisions & Wisdom of the Cross', '5–6: Discipline & Purity', '7–10: Marriage & Christian Liberty', '11–14: Worship, Communion & Love', '15–16: Resurrection Hope'],
    hermeneutic_tips: 'Watch for Corinthian slogans Paul quotes and corrects (e.g., 6:12; 7:1; 8:1; 10:23).'
  },
  {
    book_number: 47, name: '2 Corinthians', abbr: '2Cor', testament: 'NT', chapters: 13,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 55–56',
    audience: 'Corinthian church after painful conflict',
    setting: 'Macedonia after Titus brought news',
    theme: 'God’s power is perfected in apostolic weakness ("jars of clay")',
    outline: ['1–7: Reconciliation & New Covenant Ministry', '8–9: Generous Collection for Jerusalem', '10–13: Boasting in Weakness vs. "Super-Apostles"'],
    hermeneutic_tips: 'Read the intense autobiographical defense in light of Greco-Roman rhetoric and false teachers judging by outward impressiveness.'
  },
  {
    book_number: 48, name: 'Galatians', abbr: 'Gal', testament: 'NT', chapters: 6,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 48–55',
    audience: 'Churches in Galatia',
    setting: 'Urgent crisis over Judaizers requiring circumcision',
    theme: 'Justification is by faith in Christ alone, not works of the law; freedom produces Spirit-led love',
    outline: ['1–2: Defense of Paul’s Gospel & Apostleship', '3–4: Justification by Faith & Abraham’s Children', '5–6: Freedom & Fruit of the Spirit'],
    hermeneutic_tips: 'Notice there is no thanksgiving section—Paul plunges straight into rebuke because the gospel itself is at stake.'
  },
  {
    book_number: 49, name: 'Ephesians', abbr: 'Eph', testament: 'NT', chapters: 6,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 60–62 (imprisonment)',
    audience: 'Ephesian and circular Asia Minor churches',
    setting: 'Prison epistle celebrating cosmic Christology',
    theme: 'God unites all things in Christ, creating one new humanity (Jew & Gentile) to walk worthy of its calling',
    outline: ['1–3: Indicative — Spiritual Blessings & One New Humanity', '4–6: Imperative — Walk in Unity, Light, Wisdom & Armor'],
    hermeneutic_tips: 'Classic Pauline indicative-imperative split at 4:1 ("therefore"): identity in Christ (1–3) drives ethics (4–6).'
  },
  {
    book_number: 50, name: 'Philippians', abbr: 'Phil', testament: 'NT', chapters: 4,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 61–62',
    audience: 'Generous partner church in Philippi',
    setting: 'Roman colony; Paul in prison',
    theme: 'Gospel joy and humble unity patterned after Christ’s self-emptying and exaltation',
    outline: ['1: Joy in Gospel Advance', '2: Christ Hymn (2:5–11) & Examples', '3: Knowing Christ Above Credentials', '4: Contentment & Partnership'],
    hermeneutic_tips: 'Read 4:13 ("I can do all things...") inside 4:10–13: contentment in both poverty and plenty!'
  },
  {
    book_number: 51, name: 'Colossians', abbr: 'Col', testament: 'NT', chapters: 4,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 60–62',
    audience: 'Church in Colossae',
    setting: 'Syncretistic philosophy blending asceticism, rules, and spiritual powers',
    theme: 'Christ is supreme and sufficient over all creation; believers lack nothing in Him',
    outline: ['1:1–23: Supremacy of Christ', '1:24–2:23: Warning Against Hollow Philosophy', '3–4: Setting Minds Above & New Life'],
    hermeneutic_tips: 'Study the Christ-hymn in 1:15–20 as the anchor for every corrective in chapter 2.'
  },
  {
    book_number: 52, name: '1 Thessalonians', abbr: '1Thess', testament: 'NT', chapters: 5,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 50–51',
    audience: 'Young persecuted church in Thessalonica',
    setting: 'Written from Corinth shortly after leaving Thessalonica',
    theme: 'Stand firm in holiness and encourage one another with Christ’s sure return',
    outline: ['1–3: Grateful Recollection of Conversion', '4:1–12: Sexual Purity & Honest Work', '4:13–5:11: Return of the Lord', '5:12–28: Final Exhortations'],
    hermeneutic_tips: 'Every chapter ends with an explicit reference to Christ’s return.'
  },
  {
    book_number: 53, name: '2 Thessalonians', abbr: '2Thess', testament: 'NT', chapters: 3,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 51–52',
    audience: 'Thessalonian believers',
    setting: 'Confusion that the Day of the Lord had already arrived, plus idleness',
    theme: 'Clarifying signs before Christ’s return and calling believers to steady work',
    outline: ['1: Comfort in Persecution', '2: Man of Lawlessness & Standing Firm', '3: Prayer & Discipline Against Idleness'],
    hermeneutic_tips: 'Balance eschatological watchfulness (ch. 2) with faithful daily labor (ch. 3).'
  },
  {
    book_number: 54, name: '1 Timothy', abbr: '1Tim', testament: 'NT', chapters: 6,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 63–65',
    audience: 'Timothy leading the church in Ephesus',
    setting: 'Pastoral Epistle combating speculative myths and ordering church leadership',
    theme: 'How to conduct oneself in God’s household—the pillar and buttress of the truth (3:15)',
    outline: ['1: Charge Against False Teaching', '2–3: Prayer, Conduct & Overseers/Deacons', '4–6: Godliness, Care for Widows & Contentment'],
    hermeneutic_tips: 'Consider how false teachers in Ephesus (1:3–7; 4:1–5) shaped the specific corrective instructions.'
  },
  {
    book_number: 55, name: '2 Timothy', abbr: '2Tim', testament: 'NT', chapters: 4,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 66–67',
    audience: 'Timothy',
    setting: 'Paul’s final Roman imprisonment facing execution',
    theme: 'Guard the gospel deposit, endure suffering, and preach the God-breathed Scripture',
    outline: ['1: Unashamed Endurance', '2: Passing on the Faith & Approved Workman', '3: Last Days & Scripture’s Authority (3:16)', '4: Preach the Word & Final Farewell'],
    hermeneutic_tips: 'Notice 2 Tim 2:15 ("rightly handling the word of truth") and 3:16–17 as foundational hermeneutical texts.'
  },
  {
    book_number: 56, name: 'Titus', abbr: 'Titus', testament: 'NT', chapters: 3,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 63–65',
    audience: 'Titus on the island of Crete',
    setting: 'Newly planted Cretan churches',
    theme: 'Sound doctrine transforms character and adorns the gospel with good works',
    outline: ['1: Appointing Elders & Rebuking Deceivers', '2: Healthy Teaching for Every Age & Grace Training Us', '3: Mercy, Regeneration & Good Works'],
    hermeneutic_tips: 'Trace the tight link between grace (2:11–14; 3:4–7) and visible good deeds.'
  },
  {
    book_number: 57, name: 'Philemon', abbr: 'Phlm', testament: 'NT', chapters: 1,
    genre: 'Epistle', author: 'Paul', date_written: 'c. AD 60–62',
    audience: 'Philemon and the house church in Colossae',
    setting: 'Onesimus returning to his master Philemon',
    theme: 'Gospel reconciliation transforms social hierarchy into brotherhood in Christ',
    outline: ['1–7: Praise for Philemon’s Love', '8–16: Appeal for Onesimus as Beloved Brother', '17–25: "Charge That to My Account"'],
    hermeneutic_tips: 'Observe Paul’s delicate rhetorical persuasion—appealing in love rather than commanding, echoing substitution ("charge it to me").'
  },
  {
    book_number: 58, name: 'Hebrews', abbr: 'Heb', testament: 'NT', chapters: 13,
    genre: 'Epistle', author: 'Anonymous', date_written: 'c. AD 64–69',
    audience: 'Jewish-background believers tempted to drift back under persecution',
    setting: 'Sermon/exhortation soaked in Leviticus & Psalms',
    theme: 'Jesus is superior to angels, Moses, and Levitical priesthood—hold fast to Him!',
    outline: ['1–4: Superior to Angels & Moses', '5–10:18: Superior High Priest & New Covenant Sacrifice', '10:19–13: Perseverance in Faith (ch. 11) & Love'],
    hermeneutic_tips: 'Watch the alternating exposition + warning passages (2:1–4; 3:7–4:13; 5:11–6:12; 10:26–39; 12:25–29).'
  },
  {
    book_number: 59, name: 'James', abbr: 'Jas', testament: 'NT', chapters: 5,
    genre: 'Epistle', author: 'James (brother of Jesus)', date_written: 'c. AD 45–49',
    audience: 'Jewish Christians scattered in the Diaspora',
    setting: 'Early church wisdom exhortation echoing the Sermon on the Mount',
    theme: 'Living faith proves itself genuine through endurance, wisdom, speech, and mercy',
    outline: ['1: Trials, Wisdom & Doing the Word', '2: Partiality & Faith Without Works', '3: Taming the Tongue & Two Wisdoms', '4–5: Worldliness, Patience & Prayer'],
    hermeneutic_tips: 'Reconcile James 2:14–26 with Rom 3–4 by seeing they address different questions: genuine vs. dead faith (James) vs. basis of justification before God (Paul).'
  },
  {
    book_number: 60, name: '1 Peter', abbr: '1Pet', testament: 'NT', chapters: 5,
    genre: 'Epistle', author: 'Peter', date_written: 'c. AD 62–64',
    audience: '"Elect exiles" across Asia Minor',
    setting: 'Social ostracism and suffering for Christ',
    theme: 'Living hope in Christ empowers exiles to suffer unjustly while doing good',
    outline: ['1:1–2:10: New Birth & Priestly Identity', '2:11–4:11: Honorable Conduct Amid Hostility', '4:12–5:14: Fiery Trial & Humble Shepherding'],
    hermeneutic_tips: 'Notice how Old Testament Israel titles (Exod 19:6) are applied to a largely Gentile church (2:9–10).'
  },
  {
    book_number: 61, name: '2 Peter', abbr: '2Pet', testament: 'NT', chapters: 3,
    genre: 'Epistle', author: 'Peter', date_written: 'c. AD 65–67',
    audience: 'Churches targeted by false teachers',
    setting: 'Peter’s farewell testament',
    theme: 'Grow in knowledge of Christ, reject scoffing false teachers, and await the new creation',
    outline: ['1: Virtue, Eyewitness & Prophetic Word', '2: Condemnation of False Teachers', '3: Certainty of Christ’s Return'],
    hermeneutic_tips: 'Note 1:20–21 on the Spirit-carried origin of Scripture and 3:15–16 recognizing Paul’s letters as Scripture.'
  },
  {
    book_number: 62, name: '1 John', abbr: '1John', testament: 'NT', chapters: 5,
    genre: 'Epistle', author: 'John', date_written: 'c. AD 85–95',
    audience: 'Churches shaken by secessionists denying Jesus came in the flesh',
    setting: 'Johannine community in Asia Minor',
    theme: 'Assurance of eternal life tested by truth (faith in Jesus), righteousness, and love',
    outline: ['1:1–2:2: Walking in Light', '2:3–3:24: Love & Obedience', '4:1–5:21: Testing Spirits & Certainty'],
    hermeneutic_tips: 'John spirals cyclically around three tests (belief, obedience, love) rather than moving linearly.'
  },
  {
    book_number: 63, name: '2 John', abbr: '2John', testament: 'NT', chapters: 1,
    genre: 'Epistle', author: 'John ("the elder")', date_written: 'c. AD 85–95',
    audience: '"The elect lady and her children" (a sister church)',
    setting: 'Itinerant teachers spreading Christological error',
    theme: 'Walk in truth and love while refusing hospitality to antichrist deceivers',
    outline: ['1–6: Truth & Love', '7–11: Watch Yourselves Against Deceivers', '12–13: Greeting'],
    hermeneutic_tips: 'Read alongside 3 John to see the contrast: refuse deceivers (2 John), welcome faithful workers (3 John).'
  },
  {
    book_number: 64, name: '3 John', abbr: '3John', testament: 'NT', chapters: 1,
    genre: 'Epistle', author: 'John ("the elder")', date_written: 'c. AD 85–95',
    audience: 'Gaius',
    setting: 'Local church leader Diotrephes rejecting apostolic messengers',
    theme: 'Support faithful gospel workers as fellow workers for the truth',
    outline: ['1–8: Commendation of Gaius', '9–12: Diotrephes vs. Demetrius', '13–15: Farewell'],
    hermeneutic_tips: 'Shortest NT letter; shows practical first-century hospitality dynamics.'
  },
  {
    book_number: 65, name: 'Jude', abbr: 'Jude', testament: 'NT', chapters: 1,
    genre: 'Epistle', author: 'Jude (brother of Jesus and James)', date_written: 'c. AD 65–80',
    audience: 'Believers threatened by ungodly infiltrators',
    setting: 'Libertines turning grace into sensuality',
    theme: 'Contend for the faith once for all delivered to the saints',
    outline: ['1–4: Urgent Call to Contend', '5–16: Warning Examples & Denunciation', '17–25: Build Yourselves Up & Doxology'],
    hermeneutic_tips: 'Notice Jude’s use of OT triplets and Jewish Second Temple traditions (v. 9, 14) to illustrate rebellion and judgment.'
  },
  {
    book_number: 66, name: 'Revelation', abbr: 'Rev', testament: 'NT', chapters: 22,
    genre: 'Apocalyptic', author: 'John', date_written: 'c. AD 95 (or 68)',
    audience: 'Seven churches in Asia Minor',
    setting: 'Exiled on Patmos under Roman imperial pressure',
    theme: 'The slaughtered Lamb reigns with the Father and will conquer evil to make all things new',
    outline: ['1–3: Vision of Christ & Seven Churches', '4–5: Throne Room & Lamb', '6–16: Seals, Trumpets & Bowls', '17–20: Fall of Babylon & Victory', '21–22: New Jerusalem'],
    hermeneutic_tips: 'Notice Revelation combines three genres: Apocalyptic, Prophecy, and Epistle! Over 500 OT allusions shape its symbols.'
  },
];
