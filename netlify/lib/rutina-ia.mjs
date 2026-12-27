/* Armar una rutina con IA (Mi negocio → Rutinas).
   Usa la IA de Netlify (AI Gateway): Netlify pone sola ANTHROPIC_API_KEY y ANTHROPIC_BASE_URL
   y el uso se paga con los créditos del mes (180 créditos por cada dólar de IA).
   Acá no se toca Blobs ni nada de Netlify: son funciones puras, se pueden probar con node. */
import { deflateRawSync } from "node:zlib";
import { CASA, DESCANSO, MOVILIDAD } from "./rutinas-datos.mjs";

/* Del mejor al más barato: si Netlify deja de ofrecer uno, se prueba el siguiente */
export const MODELOS = ["claude-sonnet-5-5", "claude-sonnet-4-6", "claude-haiku-5-5"];
/* Dólares por millón de tokens (entrada, salida). Se cuenta con margen: mejor pasarse que quedarse corto */
const PRECIO = { haiku: [1, 5], sonnet: [3, 15], opus: [5, 25] };
const CREDITOS_POR_USD = 180;
const MARGEN = 1.25;
/* Lo máximo que puede costar una rutina (con max_tokens): antes de pedir, tiene que entrar en el tope */
export const PEOR_CASO = 30;
const MAX_TOKENS = 7000;

/* Tope de todo lo que hace la IA en el ciclo (rutinas + Preguntale a Brian). 400 = lo que queda del mes
   después de 30 publicaciones (450) y el margen de 150 sin tocar. Se cambia con IA_TOPE_CREDITOS en Netlify. */
export const topeCreditos = () => {
  const n = Number(process.env.IA_TOPE_CREDITOS);
  return n > 0 ? n : 400;
};

export function creditosDe(modelo, uso) {
  const p = PRECIO[/haiku/.test(modelo) ? "haiku" : /opus/.test(modelo) ? "opus" : "sonnet"];
  const usd = ((uso.input_tokens || 0) * p[0] + (uso.output_tokens || 0) * p[1]) / 1e6;
  return Math.round(usd * CREDITOS_POR_USD * MARGEN * 10) / 10;
}

/* Netlify cobra del 13 al 12: el contador de IA se reinicia el mismo día que los créditos */
export function cicloDe(f = new Date()) {
  let y = f.getUTCFullYear(), m = f.getUTCMonth() + 1;
  if (f.getUTCDate() < 13) { m -= 1; if (!m) { m = 12; y -= 1; } }
  return y + "-" + String(m).padStart(2, "0");
}

export const limpiarJob = (s) => (/^[a-z0-9]{8,32}$/.test(String(s || "")) ? String(s) : "");
export const texto = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

/* ───── Lo que manda el formulario ───── */
const OPC = {
  objetivo: ["Ganar músculo", "Bajar grasa sin perder músculo", "Fuerza", "Glúteos y piernas", "Volver a arrancar y sentirse mejor"],
  lugar: { gimnasio: "Gimnasio completo", ambos: "Gimnasio, y algunos días en casa", casa: "En casa con mancuernas y banda elástica", nada: "En casa sin nada (peso del cuerpo, una silla, una mochila)" },
  nivel: { principiante: "Nunca entrenó o vuelve después de mucho", intermedio: "Entrena hace unos meses", avanzado: "Entrena hace más de un año" }
};
export function limpiarDatos(b) {
  b = b || {};
  const dias = Math.min(5, Math.max(2, parseInt(b.dias, 10) || 3));
  const minutos = Math.min(120, Math.max(25, parseInt(b.minutos, 10) || 60));
  return {
    nombre: texto(b.nombre, 40),
    objetivo: OPC.objetivo.indexOf(b.objetivo) > -1 ? b.objetivo : OPC.objetivo[0],
    dias, minutos,
    lugar: OPC.lugar[b.lugar] ? b.lugar : "gimnasio",
    nivel: OPC.nivel[b.nivel] ? b.nivel : "intermedio",
    sexo: b.sexo === "Hombre" || b.sexo === "Mujer" ? b.sexo : "",
    molestias: texto(b.molestias, 300),
    notas: texto(b.notas, 500)
  };
}

