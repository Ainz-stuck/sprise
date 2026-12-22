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
      <article className="letter-sheet relative flex flex-col flex-1 min-h-0 rounded-[4px] text-[#241B12] overflow-hidden">
        {/* Fine cotton paper tooth */}
        <span aria-hidden="true" className="paper-grain absolute inset-0 z-0" />

        {/* Double debossed letterpress hairline frame with minimal corner accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 sm:inset-4 z-20 rounded-[2px] border border-[#D2C2A8]/90"
        >
          <span className="absolute inset-[3px] rounded-[1px] border border-[#DFD3BE]/75" />
          <span className="absolute -top-px -left-px h-3 w-3 border-t border-l border-[#A88B63]/65" />
          <span className="absolute -top-px -right-px h-3 w-3 border-t border-r border-[#A88B63]/65" />
          <span className="absolute -bottom-px -left-px h-3 w-3 border-b border-l border-[#A88B63]/65" />
          <span className="absolute -bottom-px -right-px h-3 w-3 border-b border-r border-[#A88B63]/65" />
        </div>

        {/* Centered engraved stationery letterhead */}
        <header className="relative z-10 px-8 pt-10 pb-6 text-center sm:px-14 sm:pt-12 sm:pb-7 lg:px-16">
          <div
            aria-hidden="true"
            data-visible={revealed}
            className="reveal-line reveal-delay-1 flex items-center justify-center gap-3.5 text-[#8E5B28]"
          >
            <span className="h-px w-8 sm:w-10 bg-[#CBB89A]" />
            <span className="font-display text-xs tracking-[0.22em]">
              {letter.monogram}
            </span>
            <span className="h-px w-8 sm:w-10 bg-[#CBB89A]" />
          </div>

          <h1
            ref={headingRef}
            tabIndex={-1}
            data-visible={revealed}
            className="reveal-line reveal-delay-2 font-display mx-auto mt-3.5 max-w-[20ch] text-balance text-[26px] sm:text-[32px] font-normal tracking-[-0.02em] leading-[1.16] text-[#241B12] focus:outline-none"
          >
            {letter.headline}
          </h1>

          <p
            data-visible={revealed}
            className="reveal-line reveal-delay-2 font-serif-letter mt-2.5 italic text-[15px] text-[#6C5842]"
          >
            {letter.dateLabel}
          </p>

          <span
            aria-hidden="true"
            data-visible={revealed}
            className="reveal-line reveal-delay-2 mx-auto mt-5 block h-px w-16 bg-[#CBB89A]/90"
          />
        </header>

        {/* Unruled literary serif correspondence body */}
        <div
          tabIndex={0}
          aria-label={`Personal letter for ${letter.recipient}`}
          data-visible={revealed}
          className="reveal-line reveal-delay-3 letter-scroll relative z-10 flex-1 min-h-0 px-8 pt-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-14 lg:px-16 lg:pb-12"
        >
          <div className="mx-auto max-w-[50ch]">
            <p className="font-serif-letter mb-5 italic text-[19px] sm:text-[20px] leading-snug text-[#8F4810]">
              {letter.salutation}
            </p>

            <div className="font-serif-letter space-y-4 text-[16.5px] sm:text-[17.5px] leading-[1.82] text-[#261D14]/92">
              {letter.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className={`text-pretty ${idx > 0 ? "indent-6" : ""}`}
                >
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Quiet engraved diamond divider */}
            <div
              aria-hidden="true"
              className="mx-auto mt-8 mb-6 flex max-w-[140px] items-center gap-3 text-[#9A4E10]/55"
            >
              <span className="h-px flex-1 bg-[#D2C2A8]" />
              <span className="h-1.5 w-1.5 rotate-45 border border-current" />
              <span className="h-px flex-1 bg-[#D2C2A8]" />
            </div>

            {/* Right-aligned italic closing, handwritten signature & amber wax seal */}
            <footer className="flex items-end justify-end gap-5">
              <div className="text-right">
                <p className="font-serif-letter italic text-[15px] text-[#6C5842]">
                  {letter.closing}
                </p>
                <p className="font-script mt-0.5 text-[32px] sm:text-[36px] font-medium leading-tight text-[#241B12]">
                  {letter.signature}
                </p>
              </div>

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
