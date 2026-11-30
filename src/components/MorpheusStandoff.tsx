"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { sound } from "@/lib/audio";
import ThreeDRealPills, { PillClickPoint } from "@/components/ThreeDRealPills";

interface MorpheusStandoffProps {
  onSelectPill?: (pill: "blue" | "red", clickPoint: PillClickPoint) => void;
}

type TransitionPhase = "idle" | "speaking" | "consuming" | "blackout";

export default function MorpheusStandoff({ onSelectPill }: MorpheusStandoffProps) {
  const [emerged, setEmerged] = useState(false);
  const [showPills, setShowPills] = useState(false);
  const [showSubtitle, setShowSubtitle] = useState(false);
  const [hoveredPill, setHoveredPill] = useState<"blue" | "red" | null>(null);
  const [selectedPill, setSelectedPill] = useState<"blue" | "red" | null>(null);
  const [clickOrigin, setClickOrigin] = useState<PillClickPoint | null>(null);
  const [transitionPhase, setTransitionPhase] = useState<TransitionPhase>("idle");

  const darknessOverlayRef = useRef<HTMLDivElement | null>(null);
  const onSelectPillRef = useRef(onSelectPill);
  onSelectPillRef.current = onSelectPill;

  useEffect(() => {
    sound.isMuted = false;
    sound.resetVoice();
    sound.preloadMorpheusAudio();
    let mounted = true;
    let voiceBlocked = false;
    let pillsUnlocked = false;
    let blockedFallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const unlockPills = () => {
      if (!mounted || pillsUnlocked) return;
      pillsUnlocked = true;
      if (blockedFallbackTimer) {
        clearTimeout(blockedFallbackTimer);
        blockedFallbackTimer = null;
      }
      setShowPills(true);
    };

    const gestureEvents = [
      "pointerdown",
      "pointermove",
      "mousemove",
      "keydown",
      "touchstart",
      "wheel",
    ] as const;

    const removeGestureListeners = () => {
      gestureEvents.forEach((evt) =>
        window.removeEventListener(evt, unlockOnGesture)
      );
    };

    let tryingUnlock = false;
    const unlockOnGesture = async () => {
      if (!mounted || tryingUnlock) return;
      if (voiceBlocked) {
        tryingUnlock = true;
        const played = await sound.playMorpheusVoice(true, unlockPills);
        tryingUnlock = false;
        if (played) {
          voiceBlocked = false;
          if (blockedFallbackTimer) {
            clearTimeout(blockedFallbackTimer);
            blockedFallbackTimer = null;
          }
          sound.init();
          removeGestureListeners();
        }
      } else {
        sound.init();
        removeGestureListeners();
      }
    };

    // Start opening dialogue immediately on mount (zero delay preserves navigation activation)
    (async () => {
      if (!mounted) return;
      const started = await sound.playMorpheusVoice(true, unlockPills);
      if (started) {
        sound.init();
      } else if (mounted) {
        voiceBlocked = true;
        gestureEvents.forEach((evt) =>
          window.addEventListener(evt, unlockOnGesture, { passive: true })
        );
        blockedFallbackTimer = setTimeout(unlockPills, 3500);
      }
    })();

    const emergeTimer = setTimeout(() => {
      if (mounted) setEmerged(true);
    }, 550);

    const subtitleTimer = setTimeout(() => {
      if (mounted) setShowSubtitle(true);
    }, 1150);

    return () => {
      mounted = false;
      clearTimeout(emergeTimer);
      clearTimeout(subtitleTimer);
      if (blockedFallbackTimer) clearTimeout(blockedFallbackTimer);
      removeGestureListeners();
    };
  }, []);

  // Pill click -> Play dedicated pill voiceover -> Wait until complete -> Darkness converges onto exact click spot
  const handlePillClick = useCallback((type: "blue" | "red", clickPoint: PillClickPoint) => {
    setSelectedPill(type);
    setClickOrigin(clickPoint);
    setTransitionPhase("speaking");
    sound.init();
    sound.playPillSelection(type);

    sound.playPillVoice(type, () => {
      setTransitionPhase("consuming");
    });
  }, []);

  // Darkness Convergence Animation: closes inward from all sides onto exact clickPoint
  useEffect(() => {
    if (transitionPhase !== "consuming" || !clickOrigin || !selectedPill) return;

    let rafId = 0;
    const startTime = performance.now();
    const duration = 1350; // smooth 1.35s convergence inward

    const originX = clickOrigin.x;
    const originY = clickOrigin.y;
    const maxDist =
      Math.hypot(
        Math.max(originX, window.innerWidth - originX),
        Math.max(originY, window.innerHeight - originY)
      ) * 1.16;

    const glowRgb = selectedPill === "blue" ? "6, 182, 212" : "239, 68, 68";

    const tick = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);

      // Smooth cubic acceleration into final consumption at click point
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      const outerR = Math.max(0, maxDist * (1 - eased));
      const innerR = Math.max(0, outerR * 0.55 - 24);
      const ambientDim = Math.min(1, t * t * 0.7 + (t > 0.85 ? (t - 0.85) / 0.15 : 0));
      const haloAlpha = t < 0.9 ? 0.22 * (1 - t * 0.5) : 0.22 * ((1 - t) / 0.1);

      if (darknessOverlayRef.current) {
        if (t >= 1) {
          darknessOverlayRef.current.style.background = "#000000";
        } else {
          darknessOverlayRef.current.style.background = `radial-gradient(
            circle at ${originX}px ${originY}px,
            rgba(0, 0, 0, ${ambientDim.toFixed(3)}) ${innerR.toFixed(1)}px,
            rgba(${glowRgb}, ${haloAlpha.toFixed(3)}) ${Math.max(innerR, outerR * 0.86).toFixed(1)}px,
            rgba(0, 0, 0, 0.97) ${outerR.toFixed(1)}px,
            #000000 ${(outerR + 48).toFixed(1)}px
          )`;
        }
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTransitionPhase("blackout");
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [transitionPhase, clickOrigin, selectedPill]);

  // After total blackout at click point, hand off to portal emergence of next screen
  useEffect(() => {
    if (transitionPhase !== "blackout" || !selectedPill || !clickOrigin) return;
    const timer = setTimeout(() => {
      onSelectPillRef.current?.(selectedPill, clickOrigin);
    }, 120);
    return () => clearTimeout(timer);
  }, [transitionPhase, selectedPill, clickOrigin]);

  return (
    <div className="relative min-h-screen w-full bg-[#000000] text-white overflow-hidden flex flex-col items-center justify-center select-none">

      {/* Main Morpheus Cinematic Canvas (Strictly square so WebGL pills lock 1:1 with palms) */}
      <main className="relative z-10 w-full h-full flex flex-col items-center justify-center my-auto px-4">
        <div className="relative w-[min(92vw,76vh)] max-w-[800px] aspect-square flex items-center justify-center">
          {/* Smooth emergence from pure pitch black */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{
              opacity: emerged ? 1 : 0,
              scale: emerged ? 1 : 0.94,
            }}
            transition={{
              duration: 2.8,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative w-full h-full flex items-center justify-center"
          >
            {/* Layered HD Morpheus Artwork: Transparent-exterior body + animated tilting head on pure pitch black */}
            <div className="relative w-full h-full">
              {/* Layer 1: Coat, shoulders, and open palms (soft bottom fade into #000000) */}
              <div
                className="absolute inset-0 z-10 pointer-events-none"
                style={{
                  maskImage: "linear-gradient(to bottom, black 86%, transparent 99%)",
                  WebkitMaskImage: "linear-gradient(to bottom, black 86%, transparent 99%)",
                }}
              >
                <Image
                  src="/morpheus_body_hd.png"
                  alt="Morpheus"
                  fill
                  priority
                  unoptimized
                  className="object-contain object-center filter contrast-115 brightness-105"
                />
              </div>

              {/* Layer 2: Morpheus's Head (tilts smoothly toward hovered pill once unlocked) */}
              <motion.div
                animate={{
                  rotate:
                    (selectedPill ?? hoveredPill) === "blue"
                      ? -6.5
                      : (selectedPill ?? hoveredPill) === "red"
                      ? 6.5
                      : 0,
                  x:
                    (selectedPill ?? hoveredPill) === "blue"
                      ? -5
                      : (selectedPill ?? hoveredPill) === "red"
                      ? 5
                      : 0,
                  y: (selectedPill ?? hoveredPill) ? 2 : 0,
                }}
                transition={{
                  type: "spring",
                  stiffness: 110,
                  damping: 18,
                  mass: 0.9,
                }}
                style={{ transformOrigin: "50% 38%" }}
                className="absolute inset-0 z-20 pointer-events-none"
              >
                <Image
                  src="/morpheus_head_hd.png"
                  alt=""
                  fill
                  priority
                  unoptimized
                  className="object-contain object-center filter contrast-115 brightness-105"
                />
              </motion.div>

              {/* Real 3D Physical WebGL Pills: rest locked in palm until intro completes, then ignite & float */}
              <ThreeDRealPills
                visible={emerged}
                unlocked={showPills}
                selectedPill={selectedPill}
                onHoverPill={setHoveredPill}
                onSelectPill={handlePillClick}
              />

              {/* Minimal, sleek glass pill info — strictly hidden until hovered or selected */}
              <AnimatePresence>
                {showPills && (hoveredPill === "blue" || selectedPill === "blue") && (
                  <motion.div
                    key="pill-info-blue"
                    initial={{ opacity: 0, y: 8, scale: 0.96, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: 4, scale: 0.98, filter: "blur(3px)" }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute z-40 pointer-events-none -translate-x-1/2 text-center whitespace-nowrap"
                    style={{
                      left: "28.6%",
                      top: "74.5%",
                    }}
                  >
                    <div className="relative px-5 py-2 rounded-full bg-black/60 backdrop-blur-md border border-cyan-400/25 shadow-[0_6px_28px_rgba(6,182,212,0.22)]">
                      <div className="mx-auto mb-1 h-[1px] w-10 bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent" />
                      <span className="block font-mono text-[13px] font-semibold uppercase tracking-[0.22em] text-cyan-100 drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]">
                        Haunted Arcade
                      </span>
                      <span className="block font-mono text-[10px] tracking-[0.16em] uppercase text-cyan-300/65 mt-0.5">
                        Cursed &apos;94
                      </span>
                    </div>
                  </motion.div>
                )}

                {showPills && (hoveredPill === "red" || selectedPill === "red") && (
                  <motion.div
                    key="pill-info-red"
                    initial={{ opacity: 0, y: 8, scale: 0.96, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: 4, scale: 0.98, filter: "blur(3px)" }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute z-40 pointer-events-none -translate-x-1/2 text-center whitespace-nowrap"
                    style={{
                      left: "70.9%",
                      top: "74.5%",
                    }}
                  >
                    <div className="relative px-5 py-2 rounded-full bg-black/60 backdrop-blur-md border border-rose-500/25 shadow-[0_6px_28px_rgba(244,63,94,0.22)]">
                      <div className="mx-auto mb-1 h-[1px] w-10 bg-gradient-to-r from-transparent via-rose-400/80 to-transparent" />
                      <span className="block font-mono text-[13px] font-semibold uppercase tracking-[0.22em] text-rose-100 drop-shadow-[0_0_10px_rgba(244,63,94,0.5)]">
                        Server Vault
                      </span>
                      <span className="block font-mono text-[10px] tracking-[0.16em] uppercase text-rose-300/65 mt-0.5">
                        Dark core
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        {/* Synchronized Morpheus Subtitle */}
        <AnimatePresence mode="wait">
          {showSubtitle && (
            <motion.div
              key={selectedPill ?? "intro"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.7 }}
              className="mt-2 sm:mt-4 text-center max-w-lg px-4 pointer-events-none"
            >
              {selectedPill === "blue" ? (
                <p className="font-mono text-xs sm:text-sm text-cyan-200/80 tracking-wider leading-relaxed">
                  The blue pill.
                  <br />
                  <span className="text-cyan-100 font-semibold">
                    Drift into the cursed arcade, and recover your lost path.
                  </span>
                </p>
              ) : selectedPill === "red" ? (
                <p className="font-mono text-xs sm:text-sm text-rose-200/80 tracking-wider leading-relaxed">
                  The red pill.
                  <br />
                  <span className="text-rose-100 font-semibold">
                    Step into the dark server vault, and restore the fallen core.
                  </span>
                </p>
              ) : (
                <p className="font-mono text-xs sm:text-sm text-zinc-400 tracking-wider leading-relaxed">
                  You have strayed beyond the edge of this world.
                  <br />
                  <span className="text-zinc-200 font-semibold">
                    The path you sought does not exist. Choose your reality.
                  </span>
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Post-Voice Darkness Convergence Overlay: Dimming approaches & consumes exact click spot */}
      {(transitionPhase === "consuming" || transitionPhase === "blackout") && (
        <div
          ref={darknessOverlayRef}
          className="fixed inset-0 z-50 pointer-events-none"
          style={{
            background: transitionPhase === "blackout" ? "#000000" : "transparent",
          }}
        />
      )}
    </div>
  );
}
