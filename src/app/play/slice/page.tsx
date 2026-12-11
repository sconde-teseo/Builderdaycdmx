"use client";
import GameShell from "@/components/GameShell";
import Game from "@/games/slice";

export default function Page() {
  return <GameShell title="slice" Game={Game} />;
}
