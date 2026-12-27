/* Preguntale a Brian: responde una duda de un alumno con la IA de Netlify. Es "background":
   Netlify responde 202 al toque y esto sigue en segundo plano; la app pregunta cómo va en /api/coach?job=.
   POST /.netlify/functions/coach-background
        { job, codigo, pregunta, ctx, hist: [{ p, r }] }   (Brian prueba desde la app con x-clave = CLAVE_VENTAS)
   Topes, para no pasarse nunca de créditos:
   - por alumno: config.js → preguntas.porDia (3) y porMes (40), en la clave coach:<código>:<ciclo>
   - del mes: lo que gasta la IA se suma en ia:<ciclo> (lo mismo que las rutinas con IA) y las preguntas
     frenan antes de llegar a IA_TOPE_CREDITOS, dejando RESERVA_RUTINAS para que Brian arme rutinas.
   La pregunta no se guarda: el resultado (solo la respuesta) queda en coach:job:<job> hasta que la app lo lee. */
import { tienda, leerConfig, origenDe, revisarCodigo } from "../lib/sistema.mjs";
import { pedirIA, creditosDe, cicloDe, topeCreditos, limpiarJob } from "../lib/rutina-ia.mjs";
import { limpiarPregunta, armarCoach, limpiarRespuesta, modelosCoach, diaAR, POR_DIA, POR_MES, PEOR_PREGUNTA, RESERVA_RUTINAS, MAX_TOKENS_COACH } from "../lib/coach.mjs";

export default async (req) => {
  if (req.method !== "POST") return;
  let b = {};
  try { b = await req.json(); } catch (e) {}
  const job = limpiarJob(b.job);
  if (!job) return;
  const st = tienda();
  const guardar = (o) => st.setJSON("coach:job:" + job, Object.assign({ fecha: new Date().toISOString() }, o));
  const origen = origenDe(req);
  let kq = "", q = null;
  try {
    const cfg = await leerConfig(origen).catch(() => ({}));
    const pc = cfg.preguntas || {};
    const quien = String(cfg.marca || "Brian Ponce").split(" ")[0];
    if (pc.activo === false) return await guardar({ estado: "error", error: "Las preguntas con IA están apagadas por ahora. Escribile a " + quien + " por WhatsApp." });
    const porDia = Math.max(1, parseInt(pc.porDia, 10) || POR_DIA);
    const porMes = Math.max(porDia, parseInt(pc.porMes, 10) || POR_MES);
    const d = limpiarPregunta(b);
    if (d.pregunta.length < 3) return await guardar({ estado: "error", error: "Escribí tu pregunta." });

    /* Quién pregunta: un alumno con su código, o Brian probando (clave de Mi negocio, sin cupo diario) */
    const clave = process.env.CLAVE_VENTAS;
    const admin = !!clave && (req.headers.get("x-clave") || "") === clave;
    let id = "admin";
    if (!admin) {
      const r = await revisarCodigo(origen, b.codigo);
      if (!r.ok) return await guardar({ estado: "error", codigo: true, error: r.error || "Tu código de acceso no es válido." });
      id = r.c;
    }

    const ciclo = cicloDe(), kUso = "ia:" + ciclo, tope = topeCreditos();
    const uso = (await st.get(kUso, { type: "json" })) || { creditos: 0, veces: 0 };
    if ((uso.creditos || 0) + PEOR_PREGUNTA > tope - RESERVA_RUTINAS) {
      return await guardar({ estado: "error", agotado: true, error: "Este mes ya se usaron todas las respuestas con IA. Vuelven el 13; mientras, escribile a " + quien + " por WhatsApp." });
    }
    kq = "coach:" + id + ":" + ciclo;
    const hoy = diaAR();
    q = (await st.get(kq, { type: "json" })) || { dia: hoy, hoy: 0, mes: 0 };
    if (q.dia !== hoy) { q.dia = hoy; q.hoy = 0; }
    if (!admin && q.hoy >= porDia) {
      q = null;
      return await guardar({ estado: "error", limite: true, quedan: 0, error: "Ya hiciste tus " + porDia + " preguntas de hoy. Mañana tenés más; si es urgente, escribile a " + quien + "." });
    }
    if (!admin && q.mes >= porMes) {
      q = null;
      return await guardar({ estado: "error", limite: true, quedan: 0, error: "Llegaste a las " + porMes + " preguntas de este mes. Se renuevan el 13; mientras, escribile a " + quien + "." });
    }
    /* Se anota antes de preguntar: dos pedidos al mismo tiempo no se saltean el cupo */
    q.hoy += 1; q.mes += 1;
    await st.setJSON(kq, q);
    await guardar({ estado: "armando" });

    const p = armarCoach(d, cfg.marca);
    const r = await pedirIA(p.sistema, p.messages, fetch, { modelos: modelosCoach(uso.creditos || 0, tope), maxTokens: MAX_TOKENS_COACH });
    /* Lo gastado se suma sobre lo último guardado (puede haber otra pregunta o una rutina en paralelo) */
    const gasto = creditosDe(r.modelo, r.uso);
    const u2 = (await st.get(kUso, { type: "json" })) || uso;
    u2.creditos = Math.round(((u2.creditos || 0) + gasto) * 10) / 10;
    u2.preguntas = (u2.preguntas || 0) + 1;
    u2.credPreguntas = Math.round(((u2.credPreguntas || 0) + gasto) * 10) / 10;
    await st.setJSON(kUso, u2);

    const respuesta = limpiarRespuesta(r.texto);
    if (!respuesta) throw new Error("La IA no respondió. Probá de nuevo.");
    await guardar({ estado: "listo", respuesta, quedan: admin ? null : Math.max(0, porDia - q.hoy) });
  } catch (e) {
    /* Si falló, la pregunta no cuenta */
    if (q && kq) { q.hoy = Math.max(0, q.hoy - 1); q.mes = Math.max(0, q.mes - 1); await st.setJSON(kq, q).catch(() => {}); }
    await guardar({ estado: "error", error: (e && e.message) || "No se pudo responder. Probá de nuevo." });
  }
};
/* El sufijo -background ya alcanza; esto lo deja explícito para el sistema nuevo de Netlify */
export const config = { background: true };
