export interface Verse {
  id: string;
  ref: string;
  text: string;
}

export const VERSES: Verse[] = [
  {
    id: "v1",
    ref: "Philippians 2:3",
    text: "Do nothing from selfish ambition or conceit, but in humility count others more significant than yourselves.",
  },
  {
    id: "v2",
    ref: "Colossians 3:23",
    text: "Whatever you do, work heartily, as for the Lord and not for men.",
  },
  {
    id: "v3",
    ref: "1 Corinthians 9:24",
    text: "Do you not know that in a race all the runners run, but only one receives the prize? So run that you may obtain it.",
  },
  {
    id: "v4",
    ref: "Proverbs 27:17",
    text: "Iron sharpens iron, and one man sharpens another.",
  },
  {
    id: "v5",
    ref: "Hebrews 10:24",
    text: "And let us consider how to stir up one another to love and good works.",
  },
  {
    id: "v6",
    ref: "Romans 12:10",
    text: "Love one another with brotherly affection. Outdo one another in showing honor.",
  },
];

export function verseById(id: string): Verse | undefined {
  return VERSES.find((v) => v.id === id);
}

export function randomVerse(seed: string): Verse {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return VERSES[h % VERSES.length]!;
}
