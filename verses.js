/* ============================================================
   Progress & Perfection — Scripture Memory
   Shared verse data. One array, one source of truth — the
   library page and the verse wheel both read it.

   `words` is the tokenized ESV text: each entry is exactly
   what appears between spaces in the verse, punctuation
   included.
   ============================================================ */

const VERSES = [
  {
    slug: "psalm-119-11", date: "Jan 05", section: "Foundation",
    ref: "Psalm 119:11", anchor: "Why", translation: "ESV",
    words: ["I","have","stored","up","your","word","in","my","heart,","that","I","might","not","sin","against","you."]
  },
  {
    slug: "psalm-19-14", date: "Jan 12", section: "Foundation",
    ref: "Psalm 19:14", anchor: "How", translation: "ESV",
    words: ["Let","the","words","of","my","mouth","and","the","meditation","of","my","heart","be","acceptable","in","your","sight,","O","LORD,","my","rock","and","my","redeemer."]
  },
  {
    slug: "colossians-3-12-14", date: "Jan 19", section: "Foundation",
    ref: "Colossians 3:12-14", anchor: "Armor", translation: "ESV",
    words: ["Put","on","then,","as","God's","chosen","ones,","holy","and","beloved,","compassionate","hearts,","kindness,","humility,","meekness,","and","patience,","bearing","with","one","another","and,","if","one","has","a","complaint","against","another,","forgiving","each","other;","as","the","Lord","has","forgiven","you,","so","you","also","must","forgive.","And","above","all","these","put","on","love,","which","binds","everything","together","in","perfect","harmony."]
  },
  {
    slug: "2-corinthians-5-17", date: "Jan 26", section: "Foundation",
    ref: "2 Corinthians 5:17", anchor: "Assurance", translation: "ESV",
    words: ["Therefore,","if","anyone","is","in","Christ,","he","is","a","new","creation.","The","old","has","passed","away;","behold,","the","new","has","come."]
  },
  {
    slug: "1-john-4-4", date: "Feb 02", section: "Foundation",
    ref: "1 John 4:4", anchor: "Resilience", translation: "ESV",
    words: ["Little","children,","you","are","from","God","and","have","overcome","them,","for","he","who","is","in","you","is","greater","than","he","who","is","in","the","world."]
  },
  {
    slug: "psalm-27-1", date: "Feb 09", section: "Fearless and Free",
    ref: "Psalm 27:1", anchor: "Dauntless", translation: "ESV",
    words: ["The","LORD","is","my","light","and","my","salvation;","whom","shall","I","fear?","The","LORD","is","the","stronghold","of","my","life;","of","whom","shall","I","be","afraid?"]
  },
  {
    slug: "isaiah-41-10", date: "Feb 16", section: "Fearless and Free",
    ref: "Isaiah 41:10", anchor: "Confidence", translation: "ESV",
    words: ["Fear","not,","for","I","am","with","you;","be","not","dismayed,","for","I","am","your","God;","I","will","strengthen","you,","I","will","help","you,","I","will","uphold","you","with","my","righteous","right","hand."]
  },
  {
    slug: "jeremiah-29-11", date: "Feb 23", section: "Fearless and Free",
    ref: "Jeremiah 29:11", anchor: "Hope", translation: "ESV",
    words: ["For","I","know","the","plans","I","have","for","you,","declares","the","LORD,","plans","for","welfare","and","not","for","evil,","to","give","you","a","future","and","a","hope."]
  },
  {
    slug: "romans-6-6", date: "Mar 02", section: "Fearless and Free",
    ref: "Romans 6:6", anchor: "Release", translation: "ESV",
    words: ["We","know","that","our","old","self","was","crucified","with","him","in","order","that","the","body","of","sin","might","be","brought","to","nothing,","so","that","we","would","no","longer","be","enslaved","to","sin."]
  },
  {
    slug: "romans-8-1", date: "Mar 09", section: "Fearless and Free",
    ref: "Romans 8:1", anchor: "Relief", translation: "ESV",
    words: ["There","is","therefore","now","no","condemnation","for","those","who","are","in","Christ","Jesus."]
  },
  {
    slug: "galatians-5-1", date: "Mar 16", section: "Freedom",
    ref: "Galatians 5:1", anchor: "Parole", translation: "ESV",
    words: ["For","freedom","Christ","has","set","us","free;","stand","firm","therefore,","and","do","not","submit","again","to","a","yoke","of","slavery."]
  },
  {
    slug: "1-peter-2-1-3", date: "Mar 23", section: "Freedom",
    ref: "1 Peter 2:1-3", anchor: "Renew", translation: "ESV",
    words: ["So","put","away","all","malice","and","all","deceit","and","hypocrisy","and","envy","and","all","slander.","Like","newborn","infants,","long","for","the","pure","spiritual","milk,","that","by","it","you","may","grow","up","into","salvation—","if","indeed","you","have","tasted","that","the","Lord","is","good."]
  },
  {
    slug: "john-8-36", date: "Mar 30", section: "Freedom",
    ref: "John 8:36", anchor: "Finality", translation: "ESV",
    words: ["So","if","the","Son","sets","you","free,","you","will","be","free","indeed."]
  },
  {
    slug: "colossians-1-13-14", date: "Apr 06", section: "Freedom",
    ref: "Colossians 1:13-14", anchor: "Deliverance", translation: "ESV",
    words: ["He","has","delivered","us","from","the","domain","of","darkness","and","transferred","us","to","the","kingdom","of","his","beloved","Son,","in","whom","we","have","redemption,","the","forgiveness","of","sins."]
  },
  {
    slug: "psalm-37-30-31", date: "Apr 13", section: "Freedom",
    ref: "Psalm 37:30-31", anchor: "Utterance", translation: "ESV",
    words: ["The","mouth","of","the","righteous","utters","wisdom,","and","his","tongue","speaks","justice.","The","law","of","his","God","is","in","his","heart;","his","steps","do","not","slip."]
  },
  {
    slug: "2-timothy-1-6-7", date: "Apr 20", section: "Spirit and Truth",
    ref: "2 Timothy 1:6-7", anchor: "Spirit", translation: "ESV",
    words: ["For","this","reason","I","remind","you","to","fan","into","flame","the","gift","of","God,","which","is","in","you","through","the","laying","on","of","my","hands,","for","God","gave","us","a","spirit","not","of","fear","but","of","power","and","love","and","self-control."]
  },
  {
    slug: "psalm-23-4", date: "Apr 27", section: "Spirit and Truth",
    ref: "Psalm 23:4", anchor: "Beam", translation: "ESV",
    words: ["Even","though","I","walk","through","the","valley","of","the","shadow","of","death,","I","will","fear","no","evil,","for","you","are","with","me;","your","rod","and","your","staff,","they","comfort","me."]
  },
  {
    slug: "john-8-31-32", date: "May 04", section: "Spirit and Truth",
    ref: "John 8:31-32", anchor: "Truth", translation: "ESV",
    words: ["So","Jesus","said","to","the","Jews","who","had","believed","him,","“If","you","abide","in","my","word,","you","are","truly","my","disciples,","and","you","will","know","the","truth,","and","the","truth","will","set","you","free.”"]
  },
  {
    slug: "philippians-1-6", date: "May 11", section: "Spirit and Truth",
    ref: "Philippians 1:6", anchor: "Completion", translation: "ESV",
    words: ["And","I","am","sure","of","this,","that","he","who","began","a","good","work","in","you","will","bring","it","to","completion","at","the","day","of","Jesus","Christ."]
  },
  {
    slug: "1-thessalonians-5-16-18", date: "May 18", section: "Spirit and Truth",
    ref: "1 Thessalonians 5:16-18", anchor: "Will", translation: "ESV",
    words: ["Rejoice","always,","pray","without","ceasing,","give","thanks","in","all","circumstances;","for","this","is","the","will","of","God","in","Christ","Jesus","for","you."]
  },
  {
    slug: "1-corinthians-9-24-25", date: "May 25", section: "Grace for the Race",
    ref: "1 Corinthians 9:24-25", anchor: "Prize", translation: "ESV",
    words: ["Do","you","not","know","that","in","a","race","all","the","runners","run,","but","only","one","receives","the","prize?","So","run","that","you","may","obtain","it.","Every","athlete","exercises","self-control","in","all","things.","They","do","it","to","receive","a","perishable","wreath,","but","we","an","imperishable."]
  },
  {
    slug: "1-corinthians-9-26-27", date: "Jun 01", section: "Grace for the Race",
    ref: "1 Corinthians 9:26-27", anchor: "Discipline", translation: "ESV",
    words: ["So","I","do","not","run","aimlessly;","I","do","not","box","as","one","beating","the","air.","But","I","discipline","my","body","and","keep","it","under","control,","lest","after","preaching","to","others","I","myself","should","be","disqualified."]
  },
  {
    slug: "isaiah-43-2", date: "Jun 08", section: "Grace for the Race",
    ref: "Isaiah 43:2", anchor: "Reliance", translation: "ESV",
    words: ["When","you","pass","through","the","waters,","I","will","be","with","you;","and","through","the","rivers,","they","shall","not","overwhelm","you;","when","you","walk","through","fire","you","shall","not","be","burned,","and","the","flame","shall","not","consume","you."]
  },
  {
    slug: "hebrews-13-5-6", date: "Jun 15", section: "Grace for the Race",
    ref: "Hebrews 13:5-6", anchor: "Contentment", translation: "ESV",
    words: ["Keep","your","life","free","from","love","of","money,","and","be","content","with","what","you","have,","for","he","has","said,","“I","will","never","leave","you","nor","forsake","you.”","So","we","can","confidently","say,","“The","Lord","is","my","helper;","I","will","not","fear;","what","can","man","do","to","me?”"]
  },
  {
    slug: "2-corinthians-12-9", date: "Jun 22", section: "Grace for the Race",
    ref: "2 Corinthians 12:9", anchor: "Perfection", translation: "ESV",
    words: ["But","he","said","to","me,","“My","grace","is","sufficient","for","you,","for","my","power","is","made","perfect","in","weakness.”","Therefore","I","will","boast","all","the","more","gladly","of","my","weaknesses,","so","that","the","power","of","Christ","may","rest","upon","me."]
  },
  {
    slug: "philippians-4-8-9", date: "Jun 29", section: "Doers of the Word",
    ref: "Philippians 4:8-9", anchor: "Excellence", translation: "ESV",
    words: ["Finally,","brothers,","whatever","is","true,","whatever","is","honorable,","whatever","is","just,","whatever","is","pure,","whatever","is","lovely,","whatever","is","commendable,","if","there","is","any","excellence,","if","there","is","anything","worthy","of","praise,","think","about","these","things.","What","you","have","learned","and","received","and","heard","and","seen","in","me—","practice","these","things,","and","the","God","of","peace","will","be","with","you."]
  },
  {
    slug: "james-1-22-24", date: "Jul 06", section: "Doers of the Word",
    ref: "James 1:22-24", anchor: "Doers", translation: "ESV",
    words: ["But","be","doers","of","the","word,","and","not","hearers","only,","deceiving","yourselves.","For","if","anyone","is","a","hearer","of","the","word","and","not","a","doer,","he","is","like","a","man","who","looks","intently","at","his","natural","face","in","a","mirror.","For","he","looks","at","himself","and","goes","away","and","at","once","forgets","what","he","was","like."]
  },
  {
    slug: "james-1-25", date: "Jul 13", section: "Doers of the Word",
    ref: "James 1:25", anchor: "Action", translation: "ESV",
    words: ["But","the","one","who","looks","into","the","perfect","law,","the","law","of","liberty,","and","perseveres,","being","no","hearer","who","forgets","but","a","doer","who","acts,","he","will","be","blessed","in","his","doing."]
  },
  {
    slug: "1-corinthians-15-56-57", date: "Jul 20", section: "Doers of the Word",
    ref: "1 Corinthians 15:56-57", anchor: "Sting", translation: "ESV",
    words: ["The","sting","of","death","is","sin,","and","the","power","of","sin","is","the","law.","But","thanks","be","to","God,","who","gives","us","the","victory","through","our","Lord","Jesus","Christ."]
  },
  {
    slug: "hebrews-4-12-13", date: "Jul 27", section: "Doers of the Word",
    ref: "Hebrews 4:12-13", anchor: "Activate", translation: "ESV",
    words: ["For","the","word","of","God","is","living","and","active,","sharper","than","any","two-edged","sword,","piercing","to","the","division","of","soul","and","of","spirit,","of","joints","and","of","marrow,","and","discerning","the","thoughts","and","intentions","of","the","heart.","And","no","creature","is","hidden","from","his","sight,","but","all","are","naked","and","exposed","to","the","eyes","of","him","to","whom","we","must","give","account."]
  },
  {
    slug: "1-peter-5-6-7", date: "Aug 03", section: "Renewal",
    ref: "1 Peter 5:6-7", anchor: "Humble", translation: "ESV",
    words: ["Humble","yourselves,","therefore,","under","the","mighty","hand","of","God","so","that","at","the","proper","time","he","may","exalt","you,","casting","all","your","anxieties","on","him,","because","he","cares","for","you."]
  },
  {
    slug: "psalm-31-24", date: "Aug 10", section: "Renewal",
    ref: "Psalm 31:24", anchor: "Heart", translation: "ESV",
    words: ["Be","strong,","and","let","your","heart","take","courage,","all","you","who","wait","for","the","LORD!"]
  },
  {
    slug: "lamentations-3-22-24", date: "Aug 17", section: "Renewal",
    ref: "Lamentations 3:22-24", anchor: "Mercies", translation: "ESV",
    words: ["The","steadfast","love","of","the","LORD","never","ceases;","his","mercies","never","come","to","an","end;","they","are","new","every","morning;","great","is","your","faithfulness.","“The","LORD","is","my","portion,”","says","my","soul,","“therefore","I","will","hope","in","him.”"]
  },
  {
    slug: "romans-12-2", date: "Aug 24", section: "Renewal",
    ref: "Romans 12:2", anchor: "Transform", translation: "ESV",
    words: ["Do","not","be","conformed","to","this","world,","but","be","transformed","by","the","renewal","of","your","mind,","that","by","testing","you","may","discern","what","is","the","will","of","God,","what","is","good","and","acceptable","and","perfect."]
  },
  {
    slug: "titus-3-4-5", date: "Aug 31", section: "Renewal",
    ref: "Titus 3:4-5", anchor: "Renewal", translation: "ESV",
    words: ["But","when","the","goodness","and","loving","kindness","of","God","our","Savior","appeared,","he","saved","us,","not","because","of","works","done","by","us","in","righteousness,","but","according","to","his","own","mercy,","by","the","washing","of","regeneration","and","renewal","of","the","Holy","Spirit,"]
  },
  {
    slug: "jeremiah-33-2-3", date: "Sep 07", section: "Eternal Hope",
    ref: "Jeremiah 33:2-3", anchor: "Plead", translation: "ESV",
    words: ["Thus","says","the","LORD","who","made","the","earth,","the","LORD","who","formed","it","to","establish","it—","the","LORD","is","his","name:","Call","to","me,","and","I","will","answer","you,","and","will","tell","you","great","and","hidden","things","that","you","have","not","known."]
  },
  {
    slug: "2-corinthians-4-16-17", date: "Sep 14", section: "Eternal Hope",
    ref: "2 Corinthians 4:16-17", anchor: "Transient", translation: "ESV",
    words: ["So","we","do","not","lose","heart.","Though","our","outer","self","is","wasting","away,","our","inner","self","is","being","renewed","day","by","day.","For","this","light","momentary","affliction","is","preparing","for","us","an","eternal","weight","of","glory","beyond","all","comparison,"]
  },
  {
    slug: "1-corinthians-10-13", date: "Sep 21", section: "Eternal Hope",
    ref: "1 Corinthians 10:13", anchor: "Way Out", translation: "ESV",
    words: ["No","temptation","has","overtaken","you","that","is","not","common","to","man.","God","is","faithful,","and","he","will","not","let","you","be","tempted","beyond","your","ability,","but","with","the","temptation","he","will","also","provide","the","way","of","escape,","that","you","may","be","able","to","endure","it."]
  },
  {
    slug: "1-peter-1-3-4", date: "Sep 28", section: "Eternal Hope",
    ref: "1 Peter 1:3-4", anchor: "Inheritance", translation: "ESV",
    words: ["Blessed","be","the","God","and","Father","of","our","Lord","Jesus","Christ!","According","to","his","great","mercy,","he","has","caused","us","to","be","born","again","to","a","living","hope","through","the","resurrection","of","Jesus","Christ","from","the","dead,","to","an","inheritance","that","is","imperishable,","undefiled,","and","unfading,","kept","in","heaven","for","you,"]
  },
  {
    slug: "revelation-21-4", date: "Oct 05", section: "Eternal Hope",
    ref: "Revelation 21:4", anchor: "Respite", translation: "ESV",
    words: ["He","will","wipe","away","every","tear","from","their","eyes,","and","death","shall","be","no","more,","neither","shall","there","be","mourning,","nor","crying,","nor","pain","anymore,","for","the","former","things","have","passed","away."]
  },
  {
    slug: "1-john-1-9", date: "Oct 12", section: "Love in Practice",
    ref: "1 John 1:9", anchor: "Confession", translation: "ESV",
    words: ["If","we","confess","our","sins,","he","is","faithful","and","just","to","forgive","us","our","sins","and","to","cleanse","us","from","all","unrighteousness."]
  },
  {
    slug: "ephesians-4-31-32", date: "Oct 19", section: "Love in Practice",
    ref: "Ephesians 4:31-32", anchor: "Kindness", translation: "ESV",
    words: ["Let","all","bitterness","and","wrath","and","anger","and","clamor","and","slander","be","put","away","from","you,","along","with","all","malice.","Be","kind","to","one","another,","tenderhearted,","forgiving","one","another,","as","God","in","Christ","forgave","you."]
  },
  {
    slug: "1-corinthians-16-13-14", date: "Oct 26", section: "Love in Practice",
    ref: "1 Corinthians 16:13-14", anchor: "Stand", translation: "ESV",
    words: ["Be","watchful,","stand","firm","in","the","faith,","act","like","men,","be","strong.","Let","all","that","you","do","be","done","in","love."]
  },
  {
    slug: "1-corinthians-13-4-5", date: "Nov 02", section: "Love in Practice",
    ref: "1 Corinthians 13:4-5", anchor: "Patience", translation: "ESV",
    words: ["Love","is","patient","and","kind;","love","does","not","envy","or","boast;","it","is","not","arrogant","or","rude.","It","does","not","insist","on","its","own","way;","it","is","not","irritable","or","resentful;"]
  },
  {
    slug: "1-corinthians-13-6-7", date: "Nov 09", section: "Love in Practice",
    ref: "1 Corinthians 13:6-7", anchor: "Endure", translation: "ESV",
    words: ["it","does","not","rejoice","at","wrongdoing,","but","rejoices","with","the","truth.","Love","bears","all","things,","believes","all","things,","hopes","all","things,","endures","all","things."]
  },
  {
    slug: "matthew-6-14-15", date: "Nov 16", section: "Enduring Love",
    ref: "Matthew 6:14-15", anchor: "Pervade", translation: "ESV",
    words: ["For","if","you","forgive","others","their","trespasses,","your","heavenly","Father","will","also","forgive","you,","but","if","you","do","not","forgive","others","their","trespasses,","neither","will","your","Father","forgive","your","trespasses."]
  },
  {
    slug: "1-peter-4-8", date: "Nov 23", section: "Enduring Love",
    ref: "1 Peter 4:8", anchor: "Coverage", translation: "ESV",
    words: ["Above","all,","keep","loving","one","another","earnestly,","since","love","covers","a","multitude","of","sins."]
  },
  {
    slug: "john-15-12", date: "Nov 30", section: "Enduring Love",
    ref: "John 15:12", anchor: "Command", translation: "ESV",
    words: ["This","is","my","commandment,","that","you","love","one","another","as","I","have","loved","you."]
  },
  {
    slug: "james-1-2-4", date: "Dec 07", section: "Enduring Love",
    ref: "James 1:2-4", anchor: "Trials", translation: "ESV",
    words: ["Count","it","all","joy,","my","brothers,","when","you","meet","trials","of","various","kinds,","for","you","know","that","the","testing","of","your","faith","produces","steadfastness.","And","let","steadfastness","have","its","full","effect,","that","you","may","be","perfect","and","complete,","lacking","in","nothing."]
  },
  {
    slug: "philippians-3-12-14", date: "Dec 14", section: "Enduring Love",
    ref: "Philippians 3:12-14", anchor: "Pursuit", translation: "ESV",
    words: ["Not","that","I","have","already","obtained","this","or","am","already","perfect,","but","I","press","on","to","make","it","my","own,","because","Christ","Jesus","has","made","me","his","own.","Brothers,","I","do","not","consider","that","I","have","made","it","my","own.","But","one","thing","I","do:","forgetting","what","lies","behind","and","straining","forward","to","what","lies","ahead,","I","press","on","toward","the","goal","for","the","prize","of","the","upward","call","of","God","in","Christ","Jesus."]
  },
  {
    slug: "romans-5-3-4", date: "Dec 21", section: "Enduring Love",
    ref: "Romans 5:3-4", anchor: "Character", translation: "ESV",
    words: ["More","than","that,","we","rejoice","in","our","sufferings,","knowing","that","suffering","produces","endurance,","and","endurance","produces","character,","and","character","produces","hope,"]
  },
  {
    slug: "hebrews-12-1-2", date: "Dec 28", section: "Enduring Love",
    ref: "Hebrews 12:1-2", anchor: "Endurance", translation: "ESV",
    words: ["Therefore,","since","we","are","surrounded","by","so","great","a","cloud","of","witnesses,","let","us","also","lay","aside","every","weight,","and","sin","which","clings","so","closely,","and","let","us","run","with","endurance","the","race","that","is","set","before","us,","looking","to","Jesus,","the","founder","and","perfecter","of","our","faith,","who","for","the","joy","that","was","set","before","him","endured","the","cross,","despising","the","shame,","and","is","seated","at","the","right","hand","of","the","throne","of","God."]
  }
];
