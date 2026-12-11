import type { Question } from "@/lib/types";

export const QUIZ: Question[] = [
  {
    id: "sm1", topic: "diversificacion",
    prompt: "¿Para qué sirve repartir tu dinero entre varias góndolas?",
    options: ["Para ganar siempre más", "Para que un solo mal evento no te hunda", "Para pagar menos impuestos"],
    correctIndex: 1,
    explanation: "Diversificar no garantiza más ganancia: reduce el daño cuando un activo cae, porque rara vez todos caen igual.",
  },
  {
    id: "sm2", topic: "riesgo",
    prompt: "Un activo da +100% o -90% con igual probabilidad. ¿Cuál es su valor esperado?",
    options: ["-40% (pierdes en promedio)", "+5% (ganas poquito)", "+95% (casi el doble)"],
    correctIndex: 1,
    explanation: "0.5×(+100%) + 0.5×(-90%) = +5%. Parece jugoso, pero la volatilidad es enorme: puedes perder casi todo.",
  },
  {
    id: "sm3", topic: "probabilidad",
    prompt: "Un evento tiene 20% de probabilidad. ¿Qué significa?",
    options: ["Ocurrirá 1 de cada 5 veces, aprox.", "No va a ocurrir", "Ocurrirá justo en la quinta ronda"],
    correctIndex: 0,
    explanation: "20% = 1 de cada 5 en el largo plazo. En 5 rondas puede salir 0, 1 o 3 veces: el azar no reparte parejo en pocas tiradas.",
  },
  {
    id: "sm4", topic: "riesgo",
    prompt: "Si pierdes 50% de tu capital, ¿cuánto necesitas ganar para volver al inicio?",
    options: ["+50%", "+100%", "+75%"],
    correctIndex: 1,
    explanation: "De $10,000 a $5,000: para volver a $10,000 hay que duplicar (+100%). Las pérdidas grandes son difíciles de remontar.",
  },
  {
    id: "sm5", topic: "inflacion",
    prompt: "Hay pánico por inflación. ¿Qué góndola suele resistir mejor?",
    options: ["🌶️ Cripto", "🥇 Oro", "🚀 Tecnología"],
    correctIndex: 1,
    explanation: "El oro se considera refugio: conserva valor cuando suben los precios y los demás activos se asustan.",
  },
  {
    id: "sm6", topic: "diversificacion",
    prompt: "Pones 90% en un solo activo 'seguro'. ¿Estás diversificado?",
    options: ["Sí, si el activo es seguro", "Sí, porque hay 5 góndolas", "No: dependes casi de una sola cosa"],
    correctIndex: 2,
    explanation: "Diversificar es repartir de verdad, no solo tener opciones disponibles. Concentración alta = riesgo alto aunque el activo parezca seguro.",
  },
  {
    id: "sm7", topic: "probabilidad",
    prompt: "Ganaste 3 rondas seguidas con cripto. ¿Qué concluyes?",
    options: ["Ya domino el mercado", "La cripto ya no puede bajar", "Pudo ser suerte; el riesgo sigue igual"],
    correctIndex: 2,
    explanation: "Los resultados pasados no cambian las probabilidades. Confundir suerte con habilidad es uno de los errores más caros.",
  },
  {
    id: "sm8", topic: "riesgo",
    prompt: "Dos opciones con el mismo rendimiento esperado: A fluctúa poco, B muchísimo. ¿Cuál conviene a la mayoría?",
    options: ["B, por emoción", "Da igual", "A: mismo premio con menos sobresaltos"],
    correctIndex: 2,
    explanation: "A igual valor esperado, menos riesgo es mejor. El riesgo solo vale la pena si te pagan un extra por asumirlo.",
  },
  {
    id: "sm9", topic: "interes-compuesto",
    prompt: "¿Qué pasa si ganas +20% y luego pierdes -20%?",
    options: ["Quedas igual", "Quedas ligeramente abajo (-4%)", "Quedas arriba (+4%)"],
    correctIndex: 1,
    explanation: "100 × 1.2 × 0.8 = 96. Los porcentajes se multiplican, no se suman: la volatilidad le quita crecimiento a tu capital.",
  },
  {
    id: "sm10", topic: "probabilidad",
    prompt: "Un evento rarísimo tiene 2% de probabilidad. ¿Debes ignorarlo del todo?",
    options: ["Sí, es casi imposible", "No: si su daño es enorme, conviene no apostar todo", "Sí, salvo que sea cripto"],
    correctIndex: 1,
    explanation: "Probabilidad baja no es cero. Un golpe que te borra 70% vale la pena prevenirlo con diversificación (los 'cisnes negros').",
  },
];
