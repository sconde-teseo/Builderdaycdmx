"use client";
import GameShell from "@/components/GameShell";
import Game from "@/games/hurry";

export default function Page() {
  return <GameShell title="hurry" Game={Game} />;
}
