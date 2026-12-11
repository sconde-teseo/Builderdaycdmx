// Motor de Slice Market: lógica + render en canvas (sin dependencias).

export type KindId =
  | "etf" | "bono" | "blue" | "oro"
  | "tech" | "emerg" | "fibra" | "petro"
  | "estafa" | "cripto" | "deuda";
type Cat = "good" | "risky" | "trap";

interface Kind {
  id: KindId; emoji: string; label: string; cat: Cat;
  pts: number; money: number; color: string;
}

export const KINDS: Record<KindId, Kind> = {
  etf: { id: "etf", emoji: "📈", label: "ETF indexado", cat: "good", pts: 100, money: 300, color: "#34d399" },
  bono: { id: "bono", emoji: "🏦", label: "Bono", cat: "good", pts: 60, money: 150, color: "#34d399" },
  blue: { id: "blue", emoji: "🏢", label: "Acción blue-chip", cat: "good", pts: 90, money: 250, color: "#34d399" },
  oro: { id: "oro", emoji: "🥇", label: "Oro", cat: "good", pts: 70, money: 180, color: "#34d399" },
  tech: { id: "tech", emoji: "🚀", label: "Startup tech", cat: "risky", pts: 160, money: 600, color: "#fbbf24" },
  emerg: { id: "emerg", emoji: "🌎", label: "Mercados emergentes", cat: "risky", pts: 150, money: 550, color: "#fbbf24" },
  fibra: { id: "fibra", emoji: "🏠", label: "Fibra inmobiliaria", cat: "risky", pts: 140, money: 500, color: "#fbbf24" },
  petro: { id: "petro", emoji: "🛢️", label: "Materias primas", cat: "risky", pts: 150, money: 550, color: "#fbbf24" },
  estafa: { id: "estafa", emoji: "🚩", label: "Estafa piramidal", cat: "trap", pts: -200, money: -1500, color: "#fb7185" },
  cripto: { id: "cripto", emoji: "🎰", label: "Hot tip cripto", cat: "trap", pts: -150, money: -1000, color: "#fb7185" },
  deuda: { id: "deuda", emoji: "💳", label: "Deuda 45% interés", cat: "trap", pts: -120, money: -800, color: "#fb7185" },
};

const GOOD: KindId[] = ["etf", "bono", "blue", "oro"];
const RISKY: KindId[] = ["tech", "emerg", "fibra", "petro"];
const TRAPS: KindId[] = ["estafa", "cripto", "deuda"];

const GAME_TIME = 60;
const START_CAPITAL = 10000;
const WINDOW = 6;

interface Ent {
  id: number; kind: KindId; x: number; y: number; vx: number; vy: number;
  rot: number; vr: number; r: number; sliced: boolean; born: number;
  // para mitades
  half?: -1 | 1; life?: number;
}
interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
interface FText { x: number; y: number; text: string; sub?: string; color: string; life: number; big: boolean }
interface Pt { x: number; y: number; t: number }
interface PendingPt { x: number; y: number; t: number; start: boolean }

export interface SliceState {
  ents: Ent[]; halves: Ent[]; parts: Part[]; texts: FText[];
  trail: Pt[]; lastPt: { x: number; y: number } | null; pending: PendingPt[];
  time: number; capital: number; shownCapital: number; score: number; lives: number;
  streak: number; bestStreak: number; recent: KindId[];
  spawnIn: number; nextId: number; shake: number; flash: number; flashColor: string;
  over: boolean;
  // estadísticas
  cuts: Record<KindId, number>;
  seen: Record<KindId, number>;
  moneyBy: Record<KindId, number>;
  trapsCut: number; trapsMissed: number;
  riskyLoss: number; riskyLossCount: number; riskyWin: number; riskyWinCount: number;
  peakDiv: number; divSum: number; divN: number; repeatCuts: number;
}

const zero = (): Record<KindId, number> =>
  Object.fromEntries(Object.keys(KINDS).map((k) => [k, 0])) as Record<KindId, number>;

