// Motor puro de SuperMarket Crazy: sin React, determinista con semilla.

export type AssetId = "bonos" | "consumo" | "tech" | "oro" | "cripto";

export interface Asset {
  id: AssetId;
  name: string;
  emoji: string;
  color: string;
  blurb: string;
}

export const ASSETS: Asset[] = [
  { id: "bonos", name: "Bonos", emoji: "🥫", color: "#38bdf8", blurb: "Seguro, poco retorno" },
  { id: "consumo", name: "Consumo", emoji: "🥑", color: "#a3e635", blurb: "Acciones de lo que todos compran" },
  { id: "tech", name: "Tecnología", emoji: "🚀", color: "#a78bfa", blurb: "Volátil, crece rápido" },
  { id: "oro", name: "Oro", emoji: "🥇", color: "#fbbf24", blurb: "Refugio en las tormentas" },
  { id: "cripto", name: "Cripto", emoji: "🌶️", color: "#fb7185", blurb: "Picante: altísimo riesgo" },
];

export const ASSET_IDS = ASSETS.map((a) => a.id);
export const START_CAPITAL = 10000;
export const TOTAL_ROUNDS = 5;

export type Weights = Record<AssetId, number>; // porcentajes que suman 100

export interface MarketEvent {
  id: string;
  name: string;
  emoji: string;
  prob: number; // 0..1
  desc: string;
  rare?: boolean;
  mult: Record<AssetId, number>; // multiplicador por góndola
}

const m = (bonos: number, consumo: number, tech: number, oro: number, cripto: number): Record<AssetId, number> => ({
  bonos, consumo, tech, oro, cripto,
});

export const EVENTS: MarketEvent[] = [
  { id: "calm", name: "Todo tranquilo", emoji: "😌", prob: 0.28, desc: "Mercado aburrido: todo sube un poquito.", mult: m(1.01, 1.03, 1.05, 1.01, 1.1) },
  { id: "recession", name: "Recesión", emoji: "📉", prob: 0.2, desc: "La economía se frena. Lo arriesgado sufre.", mult: m(1.03, 0.93, 0.8, 1.06, 0.55) },
  { id: "techboom", name: "Boom tecnológico", emoji: "🤖", prob: 0.16, desc: "Una nueva IA enamora a Wall Street.", mult: m(1.0, 1.04, 1.3, 0.97, 1.45) },
  { id: "inflation", name: "Pánico por inflación", emoji: "🔥", prob: 0.16, desc: "Los precios se disparan; el oro brilla.", mult: m(0.95, 0.97, 0.88, 1.12, 0.8) },
  { id: "consumer", name: "Auge del consumo", emoji: "🛒", prob: 0.08, desc: "Todos llenan el carrito: ganan las marcas de siempre.", mult: m(1.01, 1.15, 1.03, 0.99, 1.05) },
  { id: "cryptomania", name: "Manía cripto", emoji: "🌶️", prob: 0.05, desc: "Un meme se vuelve viral y la cripto se va a la luna.", mult: m(1.0, 1.01, 1.05, 1.0, 2.2) },
  { id: "cat", name: "Cuelga la bolsa por un gato en el servidor", emoji: "🐱", prob: 0.03, rare: true, desc: "Un gato pisó el teclado del servidor. Pánico tecnológico.", mult: m(0.98, 0.95, 0.6, 1.03, 0.3) },
  { id: "hack", name: "Hackean un exchange", emoji: "🕳️", prob: 0.02, rare: true, desc: "Se esfuman los fondos cripto.", mult: m(1.0, 1.0, 0.98, 1.03, 0.2) },
  { id: "alien", name: "Aliens aterrizan y aceptan pagar en oro", emoji: "👽", prob: 0.02, rare: true, desc: "Demanda cósmica de oro. Nadie lo vio venir.", mult: m(1.0, 0.98, 0.97, 1.5, 0.9) },
];

// ---------- RNG con semilla ----------
export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type Rng = () => number;

