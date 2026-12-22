"use client";

import { useRef, useState } from "react";
import type { KeepsakeLetter } from "@/lib/letter";
import SunflowerBouquet from "@/components/SunflowerBouquet";
import ScrollableMessage from "@/components/ScrollableMessage";
import MusicPlayer, { type MusicPlayerHandle } from "@/components/MusicPlayer";

interface GiftExperienceProps {
  letter: KeepsakeLetter;
}

export default function GiftExperience({ letter }: GiftExperienceProps) {
  const [opened, setOpened] = useState(false);
  const musicRef = useRef<MusicPlayerHandle>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const handleOpen = () => {
    if (opened) return;
    setOpened(true);
    // Trigger playback synchronously inside the click gesture for Safari/iOS autoplay compliance.
    musicRef.current?.startWithFade();
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
  };

  return (
    <div className="relative min-h-dvh bg-[#0E130F] text-[#F3ECE0]">
      <main
        inert={!opened}
        className="grid min-h-dvh grid-cols-1 lg:h-dvh lg:overflow-hidden lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]"
      >
        <section aria-label="Sunflower bouquet" className="min-h-0">
          <SunflowerBouquet started={opened} />
        </section>

        <ScrollableMessage
          letter={letter}
          revealed={opened}
          headingRef={headingRef}
        />
      </main>

      <MusicPlayer ref={musicRef} visible={opened} />

      <div
        data-opened={opened}
        inert={opened}
        className="keepsake-curtain fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0E130F] px-5 text-center"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, #F4BA3B 0%, rgba(201, 122, 26, 0.24) 45%, transparent 72%)",
          }}
        />

        <div className="relative z-10 flex w-full max-w-[390px] flex-col items-center">
          <button
            type="button"
            onClick={handleOpen}
            aria-label={`Break the wax seal and open your gift for ${letter.recipient}`}
            className="envelope-trigger pressable group relative w-full cursor-pointer rounded-[6px] border border-[#4D3B2A] bg-gradient-to-b from-[#33271D] to-[#231B14] text-left shadow-[0_28px_70px_rgba(0,0,0,0.65)] overflow-hidden"
          >
            <span aria-hidden="true" className="paper-grain absolute inset-0" />

            {/* Subtle tucked cream stationery edge peeking under the flap */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-2.5 h-3 rounded-t-[2px] bg-[#F4EDE0]/90 shadow-sm"
            />

            {/* Folded envelope geometric seams */}
            <svg
              aria-hidden="true"
              viewBox="0 0 390 250"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {/* Side & bottom kraft fold shading */}
              <polygon points="0,250 195,128 390,250" fill="rgba(16, 11, 7, 0.28)" />
              <line x1="0" y1="250" x2="152" y2="146" stroke="rgba(235, 206, 168, 0.14)" strokeWidth="1" />
              <line x1="390" y1="250" x2="238" y2="146" stroke="rgba(235, 206, 168, 0.14)" strokeWidth="1" />
            </svg>

            {/* Upper triangular flap that lifts gently on open */}
            <div className="envelope-flap relative z-10">
              <svg
                aria-hidden="true"
                viewBox="0 0 390 142"
                preserveAspectRatio="none"
                className="block h-[132px] sm:h-[142px] w-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.42)]"
              >
                <defs>
                  <linearGradient id="kraftFlap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3E3024" />
                    <stop offset="100%" stopColor="#2B2118" />
                  </linearGradient>
                </defs>
                <polygon
                  points="0,0 390,0 195,134"
                  fill="url(#kraftFlap)"
                  stroke="rgba(235, 206, 168, 0.2)"
                  strokeWidth="1"
                />
              </svg>

              {/* Embossed amber wax seal medallion resting at the flap point */}
              <div className="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2">
                <span className="wax-seal pressable flex h-[66px] w-[66px] items-center justify-center rounded-full">
                  <span
                    className={`flex h-[52px] w-[52px] items-center justify-center rounded-full border border-[#F8D394]/40 font-display font-medium whitespace-nowrap text-[#FFF2D4] ${
                      letter.monogram.length > 2 ? "text-[13px] tracking-[-0.03em]" : "text-2xl"
                    }`}
                  >
                    {letter.monogram}
                  </span>
                </span>
              </div>
            </div>

            {/* Envelope addressing block below the wax seal */}
            <div className="relative z-0 flex flex-col items-center px-6 pt-12 pb-8 text-center">
              <p className="text-xs text-[#C7B8A1]">{letter.occasion}</p>
              <h2 className="font-display mt-1.5 text-3xl sm:text-[34px] font-normal tracking-[-0.02em] text-[#F5EFE2]">
                For {letter.recipient}
              </h2>
              <p className="mt-2.5 max-w-[26ch] text-xs leading-relaxed text-[#A99B87]">
                Sunflowers, a letter, and your song waiting inside.
              </p>
            </div>
          </button>

          <p className="mt-5 text-xs text-[#A9A292]">Tap the seal to open</p>
        </div>
      </div>
    </div>
  );
}
