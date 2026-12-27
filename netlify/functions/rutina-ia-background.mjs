/* Arma una rutina con IA para Mi negocio (pestaña Rutinas). Es "background": Netlify responde 202
   al toque y esto sigue hasta 15 minutos, así la IA tiene tiempo de pensar.
   POST /.netlify/functions/rutina-ia-background  (header x-clave = CLAVE_VENTAS)
        { job, datos: { nombre, objetivo, dias, minutos, lugar, nivel, sexo, molestias, notas } }
   El resultado queda en Blobs ("ventas", clave iajob:<job>) y Mi negocio lo lee con /api/rutina-ia?job=.
   Tope: si en el ciclo (13 al 12) la IA ya gastó IA_TOPE_CREDITOS (400, compartido con Preguntale a Brian), no arma más hasta el 13. */
import { tienda, leerConfig, origenDe } from "../lib/sistema.mjs";
import { armarPedido, pedirIA, leerJSON, aRutinaApp, linkRutina, limpiarDatos, limpiarJob, creditosDe, cicloDe, topeCreditos, PEOR_CASO } from "../lib/rutina-ia.mjs";

export default async (req) => {
  const clave = process.env.CLAVE_VENTAS;
  if (!clave || (req.headers.get("x-clave") || "") !== clave) return;
  let b = {};
  try { b = await req.json(); } catch (e) {}
  const job = limpiarJob(b.job);
  if (!job) return;
  const st = tienda();
  const guardar = (o) => st.setJSON("iajob:" + job, Object.assign({ fecha: new Date().toISOString() }, o));
  try {
    const kUso = "ia:" + cicloDe(), tope = topeCreditos();
    const uso = (await st.get(kUso, { type: "json" })) || { creditos: 0, veces: 0 };
    if (uso.creditos + PEOR_CASO > tope) {
      await guardar({ estado: "error", error: "Este mes la IA ya usó " + Math.round(uso.creditos) + " de " + tope + " créditos. Vuelve el 13." });
      return;
    }
    await guardar({ estado: "armando" });
    const datos = limpiarDatos(b.datos);
    const p = armarPedido(datos);
    const r = await pedirIA(p.sistema, p.usuario);
    /* Se anota lo gastado apenas responde, aunque después la rutina venga mal */
    const gasto = creditosDe(r.modelo, r.uso);
    /* Se suma sobre lo último guardado: mientras tanto pudo responder alguna pregunta de un alumno */
    const u2 = (await st.get(kUso, { type: "json" })) || uso;
    u2.creditos = Math.round(((u2.creditos || 0) + gasto) * 10) / 10;
    u2.veces = (u2.veces || 0) + 1;
    await st.setJSON(kUso, u2);
    const o = leerJSON(r.texto);
    const dias = aRutinaApp(o);
    const origen = origenDe(req);
    const cfg = await leerConfig(origen).catch(() => ({}));
    const link = linkRutina(cfg.sitio || origen + "/", cfg.marca || "Brian Ponce", datos.nombre, dias);
    await guardar({
      estado: "listo", nombre: String(o.nombre || "Rutina a medida").slice(0, 60), resumen: String(o.resumen || "").slice(0, 700),
      dias: dias.filter((d) => d.kind === "train"), link, creditos: gasto, modelo: r.modelo, usado: u2.creditos, tope
    });
  } catch (e) {
    await guardar({ estado: "error", error: (e && e.message) || "No se pudo armar la rutina." });
  }
};
/* El sufijo -background ya alcanza; esto lo deja explícito para el sistema nuevo de Netlify */
export const config = { background: true };
