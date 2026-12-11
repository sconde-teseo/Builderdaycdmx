import Lobby from "@/components/Lobby";
import Leaderboard from "@/components/Leaderboard";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <header className="py-10 text-center">
        <h1 className="text-5xl font-black tracking-tight sm:text-6xl">
          Fin<span className="text-grad">Arcade</span>
        </h1>
        <p className="mt-3 text-slate-400">Aprende a invertir jugando.</p>
      </header>
      <Lobby />
      <div className="mt-10"><Leaderboard /></div>
    </main>
  );
}
