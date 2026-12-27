/* Mi negocio → Rutinas → Armar con IA (header x-clave = CLAVE_VENTAS).
   GET /api/rutina-ia?job=<id> → cómo va esa rutina: { estado: "esperando" | "armando" | "listo" | "error", ... }
   GET /api/rutina-ia          → cuánto gastó la IA en el ciclo: { creditos, veces (rutinas), preguntas, credPreguntas, tope, ciclo, activa }
   Solo lee una clave de Blobs por llamada. */
import { tienda, json } from "../lib/sistema.mjs";
import { limpiarJob, cicloDe, topeCreditos } from "../lib/rutina-ia.mjs";

export default async (req) => {
  const clave = process.env.CLAVE_VENTAS;
  if (!clave) return json({ error: "Falta configurar CLAVE_VENTAS en Netlify" }, 503);
  if ((req.headers.get("x-clave") || "") !== clave) return json({ error: "Clave incorrecta" }, 401);
  const st = tienda();
  const job = limpiarJob(new URL(req.url).searchParams.get("job"));
  if (job) return json((await st.get("iajob:" + job, { type: "json" })) || { estado: "esperando" });
  const uso = (await st.get("ia:" + cicloDe(), { type: "json" })) || { creditos: 0, veces: 0 };
  return json({ creditos: uso.creditos || 0, veces: uso.veces || 0, preguntas: uso.preguntas || 0, credPreguntas: uso.credPreguntas || 0, tope: topeCreditos(), ciclo: cicloDe(), activa: !!process.env.ANTHROPIC_BASE_URL });
};
export const config = { path: "/api/rutina-ia" };
