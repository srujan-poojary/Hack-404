"use client";

import React, { useEffect, useRef, useState } from "react";
import { Crosshair, Ghost, Radio, Trophy, X } from "lucide-react";
import { sound } from "@/lib/audio";
import { ArcadeCabinetTaskDef } from "./arcadeLayout";

interface ArcadeCabinetGamesProps {
  machine: ArcadeCabinetTaskDef;
  onComplete: () => void;
  onClose: () => void;
}

/**
 * Interactive 1994 CRT screen overlay presenting a distinct haunted mini-game
 * for each of the 3 glowing hero arcade cabinets (`0`: Claw Crane, `1`: Polybius
 * Exorcism Frequency Lock, `2`: Phantom Blaster Light-Gun).
 */
export const ArcadeCabinetGames: React.FC<ArcadeCabinetGamesProps> = ({
  machine,
  onComplete,
  onClose,
}) => {
  // ---- TASK 0: CURSED CLAW CRANE ----
  const [clawX, setClawX] = useState(22);
  const [clawState, setClawState] = useState<"aiming" | "dropping" | "miss" | "won">("aiming");
  const tokenX = 66;

  // ---- TASK 1: POLYBIUS FREQUENCY LOCK ----
  const [needle, setNeedle] = useState(15);
  const [locks, setLocks] = useState(0);
  const [polyFeedback, setPolyFeedback] = useState("ALIGN PULSE INSIDE CYAN WINDOW");
  const dirRef = useRef(1);

  // ---- TASK 2: PHANTOM BLASTER SHOOTER ----
  const [phantomsShot, setPhantomsShot] = useState(0);
  const [ghostPos, setGhostPos] = useState({ x: 48, y: 42 });

  // Animate Claw sway or Polybius sweep cleanly
  useEffect(() => {
    if (machine.id === 1) {
      let anim = 0;
      let prev = performance.now();
      const tick = () => {
        anim = requestAnimationFrame(tick);
        const now = performance.now();
        const dt = Math.min((now - prev) * 0.001, 0.05);
        prev = now;
        setNeedle((val) => {
          let next = val + dirRef.current * dt * 82;
          if (next >= 94) {
            next = 94;
            dirRef.current = -1;
          } else if (next <= 6) {
            next = 6;
            dirRef.current = 1;
          }
          return next;
        });
      };
      anim = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(anim);
    }

    if (machine.id === 2) {
      const iv = setInterval(() => {
        setGhostPos({
          x: 16 + Math.random() * 68,
          y: 18 + Math.random() * 58,
        });
      }, 1350);
      return () => clearInterval(iv);
    }
  }, [machine.id]);

  // Keep fresh key handler reference without re-binding listener at 60fps
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandlerRef.current = (e: KeyboardEvent) => {
    if (e.code === "Escape") {
      onClose();
      return;
    }
    if (machine.id === 0 && clawState === "aiming") {
      if (e.code === "KeyA" || e.code === "ArrowLeft") {
        setClawX((x) => Math.max(14, x - 6));
      } else if (e.code === "KeyD" || e.code === "ArrowRight") {
        setClawX((x) => Math.min(86, x + 6));
      } else if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        handleDropClaw();
      }
    } else if (machine.id === 1 && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      handleLockPulse();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleDropClaw = () => {
    if (clawState !== "aiming") return;
    setClawState("dropping");
    sound.playClawDropChime();
    const hit = Math.abs(clawX - tokenX) <= 16;
    setTimeout(() => {
      if (hit) {
        setClawState("won");
        sound.playPowerSurge();
        setTimeout(onComplete, 700);
      } else {
        setClawState("miss");
        sound.playHauntedChiptuneGlitch();
        setTimeout(() => setClawState("aiming"), 650);
      }
    }, 550);
  };

  const handleLockPulse = () => {
    if (locks >= 3) return;
    if (needle >= 33 && needle <= 67) {
      const next = locks + 1;
      setLocks(next);
      sound.playHauntedChiptuneGlitch();
      if (next >= 3) {
        setPolyFeedback("SIGNAL PURGED — CARTRIDGE EXORCISED!");
        sound.playPowerSurge();
        setTimeout(onComplete, 650);
      } else {
        setPolyFeedback(`FREQUENCY LOCKED (${next}/3) — KEEP GOING!`);
      }
    } else {
      sound.playFlashlightClick();
      setPolyFeedback("MISSED WINDOW! TIME IT INSIDE CYAN ZONE");
    }
  };

  const handleShootPhantom = () => {
    if (phantomsShot >= 5) return;
    const next = phantomsShot + 1;
    setPhantomsShot(next);
    sound.playFlashlightClick();
    setGhostPos({
      x: 16 + Math.random() * 68,
      y: 18 + Math.random() * 58,
    });
    if (next >= 5) {
      sound.playPowerSurge();
      setTimeout(onComplete, 650);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 font-mono"
      data-testid={`cabinet-minigame-${machine.id}`}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border-2 bg-[#070512] p-5 shadow-[0_0_50px_rgba(34,211,238,0.28)]"
        style={{ borderColor: machine.accentCss }}
      >
        {/* Cabinet CRT Header */}
        <div className="flex items-center justify-between border-b border-white/15 pb-3 mb-4">
          <div>
            <p className="text-[10px] tracking-widest uppercase text-slate-400">
              {machine.code}
            </p>
            <h2
              className="text-lg font-bold tracking-wider"
              style={{ color: machine.accentCss }}
            >
              {machine.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/15 text-xs text-slate-300 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            STEP BACK
          </button>
        </div>

        {/* TASK 0: CLAW MINI-GAME */}
        {machine.id === 0 && (
          <div className="space-y-4">
            <div className="relative h-56 rounded-xl border border-cyan-500/35 bg-[#040914] overflow-hidden">
              {/* CRT scanline texture */}
              <div
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.6) 4px)",
                }}
              />
              {/* Crane track & pincer */}
              <div className="absolute top-3 inset-x-4 h-1.5 bg-slate-700 rounded" />
              <div
                className="absolute top-3 -translate-x-1/2 flex flex-col items-center transition-all duration-200"
                style={{ left: `${clawX}%` }}
              >
                <div
                  className="w-1 bg-cyan-400 transition-all duration-500"
                  style={{
                    height:
                      clawState === "dropping" || clawState === "won"
                        ? "118px"
                        : "34px",
                  }}
                />
                <div className="w-8 h-5 border-2 border-cyan-300 border-t-0 rounded-b-lg" />
              </div>

              {/* Target Golden 404 Token */}
              <div
                className="absolute bottom-6 -translate-x-1/2 flex flex-col items-center gap-1 transition-all duration-500"
                style={{
                  left: `${tokenX}%`,
                  bottom: clawState === "won" ? "135px" : "24px",
                }}
              >
                <div className="w-10 h-10 rounded-full bg-yellow-400 border-2 border-amber-200 shadow-[0_0_20px_rgba(250,204,21,0.75)] flex items-center justify-center text-[10px] font-black text-black">
                  404
                </div>
                <span className="text-[10px] text-amber-300 font-bold">
                  CURSED TOKEN
                </span>
              </div>

              {/* Creepy ghost silhouette floating inside tank */}
              <Ghost className="absolute left-6 bottom-8 w-10 h-10 text-cyan-400/35 animate-pulse" />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setClawX((x) => Math.max(14, x - 12))}
                  className="px-4 py-2 rounded-lg border border-cyan-500/40 bg-cyan-950/60 hover:bg-cyan-900/70 text-cyan-200 text-xs font-bold cursor-pointer"
                >
                  ← LEFT [A]
                </button>
                <button
                  type="button"
                  onClick={() => setClawX((x) => Math.min(86, x + 12))}
                  className="px-4 py-2 rounded-lg border border-cyan-500/40 bg-cyan-950/60 hover:bg-cyan-900/70 text-cyan-200 text-xs font-bold cursor-pointer"
                >
                  RIGHT [D] →
                </button>
              </div>
              <button
                type="button"
                onClick={handleDropClaw}
                className="px-5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold tracking-wider cursor-pointer"
              >
                {clawState === "won"
                  ? "TOKEN GRABBED!"
                  : clawState === "miss"
                  ? "MISSED — TRY AGAIN"
                  : "DROP CLAW [SPACE]"}
              </button>
            </div>
          </div>
        )}

        {/* TASK 1: POLYBIUS CRT EXORCISM LOCK */}
        {machine.id === 1 && (
          <div className="space-y-4">
            <div className="relative h-48 rounded-xl border border-fuchsia-500/40 bg-[#12041d] p-5 flex flex-col justify-between overflow-hidden">
              <div className="flex items-center justify-between text-xs text-fuchsia-300">
                <span className="flex items-center gap-1.5 font-bold">
                  <Radio className="w-4 h-4 animate-pulse" />
                  LOCKS COMPLETED: {locks} / 3
                </span>
                <span className="text-cyan-300">404 Hz CARRIER</span>
              </div>

              {/* Frequency Track */}
              <div className="relative h-10 rounded-lg bg-black/80 border border-white/15 overflow-hidden">
                {/* Target Cyan Safe Window (33%..67%) */}
                <div
                  className="absolute inset-y-0 bg-cyan-500/25 border-x-2 border-cyan-400"
                  style={{ left: "33%", width: "34%" }}
                />
                {/* Moving Needle */}
                <div
                  className="absolute inset-y-0 w-1.5 -translate-x-1/2 bg-fuchsia-400 shadow-[0_0_12px_#e879f9]"
                  style={{ left: `${needle}%` }}
                />
              </div>

              <p className="text-center text-xs font-bold tracking-wider text-fuchsia-200">
                {polyFeedback}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLockPulse}
              className="w-full py-2.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 text-xs font-extrabold tracking-widest cursor-pointer"
            >
              LOCK EXORCISM PULSE [SPACE]
            </button>
          </div>
        )}

        {/* TASK 2: PHANTOM BLASTER SHOOTER */}
        {machine.id === 2 && (
          <div className="space-y-4">
            <div className="relative h-56 rounded-xl border border-amber-500/40 bg-[#0d0803] overflow-hidden cursor-crosshair">
              <div className="absolute top-3 left-4 right-4 flex justify-between text-xs text-amber-300 font-bold pointer-events-none">
                <span className="flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4" />
                  PHANTOMS BANISHED: {phantomsShot} / 5
                </span>
                <span>CLICK TARGET TO BLAST</span>
              </div>

              {phantomsShot < 5 ? (
                <button
                  type="button"
                  onClick={handleShootPhantom}
                  data-testid="phantom-target-btn"
                  className="absolute -translate-x-1/2 -translate-y-1/2 p-3 rounded-full bg-amber-500/20 border-2 border-amber-400 text-amber-300 hover:scale-110 transition-transform shadow-[0_0_24px_rgba(245,158,11,0.6)] cursor-crosshair"
                  style={{ left: `${ghostPos.x}%`, top: `${ghostPos.y}%` }}
                >
                  <Ghost className="w-8 h-8 animate-bounce" />
                </button>
              ) : (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-emerald-300 font-bold">
                  <Trophy className="w-10 h-10" />
                  <span>HIGH SCORE EXORCISED!</span>
                </div>
              )}
            </div>

            <p className="text-center text-[11px] text-amber-200/80">
              Click each glitching 404 phantom on the CRT screen to purge Machine 03.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