/* ───── El pedido a la IA ───── */
const SISTEMA = `Sos el asistente de Brian Ponce, entrenador personal en Argentina. Armás rutinas para su app SISTEMA. Brian las revisa antes de mandarlas.

Cómo entrena Brian (respetalo siempre):
- Basado en evidencia y nada "al pepe": ejercicios estables y medibles (máquinas, poleas, mancuernas, barra). Nada de bosu, nada inestable, nada de circuitos sin sentido.
- Cada músculo 2 veces por semana cuando los días lo permiten. Series por semana por músculo grande: 10 a 16 (8 a 12 si es principiante). Laterales, posterior de hombro, bíceps y tríceps: 8 a 14.
- Priorizá ejercicios que cargan el músculo estirado: curl inclinado o bayesiano, extensión de tríceps sobre la cabeza, curl femoral sentado, sentadilla hack o prensa profunda, peso muerto rumano, gemelos de pie con pausa abajo.
- Compuestos primero: 6 a 10 repes y descanso "2'" o "2-3'". Accesorios: 8 a 15 repes (aislamientos chicos hasta 20) y descanso "60\\"" o "90\\"".
- Superseries solo de 2 ejercicios que no compiten (bíceps + tríceps, laterales + posterior, gemelos + abdominales), con descanso "60\\"" o "90\\"".
- Entre 5 y 7 ejercicios por día (hasta 8 si la sesión es de 75 minutos o más). Que entre en los minutos que dijo: unos 3 minutos por serie de compuesto y 2 por serie de accesorio; la superserie cuenta la mitad.
- Antes del primer ejercicio, una activación corta de 1 o 2 ejercicios livianos (ej. "Rotaciones externas con banda", "Puente de glúteo").
- Principiante: máquinas y movimientos simples, 2 o 3 series por ejercicio. Avanzado: más volumen; técnicas solo en accesorios.
- Si cuenta molestias o lesiones: evitá lo que carga esa zona y elegí variantes amigables. Nunca diagnostiques ni prometas curar nada; si la molestia parece seria, poné en "resumen" que conviene que lo vea un profesional. Ej: espalda baja → nada de peso muerto convencional, buenos días ni remo con barra parado; usá hip thrust, prensa, remo con pecho apoyado. Rodilla → nada de saltos; sentadilla y estocadas solo en un rango sin dolor. Hombro → agarre neutro, nada tras nuca ni fondos.
- Si hace un deporte (ej. partido el sábado), el día anterior va más liviano para piernas y ese día lleva "tope": 2.

Variante en casa: a cada ejercicio de gimnasio ponele en "casa" la versión con mancuernas, banda elástica, silla o peso del cuerpo que trabaje lo mismo. Si el ejercicio está en esta tabla (mismo nombre), usá esa variante:
TABLA_CASA
Si el ejercicio ya se hace igual en casa, "casa" va vacío. Si entrena solo en casa, los ejercicios ya son de casa y "casa" va vacío.

Días: solo de lunes a viernes ("lun", "mar", "mie", "jue", "vie"). Repartilos con descanso entre medio cuando se pueda (3 días: lun, mie, vie). El fin de semana es descanso activo: no lo pongas.

Nombres en castellano rioplatense, cortos y claros, como los diría un entrenador (ej. "Press inclinado con mancuernas 30°", "Jalón al pecho agarre neutro", "Curl femoral sentado"). Notas de 8 palabras como mucho y solo si suman (ej. "1 s de pausa abajo").

Respondé SOLO con un JSON válido, sin texto antes ni después ni \`\`\`, con esta forma:
{"nombre": "Ganar músculo · 4 días",
 "resumen": "2 o 3 frases para Brian: cómo la armaste y qué ajustaste por sus molestias, su deporte o su tiempo",
 "dias": [
  {"id": "lun", "titulo": "Torso A", "foco": "Pecho + espalda", "tope": 0,
   "activacion": [{"n": "Rotaciones externas con banda", "se": "2", "re": "15"}],
   "bloques": [
    {"n": "Press banca con barra", "se": "3", "re": "6-8", "r": "2-3'", "casa": "Floor press con mancuernas", "nota": ""},
    {"superserie": [{"n": "Curl inclinado con mancuernas", "se": "3", "re": "10-12", "casa": ""}, {"n": "Extensión de tríceps sobre la cabeza en polea", "se": "3", "re": "10-12", "casa": "Extensión sobre la cabeza con mancuerna"}], "r": "75\\""}
   ],
   "cardio": "10 min de caminata inclinada"}
 ]}
"se" son las series (un número), "re" las repes ("8-12") o el tiempo ("30s"), y podés sumar "sq" ("por pierna", "por lado").`;

