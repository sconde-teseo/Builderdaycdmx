"use client";
import GameShell from "@/components/GameShell";
import Game from "@/games/aventura";

export default function Page() {
  return <GameShell title="Tu primera lana" Game={Game} />;
}
