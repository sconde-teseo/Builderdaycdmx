import type { GameResult } from "./types";

// Marcador local (funciona sin red). Supabase se conecta después en src/lib/remote.ts
const KEY = "finarcade:scores";

export function saveResult(r: GameResult) {
  if (typeof window === "undefined") return;
  const all = loadResults();
  all.push(r);
  localStorage.setItem(KEY, JSON.stringify(all.slice(-100)));
}

export function loadResults(): GameResult[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function bestScore(game: GameResult["game"]): number {
  return loadResults()
    .filter((r) => r.game === game)
    .reduce((m, r) => Math.max(m, r.score), 0);
}
