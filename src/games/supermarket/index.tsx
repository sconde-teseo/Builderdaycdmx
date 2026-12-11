"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "@/lib/types";
import {
  ASSETS, EVENTS, START_CAPITAL, TOTAL_ROUNDS,
  applyRound, assetEV, assetRisk, buildInsights, equalWeights, makeHint, makeRng,
  newGame, nextEvent, portfolioStats, setWeight,
  type GameState, type MarketEvent, type Weights,
} from "./engine";
import { QUIZ } from "./questions";
import { Bars, Donut, LineChart, fmt } from "./charts";

type Phase = "intro" | "quiz" | "alloc" | "spin" | "result" | "final";

const CSS = `
@keyframes smFloat { 0%{opacity:0;transform:translateY(10px) scale(.8)} 20%{opacity:1} 100%{opacity:0;transform:translateY(-46px) scale(1.25)} }
@keyframes smPop { 0%{transform:scale(.6);opacity:0} 70%{transform:scale(1.08)} 100%{transform:scale(1);opacity:1} }
@keyframes smShake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-5px)} 75%{transform:translateX(5px)} }
@keyframes smGlow { 0%,100%{box-shadow:0 0 12px var(--c)} 50%{box-shadow:0 0 28px var(--c)} }
@keyframes smSign { 0%,100%{opacity:1} 50%{opacity:.65} }
.sm-float{animation:smFloat 2s ease-out forwards}
.sm-pop{animation:smPop .5s ease-out both}
.sm-shake{animation:smShake .4s 2}
.sm-glow{animation:smGlow 1.6s infinite}
.sm-sign{animation:smSign 2.2s infinite}
.sm-range{width:100%;height:8px;border-radius:9999px;appearance:none;background:#1e293b;outline:none;accent-color:var(--c)}
`;

function useCountUp(target: number, ms = 1200): number {
  const [val, setVal] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      const v = a + (target - a) * e;
      setVal(v);
      from.current = v;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return val;
}