export function mulberry32(a: number): Rng {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** RNG derivado de semilla + etiqueta (p. ej. número de ronda): mismos eventos para todos los amigos. */
export function makeRng(seed: string, salt: string | number): Rng {
  return mulberry32(hashSeed(`${seed}::${salt}`));
}

export function pickEvent(rng: Rng): MarketEvent {
  const r = rng();
  let acc = 0;
  for (const e of EVENTS) {
    acc += e.prob;
    if (r < acc) return e;
  }
  return EVENTS[0];
}

// ---------- Estado ----------
export interface RoundRecord {
  round: number; // 1..5
  event: MarketEvent;
  weights: Weights;
  before: number;
  after: number;
  pnl: number;
  contributions: Record<AssetId, number>; // $ ganados/perdidos por góndola
  benchBefore: number;
  benchAfter: number;
  quizCorrect: boolean;
}

export interface GameState {
  seed: string;
  round: number; // rondas ya jugadas
  capital: number;
  benchCapital: number;
  history: RoundRecord[];
}

export function newGame(seed: string): GameState {
  return { seed, round: 0, capital: START_CAPITAL, benchCapital: START_CAPITAL, history: [] };
}

export function equalWeights(): Weights {
  return { bonos: 20, consumo: 20, tech: 20, oro: 20, cripto: 20 };
}

/** Siguiente evento dado el estado (y un RNG opcional; por defecto derivado de semilla + ronda). */
export function nextEvent(state: GameState, rng: Rng = makeRng(state.seed, state.round + 1)): MarketEvent {
  return pickEvent(rng);
}

export function applyRound(state: GameState, weights: Weights, event: MarketEvent, quizCorrect: boolean): GameState {
  const contributions = {} as Record<AssetId, number>;
  let after = 0;
  for (const id of ASSET_IDS) {
    const stake = (state.capital * weights[id]) / 100;
    const val = stake * event.mult[id];
    contributions[id] = val - stake;
    after += val;
  }
  const benchAfter = state.benchCapital * portfolioMultiplier(equalWeights(), event);
  const rec: RoundRecord = {
    round: state.round + 1,
    event,
    weights: { ...weights },
    before: state.capital,
    after,
    pnl: after - state.capital,
    contributions,
    benchBefore: state.benchCapital,
    benchAfter,
    quizCorrect,
  };
  return { ...state, round: state.round + 1, capital: after, benchCapital: benchAfter, history: [...state.history, rec] };
}

// ---------- Estadística ----------
export function portfolioMultiplier(w: Weights, e: MarketEvent): number {
  return ASSET_IDS.reduce((s, id) => s + (w[id] / 100) * e.mult[id], 0);
}

export function assetEV(id: AssetId): number {
  return EVENTS.reduce((s, e) => s + e.prob * e.mult[id], 0);
}

export function assetRisk(id: AssetId): number {
  const ev = assetEV(id);
  return Math.sqrt(EVENTS.reduce((s, e) => s + e.prob * (e.mult[id] - ev) ** 2, 0));
}

/** Esperanza matemática del multiplicador de la ronda, desviación estándar y prob. de perder. */
export function portfolioStats(w: Weights): { ev: number; risk: number; pLoss: number } {
  const ev = EVENTS.reduce((s, e) => s + e.prob * portfolioMultiplier(w, e), 0);
  const risk = Math.sqrt(EVENTS.reduce((s, e) => s + e.prob * (portfolioMultiplier(w, e) - ev) ** 2, 0));
  const pLoss = EVENTS.filter((e) => portfolioMultiplier(w, e) < 1).reduce((s, e) => s + e.prob, 0);
  return { ev, risk, pLoss };
}

/** Pista que se gana al acertar el quiz. Determinista por semilla + ronda. */
export function makeHint(seed: string, round: number): string {
  const rng = makeRng(seed, `hint${round}`);
  if (rng() < 0.5) {
    const top = [...EVENTS].sort((a, b) => b.prob - a.prob).slice(0, 3);
    const e = top[Math.floor(rng() * top.length)];
    return `Pista: "${e.name}" ${e.emoji} tiene ${Math.round(e.prob * 100)}% de probabilidad, de los más probables.`;
  }
  const e = EVENTS[Math.floor(rng() * 6)];
  const a = ASSETS[Math.floor(rng() * ASSETS.length)];
  const x = e.mult[a.id];
  return `Pista: si pasa "${e.name}", ${a.emoji} ${a.name} multiplica ×${x.toFixed(2)} (${x >= 1 ? "+" : ""}${Math.round((x - 1) * 100)}%).`;
}

/** Cambia un slider y reajusta proporcionalmente los demás (la suma siempre es 100). */
export function setWeight(w: Weights, id: AssetId, value: number): Weights {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const others = ASSET_IDS.filter((x) => x !== id);
  const remaining = 100 - v;
  const sum = others.reduce((s, x) => s + w[x], 0);
  const raw = others.map((x) => (sum === 0 ? remaining / others.length : (w[x] * remaining) / sum));
  const floors = raw.map(Math.floor);
  let diff = remaining - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f);
  for (let k = 0; diff > 0 && k < order.length; k++, diff--) floors[order[k].i] += 1;
  const out = { ...w, [id]: v } as Weights;
  others.forEach((x, i) => (out[x] = floors[i]));
  return out;
}

