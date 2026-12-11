// Historia y decisiones de "Tu primera lana". Español de México, sin palabras de banquero.

export const START = 10000;

export interface Choice {
  label: string;
  /** Cambio sobre el dinero que traes (0.1 = +10%, -0.2 = -20%). */
  delta: number;
  /** Qué pasó en la historia. */
  story: string;
  /** Lo que se aprende, en una frase. */
  lesson: string;
  good: boolean;
}

export interface Decision {
  title: string;
  intro: string;
  question: string;
  choices: Choice[];
}

export const PRIMO: Decision = {
  title: "El primo",
  intro: "Ya vas de salida del tianguis cuando se te acerca tu primo, muy emocionado.",
  question: "«Primo, dame tu lana y en un mes te la regreso doble. Es seguro, te lo juro.» ¿Qué haces?",
  choices: [
    {
      label: "Se la doy, es mi primo",
      delta: -0.2,
      story: "Pasó el mes y el primo no contestaba. Te regresó solo una parte de tu lana, con puras excusas.",
      lesson: "Nadie puede asegurar que tu dinero se duplique. Si alguien promete ganar mucho y sin riesgo, mejor duda.",
      good: false,
    },
    {
      label: "Le pregunto cómo lo va a hacer y lo pienso",
      delta: 0,
      story: "Tu primo se puso a dar vueltas y no supo explicar nada. Mejor te quedaste con tu lana.",
      lesson: "Preguntar siempre ayuda. Si no te lo pueden explicar fácil, mala señal.",
      good: true,
    },
    {
      label: "Le digo que no, gracias",
      delta: 0,
      story: "Le dijiste que no con una sonrisa. Tu lana sigue contigo.",
      lesson: "Decir que no a lo que no entiendes también es una buena decisión de dinero.",
      good: true,
    },
  ],
};

export interface Canasta {
  id: "seguro" | "crece" | "picante";
  emoji: string;
  name: string;
  blurb: string;
}

export const CANASTAS: Canasta[] = [
  { id: "seguro", emoji: "🥫", name: "Seguro", blurb: "Gana poquito, pero casi nunca pierde" },
  { id: "crece", emoji: "🌱", name: "Crece poco a poco", blurb: "Sube con calma, a veces baja un poco" },
  { id: "picante", emoji: "🌶️", name: "Picante", blurb: "Puede subir muchísimo o caer muchísimo" },
];

export interface Noticia {
  id: string;
  emoji: string;
  name: string;
  desc: string;
  prob: number;
  /** Cuánto cambia cada canasta (0.1 = +10%). */
  mult: Record<Canasta["id"], number>;
}

export const NOTICIAS: Noticia[] = [
  { id: "calma", emoji: "😌", name: "Un día tranquilo", desc: "No pasa nada especial. Todo sube un poquito.", prob: 0.5, mult: { seguro: 0.02, crece: 0.06, picante: 0.1 } },
  { id: "crisis", emoji: "📉", name: "Mala noticia", desc: "La gente se asusta y gasta menos. Lo arriesgado cae fuerte.", prob: 0.25, mult: { seguro: 0.01, crece: -0.08, picante: -0.4 } },
  { id: "boom", emoji: "🚀", name: "Buena noticia", desc: "A todos les va bien y se anima el mercado. Lo arriesgado se dispara.", prob: 0.25, mult: { seguro: 0.01, crece: 0.12, picante: 0.45 } },
];

export function pickNoticia(): Noticia {
  let r = Math.random();
  for (const n of NOTICIAS) {
    if (r < n.prob) return n;
    r -= n.prob;
  }
  return NOTICIAS[0];
}
