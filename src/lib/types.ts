// Contrato compartido por los 3 minijuegos. NO romper estas firmas sin avisar al lead.

export type GameId = "aventura" | "slice" | "hurry" | "supermarket";

export interface GameMeta {
  id: GameId;
  title: string;
  tagline: string;
  lesson: string; // qué se aprende
  emoji: string;
  href: string;
}

/** Resultado que cada juego entrega al terminar una partida. */
export interface GameResult {
  game: GameId;
  score: number; // puntos del juego (mayor = mejor)
  finalCapital?: number; // capital final simulado, si aplica
  insights: string[]; // 2-4 frases "qué pasó y por qué" para el cierre educativo
  playedAt: string; // ISO
  player?: string; // lo rellena GameShell
}

/** Props que recibe el componente raíz de cada juego. */
export interface GameProps {
  playerName: string;
  roomCode?: string; // si existe, es modo amigos
  onFinish: (result: GameResult) => void;
}

export interface Question {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string; // el "por qué" educativo
  topic: "diversificacion" | "riesgo" | "interes-compuesto" | "inflacion" | "probabilidad";
}
