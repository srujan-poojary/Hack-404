import Link from "next/link";
import { Terminal, Shield, Cpu, BookOpen, Users, AlertTriangle } from "lucide-react";
import MatrixRain from "@/components/MatrixRain";

export default function HomePage() {
  return (
    <div className="relative min-h-screen bg-[#040404] text-white flex flex-col justify-between p-6 sm:p-12 overflow-hidden select-none">
      <MatrixRain opacity={0.15} />

      {/* Header */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-emerald-400" />
          <span className="font-mono text-sm font-bold tracking-widest text-emerald-400 uppercase">
            NEO-CORP // MATRIX NEXUS
          </span>
        </div>
        <nav className="flex items-center gap-6 font-mono text-xs text-zinc-400">
          <Link href="/products" className="hover:text-emerald-300 transition-colors">Products</Link>
          <Link href="/docs" className="hover:text-emerald-300 transition-colors">Docs</Link>
          <Link href="/about" className="hover:text-emerald-300 transition-colors">About</Link>
        </nav>
      </header>

      {/* Hero */}
      <main className="relative z-10 w-full max-w-5xl mx-auto my-auto py-12 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 font-mono text-xs mb-6">
          <Shield className="w-3.5 h-3.5" />
          <span>SIMULATION OPERATING AT NOMINAL CAPACITY</span>
        </div>

        <h1 className="font-mono text-4xl sm:text-6xl font-black tracking-tight text-white mb-6">
          WELCOME TO <span className="text-emerald-400">THE CONSTRUCT</span>
        </h1>

        <p className="font-mono text-zinc-400 text-sm sm:text-base max-w-2xl leading-relaxed mb-10">
          This is the central gateway of the host platform. Every valid route is mapped. 
          To experience the 404 Hackathon anomaly, intentionally visit any non-existent sector.
        </p>

        {/* Test Anomaly Button */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/test-broken-sector"
            className="flex items-center gap-2 px-6 py-3 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-500/50 text-red-300 font-mono text-sm font-bold shadow-[0_0_20px_rgba(239,68,68,0.2)] transition-all hover:scale-105 active:scale-95"
          >
            <AlertTriangle className="w-4 h-4 text-red-400 animate-pulse" />
            <span>TRIGGER 404 ANOMALY (/test-broken-sector)</span>
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-3xl mt-16 text-left">
          <Link
            href="/products"
            className="p-4 rounded-xl bg-zinc-900/40 hover:bg-zinc-800/60 border border-zinc-800 transition-colors group"
          >
            <Cpu className="w-5 h-5 text-cyan-400 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-mono text-sm font-bold text-zinc-200">Neural Decks</h3>
            <p className="font-mono text-xs text-zinc-500 mt-1">Explore available cybernetic hardware implants.</p>
          </Link>

          <Link
            href="/docs"
            className="p-4 rounded-xl bg-zinc-900/40 hover:bg-zinc-800/60 border border-zinc-800 transition-colors group"
          >
            <BookOpen className="w-5 h-5 text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-mono text-sm font-bold text-zinc-200">System Docs</h3>
            <p className="font-mono text-xs text-zinc-500 mt-1">Inspect construct protocols and API specs.</p>
          </Link>

          <Link
            href="/about"
            className="p-4 rounded-xl bg-zinc-900/40 hover:bg-zinc-800/60 border border-zinc-800 transition-colors group"
          >
            <Users className="w-5 h-5 text-amber-400 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-mono text-sm font-bold text-zinc-200">The Resistance</h3>
            <p className="font-mono text-xs text-zinc-500 mt-1">Meet the operators who survived outside.</p>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between border-t border-zinc-900 pt-4 font-mono text-xs text-zinc-600">
        <span>HAX.BABY 404 HACKATHON // TEAM SUBMISSION</span>
        <span>STATUS: LIVE</span>
      </footer>
    </div>
  );
}
