// Rivales simulados para el modo "Contra bots". Sus puntajes se calculan en el
// momento a partir del puntaje del jugador y NUNCA se guardan en el ranking.

export interface BotRow {
  name: string;
  emoji: string;
  score: number;
}

const BOTS = [
  { name: "Bot Novato", emoji: "🐣", lo: 0.45, hi: 0.8 },
  { name: "Bot Cauteloso", emoji: "🐢", lo: 0.75, hi: 1.0 },
  { name: "Bot Arriesgado", emoji: "🦊", lo: 0.4, hi: 1.5 },
  { name: "Bot Pro", emoji: "🤖", lo: 0.95, hi: 1.3 },
];

export function botScores(playerScore: number): BotRow[] {
  const ref = Math.max(100, playerScore);
  return BOTS.map((b) => ({
    name: b.name,
    emoji: b.emoji,
    score: Math.round(ref * (b.lo + Math.random() * (b.hi - b.lo))),
  }));
}
