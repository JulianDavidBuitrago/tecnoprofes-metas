"use strict";
/* Carga los JSON del plan y guarda su avance (en el navegador y, si lo conecta, en GitHub). */
const D = {};               // contenido de la carpeta datos/
let E;                      // su avance: es lo que se guarda en registro.json
const CLAVE = "tecnoprofes-metas", CLAVE_CONEXION = "tecnoprofes-conexion";
const CAMPOS = ["conv", "vis", "pub", "seg", "ventas", "vprod", "costo", "nserv", "vserv", "nplan", "vplan", "gastos", "resenas"];

const num = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n), 1e12) : 0; };
const objeto = o => o && typeof o === "object" && !Array.isArray(o) ? o : {};
const texto = (v, n) => String(v ?? "").slice(0, n);
const esFecha = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
const reloj = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 1; };

async function cargarPlan() {
  const n = ["plan", "papelerias", "conversacion"];
  try {
    const r = await Promise.all(n.map(async x => { const f = await fetch(`datos/${x}.json`, { cache: "no-cache" }); if (!f.ok) throw new Error(x); return f.json(); }));
    n.forEach((x, i) => D[x] = r[i]);
  } catch {
    /* Al abrir con doble clic el navegador bloquea los JSON: se usa la copia incluida. */
    await new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "js/respaldo.js"; s.onload = ok; s.onerror = mal; document.head.append(s); });
    Object.assign(D, window.RESPALDO);
  }
}

function normalizar(o) {
  o = objeto(o); const v1 = o.version === 1, m = x => reloj(objeto(x).m);
  const valor = (x, f) => ({ v: f(objeto(x).v), m: m(x) });
  const e = { version: 2, escenario: v1 ? { v: o.escenario === "prudente" ? "prudente" : "base", m: 1 } : valor(o.escenario, v => v === "prudente" ? "prudente" : "base"), porque: valor(o.porque, v => texto(v, 240)), practicas: valor(o.practicas, num), dias: {}, tiendas: {}, extra: {}, tareas: {} };
  for (const [k, x] of Object.entries(objeto(o.dias))) {
    if (!esFecha(k) || k < D.plan.inicio || k > D.plan.fin) continue;
    const s = objeto(x), d = {}; CAMPOS.forEach(c => d[c] = num(s[c]));
    e.dias[k] = { ...d, cerrado: !!s.cerrado, nombres: texto(s.nombres, 200), nota: texto(s.nota, 1000), m: m(s) };
  }
  const est = D.papelerias.estados;
  for (const [k, x] of Object.entries(objeto(o.tiendas))) {
    if (!/^[\w-]{1,40}$/.test(k)) continue; const s = objeto(x);
    e.tiendas[k] = { estado: est.includes(s.estado) ? s.estado : est[0], contacto: texto(s.contacto, 80), volver: esFecha(s.volver) ? s.volver : "", referidos: num(s.referidos), nota: texto(s.nota, 500), visita: esFecha(s.visita) ? s.visita : "", m: m(s) };
  }
  const ex = Array.isArray(o.extra) ? o.extra.map(x => [objeto(x).id, { nombre: objeto(x).n, direccion: objeto(x).d }]) : Object.entries(objeto(o.extra));
  for (const [k, x] of ex) { const s = objeto(x); if (/^[\w-]{1,40}$/.test(k) && s.nombre) e.extra[k] = { nombre: texto(s.nombre, 80), direccion: texto(s.direccion, 120), quitada: !!s.quitada, m: m(s) }; }
  for (const [k, x] of Object.entries(objeto(o.tareas))) if (/^\d+-\d+$/.test(k)) e.tareas[k] = { v: x === true || !!objeto(x).v, m: m(x) };
  return e;
}
/* Une dos avances: de cada dato gana el cambio más reciente. */
function fusionar(a, b) {
  const r = { version: 2 }, nuevo = (x, y) => !x ? y : !y ? x : y.m > x.m ? y : x;
  ["escenario", "porque", "practicas"].forEach(k => r[k] = nuevo(a[k], b[k]));
  ["dias", "tiendas", "extra", "tareas"].forEach(g => { r[g] = {}; [...new Set([...Object.keys(a[g]), ...Object.keys(b[g])])].sort().forEach(k => r[g][k] = nuevo(a[g][k], b[g][k])); });
  return r;
}
const serie = e => JSON.stringify(fusionar(e, e));
function abrirAvance() { let g = null; try { g = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* primera vez */ } E = normalizar(g); }
function guardar() {
  let ok = true;
  try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch { ok = false; }
  programar(); return ok;
}

