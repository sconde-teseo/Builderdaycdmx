import type { Question } from "@/lib/types";

// Lenguaje de todos los días, español de México. Cero palabras de banquero.
export const QUIZ: Question[] = [
  {
    id: "sm1", topic: "diversificacion",
    prompt: "¿Para qué sirve repartir tu lana en varias góndolas?",
    options: ["Para ganar siempre más", "Para que una mala noticia no te deje sin nada", "Para pagar menos impuestos"],
    correctIndex: 1,
    explanation: "Es como no poner todos los huevos en la misma canasta. No te asegura ganar más, pero si una cosa se cae, las demás te sostienen.",
  },
  {
    id: "sm2", topic: "riesgo",
    prompt: "Una moneda decide tu inversión: si cae águila, ganas el doble (+100%). Si cae sol, pierdes casi todo (-90%). Si lo jugaras muchísimas veces, ¿cómo te iría en promedio?",
    options: ["Perdería mucho (-40%)", "Ganaría poquito (+5%)", "Casi duplicaría mi dinero (+95%)"],
    correctIndex: 1,
    explanation: "En promedio ganas poquito (+5%). Pero ojo: en una sola jugada puedes quedarte casi sin nada. Que el promedio salga bien no te quita el susto.",
  },
  {
    id: "sm3", topic: "probabilidad",
    prompt: "Algo tiene 20% de probabilidad de pasar. ¿Qué quiere decir?",
    options: ["Que pasa más o menos 1 de cada 5 veces", "Que no va a pasar", "Que va a pasar justo en la ronda 5"],
    correctIndex: 0,
    explanation: "20% es 1 de cada 5 a la larga. Pero en solo 5 rondas puede salir ninguna vez, o hasta 3. El azar no reparte parejo.",
  },
  {
    id: "sm4", topic: "riesgo",
    prompt: "Si pierdes la mitad de tu dinero, ¿cuánto tienes que ganar para quedar como al principio?",
    options: ["Ganar 50%", "Ganar 100% (duplicarlo)", "Ganar 75%"],
    correctIndex: 1,
    explanation: "Si de $10,000 te quedas con $5,000, necesitas duplicarlos para regresar a $10,000. Por eso conviene no perder mucho de un solo golpe.",
  },
  {
    id: "sm5", topic: "inflacion",
    prompt: "Todo se está poniendo carísimo (inflación). ¿Qué góndola suele aguantar mejor?",
    options: ["🌶️ Cripto", "🥇 Oro", "🚀 Tecnología"],
    correctIndex: 1,
    explanation: "El oro es el refugio de siempre: la gente lo busca cuando todo sube de precio y da miedo.",
  },
  {
    id: "sm6", topic: "diversificacion",
    prompt: "Pusiste 90% de tu dinero en una sola cosa que se ve segura. ¿Ya repartiste bien?",
    options: ["Sí, porque es segura", "Sí, porque hay 5 góndolas", "No, casi todo depende de una sola cosa"],
    correctIndex: 2,
    explanation: "Repartir es poner dinero en varias cosas de verdad, no nada más tenerlas a la vista. Si esa única cosa falla, pierdes casi todo.",
  },
  {
    id: "sm7", topic: "probabilidad",
    prompt: "Te fue bien 3 rondas seguidas con cripto. ¿Qué piensas?",
    options: ["Ya le agarré la onda al mercado", "La cripto ya no puede bajar", "Pudo ser suerte, y el peligro sigue igual"],
    correctIndex: 2,
    explanation: "Que te haya ido bien antes no cambia lo que va a pasar después. Creer que fue talento cuando fue suerte es de los errores que más cuestan.",
  },
  {
    id: "sm8", topic: "riesgo",
    prompt: "Dos opciones te dan lo mismo en promedio. La A casi no se mueve y la B sube y baja muchísimo. ¿Cuál te conviene más?",
    options: ["La B, porque es más emocionante", "Da lo mismo", "La A: ganas igual y con menos sustos"],
    correctIndex: 2,
    explanation: "Si el premio es igual, mejor la que te da menos sustos. Arriesgarte solo vale la pena si te pagan algo extra por hacerlo.",
  },
  {
    id: "sm9", topic: "interes-compuesto",
    prompt: "Un año ganas 20% y al siguiente pierdes 20%. ¿Cómo quedas?",
    options: ["Igual que al inicio", "Un poquito abajo (-4%)", "Un poquito arriba (+4%)"],
    correctIndex: 1,
    explanation: "$100 suben a $120 y luego bajan a $96. Ese 20% que pierdes se saca de una cantidad más grande, así que pesa más. Las subidas y bajadas fuertes te frenan.",
  },
  {
    id: "sm10", topic: "probabilidad",
    prompt: "Algo muy raro tiene solo 2% de pasar. ¿Lo ignoras?",
    options: ["Sí, casi nunca pasa", "No: si pega muy fuerte, mejor no apostar todo", "Sí, menos si es cripto"],
    correctIndex: 1,
    explanation: "2% no es cero. Si te puede quitar casi todo, conviene protegerte repartiendo tu dinero, aunque sea raro.",
  },
];
