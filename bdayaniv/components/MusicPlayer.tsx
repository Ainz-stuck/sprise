"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export interface MusicPlayerHandle {
  startWithFade: () => void;
}

interface MusicPlayerProps {
  visible: boolean;
}

const TARGET_VOLUME = 0.65;
const FADE_DURATION_MS = 2000;

export function computeFadeVolume(
  now: number,
  start: number,
  durationMs: number,
  targetVolume: number
): number {
  if (!Number.isFinite(now) || !Number.isFinite(start) || durationMs <= 0) {
    return 0;
  }
  const progress = Math.max(0, Math.min(1, (now - start) / durationMs));
  return Math.max(0, Math.min(1, progress * targetVolume));
}

const MusicPlayer = forwardRef<MusicPlayerHandle, MusicPlayerProps>(
  function MusicPlayer({ visible }, ref) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const fadeRafRef = useRef<number | null>(null);

    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isMissing, setIsMissing] = useState(false);

    const cancelFade = () => {
      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }
    };

    const fadeVolumeIn = (audio: HTMLAudioElement) => {
      cancelFade();
      audio.volume = 0;
      let start: number | null = null;
      const step = (now: number) => {
        if (start === null) start = now;
        audio.volume = computeFadeVolume(now, start, FADE_DURATION_MS, TARGET_VOLUME);
        if (now - start < FADE_DURATION_MS && !audio.paused) {
          fadeRafRef.current = requestAnimationFrame(step);
        } else {
          fadeRafRef.current = null;
        }
      };
      fadeRafRef.current = requestAnimationFrame(step);
    };

    const startPlayback = () => {
      const audio = audioRef.current;
      if (!audio || isMissing) return;
      // Catch 404s that occurred before React hydrated the onError listener.
      if (audio.error) {
        setIsMissing(true);
        return;
      }
      audio.muted = isMuted;
      if (!isMuted) {
        audio.volume = 0;
      }
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            if (!audio.muted) {
              fadeVolumeIn(audio);
            }
          })
          .catch(() => {
            setIsPlaying(false);
            if (audio.error) {
              setIsMissing(true);
            }
          });
      }
    };

    useImperativeHandle(ref, () => ({
      startWithFade: startPlayback,
    }));

    useEffect(() => {
      return () => {
        cancelFade();
      };
    }, []);

    const togglePlay = () => {
      const audio = audioRef.current;
      if (!audio || isMissing) return;
      if (audio.paused) {
        startPlayback();
      } else {
        cancelFade();
        audio.pause();
        setIsPlaying(false);
      }
    };

    const toggleMute = () => {
      const audio = audioRef.current;
      if (!audio || isMissing) return;
      const next = !isMuted;
      audio.muted = next;
      // Restore volume if muted before the initial fade-in ran.
      if (!next && audio.volume === 0) {
        if (audio.paused) {
          audio.volume = TARGET_VOLUME;
        } else {
          fadeVolumeIn(audio);
        }
      }
      setIsMuted(next);
    };

    return (
      <>
        <audio
          ref={audioRef}
          src="/audio/cinderella.mp3"
          loop
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => {
            cancelFade();
            setIsPlaying(false);
            setIsMissing(true);
          }}
        />

        {visible && (
          <aside
            aria-label="Background music"
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] lg:bottom-7 lg:left-7 lg:right-auto z-30 flex items-center gap-2.5 sm:gap-3 rounded-full border border-[#2C3026] bg-[#171B15]/95 px-3 py-1.5 sm:px-4 sm:py-2 shadow-lg backdrop-blur-sm"
          >
            <div
              aria-hidden="true"
              className={`flex h-3.5 items-end gap-[3px] ${
                isPlaying && !isMuted ? "eq-playing" : ""
              }`}
            >
              <span className="eq-bar w-[2.5px] h-full rounded-full bg-[#F4BA3B]" />
              <span className="eq-bar w-[2.5px] h-full rounded-full bg-[#F4BA3B]" />
              <span className="eq-bar w-[2.5px] h-full rounded-full bg-[#F4BA3B]" />
            </div>

            <div className="leading-tight pr-0.5 sm:pr-1">
              <p className="text-xs font-medium text-[#F3ECE0]">Cinderella</p>
              <p className="text-[11px] text-[#A9A292]">
                {isMissing ? "Add cinderella.mp3 to play" : "Mac Miller"}
              </p>
            </div>

            {!isMissing && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause Cinderella" : "Play Cinderella"}
                  className="pressable hover-subtle inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded-full border border-[#2C3026] text-[#F3ECE0]"
                >
                  {isPlaying ? (
                    <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                      <rect x="2" y="1.5" width="3" height="9" rx="0.8" />
                      <rect x="7" y="1.5" width="3" height="9" rx="0.8" />
                    </svg>
                  ) : (
                    <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                      <path d="M3 1.75L10.25 6L3 10.25V1.75Z" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Unmute music" : "Mute music"}
                  className="pressable hover-subtle inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded-full border border-[#2C3026] text-[#A9A292]"
                >
                  {isMuted ? (
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2.5 6v4h3l3.5 3V3L5.5 6h-3z" />
                      <path d="M11.5 6l3 4M14.5 6l-3 4" />
                    </svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2.5 6v4h3l3.5 3V3L5.5 6h-3z" />
                      <path d="M11.5 5.5a3.5 3.5 0 010 5" />
                      <path d="M13.3 3.8a6 6 0 010 8.4" />
                    </svg>
                  )}
                </button>
              </div>
            )}
          </aside>
        )}
      </>
    );
  }
);

export default MusicPlayer;
