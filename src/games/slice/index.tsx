"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps, GameResult } from "@/lib/types";
import { buildInsights, createState, step, draw, type SliceState } from "./engine";

type Phase = "ready" | "playing" | "done";

export default function Game({ onFinish }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<SliceState | null>(null);
  const sizeRef = useRef({ w: 800, h: 600, dpr: 1 });
  const finishedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>("ready");
  const [summary, setSummary] = useState<{ score: number; capital: number; reason: string } | null>(null);

  const start = useCallback(() => {
    stateRef.current = createState();
    finishedRef.current = false;
    setSummary(null);
    setPhase("playing");
  }, []);

  // Resize canvas
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      sizeRef.current = { w, h, dpr };
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  // Pointer input
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let down = false;
    const pos = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      down = true;
      canvas.setPointerCapture?.(e.pointerId);
      const s = stateRef.current;
      if (s) {
        s.trail = [];
        s.lastPt = null;
        const p = pos(e);
        s.pending.push({ x: p.x, y: p.y, t: performance.now(), start: true });
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const s = stateRef.current;
      if (!s) return;
      const evs = e.getCoalescedEvents?.() ?? [e];
      for (const ev of evs.length ? evs : [e]) {
        const p = pos(ev);
        s.pending.push({ x: p.x, y: p.y, t: performance.now(), start: false });
      }
    };
    const onUp = () => {
      down = false;
      const s = stateRef.current;
      if (s) s.lastPt = null;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onUp);
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onUp);
    };
  }, []);

  // Game loop (runs for ready/playing/done so the background is alive)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();

    if (!stateRef.current) stateRef.current = createState();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current!;
      const { w, h, dpr } = sizeRef.current;
      const running = phase === "playing";
      step(s, dt, w, h, running, now);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, s, w, h, now, running);
      if (running && s.over && !finishedRef.current) {
        finishedRef.current = true;
        const insights = buildInsights(s);
        const score = Math.max(0, Math.round(s.score));
        const result: GameResult = {
          game: "slice",
          score,
          finalCapital: Math.round(s.capital),
          insights,
          playedAt: new Date().toISOString(),
        };
        setSummary({ score, capital: Math.round(s.capital), reason: s.lives <= 0 ? "Te quedaste sin vidas" : "Se acabó el tiempo" });
        setPhase("done");
        timerRef.current = setTimeout(() => onFinish(result), 2200);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      // do not clear timer on phase change to done->; only on unmount
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);


  return (
    <main className="flex w-full flex-col items-center px-2 py-3">
      <div
        ref={wrapRef}
        className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 shadow-2xl shadow-emerald-900/30"
        style={{ height: "min(78dvh, 680px)", minHeight: 420 }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full select-none"
          style={{ touchAction: "none", cursor: "crosshair" }}
        />
        {phase === "ready" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/70 p-6 text-center backdrop-blur-sm">
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">Slice Market</h2>
            <p className="max-w-md text-sm text-slate-200 sm:text-base">
              Corta con el dedo o el mouse los activos que valen la pena y esquiva las trampas. Varía lo que cortas:
              diversificar multiplica tus ganancias y repetir el mismo activo las reduce.
            </p>
            <div className="grid max-w-md grid-cols-3 gap-2 text-xs text-slate-200">
              <div className="rounded-lg bg-emerald-500/15 p-2 ring-1 ring-emerald-400/40">
                <div className="text-2xl">📈🏦🏢🥇</div>Sólidos: córtalos
              </div>
              <div className="rounded-lg bg-amber-500/15 p-2 ring-1 ring-amber-400/40">
                <div className="text-2xl">🚀🌎🏠</div>Riesgo: sólo si diversificas
              </div>
              <div className="rounded-lg bg-rose-500/15 p-2 ring-1 ring-rose-400/40">
                <div className="text-2xl">🚩🎰💳</div>Trampas: ¡evítalas!
              </div>
            </div>
            <p className="text-xs text-slate-400">60 segundos · 3 vidas · empiezas con $10,000</p>
            <button
              onClick={start}
              className="rounded-full bg-emerald-400 px-8 py-3 text-lg font-bold text-slate-950 shadow-lg shadow-emerald-500/30 transition hover:scale-105 hover:bg-emerald-300 active:scale-95"
            >
              Empezar
            </button>
          </div>
        )}
        {phase === "done" && summary && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/70 text-center backdrop-blur-sm">
            <div className="text-5xl">🏁</div>
            <h2 className="text-3xl font-extrabold text-white">{summary.reason}</h2>
            <p className="text-lg text-emerald-300">Capital final: ${summary.capital.toLocaleString("en-US")}</p>
            <p className="text-slate-200">Puntos: {summary.score.toLocaleString("en-US")}</p>
            <p className="mt-2 text-sm text-slate-400">Preparando tu análisis...</p>
          </div>
        )}
      </div>
    </main>
  );
}