function shuffleIdx(n: number, seed: string): number[] {
  const rng = makeRng(seed, "quiz");
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const sign = (n: number) => (n >= 0 ? "+" : "-");
const money = (n: number) => `${sign(n)}${fmt(Math.abs(n))}`;

export default function Game({ roomCode, onFinish }: GameProps) {
  const [seed] = useState(() => roomCode || `solo-${Math.random().toString(36).slice(2, 8)}`);
  const [game, setGame] = useState<GameState>(() => newGame(seed));
  const [phase, setPhase] = useState<Phase>("intro");
  const [weights, setWeights] = useState<Weights>(equalWeights());
  const [picked, setPicked] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [quizOk, setQuizOk] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [pending, setPending] = useState<{ state: GameState; event: MarketEvent } | null>(null);
  const [spinIdx, setSpinIdx] = useState(0);

  const order = useMemo(() => shuffleIdx(QUIZ.length, seed), [seed]);
  const roundNo = game.round + 1;
  const q = QUIZ[order[game.round % QUIZ.length]];
  const capital = useCountUp(game.capital, 1400);

  // Animación de ruleta de eventos
  useEffect(() => {
    if (phase !== "spin") return;
    const iv = setInterval(() => setSpinIdx((i) => (i + 1) % EVENTS.length), 90);
    const to = setTimeout(() => {
      clearInterval(iv);
      if (pending) {
        setGame(pending.state);
        setPhase("result");
      }
    }, 2200);
    return () => { clearInterval(iv); clearTimeout(to); };
  }, [phase, pending]);

  const answer = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === q.correctIndex;
    setQuizOk(ok);
    if (ok) { setCorrect((c) => c + 1); setHint(makeHint(seed, roundNo)); } else setHint(null);
  };

  const confirm = () => {
    const event = nextEvent(game);
    const state = applyRound(game, weights, event, quizOk);
    setPending({ state, event });
    setPhase("spin");
  };

  const next = () => {
    if (game.round >= TOTAL_ROUNDS) { setPhase("final"); return; }
    setPicked(null); setHint(null); setQuizOk(false); setPending(null);
    setPhase("quiz");
  };

  const finish = () => {
    const insights = buildInsights(game, correct);
    onFinish({
      game: "supermarket",
      score: Math.max(0, Math.round(game.capital / 10) + correct * 100),
      finalCapital: Math.round(game.capital),
      insights,
      playedAt: new Date().toISOString(),
    });
  };

  const last = game.history[game.history.length - 1];
  const stats = portfolioStats(weights);
  const eqStats = portfolioStats(equalWeights());
  const caps = [START_CAPITAL, ...game.history.map((r) => r.after)];
  const bench = [START_CAPITAL, ...game.history.map((r) => r.benchAfter)];

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-slate-950 px-3 py-4 text-slate-100">
      <style>{CSS}</style>

      {/* Letrero neón */}
      <header className="mb-4 rounded-2xl border border-fuchsia-500/40 bg-gradient-to-r from-fuchsia-950/60 via-slate-900 to-cyan-950/60 p-4 text-center">
        <h1 className="sm-sign text-2xl font-black tracking-widest sm:text-3xl" style={{ color: "#f0abfc", textShadow: "0 0 14px #d946ef, 0 0 30px #d946ef88" }}>
          🛒 SUPERMARKET CRAZY
        </h1>
        <div className="mt-2 flex items-center justify-center gap-4 text-sm">
          <span className="rounded-full bg-slate-800 px-3 py-1 text-cyan-300">
            Ronda {Math.min(roundNo, TOTAL_ROUNDS)}/{TOTAL_ROUNDS}
          </span>
          <span className="text-3xl font-black tabular-nums text-emerald-300" style={{ textShadow: "0 0 12px #34d399" }}>
            {fmt(capital)}
          </span>
        </div>
        <div className="mx-auto mt-2 flex max-w-xs gap-1">
          {Array.from({ length: TOTAL_ROUNDS }, (_, i) => (
            <div key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < game.round ? "#34d399" : i === game.round ? "#e879f9" : "#1e293b" }} />
          ))}
        </div>
      </header>

      {phase === "intro" && (
        <section className="sm-pop mx-auto max-w-xl rounded-2xl border border-fuchsia-500/40 bg-slate-900 p-5 text-center">
          <h2 className="text-xl font-black text-fuchsia-300">¿Cómo se juega?</h2>
          <p className="mt-1 text-sm text-slate-400">Empiezas con {fmt(START_CAPITAL)}. Son {TOTAL_ROUNDS} rondas, cada una con 3 pasos:</p>
          <ol className="mt-4 space-y-3 text-left">
            <li className="flex items-center gap-3 rounded-xl bg-slate-800 p-3">
              <span className="text-3xl">🧠</span>
              <span><b className="text-cyan-300">1. Responde</b><span className="block text-sm text-slate-300">Una pregunta rápida. Si aciertas, ganas una pista.</span></span>
            </li>
            <li className="flex items-center gap-3 rounded-xl bg-slate-800 p-3">
              <span className="text-3xl">🛒</span>
              <span><b className="text-fuchsia-300">2. Reparte tu dinero</b><span className="block text-sm text-slate-300">Mueve las barras para decidir cuánto pones en cada góndola.</span></span>
            </li>
            <li className="flex items-center gap-3 rounded-xl bg-slate-800 p-3">
              <span className="text-3xl">🎲</span>
              <span><b className="text-amber-300">3. Mira qué pasa</b><span className="block text-sm text-slate-300">Sale un evento al azar y ves cuánto ganas o pierdes.</span></span>
            </li>
          </ol>
          <p className="mt-3 text-xs text-slate-400">Truco: no pongas todo en una sola góndola.</p>
          <button onClick={() => setPhase("quiz")} className="mt-4 w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-black text-white hover:bg-fuchsia-400">
            ¡Empezar!
          </button>
        </section>
      )}

      {phase === "quiz" && (
        <section className="sm-pop mx-auto max-w-xl rounded-2xl border border-cyan-500/40 bg-slate-900 p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">🧠 Pregunta relámpago · acierta y gana una pista</p>
          <h2 className="mt-2 text-lg font-bold">{q.prompt}</h2>
          <div className="mt-4 grid gap-2">
            {q.options.map((o, i) => {
              const done = picked !== null;
              const isRight = i === q.correctIndex;
              const cls = !done
                ? "border-slate-700 bg-slate-800 hover:border-cyan-400"
                : isRight ? "border-emerald-400 bg-emerald-900/40"
                : i === picked ? "border-rose-400 bg-rose-900/40 sm-shake" : "border-slate-800 bg-slate-900 opacity-60";
              return (
                <button key={i} disabled={done} onClick={() => answer(i)} className={`rounded-xl border px-4 py-3 text-left transition ${cls}`}>
                  {o}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="sm-pop mt-4 space-y-3">
              <p className={`font-bold ${quizOk ? "text-emerald-300" : "text-rose-300"}`}>{quizOk ? "✅ ¡Correcto!" : "❌ Casi. Mira por qué:"}</p>
              <p className="text-sm text-slate-300">💡 {q.explanation}</p>
              {hint && <p className="rounded-lg border border-amber-400/60 bg-amber-950/40 p-3 text-sm text-amber-200">🎁 {hint}</p>}
              <button onClick={() => setPhase("alloc")} className="w-full rounded-xl bg-cyan-400 py-3 font-black text-slate-950 hover:bg-cyan-300">
                Ir a las góndolas →
              </button>
            </div>
          )}
        </section>
      )}

      {phase === "alloc" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-fuchsia-500/30 bg-slate-900 p-4">
            <h2 className="text-lg font-black text-fuchsia-300">Reparte tu capital en las góndolas</h2>
            <p className="mt-1 text-sm text-slate-400">Mueve las barras. Siempre suman 100%: si subes una, bajan las demás.</p>
            {hint && <p className="mt-2 rounded-lg border border-amber-400/60 bg-amber-950/40 p-2 text-xs text-amber-200">🎁 {hint}</p>}
            <div className="mt-3 space-y-3">
              {ASSETS.map((a) => (
                <div key={a.id} className="rounded-xl border bg-slate-950/60 p-3" style={{ borderColor: a.color + "66", ["--c" as string]: a.color }}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold" style={{ color: a.color }}>{a.emoji} {a.name}</span>
                    <span className="text-right">
                      <span className="text-xl font-black tabular-nums">{weights[a.id]}%</span>
                      <span className="ml-2 text-xs text-slate-400">{fmt((game.capital * weights[a.id]) / 100)}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {a.blurb} · esperado {((assetEV(a.id) - 1) * 100 >= 0 ? "+" : "")}{((assetEV(a.id) - 1) * 100).toFixed(1)}% · riesgo ±{(assetRisk(a.id) * 100).toFixed(0)}%
                  </p>
                  <input
                    type="range" min={0} max={100} step={5} value={weights[a.id]} className="sm-range mt-2"
                    aria-label={`Porcentaje en ${a.name}`}
                    onChange={(e) => setWeights((w) => setWeight(w, a.id, Number(e.target.value)))}
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setWeights(equalWeights())} className="rounded-xl border border-slate-600 px-3 py-2 text-sm hover:border-cyan-400">⚖️ Todo igual</button>
              <button onClick={confirm} className="sm-glow flex-1 rounded-xl bg-fuchsia-500 py-3 text-lg font-black text-white hover:bg-fuchsia-400" style={{ ["--c" as string]: "#d946ef" }}>
                🛒 Confirmar compra
              </button>
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-cyan-500/30 bg-slate-900 p-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-cyan-300">Tu portafolio</h3>
              <div className="mt-2 flex items-center gap-4">
                <Donut weights={weights} />
                <div className="flex-1"><Bars weights={weights} /></div>
              </div>
              <p className={`mt-3 rounded-lg px-3 py-2 text-center text-sm font-bold ${stats.risk < 0.08 ? "bg-emerald-900/40 text-emerald-300" : stats.risk < 0.15 ? "bg-amber-900/40 text-amber-300" : "bg-rose-900/40 text-rose-300"}`}>
                {stats.risk < 0.08 ? "🟢 Tranquilo: ganas poco, pero casi no te arriesgas" : stats.risk < 0.15 ? "🟡 Moderado: buen balance entre ganar y arriesgar" : "🔴 Arriesgado: puedes ganar mucho o perder mucho"}
              </p>
            </div>
            <details className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-4">
              <summary className="cursor-pointer text-sm font-bold uppercase tracking-widest text-emerald-300">📊 Ver los números (opcional)</summary>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <Stat label="Valor esperado" value={`${(stats.ev - 1) * 100 >= 0 ? "+" : ""}${((stats.ev - 1) * 100).toFixed(1)}%`} sub={money(game.capital * (stats.ev - 1))} good={stats.ev >= 1} />
                <Stat label="Riesgo (±)" value={`${(stats.risk * 100).toFixed(1)}%`} sub={`${Math.round(stats.pLoss * 100)}% de perder`} good={stats.risk < 0.12} />
                <Stat label="Retorno/riesgo" value={(((stats.ev - 1) / Math.max(stats.risk, 0.001))).toFixed(2)} sub="más alto = mejor" good={(stats.ev - 1) / Math.max(stats.risk, 0.001) > 0.15} />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Todo igual (⚖️): {((eqStats.ev - 1) * 100).toFixed(1)}% esperado, riesgo ±{(eqStats.risk * 100).toFixed(1)}%. Compara y decide si el extra de riesgo te paga.
              </p>
            </details>
            <details className="rounded-2xl border border-amber-500/30 bg-slate-900 p-4">
              <summary className="cursor-pointer text-sm font-bold uppercase tracking-widest text-amber-300">🎲 Posibles eventos</summary>
              <ul className="mt-2 space-y-1">
                {EVENTS.map((e) => (
                  <li key={e.id} className="flex items-center gap-2 text-xs">
                    <span className="w-5">{e.emoji}</span>
                    <span className="flex-1 truncate">{e.name}</span>
                    <div className="h-1.5 w-16 rounded bg-slate-800"><div className="h-full rounded bg-amber-400" style={{ width: `${Math.min(100, e.prob * 300)}%` }} /></div>
                    <span className="w-9 text-right tabular-nums text-amber-200">{Math.round(e.prob * 100)}%</span>
                  </li>
                ))}
              </ul>
            </details>
            {game.history.length > 0 && (
              <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
                <h3 className="text-sm font-bold uppercase tracking-widest text-slate-300">Tu capital por ronda</h3>
                <LineChart series={[{ label: "Tú", color: "#34d399", points: caps }, { label: "Igual", color: "#94a3b8", points: bench, dashed: true }]} />
              </div>
            )}
          </aside>
        </div>
      )}

      {phase === "spin" && (
        <section className="mx-auto max-w-xl rounded-2xl border border-amber-400/60 bg-slate-900 p-8 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-300">El mercado decide...</p>
          <div className="my-6 text-7xl sm-shake">{EVENTS[spinIdx].emoji}</div>
          <p className="text-xl font-black text-amber-200">{EVENTS[spinIdx].name}</p>
        </section>
      )}

      {phase === "result" && last && (
        <section className="space-y-4">
          <div className="sm-pop rounded-2xl border p-5 text-center" style={{ borderColor: last.event.rare ? "#f0abfc" : "#fbbf24", background: "#0f172a" }}>
            {last.event.rare && <p className="text-xs font-bold uppercase tracking-widest text-fuchsia-300">¡Evento rarísimo!</p>}
            <div className="text-6xl">{last.event.emoji}</div>
            <h2 className="mt-1 text-2xl font-black text-amber-200">{last.event.name}</h2>
            <p className="text-sm text-slate-400">{Math.round(last.event.prob * 100)}% de probabilidad · {last.event.desc}</p>
            <p className={`mt-3 text-4xl font-black tabular-nums ${last.pnl >= 0 ? "text-emerald-300" : "text-rose-400"}`}>
              {money(last.pnl)} <span className="text-lg">({((last.after / last.before - 1) * 100).toFixed(1)}%)</span>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {ASSETS.map((a, i) => {
              const c = last.contributions[a.id];
              const mult = last.event.mult[a.id];
              return (
                <div key={a.id} className="sm-pop relative overflow-hidden rounded-xl border bg-slate-900 p-3 text-center" style={{ borderColor: a.color + "88", animationDelay: `${i * 120}ms` }}>
                  <div className="text-3xl">{a.emoji}</div>
                  <p className="text-xs font-bold" style={{ color: a.color }}>{a.name} · {last.weights[a.id]}%</p>
                  <p className="text-sm text-slate-400">×{mult.toFixed(2)}</p>
                  <p className={`sm-float absolute left-0 right-0 top-2 text-xl font-black ${c >= 0 ? "text-emerald-300" : "text-rose-400"}`} style={{ animationDelay: `${300 + i * 150}ms`, opacity: 0 }}>
                    {money(c)}
                  </p>
                  <p className={`mt-1 text-lg font-black tabular-nums ${c >= 0 ? "text-emerald-300" : "text-rose-400"}`}>{money(c)}</p>
                  <div className="mt-1 h-1.5 rounded bg-slate-800">
                    <div className="h-full rounded" style={{ width: `${Math.min(100, Math.abs(mult - 1) * 100 * 1.2)}%`, background: c >= 0 ? "#34d399" : "#fb7185" }} />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-center text-sm text-slate-400">
            Con todo repartido por igual habrías {last.benchAfter - last.benchBefore >= 0 ? "ganado" : "perdido"} {fmt(Math.abs(last.benchAfter - last.benchBefore))} esta ronda.
          </p>
          <button onClick={next} className="w-full rounded-xl bg-emerald-400 py-3 text-lg font-black text-slate-950 hover:bg-emerald-300">
            {game.round >= TOTAL_ROUNDS ? "🏁 Ver resultados finales" : `Siguiente ronda (${game.round + 1}/${TOTAL_ROUNDS}) →`}
          </button>
        </section>
      )}

      {phase === "final" && (
        <section className="space-y-4">
          <div className="sm-pop rounded-2xl border border-emerald-400/60 bg-slate-900 p-5 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Capital final</p>
            <p className="text-5xl font-black tabular-nums text-emerald-300" style={{ textShadow: "0 0 18px #34d399" }}>{fmt(game.capital)}</p>
            <p className="mt-1 text-sm text-slate-400">
              {money(game.capital - START_CAPITAL)} vs. inicio · Canasta equilibrada: {fmt(game.benchCapital)} ({money(game.capital - game.benchCapital)} de diferencia)
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-slate-300">Capital por ronda</h3>
              <LineChart series={[{ label: "Tú", color: "#34d399", points: caps }, { label: "Todo igual", color: "#94a3b8", points: bench, dashed: true }]} />
              <p className="mt-1 text-xs"><span className="text-emerald-300">● Tú</span> <span className="ml-3 text-slate-400">┅ Todo diversificado por igual</span></p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-slate-300">Tus rondas</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {game.history.map((r) => (
                  <li key={r.round} className="flex items-center justify-between gap-2 rounded bg-slate-800/60 px-2 py-1">
                    <span>R{r.round} {r.event.emoji} <span className="text-slate-400">{r.event.name.length > 24 ? r.event.name.slice(0, 22) + "…" : r.event.name}</span></span>
                    <span className={`font-bold tabular-nums ${r.pnl >= 0 ? "text-emerald-300" : "text-rose-400"}`}>{money(r.pnl)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-slate-400">Preguntas acertadas: {correct}/{TOTAL_ROUNDS}</p>
            </div>
          </div>
          <div className="rounded-2xl border border-fuchsia-500/40 bg-slate-900 p-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-fuchsia-300">Lo que aprendiste</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-slate-200">
              {buildInsights(game, correct).map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </div>
          <button onClick={finish} className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-black text-white hover:bg-fuchsia-400">
            Terminar y guardar puntaje
          </button>
        </section>
      )}
    </main>
  );
}

function Stat({ label, value, sub, good }: { label: string; value: string; sub: string; good: boolean }) {
  return (
    <div className="rounded-xl bg-slate-950/70 p-2">
      <p className="text-[10px] uppercase text-slate-400">{label}</p>
      <p className={`text-xl font-black tabular-nums ${good ? "text-emerald-300" : "text-amber-300"}`}>{value}</p>
      <p className="text-[10px] text-slate-500">{sub}</p>
    </div>
  );
}
