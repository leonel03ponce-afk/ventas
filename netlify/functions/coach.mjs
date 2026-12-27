/* Preguntale a Brian: la app pregunta acá cómo va su respuesta.
   GET /api/coach?job=<id> → { estado: "esperando" | "armando" | "listo" | "error", respuesta?, quedan?, error? }
   El id del pedido lo inventa la app (al azar, largo) y solo lo conoce ese teléfono.
   Cuando la respuesta ya está (o hubo un error) se borra: queda solo en el teléfono del alumno.
   Lee una sola clave de Blobs por llamada. */
import { tienda, json } from "../lib/sistema.mjs";
import { limpiarJob } from "../lib/rutina-ia.mjs";

export default async (req) => {
  const job = limpiarJob(new URL(req.url).searchParams.get("job"));
  if (!job || job.length < 12) return json({ error: "Falta el pedido" }, 400);
  const st = tienda(), k = "coach:job:" + job;
  const v = await st.get(k, { type: "json" });
  if (!v) return json({ estado: "esperando" });
  if (v.estado === "listo" || v.estado === "error") await st.delete(k).catch(() => {});
  return json(v);
};
export const config = { path: "/api/coach" };
