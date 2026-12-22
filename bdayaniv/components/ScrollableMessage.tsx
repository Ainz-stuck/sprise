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

        {/* Delicate pressed botanical sunflower & eucalyptus line sketch in the corner */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 220"
          fill="none"
          className="pointer-events-none absolute -right-4 bottom-6 z-0 h-52 w-44 text-[#7A5E3E] opacity-[0.13]"
        >
          <path
            d="M116 212 C110 162 118 118 106 68"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M112 154 C84 148 70 132 62 112 C84 112 104 126 112 154 Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path
            d="M112 136 C136 126 150 110 156 90 C134 94 118 112 112 136 Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <circle cx="104" cy="54" r="14" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="104" cy="54" r="7" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const x1 = 104 + Math.cos(a) * 15;
            const y1 = 54 + Math.sin(a) * 15;
            const x2 = 104 + Math.cos(a) * 34;
            const y2 = 54 + Math.sin(a) * 34;
            const cx1 = 104 + Math.cos(a - 0.18) * 26;
            const cy1 = 54 + Math.sin(a - 0.18) * 26;
            const cx2 = 104 + Math.cos(a + 0.18) * 26;
            const cy2 = 54 + Math.sin(a + 0.18) * 26;
            return (
              <path
                key={i}
                d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx1.toFixed(1)} ${cy1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} Q ${cx2.toFixed(1)} ${cy2.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`}
                stroke="currentColor"
                strokeWidth="1.1"
              />
            );
          })}
          {/* Fine eucalyptus side sprig */}
          <path
            d="M114 176 C88 164 66 156 38 158"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <ellipse cx="64" cy="150" rx="9" ry="6" transform="rotate(-24 64 150)" stroke="currentColor" strokeWidth="1.1" />
          <ellipse cx="48" cy="166" rx="8" ry="5.5" transform="rotate(18 48 166)" stroke="currentColor" strokeWidth="1.1" />
          <ellipse cx="82" cy="168" rx="9" ry="6" transform="rotate(24 82 168)" stroke="currentColor" strokeWidth="1.1" />
        </svg>

        <header className="relative z-10 flex items-start justify-between gap-4 border-b border-[#D6C8B0] px-7 pt-9 pb-5 sm:px-11 sm:pt-10 sm:pb-6 lg:px-12">
          <div className="min-w-0">
            <p
              data-visible={revealed}
              className="reveal-line reveal-delay-1 text-sm text-[#6C5842]"
            >
              {letter.dateLabel}
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              data-visible={revealed}
              className="reveal-line reveal-delay-2 font-display mt-1.5 text-[27px] sm:text-[34px] font-normal tracking-[-0.02em] leading-[1.12] text-[#241B12] focus:outline-none"
            >
              {letter.headline}
            </h1>
          </div>

          {/* Vintage sepia postmark date stamp */}
          <div
            aria-hidden="true"
            data-visible={revealed}
            className="reveal-line reveal-delay-2 shrink-0 -rotate-6 select-none pt-0.5 text-[#6C5842]/75"
          >
            <svg viewBox="0 0 112 72" className="h-[54px] w-[84px] sm:h-[62px] sm:w-[96px]">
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
              <line x1="14" y1="29" x2="58" y2="29" stroke="currentColor" strokeWidth="0.85" />
              <line x1="14" y1="43" x2="58" y2="43" stroke="currentColor" strokeWidth="0.85" />
              <text
                x="36"
                y="24"
                textAnchor="middle"
                fill="currentColor"
                fontSize="7.2"
                letterSpacing="1.2"
                fontFamily="serif"
              >
                KEEPSAKE
              </text>
              <text
                x="36"
                y="38.5"
                textAnchor="middle"
                fill="currentColor"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="serif"
              >
                {letter.postmark}
              </text>
              <text
                x="36"
                y="53"
                textAnchor="middle"
                fill="currentColor"
                fontSize="7"
                letterSpacing="1"
                fontFamily="serif"
              >
                {letter.monogram}
              </text>
            </svg>
          </div>
        </header>

        <div
          tabIndex={0}
          aria-label={`Personal letter for ${letter.recipient}`}
          data-visible={revealed}
          className="reveal-line reveal-delay-3 letter-scroll relative z-10 flex-1 min-h-0 px-7 py-7 sm:px-11 lg:px-12 lg:py-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-24"
        >
          <div className="max-w-[54ch] space-y-5 text-[15.5px] sm:text-[16px] leading-[1.84] text-[#241B12]/90">
            <p className="font-display text-xl sm:text-[22px] text-[#9A4E10] leading-snug">
              {letter.salutation}
            </p>

            {letter.paragraphs.map((paragraph, idx) => (
              <p key={idx} className={idx === 0 ? "drop-cap" : undefined}>
                {paragraph}
              </p>
            ))}

            {/* Botanical closing divider */}
            <div aria-hidden="true" className="flex items-center gap-3 pt-4 text-[#9A4E10]/55">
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

            <footer className="flex items-end justify-between gap-4 pt-1">
              <div>
                <p className="text-sm text-[#6C5842]">{letter.closing}</p>
                <p className="font-script mt-1 text-3xl sm:text-[34px] font-medium leading-tight text-[#241B12]">
                  {letter.signature}
                </p>
              </div>

              {/* Small embossed amber wax seal medallion */}
              <div
                aria-hidden="true"
                className="wax-seal flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F8D394]/40 font-display text-sm font-medium text-[#FFF2D4]">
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
