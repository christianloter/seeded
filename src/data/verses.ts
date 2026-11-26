export type DeckId =
  | "psalms"
  | "proverbs"
  | "parables"
  | "kingdom"
  | "apostolic";

export type Verse = {
  id: string;
  deckId: DeckId;
  book: string;
  chapter: number;
  verse: number;
  /** End verse if this card spans a range (inclusive). */
  verseEnd?: number;
  text: string;
};

export type Deck = {
  id: DeckId;
  name: string;
  blurb: string;
};

export const DECKS: Deck[] = [
  {
    id: "psalms",
    name: "Psalms",
    blurb: "Prayer and praise — lines shaped for the heart.",
  },
  {
    id: "proverbs",
    name: "Proverbs",
    blurb: "Short wisdom, strong enough to carry all day.",
  },
  {
    id: "parables",
    name: "Parables",
    blurb: "The hinge lines of Jesus’ stories.",
  },
  {
    id: "kingdom",
    name: "Kingdom",
    blurb: "Entering and seeking the kingdom of God.",
  },
  {
    id: "apostolic",
    name: "Baptism & Spirit",
    blurb: "Apostolic witness on baptism and the Holy Ghost.",
  },
];

/** KJV — public domain (US). Starter pack for dual recall: wording + address. */
export const VERSES: Verse[] = [
  // Psalms
  {
    id: "ps23-1",
    deckId: "psalms",
    book: "Psalm",
    chapter: 23,
    verse: 1,
    text: "The LORD is my shepherd; I shall not want.",
  },
  {
    id: "ps23-2",
    deckId: "psalms",
    book: "Psalm",
    chapter: 23,
    verse: 2,
    text: "He maketh me to lie down in green pastures: he leadeth me beside the still waters.",
  },
  {
    id: "ps23-3",
    deckId: "psalms",
    book: "Psalm",
    chapter: 23,
    verse: 3,
    text: "He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake.",
  },
  {
    id: "ps23-4",
    deckId: "psalms",
    book: "Psalm",
    chapter: 23,
    verse: 4,
    text: "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.",
  },
  {
    id: "ps23-5",
    deckId: "psalms",
    book: "Psalm",
    chapter: 23,
    verse: 5,
    text: "Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.",
  },
  {
    id: "ps23-6",
    deckId: "psalms",
    book: "Psalm",
    chapter: 23,
    verse: 6,
    text: "Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.",
  },
  {
    id: "ps1-1",
    deckId: "psalms",
    book: "Psalm",
    chapter: 1,
    verse: 1,
    text: "Blessed is the man that walketh not in the counsel of the ungodly, nor standeth in the way of sinners, nor sitteth in the seat of the scornful.",
  },
  {
    id: "ps119-11",
    deckId: "psalms",
    book: "Psalm",
    chapter: 119,
    verse: 11,
    text: "Thy word have I hid in mine heart, that I might not sin against thee.",
  },
  {
    id: "ps46-1",
    deckId: "psalms",
    book: "Psalm",
    chapter: 46,
    verse: 1,
    text: "God is our refuge and strength, a very present help in trouble.",
  },

  // Proverbs
  {
    id: "prv1-7",
    deckId: "proverbs",
    book: "Proverbs",
    chapter: 1,
    verse: 7,
    text: "The fear of the LORD is the beginning of knowledge: but fools despise wisdom and instruction.",
  },
  {
    id: "prv3-5",
    deckId: "proverbs",
    book: "Proverbs",
    chapter: 3,
    verse: 5,
    verseEnd: 6,
    text: "Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.",
  },
  {
    id: "prv4-23",
    deckId: "proverbs",
    book: "Proverbs",
    chapter: 4,
    verse: 23,
    text: "Keep thy heart with all diligence; for out of it are the issues of life.",
  },
  {
    id: "prv9-10",
    deckId: "proverbs",
    book: "Proverbs",
    chapter: 9,
    verse: 10,
    text: "The fear of the LORD is the beginning of wisdom: and the knowledge of the holy is understanding.",
  },
  {
    id: "prv27-17",
    deckId: "proverbs",
    book: "Proverbs",
    chapter: 27,
    verse: 17,
    text: "Iron sharpeneth iron; so a man sharpeneth the countenance of his friend.",
  },

  // Parables (hinge verses)
  {
    id: "mt7-24",
    deckId: "parables",
    book: "Matthew",
    chapter: 7,
    verse: 24,
    verseEnd: 25,
    text: "Therefore whosoever heareth these sayings of mine, and doeth them, I will liken him unto a wise man, which built his house upon a rock: And the rain descended, and the floods came, and the winds blew, and beat upon that house; and it fell not: for it was founded upon a rock.",
  },
  {
    id: "mt13-45",
    deckId: "parables",
    book: "Matthew",
    chapter: 13,
    verse: 45,
    verseEnd: 46,
    text: "Again, the kingdom of heaven is like unto a merchant man, seeking goodly pearls: Who, when he had found one pearl of great price, went and sold all that he had, and bought it.",
  },
  {
    id: "lk15-7",
    deckId: "parables",
    book: "Luke",
    chapter: 15,
    verse: 7,
    text: "I say unto you, that likewise joy shall be in heaven over one sinner that repenteth, more than over ninety and nine just persons, which need no repentance.",
  },
  {
    id: "lk10-36",
    deckId: "parables",
    book: "Luke",
    chapter: 10,
    verse: 36,
    verseEnd: 37,
    text: "Which now of these three, thinkest thou, was neighbour unto him that fell among the thieves? And he said, He that shewed mercy on him. Then said Jesus unto him, Go, and do thou likewise.",
  },

  // Kingdom
  {
    id: "jn3-3",
    deckId: "kingdom",
    book: "John",
    chapter: 3,
    verse: 3,
    text: "Jesus answered and said unto him, Verily, verily, I say unto thee, Except a man be born again, he cannot see the kingdom of God.",
  },
  {
    id: "jn3-5",
    deckId: "kingdom",
    book: "John",
    chapter: 3,
    verse: 5,
    text: "Jesus answered, Verily, verily, I say unto thee, Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God.",
  },
  {
    id: "mt6-33",
    deckId: "kingdom",
    book: "Matthew",
    chapter: 6,
    verse: 33,
    text: "But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.",
  },
  {
    id: "mt7-13",
    deckId: "kingdom",
    book: "Matthew",
    chapter: 7,
    verse: 13,
    verseEnd: 14,
    text: "Enter ye in at the strait gate: for wide is the gate, and broad is the way, that leadeth to destruction, and many there be which go in thereat: Because strait is the gate, and narrow is the way, which leadeth unto life, and few there be that find it.",
  },
  {
    id: "mt18-3",
    deckId: "kingdom",
    book: "Matthew",
    chapter: 18,
    verse: 3,
    text: "And said, Verily I say unto you, Except ye be converted, and become as little children, ye shall not enter into the kingdom of heaven.",
  },
  {
    id: "mk1-15",
    deckId: "kingdom",
    book: "Mark",
    chapter: 1,
    verse: 15,
    text: "And saying, The time is fulfilled, and the kingdom of God is at hand: repent ye, and believe the gospel.",
  },

  // Apostolic — baptism & Holy Ghost
  {
    id: "ac2-38",
    deckId: "apostolic",
    book: "Acts",
    chapter: 2,
    verse: 38,
    verseEnd: 39,
    text: "Then Peter said unto them, Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins, and ye shall receive the gift of the Holy Ghost. For the promise is unto you, and to your children, and to all that are afar off, even as many as the Lord our God shall call.",
  },
  {
    id: "ac1-8",
    deckId: "apostolic",
    book: "Acts",
    chapter: 1,
    verse: 8,
    text: "But ye shall receive power, after that the Holy Ghost is come upon you: and ye shall be witnesses unto me both in Jerusalem, and in all Judaea, and in Samaria, and unto the uttermost part of the earth.",
  },
  {
    id: "ac10-44",
    deckId: "apostolic",
    book: "Acts",
    chapter: 10,
    verse: 44,
    verseEnd: 45,
    text: "While Peter yet spake these words, the Holy Ghost fell on all them which heard the word. And they of the circumcision which believed were astonished, as many as came with Peter, because that on the Gentiles also was poured out the gift of the Holy Ghost.",
  },
  {
    id: "ac19-5",
    deckId: "apostolic",
    book: "Acts",
    chapter: 19,
    verse: 5,
    verseEnd: 6,
    text: "When they heard this, they were baptized in the name of the Lord Jesus. And when Paul had laid his hands upon them, the Holy Ghost came on them; and they spake with tongues, and prophesied.",
  },
  {
    id: "ro6-3",
    deckId: "apostolic",
    book: "Romans",
    chapter: 6,
    verse: 3,
    verseEnd: 4,
    text: "Know ye not, that so many of us as were baptized into Jesus Christ were baptized into his death? Therefore we are buried with him by baptism into death: that like as Christ was raised up from the dead by the glory of the Father, even so we also should walk in newness of life.",
  },
  {
    id: "tt3-5",
    deckId: "apostolic",
    book: "Titus",
    chapter: 3,
    verse: 5,
    text: "Not by works of righteousness which we have done, but according to his mercy he saved us, by the washing of regeneration, and renewing of the Holy Ghost;",
  },
];

export function formatReference(v: Verse): string {
  if (v.verseEnd && v.verseEnd !== v.verse) {
    return `${v.book} ${v.chapter}:${v.verse}–${v.verseEnd}`;
  }
  return `${v.book} ${v.chapter}:${v.verse}`;
}

export function getVerse(id: string): Verse | undefined {
  return VERSES.find((v) => v.id === id);
}

export function versesInDeck(deckId: DeckId): Verse[] {
  return VERSES.filter((v) => v.deckId === deckId);
}