export function createState(): SliceState {
  return {
    ents: [], halves: [], parts: [], texts: [], trail: [], lastPt: null, pending: [],
    time: GAME_TIME, capital: START_CAPITAL, shownCapital: START_CAPITAL, score: 0, lives: 3,
    streak: 0, bestStreak: 0, recent: [], spawnIn: 0.6, nextId: 1, shake: 0, flash: 0, flashColor: "#fff",
    over: false, cuts: zero(), seen: zero(), moneyBy: zero(),
    trapsCut: 0, trapsMissed: 0, riskyLoss: 0, riskyLossCount: 0, riskyWin: 0, riskyWinCount: 0,
    peakDiv: 0, divSum: 0, divN: 0, repeatCuts: 0,
  };
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const fmt = (n: number) => Math.abs(Math.round(n)).toLocaleString("en-US");

function radius(w: number, h: number) {
  return Math.max(28, Math.min(46, Math.min(w, h) * 0.075));
}

function spawn(s: SliceState, w: number, h: number) {
  const diff = 1 - s.time / GAME_TIME; // 0..1
  const trapP = 0.18 + diff * 0.17;
  const riskyP = 0.22;
  const roll = Math.random();
  const kind = roll < trapP ? pick(TRAPS) : roll < trapP + riskyP ? pick(RISKY) : pick(GOOD);
  const r = radius(w, h);
  const x = rnd(w * 0.12, w * 0.88);
  const g = h * (1.1 + diff * 0.5);
  const peak = h * rnd(0.5, 0.85);
  const vy = -Math.sqrt(2 * g * peak);
  const tFlight = (-vy / g) * 2;
  const targetX = rnd(w * 0.15, w * 0.85);
  const vx = (targetX - x) / tFlight;
  s.ents.push({
    id: s.nextId++, kind, x, y: h + r, vx, vy, rot: rnd(0, 6), vr: rnd(-2.5, 2.5), r, sliced: false, born: s.time,
  });
  s.seen[kind]++;
  // guardar g en entidad vía closure no es posible: se usa fórmula global en step
}

function diversity(recent: KindId[]) {
  return new Set(recent).size;
}

function burst(s: SliceState, x: number, y: number, color: string, n: number, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = rnd(60, speed);
    s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: rnd(0.4, 0.9), color, size: rnd(2, 5.5) });
  }
}

function cut(s: SliceState, e: Ent) {
  e.sliced = true;
  const k = KINDS[e.kind];
  s.cuts[e.kind]++;
  s.halves.push({ ...e, half: -1, life: 0 }, { ...e, half: 1, life: 0 });

  if (k.cat === "trap") {
    s.trapsCut++;
    s.lives--;
    s.streak = 0;
    s.capital += k.money;
    s.moneyBy[e.kind] += k.money;
    s.score = Math.max(0, s.score + k.pts);
    s.shake = 0.5;
    s.flash = 0.35;
    s.flashColor = "#ef4444";
    burst(s, e.x, e.y, "#fb7185", 26, 340);
    s.texts.push({ x: e.x, y: e.y, text: `-$${fmt(k.money)}`, sub: `${k.label}: -1 vida`, color: "#fb7185", life: 0, big: true });
    if (s.lives <= 0) s.over = true;
    return;
  }

  s.recent.push(e.kind);
  if (s.recent.length > WINDOW) s.recent.shift();
  const d = diversity(s.recent);
  s.peakDiv = Math.max(s.peakDiv, d);
  s.divSum += d;
  s.divN++;

  // rendimientos decrecientes por repetir el mismo activo seguido
  let same = 0;
  for (let i = s.recent.length - 1; i >= 0 && s.recent[i] === e.kind; i--) same++;
  const decay = Math.max(0.25, Math.pow(0.6, same - 1));
  if (same > 1) s.repeatCuts++;
  s.streak++;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
  const combo = 1 + Math.min(s.streak, 20) * 0.04;

  let mult: number;
  if (k.cat === "good") mult = (1 + 0.12 * (d - 1)) * decay;
  else mult = d >= 4 ? 2.2 : d === 3 ? 1.1 : -0.5; // riesgo medio: premia diversificar

  const money = Math.round(k.money * mult * (mult > 0 ? combo : 1));
  const pts = mult > 0 ? Math.round(k.pts * mult * combo) : 0;
  s.capital += money;
  s.score += pts;
  s.moneyBy[e.kind] += money;
  if (k.cat === "risky") {
    if (money < 0) { s.riskyLoss += -money; s.riskyLossCount++; }
    else { s.riskyWin += money; s.riskyWinCount++; }
  }

  const col = money < 0 ? "#fb7185" : k.cat === "risky" ? "#fbbf24" : "#34d399";
  let sub: string | undefined;
  if (money < 0) { sub = "riesgo sin diversificar"; s.streak = 0; s.shake = 0.15; }
  else if (same > 1) sub = "repetido: rinde menos";
  else if (d >= 4) sub = "¡bonus diversificación!";
  else if (k.cat === "risky" && d < 4) sub = "diversifica para ganar más";
  burst(s, e.x, e.y, col, 16);
  s.texts.push({ x: e.x, y: e.y, text: `${money < 0 ? "-" : "+"}$${fmt(money)}`, sub, color: col, life: 0, big: false });
}

