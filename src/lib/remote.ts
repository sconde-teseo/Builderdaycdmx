import { supabase } from "./supabase";
import { loadResults } from "./scores";
import type { GameId, GameResult } from "./types";

export interface ScoreRow {
  player: string;
  game: GameId;
  score: number;
  room_code: string | null;
  created_at: string;
}

export const remoteEnabled = !!supabase;

export function newRoomCode(): string {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () => abc[Math.floor(Math.random() * abc.length)]).join("");
}

export function cleanRoom(code?: string | null): string | undefined {
  const c = (code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return c.length >= 3 ? c : undefined;
}

export async function submitScore(r: GameResult, room?: string) {
  if (!supabase) return;
  await supabase.from("scores").insert({
    room_code: room ?? null,
    player: (r.player ?? "Anónimo").slice(0, 24),
    game: r.game,
    score: Math.max(0, Math.round(r.score)),
    final_capital: r.finalCapital ?? null,
  });
}

/** Ranking de una sala (o global si no hay sala). Cae al marcador local si no hay Supabase. */
export async function fetchScores(room?: string): Promise<ScoreRow[]> {
  if (!supabase) {
    return loadResults().map((r) => ({
      player: r.player ?? "Tú",
      game: r.game,
      score: r.score,
      room_code: null,
      created_at: r.playedAt,
    }));
  }
  let q = supabase
    .from("scores")
    .select("player,game,score,room_code,created_at")
    .order("score", { ascending: false })
    .limit(100);
  q = room ? q.eq("room_code", room) : q.is("room_code", null);
  const { data } = await q;
  return (data ?? []) as ScoreRow[];
}
