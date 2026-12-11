"use client";
import type { GameProps } from "@/lib/types";

// TODO(agente supermarket): implementar el juego. Llamar onFinish(...) al terminar.
export default function Game({ onFinish }: GameProps) {
  return (
    <main className="p-6 text-center">
      <p>Juego supermarket en construcción</p>
      <button className="mt-4 rounded bg-emerald-500 px-4 py-2 text-slate-950"
        onClick={() => onFinish({ game: "supermarket", score: 0, insights: ["placeholder"], playedAt: new Date().toISOString() })}>
        Terminar
      </button>
    </main>
  );
}
