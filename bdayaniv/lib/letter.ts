export interface KeepsakeLetter {
  recipient: string;
  monogram: string;
  occasion: string;
  postmark: string;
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
  postmark: "Dec 23",
  headline: "Happy Birthday & Adv 26th Monthsary",
  dateLabel: "For Marielle",
  salutation: "Dearest Marielle,",
  paragraphs: [
    "Every year we celebrate both of these days together, I catch myself thinking about how lucky it is that the day you arrived in the world and the day we chose each other live side by side.",
    "You have a quiet way of turning ordinary afternoons into the moments I remember months later—laughing over nothing in particular, finding warmth in small routines, and showing up with more kindness than you ever give yourself credit for.",
    "I put these sunflowers here because they always look toward the light, the same way you bring light into every room and every hard week without even trying. Even when the days get busy or loud, being beside you feels like coming home.",
    "Here is to another year of you—your curiosity, your stubborn warmth, your laugh—and another year of us building a life worth looking back on. Take your time, listen to the song, and know how deeply you are loved today and every day after.",
  ],
  closing: "Always yours,",
  signature: "With all my love",
};