export function armarPedido(d) {
  const tabla = Object.keys(CASA).map((k) => "- " + k + " → " + CASA[k]).join("\n");
  const sistema = SISTEMA.replace("TABLA_CASA", tabla);
  const usuario = [
    "Armá la rutina para " + (d.nombre || "este alumno") + ".",
    "Objetivo: " + d.objetivo + ".",
    "Días por semana: " + d.dias + " (de lunes a viernes).",
    "Minutos por sesión: " + d.minutos + ".",
    "Dónde entrena: " + OPC.lugar[d.lugar] + ".",
    "Nivel: " + OPC.nivel[d.nivel] + ".",
    d.sexo ? "Sexo: " + d.sexo + "." : "",
    "Molestias o lesiones: " + (d.molestias || "ninguna que haya contado") + ".",
    d.notas ? "Notas de Brian: " + d.notas : ""
  ].filter(Boolean).join("\n");
  return { sistema, usuario };
}

/* ───── Llamar a la IA de Netlify ───── */
/* usuario: el texto del pedido, o la conversación entera ([{ role, content }]).
   op.modelos y op.maxTokens: para Preguntale a Brian (respuestas cortas, modelo según lo gastado) */
export async function pedirIA(sistema, usuario, f = fetch, op = {}) {
  const base = process.env.ANTHROPIC_BASE_URL, key = process.env.ANTHROPIC_API_KEY;
  if (!base || !key) throw new Error("La IA de Netlify no está activa en este sitio (revisá que el plan esté al día).");
  const messages = Array.isArray(usuario) ? usuario : [{ role: "user", content: usuario }];
  let ultimo = "";
  for (const modelo of op.modelos || MODELOS) {
    const res = await f(base.replace(/\/$/, "") + "/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: modelo, max_tokens: op.maxTokens || MAX_TOKENS, system: sistema, messages })
    });
    const d = await res.json().catch(() => ({}));
    const msg = (d.error && (d.error.message || d.error.type)) || "";
    /* Modelo que ya no está: probar el siguiente sin gastar */
    if (res.status === 404 || (res.status === 400 && /model/i.test(msg))) { ultimo = msg || "modelo no disponible"; continue; }
    if (res.status === 429) throw new Error("La IA está ocupada. Probá de nuevo en un minuto.");
    if (!res.ok) throw new Error("La IA respondió con un error (" + res.status + (msg ? ": " + msg : "") + ").");
    const txt = (d.content || []).filter((c) => c.type === "text").map((c) => c.text).join("");
    return { texto: txt, modelo, uso: d.usage || {} };
  }
  throw new Error("Ningún modelo de IA está disponible ahora (" + ultimo + ").");
}