function segHitsCircle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, r: number) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((cx - ax) * dx + (cy - ay) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const px = ax + t * dx, py = ay + t * dy;
  return (cx - px) ** 2 + (cy - py) ** 2 <= r * r;
}

export function step(s: SliceState, dt: number, w: number, h: number, running: boolean, now: number) {
  const diff = 1 - s.time / GAME_TIME;
  const g = h * (1.1 + diff * 0.5);

  // entrada
  for (const p of s.pending) {
    if (p.start || !s.lastPt) {
      s.lastPt = { x: p.x, y: p.y };
      s.trail.push({ x: p.x, y: p.y, t: now });
      continue;
    }
    if (running) {
      for (const e of s.ents) {
        if (!e.sliced && segHitsCircle(s.lastPt.x, s.lastPt.y, p.x, p.y, e.x, e.y, e.r * 0.95)) {
          // ignora toques casi inmóviles (tiene que ser un corte)
          if (Math.hypot(p.x - s.lastPt.x, p.y - s.lastPt.y) > 2) cut(s, e);
        }
      }
    }
    s.trail.push({ x: p.x, y: p.y, t: now });
    s.lastPt = { x: p.x, y: p.y };
  }
  s.pending.length = 0;
  s.trail = s.trail.filter((t) => now - t.t < 220);

  if (running && !s.over) {
    s.time -= dt;
    if (s.time <= 0) { s.time = 0; s.over = true; }
    s.spawnIn -= dt;
    if (s.spawnIn <= 0) {
      const n = Math.random() < 0.25 + diff * 0.3 ? (Math.random() < 0.4 ? 3 : 2) : 1;
      for (let i = 0; i < n; i++) spawn(s, w, h);
      s.spawnIn = rnd(0.55, 1.0) * (1 - diff * 0.45) + 0.15;
    }
  } else if (!running && s.ents.length < 5 && s.time === GAME_TIME) {
    // fondo vivo en la pantalla de inicio
    s.spawnIn -= dt;
    if (s.spawnIn <= 0) { spawn(s, w, h); s.spawnIn = 0.9; }
  }

  for (const e of s.ents) {
    e.vy += g * dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.rot += e.vr * dt;
  }
  for (const e of s.ents) {
    if (!e.sliced && e.vy > 0 && e.y > h + e.r + 4) {
      e.sliced = true; // salió sin cortarse
      if (KINDS[e.kind].cat === "trap") s.trapsMissed++;
    }
  }
  s.ents = s.ents.filter((e) => !(e.sliced) );
  for (const e of s.halves) {
    e.vy += g * dt;
    e.x += e.vx * dt + (e.half ?? 1) * 70 * dt;
    e.y += e.vy * dt;
    e.rot += (e.half ?? 1) * 3 * dt;
    e.life = (e.life ?? 0) + dt;
  }
  s.halves = s.halves.filter((e) => e.y < h + 80 && (e.life ?? 0) < 1.6);
  for (const p of s.parts) {
    p.life += dt;
    p.vy += 500 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  s.parts = s.parts.filter((p) => p.life < p.max);
  for (const t of s.texts) { t.life += dt; t.y -= 40 * dt; }
  s.texts = s.texts.filter((t) => t.life < 1.3);
  s.shake = Math.max(0, s.shake - dt * 1.6);
  s.flash = Math.max(0, s.flash - dt * 1.5);
  s.shownCapital += (s.capital - s.shownCapital) * Math.min(1, dt * 8);
}

function drawAsset(ctx: CanvasRenderingContext2D, e: Ent, now: number, showLabel: boolean) {
  const k = KINDS[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  if (showLabel) {
    // aro de color según categoría
    const pulse = k.cat === "trap" ? 0.5 + 0.5 * Math.sin(now / 120) : 0.35;
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 1.08, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15,23,42,0.55)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = k.color;
    ctx.globalAlpha = 0.5 + pulse * 0.5;
    ctx.shadowColor = k.color;
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
  ctx.rotate(e.rot);
  if (e.half) {
    ctx.beginPath();
    if (e.half < 0) ctx.rect(-e.r * 2, -e.r * 2, e.r * 2, e.r * 4);
    else ctx.rect(0, -e.r * 2, e.r * 2, e.r * 4);
    ctx.clip();
    ctx.globalAlpha = Math.max(0, 1 - (e.life ?? 0) / 1.6);
  }
  ctx.font = `${Math.round(e.r * 1.35)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(k.emoji, 0, 2);
  ctx.restore();

  if (showLabel && !e.half) {
    ctx.save();
    ctx.font = `600 ${Math.max(10, Math.round(e.r * 0.34))}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tw = ctx.measureText(k.label).width + 12;
    const ty = e.y + e.r + 14;
    ctx.fillStyle = "rgba(2,6,23,0.75)";
    ctx.beginPath();
    ctx.roundRect(e.x - tw / 2, ty - 9, tw, 18, 9);
    ctx.fill();
    ctx.fillStyle = k.color;
    ctx.fillText(k.label, e.x, ty);
    ctx.restore();
  }
}

export function draw(ctx: CanvasRenderingContext2D, s: SliceState, w: number, h: number, now: number, running: boolean) {
  ctx.save();
  // fondo
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0b1226");
  bg.addColorStop(0.55, "#101a3a");
  bg.addColorStop(1, "#1a1040");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // cuadrícula + línea de mercado decorativa
  ctx.strokeStyle = "rgba(148,163,184,0.06)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.beginPath();
  for (let x = 0; x <= w; x += 12) {
    const y = h * 0.72 + Math.sin(x / 70 + now / 1800) * 26 + Math.sin(x / 23 + now / 900) * 8 - (x / w) * 60;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = "rgba(52,211,153,0.15)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // shake
  if (s.shake > 0) {
    const m = s.shake * 14;
    ctx.translate(rnd(-m, m), rnd(-m, m));
  }

  for (const e of s.halves) drawAsset(ctx, e, now, false);
  for (const e of s.ents) drawAsset(ctx, e, now, true);

  // partículas
  for (const p of s.parts) {
    ctx.globalAlpha = 1 - p.life / p.max;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // estela
  if (s.trail.length > 1) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 1; i < s.trail.length; i++) {
      const a = s.trail[i - 1], b = s.trail[i];
      const age = Math.max(0, 1 - (now - b.t) / 220);
      ctx.strokeStyle = `rgba(165,243,252,${age})`;
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2 + age * 8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }

  // números flotantes
  for (const t of s.texts) {
    const a = Math.max(0, 1 - t.life / 1.3);
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const sc = 1 + Math.max(0, 0.3 - t.life) * 1.5;
    ctx.font = `800 ${Math.round((t.big ? 30 : 24) * sc)}px system-ui, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(2,6,23,0.85)";
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    if (t.sub) {
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.strokeText(t.sub, t.x, t.y + 22);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(t.sub, t.x, t.y + 22);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // flash de daño
  if (s.flash > 0) {
    ctx.fillStyle = s.flashColor;
    ctx.globalAlpha = s.flash * 0.5;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, s, w, h, running);
}

function drawHud(ctx: CanvasRenderingContext2D, s: SliceState, w: number, h: number, running: boolean) {
  const pad = 12;
  const compact = w < 520;
  ctx.save();
  ctx.fillStyle = "rgba(2,6,23,0.55)";
  ctx.fillRect(0, 0, w, compact ? 74 : 62);

  // capital
  const gain = s.capital - START_CAPITAL;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 11px system-ui, sans-serif";
  ctx.fillText("CAPITAL", pad, 8);
  ctx.font = `800 ${compact ? 22 : 26}px system-ui, sans-serif`;
  ctx.fillStyle = gain >= 0 ? "#6ee7b7" : "#fda4af";
  ctx.fillText(`$${Math.round(s.shownCapital).toLocaleString("en-US")}`, pad, 22);

  // tiempo
  ctx.textAlign = "center";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 11px system-ui, sans-serif";
  ctx.fillText("TIEMPO", w / 2, 8);
  ctx.font = "800 26px system-ui, sans-serif";
  ctx.fillStyle = s.time < 10 ? "#fb7185" : "#f8fafc";
  ctx.fillText(`${Math.ceil(s.time)}s`, w / 2, 22);

  // vidas
  ctx.textAlign = "right";
  ctx.font = "22px system-ui, 'Segoe UI Emoji', sans-serif";
  let hearts = "";
  for (let i = 0; i < 3; i++) hearts += i < s.lives ? "❤️" : "🖤";
  ctx.fillText(hearts, w - pad, 10);
  ctx.font = "600 11px system-ui, sans-serif";
  ctx.fillStyle = "#cbd5e1";
  ctx.fillText(`Puntos ${Math.round(s.score).toLocaleString("en-US")}`, w - pad, 40);

  // racha + diversificación
  const by = compact ? 52 : 44;
  ctx.textAlign = "left";
  ctx.font = "700 12px system-ui, sans-serif";
  ctx.fillStyle = s.streak >= 5 ? "#fbbf24" : "#cbd5e1";
  ctx.fillText(`🔥 Racha x${s.streak}`, pad, by);
  const d = diversity(s.recent);
  const barX = compact ? pad + 92 : pad + 110;
  const barW = Math.min(240, w - barX - pad - (compact ? 4 : 120));
  if (barW > 40) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText("Diversificación", barX, by + 1);
    const lx = barX + 92;
    const segW = Math.max(10, (barW - 92) / 5 - 3);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < d ? (d >= 4 ? "#34d399" : d === 3 ? "#fbbf24" : "#fb7185") : "rgba(148,163,184,0.25)";
      ctx.beginPath();
      ctx.roundRect(lx + i * (segW + 3), by + 1, segW, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText(d >= 4 ? "Alta" : d === 3 ? "Media" : s.recent.length ? "Baja" : "-", lx + 5 * (segW + 3) + 4, by + 1);
  }
  if (!running && s.over === false) { /* nada */ }
  void h;
  ctx.restore();
}

export function buildInsights(s: SliceState): string[] {
  const out: string[] = [];
  const goodCuts = [...GOOD, ...RISKY].reduce((a, k) => a + s.cuts[k], 0);

  // 1. Trampas
  const trapList = TRAPS.map((k) => ({ k, n: s.cuts[k] })).sort((a, b) => b.n - a.n);
  if (s.trapsCut > 0) {
    const top = trapList[0];
    const lost = TRAPS.reduce((a, k) => a - s.moneyBy[k], 0);
    const advice: Record<string, string> = {
      estafa: "si algo promete rendimientos garantizados altos, es señal de alarma: nadie puede asegurarlos",
      cripto: "no inviertas en lo que no entiendes ni por un 'dato seguro' de un desconocido",
      deuda: "una deuda al 45% de interés crece más rápido de lo que casi cualquier inversión rinde",
    };
    out.push(
      `Cortaste ${s.trapsCut} trampa${s.trapsCut > 1 ? "s" : ""} (${KINDS[top.k].label.toLowerCase()} fue la más frecuente) y te costaron $${fmt(lost)}: ${advice[top.k]}.`,
    );
  } else if (s.trapsMissed > 0) {
    out.push(`Esquivaste las ${s.trapsMissed} trampas que aparecieron: desconfiar de promesas de dinero fácil protege tu capital mejor que cualquier rendimiento.`);
  }

  // 2. Concentración
  if (goodCuts >= 4) {
    const ranked = [...GOOD, ...RISKY].map((k) => ({ k, n: s.cuts[k] })).sort((a, b) => b.n - a.n);
    const share = Math.round((ranked[0].n / goodCuts) * 100);
    if (share >= 40) {
      out.push(`Tu portafolio fue ${share}% ${KINDS[ranked[0].k].label.toLowerCase()}: concentrar en un solo activo te hace depender de su suerte; diversificar reduce la caída cuando uno falla.`);
    } else {
      const kinds = ranked.filter((r) => r.n > 0).length;
      out.push(`Repartiste tu portafolio en ${kinds} tipos de activo (el mayor pesó solo ${share}%): esa diversificación es la que te dio los bonus de rendimiento.`);
    }
  } else if (goodCuts > 0) {
    out.push("Cortaste muy pocos activos productivos: quedarte fuera del mercado también tiene costo, porque tu dinero no crece.");
  }

  // 3. Riesgo medio
  if (s.riskyLossCount > 0 && s.riskyLossCount >= s.riskyWinCount) {
    out.push(`Cortaste ${s.riskyLossCount} activos de riesgo con poca variedad y perdiste $${fmt(s.riskyLoss)}: el riesgo solo paga bien cuando va acompañado de otros activos que lo equilibren.`);
  } else if (s.riskyWinCount > 0) {
    out.push(`Tus ${s.riskyWinCount} activos de riesgo medio te dejaron +$${fmt(s.riskyWin)}${s.riskyLossCount ? ` (y ${s.riskyLossCount} te restaron $${fmt(s.riskyLoss)})` : ""}: con un portafolio variado, el riesgo se compensa y se vuelve rendimiento.`);
  }

  // 4. Repetición / racha
  if (out.length < 4) {
    if (s.repeatCuts >= 3) {
      out.push(`Repetiste el mismo activo ${s.repeatCuts} veces seguidas y cada corte rindió menos: los rendimientos decrecientes son el castigo por no variar.`);
    } else if (s.bestStreak >= 8) {
      out.push(`Tu mejor racha fue de ${s.bestStreak} cortes sin caer en trampas: la disciplina constante, sin errores costosos, es lo que hace crecer el capital.`);
    }
  }
  const gain = s.capital - START_CAPITAL;
  if (out.length < 2) {
    out.push(gain >= 0
      ? `Terminaste con +$${fmt(gain)} sobre tus $10,000 iniciales: evitar pérdidas grandes importa tanto como ganar.`
      : `Terminaste con -$${fmt(gain)} bajo tus $10,000 iniciales: una sola pérdida grande necesita varias ganancias para recuperarse.`);
  }
  if (out.length < 2) out.push("Juega otra vez variando los activos que cortas y observa cómo sube tu medidor de diversificación.");
  return out.slice(0, 4);
}
