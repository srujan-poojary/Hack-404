import Link from "next/link";
import { Cpu, ArrowLeft, AlertTriangle } from "lucide-react";
import MatrixRain from "@/components/MatrixRain";

export default function ProductsPage() {
  return (
    <div className="relative min-h-screen bg-[#040404] text-white p-6 sm:p-12 flex flex-col justify-between">
      <MatrixRain opacity={0.15} />

      <header className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between border-b border-zinc-800 pb-4">
        <Link href="/" className="inline-flex items-center gap-2 font-mono text-xs text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Nexus</span>
        </Link>
        <span className="font-mono text-xs text-emerald-400">SECTOR: /products</span>
      </header>

      <main className="relative z-10 w-full max-w-4xl mx-auto my-auto py-8">
        <div className="inline-flex items-center gap-2 text-cyan-400 font-mono text-xs mb-3">
          <Cpu className="w-4 h-4" />
          <span>CYBERNETIC CATALOG</span>
        </div>
        <h1 className="font-mono text-3xl sm:text-5xl font-black mb-4">Neural Hardware Decks</h1>
        <p className="font-mono text-sm text-zinc-400 mb-8 max-w-xl">
          High-performance cyberdecks designed for operators maneuvering through sub-level data corridors.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-xl bg-zinc-900/60 border border-zinc-800">
            <span className="font-mono text-xs text-cyan-400 font-bold">MK-IV CYBERDECK</span>
            <p className="font-mono text-xs text-zinc-400 mt-1">Direct optical jack with 404-bypass firmware.</p>
          </div>
          <div className="p-5 rounded-xl bg-zinc-900/60 border border-zinc-800">
            <span className="font-mono text-xs text-emerald-400 font-bold">QUANTUM TRANSCEIVER</span>
            <p className="font-mono text-xs text-zinc-400 mt-1">Sub-space packet transceiver with auto-healing DNS.</p>
          </div>
        </div>

        <div className="mt-8">
          <Link
            href="/products/non-existent-item"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-500/40 text-red-300 font-mono text-xs transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            <span>Test Broken Product Route (/products/non-existent-item)</span>
          </Link>
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-4xl mx-auto font-mono text-xs text-zinc-600 border-t border-zinc-900 pt-4">
        NEO-CORP HARDWARE DIVISION
      </footer>
    </div>
  );
}