export function leerJSON(txt) {
  const s = String(txt || "").replace(/```(json)?/gi, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("La IA no devolvió una rutina. Probá de nuevo.");
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { throw new Error("La rutina vino incompleta. Probá de nuevo."); }
}

/* ───── Pasar lo que devuelve la IA al formato de la app (igual que rutinas/generar.py) ───── */
const DIAS = { lun: ["Lun", "Lunes"], mar: ["Mar", "Martes"], mie: ["Mié", "Miércoles"], jue: ["Jue", "Jueves"], vie: ["Vie", "Viernes"] };
const ORDEN = ["lun", "mar", "mie", "jue", "vie"];
const COLORES = ["#7C9CFF", "#4BD489", "#FF6F4E", "#A98BFF", "#E9B75B"];
const descansoTxt = (s) => texto(s, 12).replace(/[“”″]/g, '"').replace(/[‘’′]/g, "'");

function ejercicio(x) {
  if (!x || typeof x !== "object") return null;
  const n = texto(x.n, 70);
  if (!n) return null;
  const o = { n };
  const se = String(x.se == null ? "" : x.se).replace(/[^\d-]/g, "").slice(0, 5);
  if (se) o.se = se;
  const re = texto(x.re, 14);
  if (re) o.re = re;
  const r = descansoTxt(x.r);
  if (r) o.r = r;
  const sq = texto(x.sq, 24);
  if (sq) o.sq = sq;
  const note = texto(x.nota || x.note, 70);
  if (note) o.note = note;
  const casa = texto(x.casa, 70) || CASA[n] || "";
  if (casa && casa.toLowerCase() !== n.toLowerCase()) o.alt = { n: casa };
  return o;
}

export function aRutinaApp(o) {
  const dias = (o && Array.isArray(o.dias) ? o.dias : [])
    .filter((d) => d && DIAS[d.id])
    .filter((d, i, l) => l.findIndex((x) => x.id === d.id) === i)
    .sort((a, b) => ORDEN.indexOf(a.id) - ORDEN.indexOf(b.id))
    .slice(0, 5);
  if (!dias.length) throw new Error("La rutina vino sin días. Probá de nuevo.");
  const out = dias.map((d, i) => {
    const blocks = (Array.isArray(d.bloques) ? d.bloques : []).map((b) => {
      if (b && Array.isArray(b.superserie)) {
        const items = b.superserie.map(ejercicio).filter(Boolean).slice(0, 4);
        if (items.length < 2) return items[0] || null;
        const g = { type: "ss", items };
        const r = descansoTxt(b.r);
        if (r) g.r = r;
        return g;
      }
      return ejercicio(b);
    }).filter(Boolean).slice(0, 10);
    const n = blocks.reduce((t, b) => t + (b.type ? b.items.length : 1), 0);
    if (n < 3) throw new Error("La IA armó un día con muy pocos ejercicios. Probá de nuevo.");
    const dia = { id: d.id, kind: "train", tab: DIAS[d.id][0], day: DIAS[d.id][1], title: texto(d.titulo, 30) || "Entrenamiento", focus: texto(d.foco, 70),
      c: COLORES[i % 5], on: "#0B0715" };
    const act = (Array.isArray(d.activacion) ? d.activacion : []).map(ejercicio).filter(Boolean).slice(0, 3);
    act.forEach((x) => delete x.alt);
    if (act.length) dia.activation = act;
    dia.blocks = blocks;
    const cardio = texto(d.cardio, 80);
    if (cardio) dia.cardio = cardio;
    const tope = parseInt(d.tope, 10);
    if (tope > 0 && tope < 5) dia.tope = tope;
    return dia;
  });
  return out.concat([JSON.parse(JSON.stringify(DESCANSO)), JSON.parse(JSON.stringify(MOVILIDAD))]);
}

/* Igual que rutinas/generar.py y la app: "z" + deflate crudo en base64 para URL */
export function linkRutina(sitio, marca, para, dias) {
  const datos = Buffer.from(JSON.stringify({ de: marca, para: para || "", dias, ciclo: 1 }), "utf8");
  return String(sitio).split("?")[0].split("#")[0] + "#rutina=z" + deflateRawSync(datos, { level: 9 }).toString("base64url");
}