/* ---------- Conexión con GitHub ---------- */
const nube = { estado: "local", hora: "", error: "", ocupado: false, otra: false, espera: 0, avisar: () => {} };
const conexion = () => { try { const c = JSON.parse(localStorage.getItem(CLAVE_CONEXION)); return c && c.usuario && c.repo && c.llave ? c : null; } catch { return null; } };
const a64 = t => { let s = ""; for (const b of new TextEncoder().encode(t)) s += String.fromCharCode(b); return btoa(s); };
const de64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, "")), c => c.charCodeAt(0)));
function pedir(c, ruta, op = {}) {
  return fetch(`https://api.github.com/repos/${encodeURIComponent(c.usuario)}/${encodeURIComponent(c.repo)}${ruta}`, { ...op, cache: "no-store", headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${c.llave}`, "X-GitHub-Api-Version": "2022-11-28" } });
}
async function conectar(c) {
  let r; try { r = await pedir(c, ""); } catch { throw new Error("No hay conexión con GitHub. Revise el internet e intente de nuevo."); }
  if (r.status === 401) throw new Error("GitHub no reconoce esa llave. Cópiela completa o cree una nueva.");
  if (r.status === 404) throw new Error("No encuentro ese repositorio con esa llave. Revise el usuario, el nombre y que la llave tenga acceso a él.");
  if (!r.ok) throw new Error("GitHub no respondió bien. Intente de nuevo en unos minutos.");
  if (!(await r.json()).private) throw new Error("Ese repositorio es público y sus ventas quedarían a la vista. Cámbielo a privado y vuelva a conectar.");
  localStorage.setItem(CLAVE_CONEXION, JSON.stringify(c));
  await sincronizar(); if (nube.estado === "error") { const m = nube.error; desconectar(); throw new Error(m); }
}
function desconectar() { localStorage.removeItem(CLAVE_CONEXION); clearTimeout(nube.espera); Object.assign(nube, { estado: "local", error: "" }); nube.avisar(false); }
function programar() { if (!conexion()) return; clearTimeout(nube.espera); nube.estado = "pendiente"; nube.avisar(false); nube.espera = setTimeout(sincronizar, 2500); }
async function sincronizar() {
  const c = conexion(); if (!c) return;
  if (nube.ocupado) { nube.otra = true; return; }
  clearTimeout(nube.espera); nube.ocupado = true; nube.estado = "guardando"; nube.avisar(false);
  let cambio = false;
  try {
    for (let i = 0; ; i++) {
      const r = await pedir(c, "/contents/registro.json"); let sha, remoto = null;
      if (r.ok) { const j = await r.json(); sha = j.sha; try { remoto = normalizar(JSON.parse(de64(j.content))); } catch { throw new Error("El archivo registro.json de GitHub está dañado. Sus datos siguen en este equipo: descargue una copia."); } }
      else if (r.status === 401) throw new Error("La llave de GitHub venció. Cree una nueva y vuelva a conectar.");
      else if (r.status !== 404) throw new Error("GitHub no permitió leer los datos. Se intentará de nuevo.");
      if (remoto) { const antes = serie(E); E = fusionar(E, remoto); if (serie(E) !== antes) { cambio = true; localStorage.setItem(CLAVE, JSON.stringify(E)); } }
      const foto = serie(E); if (remoto && serie(remoto) === foto) break;
      const p = await pedir(c, "/contents/registro.json", { method: "PUT", body: JSON.stringify({ message: "Actualizar avance", content: a64(JSON.stringify(JSON.parse(foto), null, 2) + "\n"), ...(sha ? { sha } : {}) }) });
      if (p.ok) { if (serie(E) !== foto) nube.otra = true; break; }
      if ((p.status === 409 || p.status === 422) && i < 3) continue;
      throw new Error(p.status === 403 || p.status === 404 ? "La llave puede leer, pero no escribir. Dele permiso «Contents: Read and write»." : "GitHub no guardó el cambio. Se intentará de nuevo.");
    }
    Object.assign(nube, { estado: "guardado", error: "", hora: new Date().toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" }) });
  } catch (e) { Object.assign(nube, { estado: "error", error: e instanceof TypeError ? "Sin internet. Sus datos están a salvo en este equipo y se enviarán al volver la conexión." : e.message }); }
  nube.ocupado = false; nube.avisar(cambio);
  if (nube.otra) { nube.otra = false; programar(); }
}
