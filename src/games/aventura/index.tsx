"use client";
import { useState } from "react";
import type { GameProps } from "@/lib/types";
import Slice from "@/games/slice";
import Hurry from "@/games/hurry";
import {
  CANASTAS, NOTICIAS, PRIMO, START, pickNoticia,
  type Choice, type Decision, type Noticia,
} from "./story";

const money = (n: number) => `$${Math.round(n).toLocaleString("es-MX")}`;

type Step = "intro" | "c1i" | "c1" | "q1" | "c2i" | "c2" | "q2" | "c3" | "r3";

function Header({ cap, chapter }: { cap: number; chapter: number }) {
  return (
    <div className="mx-auto mb-4 flex max-w-xl items-center justify-between rounded-2xl bg-white/5 px-4 py-2 text-sm">
      <span className="text-slate-300">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`mr-1 inline-block h-2 w-8 rounded-full ${n <= chapter ? "bg-emerald-400" : "bg-slate-700"}`} />
        ))}
      </span>
      <span className="font-bold text-emerald-300">Tu lana: {money(cap)}</span>
    </div>
  );
}

function Card({ emoji, title, children, button, onClick }: {
  emoji: string; title: string; children: React.ReactNode; button: string; onClick: () => void;
}) {
  return (
    <div className="glass mx-auto max-w-xl rounded-3xl p-6 text-center">
      <div className="text-6xl">{emoji}</div>
      <h2 className="mt-3 text-2xl font-black">{title}</h2>
      <div className="mt-3 space-y-2 text-slate-300">{children}</div>
      <button className="btn-grad mt-6 w-full rounded-xl py-3 text-lg" onClick={onClick}>{button}</button>
    </div>
  );
}

