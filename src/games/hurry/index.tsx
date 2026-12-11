"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps, GameResult } from "@/lib/types";

// ---------- Constantes ----------
const YEARS = 3;
const YEAR_SECS = 20;
const RATE = 0.25; // rendimiento anual (acelerado para el juego)
const BASE_DEPOSIT = 10;
const COMBO_GAP = 700; // ms para mantener el combo
const YEAR_END_MS = 2200;

type Phase = "intro" | "play" | "event" | "yearEnd" | "done";
type EventKind = "inflation" | "offer" | "ant";

interface Pt { t: number; deposited: number; value: number }
interface Particle { id: number; dx: number; dy: number; born: number; e: string }

interface G {
  phase: Phase;
  year: number; // 0..2
  yearT: number;
  totalT: number;
  value: number;
  deposited: number;
  deposits: number[];
  presses: number;
  combo: number;
  maxCombo: number;
  lastPress: number;
  pressTimes: number[];
  queue: EventKind[];
  eventAt: number;
  eventDone: boolean;
  event: EventKind | null;
  yearEndFrom: number;
  yearEndTo: number;
  yearEndStart: number;
  history: Pt[];
  lastSample: number;
  toast: string;
  toastUntil: number;
  shake: number;
  parts: Particle[];
  // decisiones
  cashLoss: number; // $ perdidos por quedarse en efectivo
  cashLossPct: number;
  hedged: boolean;
  withdrew: { year: number; amount: number; lost: number } | null;
  antPaid: number;
  antLost: number;
  keptOffer: boolean;
}

const shuffle = <T,>(a: T[]) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

const money = (n: number) => "$" + Math.round(n).toLocaleString("es-MX");

function fresh(): G {
  return {
    phase: "intro", year: 0, yearT: 0, totalT: 0, value: 0, deposited: 0,
    deposits: [0, 0, 0], presses: 0, combo: 0, maxCombo: 0, lastPress: 0,
    pressTimes: [], queue: shuffle<EventKind>(["inflation", "offer", "ant"]),
    eventAt: 6 + Math.random() * 8, eventDone: false, event: null,
    yearEndFrom: 0, yearEndTo: 0, yearEndStart: 0,
    history: [{ t: 0, deposited: 0, value: 0 }], lastSample: 0,
    toast: "", toastUntil: 0, shake: 0, parts: [],
    cashLoss: 0, cashLossPct: 0, hedged: false, withdrew: null,
    antPaid: 0, antLost: 0, keptOffer: false,
  };
}

// ---------- Sonido ----------
function useBeep() {
  const ctx = useRef<AudioContext | null>(null);
  const muted = useRef(false);
  return {
    setMuted: (m: boolean) => { muted.current = m; },
    beep: (freq: number, dur = 0.06, type: OscillatorType = "square") => {
      if (muted.current || typeof window === "undefined") return;
      try {
        if (!ctx.current) {
          const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!AC) return;
          ctx.current = new AC();
        }
        const c = ctx.current;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type;
        o.frequency.value = freq;
        g.gain.value = 0.04;
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
        o.connect(g).connect(c.destination);
        o.start();
        o.stop(c.currentTime + dur);
      } catch { /* sonido opcional */ }
    },
  };
}

// ---------- Gráfica SVG ----------
function Chart({ pts }: { pts: Pt[] }) {
  const W = 320, H = 170, P = 14;
  const maxT = Math.max(1, pts[pts.length - 1]?.t ?? 1);
  const maxV = Math.max(1, ...pts.map((p) => Math.max(p.value, p.deposited)));
  const x = (t: number) => P + (t / maxT) * (W - 2 * P);
  const y = (v: number) => H - P - (v / maxV) * (H - 2 * P);
  const line = (k: "deposited" | "value") => pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p[k]).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-slate-900">
      {[1, 2].map((i) => (
        <line key={i} x1={x((maxT * i) / 3)} x2={x((maxT * i) / 3)} y1={P} y2={H - P} stroke="#334155" strokeDasharray="3 3" />
      ))}
      <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="#475569" />
      <path d={line("deposited")} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
      <path d={line("value")} fill="none" stroke="#fbbf24" strokeWidth="3" />
      <text x={P + 2} y={P + 4} fill="#fbbf24" fontSize="10">Tu dinero creció {money(pts[pts.length - 1]?.value ?? 0)}</text>
      <text x={P + 2} y={P + 17} fill="#38bdf8" fontSize="10">Lo que ahorraste {money(pts[pts.length - 1]?.deposited ?? 0)}</text>
      {[1, 2, 3].map((i) => (
        <text key={i} x={x((maxT * i) / 3)} y={H - 2} fill="#94a3b8" fontSize="9" textAnchor="end">Año {i}</text>
      ))}
    </svg>
  );
}

