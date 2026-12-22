"use client";

import type { RefObject } from "react";
import type { KeepsakeLetter } from "@/lib/letter";

interface ScrollableMessageProps {
  letter: KeepsakeLetter;
  revealed: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export default function ScrollableMessage({
  letter,
  revealed,
  headingRef,
}: ScrollableMessageProps) {
  return (
    <article className="flex flex-col bg-[#171B15] border-t border-[#2C3026] lg:border-t-0 lg:border-l lg:h-full lg:min-h-0">
      <header className="px-6 pt-8 pb-6 sm:px-10 lg:px-12 lg:pt-11 lg:pb-7 border-b border-[#2C3026]">
        <p
          data-visible={revealed}
          className="reveal-line reveal-delay-1 text-sm text-[#A9A292]"
        >
          {letter.dateLabel}
        </p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          data-visible={revealed}
          className="reveal-line reveal-delay-2 font-display mt-2 text-3xl sm:text-4xl font-normal tracking-[-0.02em] leading-[1.12] text-[#F3ECE0] focus:outline-none"
        >
          {letter.headline}
        </h1>
      </header>

      <div
        tabIndex={0}
        aria-label={`Personal letter for ${letter.recipient}`}
        data-visible={revealed}
        className="reveal-line reveal-delay-3 letter-scroll flex-1 min-h-0 px-6 py-7 sm:px-10 lg:px-12 lg:py-9 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-24"
      >
        <div className="max-w-[56ch] space-y-5 text-[15.5px] sm:text-base leading-[1.8] text-[#F3ECE0]/90">
          <p className="font-display text-xl sm:text-[22px] text-[#F4BA3B] leading-snug">
            {letter.salutation}
          </p>

          {letter.paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}

          <footer className="pt-4">
            <p className="text-[#A9A292]">{letter.closing}</p>
            <p className="font-display mt-1 text-xl text-[#F3ECE0]">
              {letter.signature}
            </p>
          </footer>
        </div>
      </div>
    </article>
  );
}
