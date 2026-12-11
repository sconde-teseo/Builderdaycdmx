"use client";
import { useState } from "react";
import Link from "next/link";
import { GAMES } from "@/lib/games";
import RoomBox from "./RoomBox";

type Mode = "solo" | "bots" | "sala";

const MODES: { id: Mode; emoji: string; title: string; sub: string }[] = [
  { id: "solo", emoji: "🎮", title: "Jugar solo", sub: "Supera tu récord" },
  { id: "bots", emoji: "🤖", title: "Contra bots", sub: "Compite ya, sin esperar" },
  { id: "sala", emoji: "👥", title: "Sala privada", sub: "Con tus amigos" },
];

export default function Lobby() {
  const [mode, setMode] = useState<Mode | null>(null);

  if (!mode) {
    return (
      <section>
        <h2 className="mb-4 text-center text-xl font-bold">¿Cómo quieres jugar?</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className="rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-400 active:scale-95"
            >
              <div className="text-6xl">{m.emoji}</div>
              <div className="mt-3 text-xl font-bold">{m.title}</div>
              <div className="text-sm text-slate-400">{m.sub}</div>
            </button>
          ))}
        </div>
      </section>
    );
  }

  const current = MODES.find((m) => m.id === mode)!;

  return (
    <section>
      <button onClick={() => setMode(null)} className="text-sm text-slate-400 hover:text-white">
        ← Cambiar modo
      </button>
      <h2 className="mb-4 mt-2 text-center text-xl font-bold">
        {current.emoji} {current.title}
      </h2>

      {mode === "sala" ? (
        <RoomBox />
      ) : (
        <>
          <p className="mb-3 text-center text-sm text-slate-400">Elige un juego</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {GAMES.map((g) => (
              <Link
                key={g.id}
                href={mode === "bots" ? `${g.href}?bots=1` : g.href}
                className="rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center transition hover:-translate-y-1 hover:border-emerald-400 active:scale-95"
              >
                <div className="text-5xl">{g.emoji}</div>
                <div className="mt-2 text-lg font-bold">{g.title}</div>
                <div className="text-xs text-slate-400">{g.tagline}</div>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
