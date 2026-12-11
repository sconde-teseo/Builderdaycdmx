"use client";
import { useState } from "react";
import Link from "next/link";
import { GAMES } from "@/lib/games";
import RoomBox from "./RoomBox";

export default function Lobby() {
  const g = GAMES[0];
  const [sala, setSala] = useState(false);

  return (
    <section className="mx-auto max-w-xl">
      <div className="glass rounded-3xl p-8 text-center">
        <div className="text-7xl drop-shadow-[0_6px_16px_rgba(52,211,153,0.35)]">{g.emoji}</div>
        <h2 className="mt-4 text-3xl font-black text-grad">{g.title}</h2>
        <p className="mt-2 text-slate-300">{g.tagline}</p>
        <ol className="mt-4 flex justify-center gap-2 text-xs text-slate-400">
          <li className="rounded-full bg-white/5 px-3 py-1">1 · El tianguis</li>
          <li className="rounded-full bg-white/5 px-3 py-1">2 · Tu ahorro</li>
          <li className="rounded-full bg-white/5 px-3 py-1">3 · El súper</li>
        </ol>
        <Link href={g.href} className="btn-grad mt-6 block w-full rounded-xl py-4 text-xl active:scale-95">
          Jugar
        </Link>
        <div className="mt-4 flex justify-center gap-4 text-sm text-slate-400">
          <Link href={`${g.href}?bots=1`} className="hover:text-white">🤖 Contra bots</Link>
          <button onClick={() => setSala((v) => !v)} className="hover:text-white">👥 Con amigos</button>
        </div>
      </div>
      {sala && <div className="mt-4"><RoomBox /></div>}
    </section>
  );
}
