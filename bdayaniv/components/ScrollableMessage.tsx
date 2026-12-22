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
    <div className="flex flex-col bg-[#0E130F] px-3.5 pt-2 pb-4 sm:p-6 lg:p-7 lg:h-full lg:min-h-0">
      <article className="relative flex flex-col flex-1 min-h-0 rounded-[4px] bg-[#F4EDE0] text-[#241B12] shadow-[0_24px_60px_rgba(0,0,0,0.52)] overflow-hidden">
        {/* Fine cotton paper tooth */}
        <span aria-hidden="true" className="paper-grain absolute inset-0 z-0" />

        {/* Subtle double letterpress inset border */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 sm:inset-3.5 z-20 rounded-[2px] border border-[#D6C8B0]/85"
        />

        <header className="relative z-10 border-b border-[#D6C8B0] px-7 pt-8 pb-5 sm:px-11 sm:pt-9 sm:pb-6 lg:px-12">
          <div className="flex items-center justify-between gap-3">
            <p
              data-visible={revealed}
              className="reveal-line reveal-delay-1 text-sm text-[#6C5842]"
            >
              {letter.dateLabel}
            </p>

            {/* Vintage sepia postmark date stamp */}
            <div
              aria-hidden="true"
              data-visible={revealed}
              className="reveal-line reveal-delay-2 shrink-0 -rotate-6 select-none text-[#6C5842]/75"
            >
              <svg viewBox="0 0 112 72" className="h-[48px] w-[76px] sm:h-[58px] sm:w-[90px]">
                {/* Wavy postal cancellation lines */}
                <path
                  d="M62 20 Q74 15 86 20 T108 20 M64 31 Q76 26 88 31 T110 31 M62 42 Q74 37 86 42 T108 42"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                />
                {/* Circular postmark ring */}
                <circle cx="36" cy="36" r="28" fill="none" stroke="currentColor" strokeWidth="1.35" />
                <circle
                  cx="36"
                  cy="36"
                  r="22.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.85"
                  strokeDasharray="2 2.2"
                />
                <line x1="16" y1="29" x2="56" y2="29" stroke="currentColor" strokeWidth="0.85" />
                <line x1="16" y1="43" x2="56" y2="43" stroke="currentColor" strokeWidth="0.85" />
                <text
                  x="36"
                  y="25.5"
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize="4.6"
                  letterSpacing="0.35"
                  fontFamily="serif"
                >
                  KEEPSAKE
                </text>
                <text
                  x="36"
                  y="39"
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize="9"
                  fontWeight="600"
                  fontFamily="serif"
                >
                  {letter.postmark}
                </text>
                <text
                  x="36"
                  y="50.5"
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize="5.4"
                  letterSpacing="0.2"
                  fontFamily="serif"
                >
                  {letter.monogram}
                </text>
              </svg>
            </div>
          </div>

          <h1
            ref={headingRef}
            tabIndex={-1}
            data-visible={revealed}
            className="reveal-line reveal-delay-2 font-display mt-2 text-balance text-[26px] sm:text-[32px] font-normal tracking-[-0.02em] leading-[1.14] text-[#241B12] focus:outline-none"
          >
            {letter.headline}
          </h1>
        </header>

        <div
          tabIndex={0}
          aria-label={`Personal letter for ${letter.recipient}`}
          data-visible={revealed}
          className="reveal-line reveal-delay-3 letter-scroll relative z-10 flex-1 min-h-0 px-7 py-7 sm:px-11 lg:px-12 lg:py-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10"
        >
          <div className="max-w-[54ch]">
            <div className="stationery-ruled text-[15.5px] sm:text-[16px] text-[#241B12]/90">
              <p className="font-display mb-[2rem] leading-[2rem] text-xl sm:text-[21px] text-[#9A4E10]">
                {letter.salutation}
              </p>

              {letter.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className={`mb-[2rem] last:mb-0 text-pretty ${idx > 0 ? "indent-7" : ""}`}
                >
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Botanical closing divider */}
            <div aria-hidden="true" className="flex items-center gap-3 pt-7 pb-2 text-[#9A4E10]/55">
              <span className="h-px flex-1 bg-[#D6C8B0]" />
              <svg viewBox="0 0 36 16" className="h-3.5 w-8" fill="none">
                <path d="M2 8 H34" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />
                <path
                  d="M18 8 C14 3 10 3 8 8 C10 13 14 13 18 8 Z M18 8 C22 3 26 3 28 8 C26 13 22 13 18 8 Z"
                  stroke="currentColor"
                  strokeWidth="1.15"
                />
              </svg>
              <span className="h-px flex-1 bg-[#D6C8B0]" />
            </div>

            {/* Classic right-offset valediction, handwritten signature & wax seal */}
            <footer className="flex items-end justify-end gap-5 pt-2">
              <div className="text-right">
                <p className="text-sm text-[#6C5842]">{letter.closing}</p>
                <p className="font-script mt-1 text-3xl sm:text-[34px] font-medium leading-tight text-[#241B12]">
                  {letter.signature}
                </p>
              </div>

              {/* Small embossed amber wax seal medallion */}
              <div
                aria-hidden="true"
                className="wax-seal flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
              >
                <span
                  className={`flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#F8D394]/40 font-display font-medium whitespace-nowrap text-[#FFF2D4] ${
                    letter.monogram.length > 2 ? "text-[9.5px] tracking-[-0.04em]" : "text-sm"
                  }`}
                >
                  {letter.monogram}
                </span>
              </div>
            </footer>
          </div>
        </div>
      </article>
    </div>
  );
}
