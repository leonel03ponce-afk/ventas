/* La app pregunta acá si un código sirve (antes lo revisaba sola, con el secreto a la vista en config.js).
   POST /api/acceso { codigo }  → { ok, vence }  o  { ok: false, error, vencido? }
   POST /api/acceso { panel }   → { ok } si es la clave de Mi negocio (CLAVE_VENTAS): abre el panel en la app */
import { timingSafeEqual } from "node:crypto";
import { json, origenDe, revisarCodigo } from "../lib/sistema.mjs";

const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

function igual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Usá POST" }, 405);
  let b = {};
  try { b = await req.json(); } catch (e) {}

  if (b.panel != null) {
    const clave = process.env.CLAVE_VENTAS;
    if (!clave) return json({ ok: false, error: "Falta configurar CLAVE_VENTAS en Netlify" }, 503);
    return json({ ok: igual(String(b.panel).trim(), clave) });
  }

  const r = await revisarCodigo(origenDe(req), b.codigo);
  if (!r.ok) return json({ ok: false, error: r.error, ...(r.vencido ? { vencido: true } : {}) }, r.falta ? 503 : 200);
  const vence = r.vence;
  return json({ ok: true, vence: vence ? iso(vence) : null });
};
export const config = { path: "/api/acceso" };
