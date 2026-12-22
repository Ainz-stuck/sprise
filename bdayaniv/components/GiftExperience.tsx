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
        aria-hidden={!opened}
        className="grid min-h-dvh grid-cols-1 lg:h-dvh lg:overflow-hidden lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]"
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
        aria-hidden={opened}
        className="keepsake-curtain fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0E130F] px-6 text-center"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, #F4BA3B 0%, rgba(201, 122, 26, 0.25) 45%, transparent 72%)",
          }}
        />

        <div className="relative z-10 flex max-w-md flex-col items-center">
          <p className="text-sm text-[#A9A292]">{letter.occasion}</p>
          <h2 className="font-display mt-3 text-4xl sm:text-5xl font-normal tracking-[-0.02em] text-[#F3ECE0]">
            For {letter.recipient}
          </h2>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#A9A292]">
            A bouquet of sunflowers, a letter, and your song waiting inside.
          </p>

          <button
            type="button"
            tabIndex={opened ? -1 : 0}
            onClick={handleOpen}
            className="pressable hover-gold mt-8 rounded-full bg-[#F4BA3B] px-7 py-3 text-sm font-medium text-[#0E130F]"
          >
            Open your gift
          </button>
        </div>
      </div>
    </div>
  );
}
