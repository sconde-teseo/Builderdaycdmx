import type { GameMeta } from "./types";

// Un solo juego con 3 rondas. Los minijuegos sueltos (slice, hurry, supermarket) siguen
// existiendo como rutas, pero ya no salen en el menú.
export const GAMES: GameMeta[] = [
  {
    id: "aventura",
    title: "Tu primera lana",
    tagline: "Te cae tu primer aguinaldo. 3 partes, una historia, cero examen.",
    lesson: "Cuidar tu dinero de estafas, gastos y sustos",
    emoji: "💸",
    href: "/play/aventura",
  },
];
