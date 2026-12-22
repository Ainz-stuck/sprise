"use client";

import { useEffect, useRef, useState } from "react";
import type { KeepsakeLetter } from "@/lib/letter";
import SunflowerBouquet from "@/components/SunflowerBouquet";
import ScrollableMessage from "@/components/ScrollableMessage";
import MusicPlayer, { type MusicPlayerHandle } from "@/components/MusicPlayer";

interface GiftExperienceProps {
  letter: KeepsakeLetter;
}

// Romantic keepsake lock date: October 25, 2024 (MMDDYY)
const UNLOCK_PIN = "102524";

export function normalizePin(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 6);
}

export function isValidUnlockPin(raw: string): boolean {
  return normalizePin(raw) === UNLOCK_PIN;
}

const PIN_GROUPS: Array<{ label: string; indices: [number, number] }> = [
  { label: "MM", indices: [0, 1] },
  { label: "DD", indices: [2, 3] },
  { label: "YY", indices: [4, 5] },
];

export default function GiftExperience({ letter }: GiftExperienceProps) {
  const [opened, setOpened] = useState(false);
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinFocused, setPinFocused] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isShaking, setIsShaking] = useState(false);

  const musicRef = useRef<MusicPlayerHandle>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const unlockGift = () => {
    if (opened) return;
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    setErrorMsg("");
    setOpened(true);
    // Dismiss mobile keyboard smoothly as the bouquet blooms.
    pinInputRef.current?.blur();
    // Trigger playback synchronously inside the user gesture for Safari/iOS autoplay compliance.
    musicRef.current?.startWithFade();
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
  };

  const handleSealTap = () => {
    if (opened) return;
    setPinPromptOpen(true);
    requestAnimationFrame(() => {
      pinInputRef.current?.focus();
    });
  };

  const handlePinChange = (rawValue: string) => {
    if (opened) return;
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }

    const next = normalizePin(rawValue);
    setPin(next);
    if (errorMsg) setErrorMsg("");
    if (isShaking) setIsShaking(false);

    if (next.length === 6) {
      if (isValidUnlockPin(next)) {
        unlockGift();
      } else {
        setErrorMsg("Not quite — try the day we started");
        setIsShaking(true);
        clearTimerRef.current = window.setTimeout(() => {
          setPin("");
          setIsShaking(false);
          clearTimerRef.current = null;
        }, 420);
      }
    }
  };

  const activeSlot = Math.min(pin.length, 5);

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
          <div className="envelope-trigger relative w-full rounded-[6px] border border-[#4D3B2A] bg-gradient-to-b from-[#33271D] to-[#231B14] text-left shadow-[0_28px_70px_rgba(0,0,0,0.65)] overflow-hidden">
            <span aria-hidden="true" className="paper-grain absolute inset-0" />

            {/* Folded envelope geometric seams */}
            <svg
              aria-hidden="true"
              viewBox="0 0 390 250"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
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
                className="block h-[126px] sm:h-[138px] w-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.42)]"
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

            {/* Envelope addressing block */}
            <div className="relative z-10 flex flex-col items-center px-6 pt-12 pb-7 text-center">
              <p className="text-xs text-[#C7B8A1]">{letter.occasion}</p>
              <h2 className="font-display mt-1.5 text-3xl sm:text-[34px] font-normal tracking-[-0.02em] text-[#F5EFE2]">
                For {letter.recipient}
              </h2>

              {pinPromptOpen && (
                <div className="pin-panel mt-5 w-full border-t border-[#EBCFA8]/15 pt-4">
                  <p className="text-xs text-[#C7B8A1]">The day we started</p>

                  <div
                    className={`relative mt-3 flex items-start justify-center gap-2 ${
                      isShaking ? "pin-shake" : ""
                    }`}
                  >
                    {/* Single native numeric input overlaid across the 6 slots for smooth mobile & paste entry */}
                    <input
                      ref={pinInputRef}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="one-time-code"
                      aria-label="Enter the 6-digit date we started in MMDDYY format"
                      value={pin}
                      onChange={(e) => handlePinChange(e.target.value)}
                      onFocus={() => setPinFocused(true)}
                      onBlur={() => setPinFocused(false)}
                      maxLength={10}
                      autoFocus
                      className="absolute inset-0 z-20 h-full w-full cursor-text opacity-0"
                    />

                    {PIN_GROUPS.map((group, gIdx) => (
                      <div key={group.label} className="flex items-start gap-2">
                        <div className="flex flex-col items-center">
                          <div className="flex items-center gap-1.5">
                            {group.indices.map((slotIdx) => {
                              const digit = pin[slotIdx] ?? "";
                              const isCurrent = pinFocused && slotIdx === activeSlot && !digit;
                              return (
                                <span
                                  key={slotIdx}
                                  aria-hidden="true"
                                  className={`flex h-10 w-8 sm:h-11 sm:w-9 items-center justify-center rounded-[4px] border font-display text-lg transition-colors duration-150 ${
                                    isCurrent
                                      ? "border-[#F4BA3B] bg-[#F4BA3B]/12 text-[#FFF2D4]"
                                      : digit
                                        ? "border-[#D6A665]/60 bg-[#1B140E]/75 text-[#F5EFE2]"
                                        : "border-[#EBCFA8]/22 bg-[#1B140E]/55 text-[#A99B87]"
                                  }`}
                                >
                                  {digit ||
                                    (isCurrent ? (
                                      <span className="pin-caret h-4 w-[1.5px] rounded-full bg-[#F4BA3B]" />
                                    ) : null)}
                                </span>
                              );
                            })}
                          </div>
                          <span className="mt-1.5 text-[10px] tracking-[0.08em] text-[#A99B87]/80">
                            {group.label}
                          </span>
                        </div>

                        {gIdx < PIN_GROUPS.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="pt-2.5 text-sm text-[#A99B87]/55 select-none"
                          >
                            /
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <p
                    role="status"
                    aria-live="polite"
                    className="mt-2 min-h-[1rem] text-[11px] text-[#E38B64]"
                  >
                    {errorMsg}
                  </p>
                </div>
              )}
            </div>

            {/* Full-envelope semantic trigger before the PIN tray opens (unmounted once PIN is open) */}
            {!pinPromptOpen && (
              <button
                type="button"
                onClick={handleSealTap}
                aria-label={`Tap the wax seal to unlock your gift for ${letter.recipient}`}
                className="pressable absolute inset-0 z-20 cursor-pointer rounded-[6px]"
              />
            )}
          </div>

          <p className="mt-5 text-xs text-[#A9A292]">
            {pinPromptOpen ? "Enter the 6-digit date to break the seal" : "Tap the seal to unlock"}
          </p>
        </div>
      </div>
    </div>
  );
}
