import Link from "next/link";
import { BookOpen, ArrowLeft } from "lucide-react";
import MatrixRain from "@/components/MatrixRain";

export default function DocsPage() {
  return (
    <div className="relative min-h-screen bg-[#040404] text-white p-6 sm:p-12 flex flex-col justify-between">
      <MatrixRain opacity={0.15} />

      <header className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between border-b border-zinc-800 pb-4">
        <Link href="/" className="inline-flex items-center gap-2 font-mono text-xs text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Nexus</span>
        </Link>
        <span className="font-mono text-xs text-emerald-400">SECTOR: /docs</span>
      </header>

      <main className="relative z-10 w-full max-w-4xl mx-auto my-auto py-8">
        <div className="inline-flex items-center gap-2 text-emerald-400 font-mono text-xs mb-3">
          <BookOpen className="w-4 h-4" />
          <span>SYSTEM ARCHITECTURE PROTOCOLS</span>
        </div>
        <h1 className="font-mono text-3xl sm:text-5xl font-black mb-4">Construct Protocols</h1>
        <p className="font-mono text-sm text-zinc-400 mb-8 max-w-xl">
          Specifications for handling signal loss, packet fragmentation, and 404 dimensional drops.
        </p>

        <div className="space-y-4 font-mono text-xs text-zinc-300">
          <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
            <span className="text-emerald-400 font-bold block mb-1">PROTOCOL 404-A: THE RED PILL</span>
            <p className="text-zinc-400">
              When encountering a severed link, operators may elect manual restoration in the subterranean server bunker. Flip auxiliary breakers 1, 2, and 3 to re-engage transmission.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
            <span className="text-cyan-400 font-bold block mb-1">PROTOCOL 404-B: THE BLUE PILL</span>
            <p className="text-zinc-400">
              Alternatively, operators may consult the Neon Arcade Lost & Found. Assistant Byte will guide the crane claw to fish out the dropped payload.
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-4xl mx-auto font-mono text-xs text-zinc-600 border-t border-zinc-900 pt-4">
        NEO-CORP KNOWLEDGE CORE
      </footer>
    </div>
  );
}
