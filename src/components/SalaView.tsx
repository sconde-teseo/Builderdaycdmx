"use client";
import Link from "next/link";
import { GAMES } from "@/lib/games";
import { cleanRoom } from "@/lib/remote";
import Leaderboard from "./Leaderboard";

export default function SalaView({ code }: { code: string }) {
  const room = cleanRoom(code);
  if (!room)
    return (
      <main className="p-6 text-center">
        Código de sala inválido. <Link className="underline" href="/">Volver</Link>
      </main>
    );
  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/" className="text-sm text-slate-400">← Menú</Link>
      <header className="py-6 text-center">
        <p className="text-sm uppercase text-slate-400">Sala de amigos</p>
        <h1 className="text-6xl font-black tracking-widest text-grad">{room}</h1>
        <button className="btn-soft mt-3 rounded-xl px-4 py-2 text-sm"
          onClick={() => navigator.clipboard?.writeText(window.location.href)}>
          📋 Copiar enlace para invitar
        </button>
      </header>
      <section className="grid gap-3 sm:grid-cols-3">
        {GAMES.map((g) => (
          <Link key={g.id} href={`${g.href}?room=${room}`}
            className="glass glass-hover rounded-3xl p-4 text-center">
            <div className="text-4xl">{g.emoji}</div>
            <div className="mt-2 font-bold">{g.title}</div>
            <div className="text-xs text-slate-400">Jugar en la sala</div>
          </Link>
        ))}
      </section>
      <div className="mt-6"><Leaderboard room={room} /></div>
    </main>
  );
}
