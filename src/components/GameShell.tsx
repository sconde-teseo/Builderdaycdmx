"use client";
import { Suspense, useState, type ComponentType } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { GameProps, GameResult } from "@/lib/types";
import { saveResult } from "@/lib/scores";
import { cleanRoom, submitScore } from "@/lib/remote";
import Leaderboard from "./Leaderboard";

/** Envoltorio común: pide nombre, monta el juego y muestra el cierre educativo. */
function Shell({ title, Game }: { title: string; Game: ComponentType<GameProps> }) {
  const room = cleanRoom(useSearchParams().get("room"));
  const [name, setName] = useState("");
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const [run, setRun] = useState(0);

  if (result) {
    return (
      <main className="mx-auto max-w-xl p-6 text-center">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-4 text-6xl font-black text-emerald-400">{result.score}</p>
        <p className="text-sm text-slate-400">puntos</p>
        <ul className="mt-6 space-y-2 text-left">
          {result.insights.map((t, i) => (
            <li key={i} className="rounded-lg bg-slate-800 p-3">💡 {t}</li>
          ))}
        </ul>
        <div className="mt-6 text-left">
          <Leaderboard room={room} game={result.game} refreshKey={run} />
        </div>
        <div className="mt-6 flex justify-center gap-3">
          <button className="rounded-lg bg-emerald-500 px-5 py-2 font-semibold text-slate-950"
            onClick={() => { setResult(null); setRun((n) => n + 1); }}>Jugar otra vez</button>
          <Link className="rounded-lg bg-slate-700 px-5 py-2" href={room ? `/sala/${room}` : "/"}>
            {room ? "Volver a la sala" : "Menú"}
          </Link>
        </div>
      </main>
    );
  }

  if (!started) {
    return (
      <main className="mx-auto max-w-sm p-6 text-center">
        <h1 className="text-3xl font-bold">{title}</h1>
        {room && (
          <p className="mt-2 text-sm text-emerald-400">Sala de amigos: <b>{room}</b></p>
        )}
        <input
          className="mt-6 w-full rounded-lg bg-slate-800 p-3 text-center"
          placeholder="Tu nombre"
          maxLength={24}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && name.trim() && setStarted(true)}
        />
        <button
          disabled={!name.trim()}
          className="mt-4 w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:opacity-40"
          onClick={() => setStarted(true)}
        >Empezar</button>
      </main>
    );
  }

  return (
    <Game
      key={run}
      playerName={name.trim()}
      roomCode={room}
      onFinish={(r) => {
        const full = { ...r, player: name.trim() };
        saveResult(full);
        submitScore(full, room).catch(() => {});
        setResult(full);
      }}
    />
  );
}

export default function GameShell(props: { title: string; Game: ComponentType<GameProps> }) {
  return (
    <Suspense fallback={null}>
      <Shell {...props} />
    </Suspense>
  );
}
