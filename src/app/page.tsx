import Link from "next/link";
import { GAMES } from "@/lib/games";
import RoomBox from "@/components/RoomBox";
import Leaderboard from "@/components/Leaderboard";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <header className="py-10 text-center">
        <h1 className="text-5xl font-black tracking-tight">
          Fin<span className="text-emerald-400">Arcade</span>
        </h1>
        <p className="mt-3 text-slate-400">
          Aprende a invertir jugando. Solo o con tus amigos.
        </p>
      </header>
      <section className="grid gap-4 sm:grid-cols-3">
        {GAMES.map((g) => (
          <Link
            key={g.id}
            href={g.href}
            className="rounded-2xl border border-slate-700 bg-slate-900 p-5 transition hover:-translate-y-1 hover:border-emerald-400"
          >
            <div className="text-5xl">{g.emoji}</div>
            <h2 className="mt-3 text-xl font-bold">{g.title}</h2>
            <p className="mt-1 text-sm text-slate-400">{g.tagline}</p>
            <p className="mt-3 text-xs font-semibold uppercase text-emerald-400">
              Aprendes: {g.lesson}
            </p>
          </Link>
        ))}
      </section>
      <RoomBox />
      <div className="mt-6"><Leaderboard /></div>
    </main>
  );
}