// ---------- Componente ----------
export default function Game({ onFinish }: GameProps) {
  const g = useRef<G>(fresh());
  const [v, setV] = useState<G>(() => g.current);
  const [muted, setMuted] = useState(false);
  const sound = useBeep();
  const pid = useRef(0);

  const toast = (msg: string, ms = 4500) => {
    g.current.toast = msg;
    g.current.toastUntil = performance.now() + ms;
  };

  const sample = (force = false) => {
    const s = g.current;
    if (force || s.totalT - s.lastSample >= 0.5) {
      s.history.push({ t: s.totalT, deposited: s.deposited, value: s.value });
      s.lastSample = s.totalT;
    }
  };

  const startGame = useCallback(() => {
    g.current = fresh();
    g.current.phase = "play";
    sound.beep(660, 0.1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const press = useCallback(() => {
    const s = g.current;
    if (s.phase === "intro") { startGame(); return; }
    if (s.phase !== "play") return;
    const now = performance.now();
    s.combo = now - s.lastPress < COMBO_GAP ? s.combo + 1 : 1;
    s.lastPress = now;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    s.presses++;
    s.pressTimes.push(now);
    const amt = BASE_DEPOSIT * (1 + Math.min(s.combo, 50) / 50);
    s.value += amt;
    s.deposited += amt;
    s.deposits[s.year] += amt;
    s.shake = now + 90;
    sound.beep(300 + Math.min(s.combo, 40) * 12);
    for (let i = 0; i < 2; i++) {
      s.parts.push({ id: pid.current++, dx: (Math.random() - 0.5) * 160, dy: 60 + Math.random() * 90, born: now, e: Math.random() < 0.3 ? "✨" : "🪙" });
    }
    if (s.parts.length > 24) s.parts.splice(0, s.parts.length - 24);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startGame]);

  const choose = useCallback((c: "A" | "B") => {
    const s = g.current;
    if (s.phase !== "event" || !s.event) return;
    const yearsLeft = YEARS - s.year; // años de interés que aún faltan (incluye el actual)
    const grow = Math.pow(1 + RATE, yearsLeft);
    if (s.event === "inflation") {
      if (c === "A") {
        const loss = s.value * 0.1;
        s.value -= loss;
        s.cashLoss += loss;
        s.cashLossPct = 10;
        toast(`📉 Tu dinero guardado en efectivo ya alcanza para menos cosas: -${money(loss)}.`);
        sound.beep(150, 0.25, "sawtooth");
      } else {
        s.hedged = true;
        s.value *= 1.03;
        toast("🛡️ Tu dinero estaba trabajando y te siguió alcanzando para lo mismo. No perdiste nada.");
        sound.beep(880, 0.15);
      }
    } else if (s.event === "offer") {
      const amount = s.value * 0.5;
      if (c === "A") {
        const fee = amount * 0.1;
        s.value -= amount;
        const lost = amount * grow - amount; // crecimiento futuro que no tendrás
        s.withdrew = { year: s.year + 1, amount, lost: lost + fee };
        toast(`💸 Sacaste ${money(amount)} (te cobraron ${money(fee)}). Si lo dejabas, habrías tenido ${money(amount * grow)} al final.`, 6000);
        sound.beep(140, 0.3, "sawtooth");
      } else {
        s.keptOffer = true;
        toast(`💪 ¡Aguantaste! Esos ${money(amount)} llegarán a ~${money(amount * grow)} si los dejas crecer.`, 6000);
        sound.beep(880, 0.15);
      }
    } else {
      const cost = 60 * (s.year + 1);
      if (c === "A") {
        s.value = Math.max(0, s.value - cost);
        s.antPaid += cost;
        s.antLost += cost * grow - cost;
        toast(`☕ -${money(cost)}. Parece poco, pero ahorrado serían ${money(cost * grow)}.`, 5500);
        sound.beep(200, 0.2, "triangle");
      } else {
        toast(`✅ Café de casa. Tus ${money(cost)} siguen trabajando.`);
        sound.beep(880, 0.15);
      }
    }
    s.event = null;
    s.eventDone = true;
    s.phase = "play";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.code === "Space" || k === " ") {
        e.preventDefault();
        if (!e.repeat) press();
      } else if (g.current.phase === "event" && (k === "a" || k === "1")) choose("A");
      else if (g.current.phase === "event" && (k === "b" || k === "2")) choose("B");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, choose]);

  // Bucle
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastRender = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = g.current;
      if (s.phase === "play") {
        s.yearT += dt;
        s.totalT += dt;
        if (now - s.lastPress > COMBO_GAP) s.combo = 0;
        sample();
        if (!s.eventDone && s.yearT >= s.eventAt) {
          s.event = s.queue[s.year];
          s.phase = "event";
          sound.beep(520, 0.2, "triangle");
        } else if (s.yearT >= YEAR_SECS) {
          s.phase = "yearEnd";
          s.yearEndFrom = s.value;
          s.yearEndTo = s.value * (1 + RATE);
          s.yearEndStart = now;
          s.combo = 0;
        }
      } else if (s.phase === "yearEnd") {
        const p = (now - s.yearEndStart) / YEAR_END_MS;
        if (p >= 1) {
          s.value = s.yearEndTo;
          sample(true);
          if (s.year >= YEARS - 1) s.phase = "done";
          else {
            s.year++;
            s.yearT = 0;
            s.eventDone = false;
            s.eventAt = 5 + Math.random() * 9;
            s.phase = "play";
          }
        } else {
          s.value = s.yearEndFrom + (s.yearEndTo - s.yearEndFrom) * (1 - Math.pow(1 - p, 3));
          if (Math.random() < 0.3) sound.beep(500 + p * 700, 0.04, "sine");
        }
      }
      s.pressTimes = s.pressTimes.filter((t) => now - t < 1000);
      s.parts = s.parts.filter((p) => now - p.born < 800);
      if (s.toast && now > s.toastUntil) s.toast = "";
      if (now - lastRender > 33) {
        lastRender = now;
        setV({ ...s, history: s.history, pressTimes: s.pressTimes, parts: s.parts });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cierre
  const finish = () => {
    const s = g.current;
    const interest = s.value - s.deposited;
    const insights: string[] = [];
    const m = Math.pow(1 + RATE, 3), m3 = 1 + RATE;
    insights.push(
      `Ahorraste ${money(s.deposited)} y terminaste con ${money(s.value)}: ${money(Math.max(0, interest))} los puso el interés, o sea tu dinero ganando dinero. Cada $1 que guardaste al inicio se volvió $${m.toFixed(2)}; uno que guardaste al final, solo $${m3.toFixed(2)}. Entre antes empiezas, mejor.`,
    );
    if (s.withdrew) {
      insights.push(`Sacaste dinero en el año ${s.withdrew.year}: perdiste ${money(s.withdrew.lost)} que habrían seguido creciendo (lo que sacaste más lo que te cobraron).`);
    } else if (s.keptOffer) {
      insights.push("Aguantaste la oferta y dejaste tu dinero trabajando: por eso siguió creciendo.");
    }
    if (s.cashLoss > 0) {
      insights.push(`Como dejaste tu dinero guardado en efectivo, ahora te alcanza para ${s.cashLossPct}% menos cosas (${money(s.cashLoss)}), porque todo subió de precio. Ponerlo a trabajar lo habría cuidado.`);
    } else if (s.hedged) {
      insights.push("Cuando todo subió de precio, pusiste tu dinero a trabajar: por eso te siguió alcanzando para lo mismo.");
    }
    if (s.antPaid > 0) {
      insights.push(`Los gastos hormiga (cafecitos, antojitos) te costaron ${money(s.antPaid)}. Si los hubieras ahorrado, ahora serían ${money(s.antPaid + s.antLost)}. Lo chiquito también suma.`);
    }
    const result: GameResult = {
      game: "hurry",
      score: Math.round(s.value + s.maxCombo * 5),
      finalCapital: Math.round(s.value),
      insights: insights.slice(0, 4),
      playedAt: new Date().toISOString(),
    };
    onFinish(result);
  };

  // ---------- Render ----------
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  const pps = v.pressTimes.length;
  const meter = Math.min(1, pps / 8);
  const yearPct = Math.min(1, v.yearT / YEAR_SECS) * 100;
  const shaking = v.shake > now;
  const hint = pps >= 7 ? "¡FUEGO! 🔥" : pps >= 4 ? "Buen ritmo" : "¡Más rápido!";

  return (
    <main className="mx-auto flex min-h-screen max-w-xl select-none flex-col gap-3 bg-slate-950 p-4 text-slate-100">
      <style>{`
        @keyframes coinfly{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--dx),calc(var(--dy) * -1)) scale(.6);opacity:0}}
        @keyframes pop{0%{transform:scale(.8);opacity:0}100%{transform:scale(1);opacity:1}}
        @keyframes pulse2{50%{transform:scale(1.06)}}
      `}</style>

      <header className="flex items-center justify-between text-sm">
        <span className="font-bold">🐷 Hurry Spam</span>
        <span className="text-slate-400">Año {Math.min(v.year + 1, YEARS)}/{YEARS}</span>
        <button
          className="rounded bg-slate-800 px-2 py-1"
          onClick={() => { sound.setMuted(!muted); setMuted(!muted); }}
          aria-label="Silenciar"
        >{muted ? "🔇" : "🔊"}</button>
      </header>

      <div className="h-2 w-full overflow-hidden rounded bg-slate-800">
        <div className="h-full bg-sky-400" style={{ width: `${v.phase === "yearEnd" ? 100 : yearPct}%` }} />
      </div>

      {/* Alcancía */}
      <section className="relative rounded-2xl bg-slate-900 p-4 text-center">
        <div
          className="mx-auto transition-transform"
          style={{ fontSize: `${64 + Math.min(80, v.value / 60)}px`, transform: shaking ? "rotate(-6deg) scale(1.08)" : "none", lineHeight: 1 }}
        >🐷</div>
        <div className={`mt-2 text-4xl font-black tabular-nums ${v.phase === "yearEnd" ? "text-amber-300" : "text-emerald-400"}`}
          style={v.phase === "yearEnd" ? { animation: "pulse2 .25s infinite" } : undefined}>
          {money(v.value)}
        </div>
        <div className="text-xs text-slate-400">ahorrado {money(v.deposited)} · interés {money(Math.max(0, v.value - v.deposited))}</div>
        {v.phase === "yearEnd" && (
          <div className="mt-1 font-bold text-amber-300" style={{ animation: "pop .3s" }}>
            🎉 Fin del año {v.year + 1}: tu ahorro creció {Math.round(RATE * 100)}% (+{money(v.yearEndTo - v.yearEndFrom)})
          </div>
        )}
        {v.parts.map((p) => (
          <span key={p.id} className="pointer-events-none absolute left-1/2 top-16 text-2xl"
            style={{ ["--dx" as string]: `${p.dx}px`, ["--dy" as string]: `${p.dy}px`, animation: "coinfly .8s ease-out forwards" }}>{p.e}</span>
        ))}
      </section>

      {/* Medidor y combo */}
      <section className="flex items-center gap-3">
        <div className="flex-1">
          <div className="mb-1 flex justify-between text-xs text-slate-400"><span>Ritmo: {pps}/s</span><span>{hint}</span></div>
          <div className="h-4 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full transition-all" style={{ width: `${meter * 100}%`, background: meter > 0.8 ? "#f97316" : meter > 0.5 ? "#fbbf24" : "#38bdf8" }} />
          </div>
        </div>
        <div className="w-24 text-center">
          <div className="text-xs text-slate-400">COMBO</div>
          <div className="text-3xl font-black text-fuchsia-400 tabular-nums">x{v.combo}</div>
        </div>
      </section>

      {v.toast && (
        <div className="rounded-lg border border-amber-400/50 bg-amber-400/10 p-3 text-sm" style={{ animation: "pop .25s" }}>{v.toast}</div>
      )}

      {/* Botón de machacar */}
      {(v.phase === "play" || v.phase === "intro") && (
        <button
          onPointerDown={(e) => { e.preventDefault(); press(); }}
          className="touch-manipulation rounded-2xl bg-emerald-500 py-8 text-2xl font-black text-slate-950 shadow-[0_6px_0_#047857] active:translate-y-1 active:shadow-[0_2px_0_#047857]"
          style={shaking ? { transform: `translate(${Math.random() * 4 - 2}px, 2px)` } : undefined}
        >
          {v.phase === "intro" ? "¡EMPEZAR!" : "💰 ¡AHORRA! (ESPACIO / TOCA)"}
        </button>
      )}

      {v.phase === "intro" && (
        <p className="rounded-lg bg-slate-900 p-3 text-sm text-slate-300">
          Aprieta <b>ESPACIO</b> (o toca el botón) para ahorrar. Son 3 años de 20 segundos: al final de cada año tu ahorro crece
          {" "}{Math.round(RATE * 100)}% solito. Van a salir sorpresas: elige con <b>A</b> o <b>B</b>.
        </p>
      )}

      {/* Evento */}
      {v.phase === "event" && v.event && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-slate-900 p-5 text-center" style={{ animation: "pop .25s" }}>
            {v.event === "inflation" && (<>
              <div className="text-6xl">📈</div>
              <h2 className="mt-2 text-2xl font-black text-amber-300">¡TODO SE PUSO MÁS CARO!</h2>
              <p className="mt-1 text-sm text-slate-300">Los precios suben. El dinero que tienes guardado en efectivo alcanza para menos cosas.</p>
              <Opt k="A" label="Dejarlo guardado en efectivo 💵" sub="Te alcanza para ~10% menos cosas" onClick={() => choose("A")} />
              <Opt k="B" label="Ponerlo a trabajar 📊" sub="Crece más rápido de lo que suben los precios" onClick={() => choose("B")} />
            </>)}
            {v.event === "offer" && (<>
              <div className="text-6xl">🏷️</div>
              <h2 className="mt-2 text-2xl font-black text-amber-300">¡OFERTA IMPERDIBLE!</h2>
              <p className="mt-1 text-sm text-slate-300">Una consola 🎮 con 50% de descuento. Puedes sacar la mitad de tu alcancía ({money(v.value * 0.5)}).</p>
              <Opt k="A" label="Sacar el dinero y comprar 🎮" sub="Te cobran 10% y esa lana deja de crecer" onClick={() => choose("A")} />
              <Opt k="B" label="Dejarlo crecer 🌱" sub="Tu dinero sigue trabajando" onClick={() => choose("B")} />
            </>)}
            {v.event === "ant" && (<>
              <div className="text-6xl">☕</div>
              <h2 className="mt-2 text-2xl font-black text-amber-300">GASTO HORMIGA</h2>
              <p className="mt-1 text-sm text-slate-300">Café, antojitos, apps... pequeños gastos que se acumulan: {money(60 * (v.year + 1))} este año.</p>
              <Opt k="A" label="Me lo merezco ☕" sub={`-${money(60 * (v.year + 1))} de tu alcancía`} onClick={() => choose("A")} />
              <Opt k="B" label="Llevo el mío de casa 🏠" sub="No gastas nada" onClick={() => choose("B")} />
            </>)}
          </div>
        </div>
      )}

      {/* Final */}
      {v.phase === "done" && (
        <section className="rounded-2xl bg-slate-900 p-4" style={{ animation: "pop .3s" }}>
          <h2 className="mb-2 text-center text-xl font-black text-amber-300">¡3 años completados!</h2>
          <Chart pts={v.history} />
          <div className="mt-2 flex justify-center gap-4 text-xs">
            <span className="text-sky-400">━ Lo que ahorraste</span>
            <span className="text-amber-400">━ Lo que tu dinero creció</span>
          </div>
          <p className="mt-2 text-center text-sm text-slate-300">
            Ahorraste {money(v.deposited)} → terminaste con <b className="text-emerald-400">{money(v.value)}</b>. Combo máximo: x{v.maxCombo}.
          </p>
          {v.withdrew && (
            <p className="mt-1 text-center text-sm text-rose-300">
              Si no hubieras sacado {money(v.withdrew.amount)}, tendrías {money(v.value + v.withdrew.amount * Math.pow(1 + RATE, YEARS - (v.withdrew.year - 1)))}.
            </p>
          )}
          <button onClick={finish} className="mt-3 w-full rounded-xl bg-emerald-500 py-3 text-lg font-black text-slate-950">
            Ver resultados →
          </button>
        </section>
      )}
    </main>
  );
}

function Opt({ k, label, sub, onClick }: { k: string; label: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="mt-3 flex w-full items-center gap-3 rounded-xl bg-slate-800 p-3 text-left hover:bg-slate-700 active:scale-[0.98]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-xl font-black text-slate-950">{k}</span>
      <span><span className="block font-bold">{label}</span><span className="block text-xs text-slate-400">{sub}</span></span>
    </button>
  );
}
