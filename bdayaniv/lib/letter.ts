export interface KeepsakeLetter {
  recipient: string;
  monogram: string;
  occasion: string;
  headline: string;
  dateLabel: string;
  salutation: string;
  paragraphs: string[];
  closing: string;
  signature: string;
}

// Edit the copy below to personalize Marielle's letter.
export const LETTER: KeepsakeLetter = {
  recipient: "Marielle",
  monogram: "A & M",
  occasion: "Birthday & Monthsary",
  headline: "Happy Birthday & Advance 26th Monthsary",
  dateLabel: "December 23",
  salutation: "Dearest Marielle,",
  paragraphs: [
    "I always think about how lucky it is that your birthday and our 26th monthsary sit only two days apart—December 23 and 25.",
    "From the start of Grade 12 at STEM orientation all the way to long distance, you somehow turn the most ordinary afternoons into days I remember months later. You laugh at nothing, show up in your own quiet ways, and carry a kindness you don't even realize you have.",
    "I picked sunflowers for this because they are bright and warm—just like how talking to you makes my hardest weeks feel lighter, even from miles away.",
    "Here is to another year of you, your laugh, and all the little things that make you who you are—and to all the months and years ahead, until we no longer have to do this from a distance. Take your time, let the song play, and know how deeply you are loved today and every day after.",
  ],
  closing: "Always yours,",
  signature: "With all my love",
};