function Pregunta({ d, onDone }: { d: Decision; onDone: (c: Choice) => void }) {
  const [picked, setPicked] = useState<Choice | null>(null);
  return (
    <div className="glass mx-auto max-w-xl rounded-3xl p-6">
      <h2 className="text-center text-xl font-black">{d.title}</h2>
      <p className="mt-3 text-slate-300">{d.intro}</p>
      <p className="mt-3 text-lg font-semibold">{d.question}</p>
      {!picked ? (
        <div className="mt-4 space-y-2">
          {d.choices.map((c) => (
            <button key={c.label} className="btn-soft w-full rounded-xl px-4 py-3 text-left" onClick={() => setPicked(c)}>
              {c.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-4">
          <p className="rounded-xl bg-white/5 p-4">{picked.story}</p>
          <p className="mt-3 rounded-xl bg-emerald-500/10 p-4 text-emerald-200">💡 {picked.lesson}</p>
          <p className={`mt-3 text-center text-lg font-bold ${picked.delta < 0 ? "text-rose-300" : "text-emerald-300"}`}>
            {picked.delta === 0 ? "Tu lana sigue igual" : `${picked.delta > 0 ? "+" : "-"}${Math.abs(Math.round(picked.delta * 100))}% a tu lana`}
          </p>
          <button className="btn-grad mt-4 w-full rounded-xl py-3 text-lg" onClick={() => onDone(picked)}>Seguir</button>
        </div>
      )}
    </div>
  );
}

export default function Game({ playerName, roomCode, onFinish }: GameProps) {
  const [step, setStep] = useState<Step>("intro");
  const [cap, setCap] = useState(START);
  const [c1, setC1] = useState<Choice | null>(null);
  const [notes2, setNotes2] = useState<string[]>([]);
  const [slicePct, setSlicePct] = useState(0);
  const [saved, setSaved] = useState(0);
  const [w, setW] = useState<[number, number, number]>([34, 33, 33]);
  const [noticia, setNoticia] = useState<Noticia | null>(null);
  const [before, setBefore] = useState(0);

  const chapter = step === "intro" ? 0 : step.startsWith("c1") || step === "q1" ? 1 : step.startsWith("c2") || step === "q2" ? 2 : 3;
  const total = w[0] + w[1] + w[2];
  const pct = total === 0 ? [0, 0, 0] : w.map((x) => Math.round((x / total) * 100));

  const confirmRepartir = () => {
    const n = pickNoticia();
    const f = total === 0 ? [1, 0, 0] : w.map((x) => x / total);
    const mult = CANASTAS.reduce((s, c, i) => s + f[i] * (1 + n.mult[c.id]), 0);
    setBefore(cap);
    setNoticia(n);
    setCap(Math.round(cap * mult));
    setStep("r3");
  };

  const finish = () => {
    const gain = cap - START;
    const insights: string[] = [];
    if (c1) insights.push(`En el tianguis: ${c1.lesson}`);
    if (notes2[0]) insights.push(`En tu ahorro: ${notes2[0]}`);
    const picante = pct[2];
    insights.push(
      picante >= 60
        ? "En el súper pusiste mucho en lo picante: pudiste ganar muchísimo, pero también perder muchísimo. Repartir tu lana te cuida."
        : pct.filter((x) => x >= 15).length >= 2
          ? "En el súper repartiste tu lana en varias canastas: así una mala noticia te pega menos."
          : "En el súper pusiste casi todo en una sola canasta. Repartir en varias te protege si algo sale mal.",
    );
    insights.push(
      gain >= 0
        ? `Empezaste con ${money(START)} y terminaste con ${money(cap)}. ¡Tu lana creció!`
        : `Empezaste con ${money(START)} y terminaste con ${money(cap)}. La próxima vez ya sabes qué cuidar.`,
    );
    onFinish({
      game: "aventura",
      score: Math.max(0, Math.round(cap / 10)),
      finalCapital: cap,
      insights,
      playedAt: new Date().toISOString(),
    });
  };

  const props = { playerName, roomCode };

  if (step === "c1") {
    return (
      <Slice
        {...props}
        onFinish={(r) => {
          const ratio = Math.min(1.8, Math.max(0.4, (r.finalCapital ?? START) / START));
          setSlicePct(Math.round((ratio - 1) * 100));
          setCap(Math.round(START * ratio));
          setStep("q1");
        }}
      />
    );
  }
  if (step === "c2") {
    return (
      <Hurry
        {...props}
        onFinish={(r) => {
          const extra = Math.round(Math.min(4000, Math.max(0, r.finalCapital ?? 0)));
          setSaved(extra);
          setNotes2(r.insights.slice(0, 2));
          setCap((c) => c + extra);
          setStep("q2");
        }}
      />
    );
  }

  return (
    <main className="min-h-screen select-none px-3 py-6">
      {step !== "intro" && <Header cap={cap} chapter={chapter} />}

      {step === "intro" && (
        <Card emoji="💸" title="Tu primera lana" button="¡Vamos!" onClick={() => setStep("c1i")}>
          <p>Hoy te cayó tu primer aguinaldo grande: <b className="text-emerald-300">{money(START)}</b>.</p>
          <p>Tienes un día para decidir qué hacer con él. En el camino te vas a topar con gente, ofertas y noticias.</p>
          <p className="text-sm text-slate-400">Son 3 partes cortitas. No hay examen, solo decisiones.</p>
        </Card>
      )}

      {step === "c1i" && (
        <Card emoji="🧺" title="Parte 1: El tianguis" button="A caminar" onClick={() => setStep("c1")}>
          <p>Vas al tianguis a echar un ojo. Hay de todo: cosas que sí te dejan lana y cosas que no.</p>
          <p>Corta lo bueno pasando el dedo o el mouse. Esquiva lo malo.</p>
        </Card>
      )}

      {step === "q1" && (
        <>
          <p className="mx-auto mb-3 max-w-xl text-center text-slate-300">
            En el tianguis {slicePct >= 0 ? `ganaste ${slicePct}%` : `perdiste ${Math.abs(slicePct)}%`} de tu lana.
          </p>
          <Pregunta
            d={PRIMO}
            onDone={(c) => { setC1(c); setCap((x) => Math.round(x * (1 + c.delta))); setStep("c2i"); }}
          />
        </>
      )}

      {step === "c2i" && (
        <Card emoji="🐷" title="Parte 2: Tu ahorro del mes" button="¡A ahorrar!" onClick={() => setStep("c2")}>
          <p>Pasa un mes y quieres juntar más. Aprieta la barra espaciadora (o toca la pantalla) para ahorrar.</p>
          <p>Entre más constante seas, más crece tu ahorro.</p>
        </Card>
      )}

      {step === "q2" && (
        <Card emoji="🐷" title="Tu ahorro del mes" button="Seguir al súper" onClick={() => setStep("c3")}>
          <p>Ahorraste <b className="text-emerald-300">{money(saved)}</b> extra este mes.</p>
          {notes2.map((n, i) => (
            <p key={i} className="rounded-xl bg-white/5 p-3 text-left text-sm">💡 {n}</p>
          ))}
        </Card>
      )}

      {step === "c3" && (
        <div className="glass mx-auto max-w-xl rounded-3xl p-6">
          <div className="text-center text-5xl">🛒</div>
          <h2 className="mt-2 text-center text-2xl font-black">Parte 3: El súper</h2>
          <p className="mt-3 text-slate-300">
            Ya traes <b className="text-emerald-300">{money(cap)}</b>. Es hora de ponerlo a trabajar. Reparte tu lana en 3 canastas:
          </p>
          <div className="mt-4 space-y-4">
            {CANASTAS.map((c, i) => (
              <div key={c.id}>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{c.emoji} {c.name}</span>
                  <span className="font-bold text-emerald-300">{pct[i]}%</span>
                </div>
                <p className="text-xs text-slate-400">{c.blurb}</p>
                <input type="range" min={0} max={100} value={w[i]} className="mt-1 w-full accent-emerald-400"
                  onChange={(e) => setW((old) => { const n = [...old] as [number, number, number]; n[i] = Number(e.target.value); return n; })} />
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl bg-white/5 p-4 text-sm">
            <p className="font-semibold">Hoy puede salir una de estas noticias:</p>
            <ul className="mt-2 space-y-1 text-slate-300">
              {NOTICIAS.map((n) => (
                <li key={n.id}>{n.emoji} {n.name} <span className="text-slate-500">({Math.round(n.prob * 100)}% de probabilidad)</span></li>
              ))}
            </ul>
          </div>
          <button className="btn-grad mt-5 w-full rounded-xl py-3 text-lg" onClick={confirmRepartir}>Ver qué pasa</button>
        </div>
      )}

      {step === "r3" && noticia && (
        <Card emoji={noticia.emoji} title={noticia.name} button="Terminar" onClick={finish}>
          <p>{noticia.desc}</p>
          <p className="text-lg">
            Pasaste de <b>{money(before)}</b> a{" "}
            <b className={cap >= before ? "text-emerald-300" : "text-rose-300"}>{money(cap)}</b>
          </p>
          <p className="text-sm text-slate-400">Las noticias no las controlas. Cómo repartes tu lana, sí.</p>
        </Card>
      )}
    </main>
  );
}