// ---------- Insights ----------
const money = (n: number) => `$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;

export function buildInsights(state: GameState, quizCorrect: number): string[] {
  const h = state.history;
  const out: string[] = [];
  if (h.length === 0) return ["No jugaste ninguna ronda.", "Vuelve a intentarlo para ver tus decisiones."];

  const avg = {} as Weights;
  for (const id of ASSET_IDS) avg[id] = h.reduce((s, r) => s + r.weights[id], 0) / h.length;
  const topId = ASSET_IDS.reduce((a, b) => (avg[b] > avg[a] ? b : a));
  const top = ASSETS.find((a) => a.id === topId)!;
  if (avg[topId] >= 35) {
    const rows = h.map((r) => ({ r, c: r.contributions[topId] }));
    const best = rows.reduce((a, b) => (b.c > a.c ? b : a));
    const worst = rows.reduce((a, b) => (b.c < a.c ? b : a));
    const ev = assetEV(topId);
    const risk = assetRisk(topId);
    let t = `Pusiste en promedio ${Math.round(avg[topId])}% en ${top.emoji} ${top.name}: `;
    t += best.c > 0 ? `ganaste ${money(best.c)} en la ronda ${best.r.round}` : `no te dio ganancias`;
    t += worst.c < 0 ? ` pero perdiste ${money(worst.c)} en la ${worst.r.round}` : "";
    t += `. Su valor esperado es ${ev >= 1 ? "+" : ""}${((ev - 1) * 100).toFixed(1)}% por ronda con volatilidad de ±${(risk * 100).toFixed(0)}%: ${
      risk > 0.25 ? "el valor esperado no justificaba tanta volatilidad." : "un riesgo razonable para lo que rinde."
    }`;
    out.push(t);
  } else {
    out.push(`Repartiste bien: ningún activo pasó de ${Math.round(avg[topId])}% en promedio. Diversificar reduce el golpe de un mal evento.`);
  }

  const best = h.reduce((a, b) => (b.pnl > a.pnl ? b : a));
  const worst = h.reduce((a, b) => (b.pnl < a.pnl ? b : a));
  if (best.round !== worst.round) {
    out.push(
      `Mejor ronda: la ${best.round} (${best.event.emoji} ${best.event.name}) con ${best.pnl >= 0 ? "+" : "-"}${money(best.pnl)}. Peor: la ${worst.round} (${worst.event.emoji} ${worst.event.name}) con ${worst.pnl >= 0 ? "+" : "-"}${money(worst.pnl)}. Los eventos no se controlan; tu reparto sí.`,
    );
  }

  const diff = state.capital - state.benchCapital;
  out.push(
    diff >= 0
      ? `Terminaste con ${money(state.capital)}, ${money(diff)} por encima de repartir todo por igual (${money(state.benchCapital)}). Parte pudo ser suerte, no solo decisión.`
      : `Terminaste con ${money(state.capital)}; repartir todo por igual habría dado ${money(state.benchCapital)} (${money(diff)} más) con menos sobresaltos. Diversificar protege.`,
  );

  out.push(`Acertaste ${quizCorrect} de ${h.length} preguntas de intuición. Entender probabilidad y riesgo es la mejor preparación antes de invertir.`);
  return out.slice(0, 4);
}
