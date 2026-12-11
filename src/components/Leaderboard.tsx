"use client";
import { useEffect, useState } from "react";
import { fetchScores, remoteEnabled, type ScoreRow } from "@/lib/remote";
import { GAMES } from "@/lib/games";
import type { GameId } from "@/lib/types";

/** Ranking que se refresca solo cada 4 s (sala de amigos o global). */
export default function Leaderboard({
  room,
  game,
  refreshKey = 0,
}: {
  room?: string;
  game?: GameId;
  refreshKey?: number;
}) {
  const [rows, setRows] = useState<ScoreRow[] | null>(null);
  const [filter, setFilter] = useState<GameId | "all">(game ?? "all");

  useEffect(() => {
    let alive = true;
    const load = () => fetchScores(room).then((r) => alive && setRows(r)).catch(() => {});
    load();
    const t = setInterval(load, 4000);
    return () => { alive = false; clearInterval(t); };
  }, [room, refreshKey]);

  const shown = (rows ?? [])
    .filter((r) => filter === "all" || r.game === filter)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  return (
    <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">🏆 Ranking {room ? `· sala ${room}` : "global"}</h3>
        <div className="flex gap-1 text-xs">
          {(["all", ...GAMES.map((g) => g.id)] as const).map((id) => (
            <button key={id} onClick={() => setFilter(id)}
              className={`rounded-full px-3 py-1 ${filter === id ? "bg-emerald-500 text-slate-950" : "bg-slate-800"}`}>
              {id === "all" ? "Todos" : GAMES.find((g) => g.id === id)!.emoji}
            </button>
          ))}
        </div>
      </div>
      {!remoteEnabled && (
        <p className="mt-2 text-xs text-amber-400">Modo local: solo ves tus partidas en este dispositivo.</p>
      )}
      <ol className="mt-3 space-y-1">
        {rows === null && <li className="text-sm text-slate-400">Cargando…</li>}
        {rows && shown.length === 0 && <li className="text-sm text-slate-400">Aún no hay partidas. ¡Sé el primero!</li>}
        {shown.map((r, i) => (
          <li key={i} className="flex items-center justify-between rounded-lg bg-slate-800 px-3 py-2 text-sm">
            <span>{["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`} {r.player} <span className="text-slate-500">{GAMES.find((g) => g.id === r.game)?.emoji}</span></span>
            <b className="text-emerald-400">{r.score}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}
