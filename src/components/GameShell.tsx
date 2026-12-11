"use client";
import { Suspense, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { GameProps, GameResult } from "@/lib/types";
import { saveResult } from "@/lib/scores";
import { cleanRoom, submitScore } from "@/lib/remote";
import { botScores } from "@/lib/bots";
import Leaderboard from "./Leaderboard";

const NAME_KEY = "finarcade:name";

/** Envoltorio común: pide nombre, monta el juego y muestra el cierre educativo. */
function Shell({ title, Game }: { title: string; Game: ComponentType<GameProps> }) {
  const params = useSearchParams();
  const room = cleanRoom(params.get("room"));
  const vsBots = params.get("bots") === "1" && !room;
  const [name, setName] = useState(() =>
    typeof window === "undefined" ? "" : localStorage.getItem(NAME_KEY) ?? "",
  );
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const [run, setRun] = useState(0);

  // Puntajes de los bots: se calculan una vez por partida terminada.
  const board = useMemo(() => {
    if (!vsBots || !result) return null;
    const me = { name: name.trim() || "Tú", emoji: "🧑", score: result.score, me: true };
    return [...botScores(result.score).map((b) => ({ ...b, me: false })), me].sort(
      (a, b) => b.score - a.score,
    );
  }, [vsBots, result, name]);

  const begin = () => {
    localStorage.setItem(NAME_KEY, name.trim());
    setStarted(true);
  };

  if (result) {
    const place = board ? board.findIndex((r) => r.me) + 1 : 0;
    return (
      <main className="mx-auto max-w-xl p-6 text-center">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-4 text-6xl font-black text-emerald-400">{result.score}</p>
        <p className="text-sm text-slate-400">puntos</p>
        {board && (
          <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-4 text-left">
            <h2 className="text-center text-xl font-black">
              {place === 1 ? "🏆 ¡Ganaste a los bots!" : `Quedaste en el lugar ${place} de ${board.length}`}
            </h2>
            <ol className="mt-3 space-y-1">
              {board.map((r, i) => (
                <li
                  key={r.name}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${r.me ? "bg-emerald-500/20 ring-1 ring-emerald-400" : "bg-slate-800"}`}
                >
                  <span>{["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`} {r.emoji} {r.me ? `${r.name} (tú)` : r.name}</span>
                  <b className="text-emerald-400">{r.score}</b>
                </li>
              ))}
            </ol>
          </div>
        )}
        <ul className="mt-6 space-y-2 text-left">
          {result.insights.map((t, i) => (
            <li key={i} className="rounded-lg bg-slate-800 p-3">💡 {t}</li>
          ))}
        </ul>
        {!vsBots && (
          <div className="mt-6 text-left">
            <Leaderboard room={room} game={result.game} refreshKey={run} />
          </div>
        )}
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
        {vsBots && <p className="mt-2 text-sm text-emerald-400">🤖 Jugarás contra 4 bots</p>}
        <input
          className="mt-6 w-full rounded-lg bg-slate-800 p-3 text-center"
          placeholder="Tu nombre"
          maxLength={24}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && name.trim() && begin()}
        />
        <button
          disabled={!name.trim()}
          className="mt-4 w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:opacity-40"
          onClick={begin}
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
