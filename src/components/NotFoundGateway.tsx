"use client";

import { useState, useEffect, useRef } from "react";
import MorpheusStandoff from "@/components/MorpheusStandoff";
import ArcadeWorld from "@/components/ArcadeWorld";
import BunkerWorld from "@/components/BunkerWorld";
import { PillClickPoint } from "@/components/ThreeDRealPills";
import { sound } from "@/lib/audio";

function PortalReveal({
  origin,
  accent,
  children,
}: {
  origin: PillClickPoint;
  accent: "blue" | "red";
  children: React.ReactNode;
}) {
  const [settled, setSettled] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();
    const duration = 1150;
    const maxR =
      Math.hypot(
        Math.max(origin.x, window.innerWidth - origin.x),
        Math.max(origin.y, window.innerHeight - origin.y)
      ) + 64;

    const tick = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      // Smooth exponential bloom outward from exact clicked spot
      const eased = 1 - Math.pow(1 - t, 3.2);
      const r = maxR * eased;

      if (containerRef.current) {
        if (t >= 1) {
          containerRef.current.style.clipPath = "none";
        } else {
          containerRef.current.style.clipPath = `circle(${r.toFixed(1)}px at ${origin.x}px ${origin.y}px)`;
        }
      }

      if (ringRef.current) {
        if (t >= 1) {
          ringRef.current.style.opacity = "0";
        } else {
          const diameter = r * 2;
          ringRef.current.style.width = `${diameter.toFixed(1)}px`;
          ringRef.current.style.height = `${diameter.toFixed(1)}px`;
          ringRef.current.style.opacity = ((1 - t) * 0.75).toFixed(3);
        }
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setSettled(true);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [origin]);

  const borderGlow =
    accent === "blue"
      ? "border-cyan-400/80 shadow-[0_0_40px_rgba(6,182,212,0.7),inset_0_0_30px_rgba(6,182,212,0.4)]"
      : "border-red-500/80 shadow-[0_0_40px_rgba(239,68,68,0.7),inset_0_0_30px_rgba(239,68,68,0.4)]";

  return (
    <div className="relative w-full min-h-screen bg-[#000000] overflow-hidden">
      <div
        ref={containerRef}
        className="w-full min-h-screen"
        style={{
          clipPath: settled ? "none" : `circle(0px at ${origin.x}px ${origin.y}px)`,
        }}
      >
        {children}
      </div>

      {!settled && (
        <div
          ref={ringRef}
          className={`fixed pointer-events-none z-50 rounded-full border-2 -translate-x-1/2 -translate-y-1/2 ${borderGlow}`}
          style={{
            left: `${origin.x}px`,
            top: `${origin.y}px`,
            width: "0px",
            height: "0px",
          }}
        />
      )}
    </div>
  );
}

export default function NotFoundGateway() {
  const [activeWorld, setActiveWorld] = useState<"standoff" | "arcade" | "vault">("standoff");
  const [portalOrigin, setPortalOrigin] = useState<PillClickPoint>({ x: 400, y: 400 });

  return (
    <div className="relative min-h-screen bg-[#000000] text-white overflow-hidden">
      {activeWorld === "standoff" && (
        <MorpheusStandoff
          onSelectPill={(pill, clickPoint) => {
            setPortalOrigin(clickPoint);
            if (pill === "blue") {
              setActiveWorld("arcade");
            } else {
              setActiveWorld("vault");
            }
          }}
        />
      )}

      {activeWorld === "arcade" && (
        <PortalReveal origin={portalOrigin} accent="blue">
          <ArcadeWorld
            onBackToMorpheus={() => {
              sound.resetVoice();
              setActiveWorld("standoff");
            }}
            suggestedRoute="/"
          />
        </PortalReveal>
      )}

      {activeWorld === "vault" && (
        <PortalReveal origin={portalOrigin} accent="red">
          <BunkerWorld
            onBackToMorpheus={() => {
              sound.resetVoice();
              setActiveWorld("standoff");
            }}
            suggestedRoute="/"
          />
        </PortalReveal>
      )}
    </div>
  );
}
