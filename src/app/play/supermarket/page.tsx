"use client";
import GameShell from "@/components/GameShell";
import Game from "@/games/supermarket";

export default function Page() {
  return <GameShell title="supermarket" Game={Game} />;
}
