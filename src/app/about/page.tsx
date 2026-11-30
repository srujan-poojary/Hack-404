import Link from "next/link";
import { Users, ArrowLeft } from "lucide-react";
import MatrixRain from "@/components/MatrixRain";

export default function AboutPage() {
  return (
    <div className="relative min-h-screen bg-[#040404] text-white p-6 sm:p-12 flex flex-col justify-between">
      <MatrixRain opacity={0.15} />

      <header className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between border-b border-zinc-800 pb-4">
        <Link href="/" className="inline-flex items-center gap-2 font-mono text-xs text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Nexus</span>
        </Link>
        <span className="font-mono text-xs text-emerald-400">SECTOR: /about</span>
      </header>

      <main className="relative z-10 w-full max-w-4xl mx-auto my-auto py-8">
        <div className="inline-flex items-center gap-2 text-amber-400 font-mono text-xs mb-3">
          <Users className="w-4 h-4" />
          <span>PERSONNEL DOSSIER</span>
        </div>
        <h1 className="font-mono text-3xl sm:text-5xl font-black mb-4">The Resistance</h1>
        <p className="font-mono text-sm text-zinc-400 mb-8 max-w-xl">
          Engineered for the haX.baby 404 Hackathon. Building an unforgettable 404 error experience bridging two worlds: Haunted & Cute.
        </p>

        <div className="p-6 rounded-xl bg-zinc-900/60 border border-zinc-800 font-mono text-xs text-zinc-300 space-y-3">
          <div className="flex justify-between border-b border-zinc-800 pb-2">
            <span className="text-zinc-500">PROJECT</span>
            <span className="text-white font-bold">Construct 404: The Matrix Standoff</span>
          </div>
          <div className="flex justify-between border-b border-zinc-800 pb-2">
            <span className="text-zinc-500">DUAL WORLDS</span>
            <span className="text-emerald-400 font-bold">Red Pill (Haunted) vs. Blue Pill (Cute)</span>
          </div>
          <div className="flex justify-between border-b border-zinc-800 pb-2">
            <span className="text-zinc-500">EVENT</span>
            <span className="text-white">haX.baby 404 Hackathon (Nov 29–30, 2026)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">COMPLIANCE</span>
            <span className="text-emerald-400">HTTP 404 Verified · Mobile Ready · Accessible</span>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-4xl mx-auto font-mono text-xs text-zinc-600 border-t border-zinc-900 pt-4">
        HAX.BABY SUBMISSION // ALL RIGHTS RESERVED
      </footer>
    </div>
  );
}
