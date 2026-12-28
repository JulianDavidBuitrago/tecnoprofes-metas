"use strict";
/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pesos = n => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("es-CO");
const millones = n => (n / 1e6).toFixed(1).replace(".", ",");
const cuantos = (n, uno, varios) => `${n.toLocaleString("es-CO")} ${n === 1 ? uno : varios}`;
const lista = a => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} y ${a.at(-1)}`;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fecha = s => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
const sumar = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
const largo = s => fecha(s).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
const limitar = s => s < D.plan.inicio ? D.plan.inicio : s > D.plan.fin ? D.plan.fin : s;
/* Se puede anotar desde 60 días antes del inicio hasta hoy. Lo anotado antes suma en el primer mes. */
const anotable = s => { const h = hoyReal(), a = sumar(D.plan.inicio, -60); return s > h ? h : s < a ? a : s; };
const habil = s => fecha(s).getDay() !== 0 && !D.plan.festivos.includes(s);
const rango = (a, b) => { const r = []; for (let d = a; d <= b; d = sumar(d, 1)) r.push(d); return r; };
const hoyReal = () => iso(new Date());

/* ---------- Lectura y cálculo ---------- */
const DIA0 = () => ({ ...Object.fromEntries(CAMPOS.map(c => [c, 0])), cerrado: false, nombres: "", nota: "", m: 0, mov: [] });
const dia = s => E.dias[s] || DIA0();
const EST = () => D.papelerias.estados;
const tienda = id => E.tiendas[id] || { estado: EST()[0], contacto: "", volver: "", referidos: 0, nota: "", visita: "", m: 0 };
const extras = () => Object.entries(E.extra).filter(([, x]) => !x.quitada).map(([id, x]) => ({ id, ...x, propia: true }));
const tiendas = () => [...D.papelerias.rutas.flatMap(r => r.tiendas.map(t => ({ ...t, zona: r.zona }))), ...extras()];
const mesDe = s => D.plan.meses.find(m => s >= m.desde && s <= m.hasta) || (s > D.plan.fin ? D.plan.meses.at(-1) : D.plan.meses[0]);
const metaDe = m => m[E.escenario.v];
const alianzas = () => tiendas().filter(t => tienda(t.id).estado === EST()[3]).length;
function totales(a, b) {
  const t = Object.fromEntries(CAMPOS.map(c => [c, 0]));
  for (const [k, d] of Object.entries(E.dias)) if (k >= a && k <= b) CAMPOS.forEach(c => t[c] += d[c]);
  t.ingresos = t.vprod + t.vserv + t.vplan; t.resultado = t.ingresos - t.costo - t.gastos; return t;
}
const desdeMes = m => m === D.plan.meses[0] ? "" : m.desde;
const totalMes = m => totales(desdeMes(m), m.hasta);
const total = () => totales("", D.plan.fin);
/* Reparte lo que falta del mes entre los días hábiles que quedan. */
function metaConv(s) {
  const m = mesDe(s), antes = totales(desdeMes(m), sumar(s, -1)).conv; s = limitar(s);
  return Math.max(1, Math.ceil((metaDe(m).conv - antes) / Math.max(1, rango(s, m.hasta).filter(habil).length)));
}
function pasosDia(s) {
  const d = dia(s), f = D.plan.diario;
  return [
    { c: "conv", i: "charla", t: "Converse con alguien nuevo", v: d.conv, m: metaConv(s), a: "Pregunte primero por esa persona o por su negocio. Después cuente en qué puede ayudar." },
    { c: "vis", i: "puerta", t: "Toque una puerta", v: d.vis, m: f.vis, a: "Llegue con una sonrisa, una tarjeta y las ganas de aprender un nombre." },
    { c: "pub", i: "camara", t: "Enseñe algo útil", v: d.pub, m: f.pub, a: "Un video de un minuto. Quien aprende con usted, empieza a confiar en usted." },
    { c: "seg", i: "vuelta", t: "Vuelva a escribir", v: d.seg, m: f.seg, a: "Retome algo que la persona le contó. Así sabrá que usted la escuchó." },
    { c: "cerrado", i: "cierre", t: "Cierre el día", v: d.cerrado ? 1 : 0, m: 1, a: "Mire las cifras de frente, sean grandes o sean cero. Desde ahí seguimos mañana." }
  ];
}
const completos = s => pasosDia(s).filter(x => x.v >= x.m).length;
function racha() {
  let s = anotable(hoyReal()), n = 0; const a = anotable(""); if (!dia(s).cerrado) s = sumar(s, -1);
  for (; s >= a; s = sumar(s, -1)) { if (dia(s).cerrado) n++; else if (habil(s)) break; }
  return n;
}
function ritmo(m) {
  const h = hoyReal(); if (h < m.desde) return 0; if (h >= m.hasta) return 1;
  const t = rango(m.desde, m.hasta).filter(habil); return t.filter(d => d <= h).length / t.length;
}
const nombresDe = (a, b) => [...new Set(Object.keys(E.dias).sort().filter(k => k >= a && k <= b).flatMap(k => E.dias[k].nombres.split(",").map(x => x.trim()).filter(Boolean)))];
function hitos() {
  const t = total(), a = alianzas(), ds = Object.keys(E.dias);
  return [["charla", "Primera conversación", t.conv, 1], ["puerta", "Primera puerta", t.vis, 1], ["caja", "Primera venta", t.ventas, 1], ["llave", "Primer servicio", t.nserv, 1], ["cierre", "Primer día completo", ds.filter(s => completos(s) === 5).length, 1], ["persona", "Primera alianza", a, 1], ["puerta", "Cinco alianzas", a, 5], ["estrella", "Diez reseñas", t.resenas, 10], ["charla", "Cien conversaciones", t.conv, 100], ["recibo", "Primer millón", t.ingresos, 1e6]].map(([i, n, v, m]) => ({ i, n, v, m, ok: v >= m }));
}

/* ---------- Cambios ---------- */
/* Todo cambio pasa por aquí: guarda, repinta y anuncia los hitos nuevos. */
function cambiar(fn, dicho) {
  const antes = new Set(hitos().filter(h => h.ok).map(h => h.n)); fn();
  if (!guardar()) dicho = "Este navegador no deja guardar. Descargue una copia desde «Mis datos».";
  const nuevo = hitos().find(h => h.ok && !antes.has(h.n)); if (nuevo) { dicho = `Lo logró: ${nuevo.n.toLowerCase()}`; navigator.vibrate?.(30); }
  if (dicho) avisar(dicho);
}
const tocarDia = (s, x) => E.dias[s] = totalizar({ ...dia(s), ...x, m: Date.now() });
const tocarTienda = (id, x) => E.tiendas[id] = { ...tienda(id), ...x, m: Date.now() };

/* ---------- Piezas ---------- */
const barra = (v, meta, r, n) => { const p = meta ? Math.min(100, v / meta * 100) : 100; return `<div class="barra" role="progressbar" aria-label="${esc(n)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}"><i class="${p >= 100 ? "logrado" : ""}" style="width:${p}%"></i>${r > 0 && r < 1 ? `<b style="left:${r * 100}%"></b>` : ""}</div>`; };
const portada = (t, sub, extra = "") => `<div class="bg-noche text-white"><div class="marco py-10 md:py-14"><h1 class="max-w-4xl text-4xl leading-[1.08] font-bold md:text-6xl">${t}</h1><p class="mt-5 max-w-2xl text-lg text-[#c9dcee] md:text-xl">${sub}</p>${extra}</div></div>`;

/* ---------- Hoy ---------- */
let S, calMes;
function saludo(s, n) {
  const zona = D.papelerias.rutas[0].zona;
  if (s === hoyReal() && s < D.plan.inicio) return [`Empezamos el ${largo(D.plan.inicio)}`, `La primera ruta es ${zona}. Lo que venda desde hoy ya suma en la meta de ${D.plan.meses[0].nombre.toLowerCase()}.`];
  if (s === D.plan.inicio && s === hoyReal() && !n && !dia(s).conv) return ["Hoy tocamos la primera puerta", `La ruta empieza en ${zona}. Lleve tarjetas, una sonrisa y una buena pregunta.`];
  if (s < hoyReal()) return [n === 5 ? "Ese día lo dimos todo" : `Ese día dimos ${n} de 5 pasos`, "Puede corregir las cifras cuando lo necesite."];
  if (!habil(s)) return ["Hoy descansamos", "Los domingos y festivos no rompen su racha. Si trabajó, puede anotarlo."];
  if (!n && dia(s).conv) return ["Ya rompimos el hielo", "Siga preguntando y escuchando. La próxima conversación será más fácil."];
  return [["Hoy empezamos con una conversación", "Una persona, su nombre y una buena pregunta. Con eso basta para arrancar."], ["Ya dimos el primer paso", "Alguien en Manizales lo conoce hoy mejor que ayer. Sigamos."], ["Llevamos dos pasos", "Cada persona bien atendida puede traer a la siguiente."], ["Pasamos la mitad del camino", "Tres pasos dados. Respire, tome un café y vamos por el cuarto."], ["Estamos a un paso", "Termine lo que empezó esta mañana."], ["¡Choque esos cinco!", "Escuchó, ayudó y cumplió. Mañana seguimos."]][n];
}
/* Tarjetas del día. Cada una guarda todas las entradas que haga falta. */
const TARJETAS = [
  { t: "venta", i: "caja", n: "Vendí productos", b: "Agregar venta", uno: "venta", varios: "ventas", ok: "Venta agregada", falta: "Escriba cuánto le pagaron.", c: [["d", "¿Qué vendió?", "Mouse, kit, cable"], ["v", "¿Cuánto le pagaron?"], ["c", "¿Cuánto le costó?"]] },
  { t: "servicio", i: "llave", n: "Hice servicio técnico", b: "Agregar servicio", uno: "servicio", varios: "servicios", ok: "Servicio agregado", c: [["d", "¿Qué hizo y para quién?", "Mantenimiento para Marta"], ["v", "¿Cuánto cobró?"]] },
  { t: "plan", i: "maletin", n: "Me pagaron un Plan Empresa", b: "Agregar plan", uno: "plan", varios: "planes", ok: "Plan agregado", falta: "Escriba cuánto le pagaron.", c: [["d", "¿Qué empresa?", "Nombre de la empresa"], ["v", "¿Cuánto le pagaron?"]] },
  { t: "gasto", i: "recibo", n: "Tuve gastos", b: "Agregar gasto", uno: "gasto", varios: "gastos", ok: "Gasto agregado", falta: "Escriba cuánto gastó.", c: [["d", "¿En qué gastó?", "Transporte, publicidad"], ["v", "¿Cuánto gastó?"]] },
  { t: "persona", i: "persona", n: "Las personas de hoy", b: "Agregar persona", uno: "persona", varios: "personas", ok: "Persona agregada", c: [["d", "¿Cómo se llama?", "Carlos"], ["nota", "¿Qué le importa?"]] },
  { t: "resena", i: "estrella", n: "Me dejaron una reseña", b: "Agregar reseña", uno: "reseña", varios: "reseñas", ok: "Reseña agregada", c: [["d", "¿Quién la escribió en Google?", "Opcional"]] }
];
let borrador = {};          // lo escrito en cada tarjeta que aún no se agrega
const dinero = c => c === "v" || c === "c";
function entrada(T, x) {
  const nombre = x.d || (x.id.startsWith("a-") && x.n ? cuantos(x.n, T.uno, T.varios) : T.uno.charAt(0).toUpperCase() + T.uno.slice(1));
  const sub = [T.t === "venta" && x.c ? `Le costó ${pesos(x.c)}` : "", x.nota].filter(Boolean).join(". ");
  return `<li class="entrada"><div class="min-w-0 flex-1"><p class="font-semibold">${esc(nombre)}</p>${sub ? `<p class="text-sm text-gris">${esc(sub)}</p>` : ""}</div>${TIPOS[T.t][1] ? `<strong>${pesos(x.v)}</strong>` : ""}
    <div class="entrada-botones"><button type="button" data-a="mov-editar" data-t="${T.t}" data-id="${esc(x.id)}" aria-label="Corregir: ${esc(nombre)}">Corregir</button><button type="button" data-a="mov-quitar" data-t="${T.t}" data-id="${esc(x.id)}" aria-label="Quitar: ${esc(nombre)}">Quitar</button></div></li>`;
}
function tarjetaDia(T, d) {
  const l = vigentes(d).filter(x => x.t === T.t), b = borrador[T.t] || {}, v = TIPOS[T.t][1], k = l.reduce((a, x) => a + (x.id.startsWith("a-") && TIPOS[T.t][0] ? x.n : 1), 0);
  const campos = T.c.map(([c, e, ej]) => `<div class="${dinero(c) && T.t === "venta" ? "" : "ancho"}"><label class="etiqueta" for="f-${T.t}-${c}">${e}</label><div class="relative">${dinero(c) ? '<span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gris" aria-hidden="true">$</span>' : ""}<input class="campo ${dinero(c) ? "pl-7!" : ""}" id="f-${T.t}-${c}" name="${c}" autocomplete="off" value="${esc(b[c])}" ${dinero(c) ? 'inputmode="numeric" placeholder="0"' : `maxlength="${c === "nota" ? 1000 : 200}" placeholder="${ej || ""}"`}></div></div>`).join("");
  return `<form class="panel flex flex-col p-5" data-tarjeta="${T.t}" novalidate aria-label="${T.n}"><h3 class="flex items-center gap-3 text-xl font-semibold"><span class="text-azul">${icono(T.i)}</span>${T.n}</h3>
    ${l.length ? `<p class="mt-2 text-gris">${cuantos(k, T.uno, T.varios)}${v ? `, <strong>${pesos(d[v])}</strong>` : ""}</p><ul class="entradas">${l.map(x => entrada(T, x)).join("")}</ul>` : ""}
    <div class="mt-4 grid grid-cols-2 gap-3">${campos}</div><p class="error mt-2 font-semibold text-alerta" role="alert"></p>
    <div class="tarjeta-pie"><button class="boton ${b.id ? "boton-azul" : "boton-linea"} flex-1" ${S > hoyReal() ? "disabled" : ""}>${b.id ? "Guardar cambio" : T.b}</button>${b.id ? `<button type="button" class="boton boton-linea" data-a="mov-cancelar" data-t="${T.t}">Cancelar</button>` : ""}</div></form>`;
}
function vistaHoy() {
  const ps = pasosDia(S), n = completos(S), [t, sub] = saludo(S, n), m = mesDe(S), g = metaDe(m), tot = totalMes(m), r = ritmo(m), k = racha(), d = dia(S), act = ps.findIndex(x => x.v < x.m), falta = Math.max(0, g.ingresos - tot.ingresos), ult = S >= hoyReal();
  const pub = D.conversacion.publicaciones, idea = pub[Math.round((fecha(limitar(S)) - fecha(D.plan.inicio)) / 864e5) % pub.length];
  $("#v-hoy").innerHTML = `<div class="bg-noche text-white"><div class="marco pt-5 pb-12 md:pb-16">
    <div class="flex flex-wrap items-center gap-1"><button class="paso" data-a="dia" data-n="-1" aria-label="Día anterior" ${S <= anotable("") ? "disabled" : ""}>&#8249;</button><p class="min-w-48 text-center font-semibold first-letter:uppercase">${largo(S)}</p><button class="paso" data-a="dia" data-n="1" aria-label="Día siguiente" ${ult ? "disabled" : ""}>&#8250;</button>${S !== hoyReal() ? '<button class="boton text-ambar" data-a="hoy">Volver a hoy</button>' : ""}</div>
    <div class="mt-5 grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center lg:gap-16">
      <div><h1 class="text-4xl leading-[1.08] font-bold lg:text-6xl">${t}</h1><p class="mt-4 max-w-md text-lg text-[#c9dcee]">${sub}</p><div class="mx-auto mt-6 max-w-44 md:mx-0 md:max-w-72">${manoSVG(ps)}</div></div>
      <ol class="space-y-2">${ps.map((x, i) => { const ok = x.v >= x.m, a = i === act; return `<li class="rounded-2xl ${a ? "bg-ambar p-5 text-noche" : "bg-white/7 px-4 py-2"}"><div class="flex items-center gap-3">
        <span class="${a ? "" : ok ? "text-ambar" : "text-[#a9c4dc]"}">${icono(ok ? "cierre" : x.i)}</span><h2 class="min-w-0 flex-1 font-semibold ${a ? "text-xl leading-tight md:text-2xl" : ""}">${x.t}</h2>
        ${i < 4 ? `<div class="flex items-center gap-1"><button class="paso ${a ? "oscuro" : ""}" data-a="paso" data-c="${x.c}" data-n="-1" aria-label="Quitar uno: ${x.t}" ${x.v ? "" : "disabled"}>&minus;</button><p class="min-w-12 text-center" aria-live="polite"><span class="titulo text-2xl font-bold">${x.v}</span><span class="${a ? "" : "text-[#a9c4dc]"}">/${x.m}</span></p><button class="paso ${a ? "oscuro" : ""}" data-a="paso" data-c="${x.c}" data-n="1" aria-label="Sumar uno: ${x.t}" ${S > hoyReal() ? "disabled" : ""}>+</button></div>` : `<button class="boton ${a ? "bg-noche text-white" : "text-white underline underline-offset-4"}" data-a="ir-cierre">${ok ? "Ver cifras" : "Anotar cifras"}</button>`}</div>
        ${a ? `<p class="mt-3 max-w-lg text-lg leading-snug">${x.a}</p>${x.c === "vis" ? '<a class="mt-3 inline-block font-bold underline underline-offset-4" href="#papelerias">Ver a quién visitar</a>' : x.c === "conv" ? '<a class="mt-3 inline-block font-bold underline underline-offset-4" href="#conversar">Practicar la conversación</a>' : x.c === "pub" ? `<p class="mt-3 font-bold">Idea de hoy: «${idea.gancho}»</p><a class="mt-1 inline-block underline underline-offset-4" href="#vender">Ver cómo grabarla</a>` : ""}` : ""}</li>`; }).join("")}</ol>
    </div></div></div>
  <div class="bg-cielo"><form id="porque" class="marco flex flex-col gap-3 py-8 md:flex-row md:items-center md:gap-8">${E.porque.v && !editaPorque ? `<p class="titulo flex-1 text-2xl font-semibold md:text-3xl">«${esc(E.porque.v)}»</p><button type="button" class="self-start font-semibold text-azul underline underline-offset-4 md:self-auto" data-a="porque">Cambiar mi porqué</button>` : `<label class="titulo text-2xl font-semibold md:w-2/5" for="pq">¿Por quién o por qué hace todo esto?</label><input class="campo flex-1" id="pq" maxlength="240" value="${esc(E.porque.v)}" placeholder="Escríbalo en una frase. Lo verá cada día."><button class="boton boton-azul">Guardar mi porqué</button>`}</form></div>
  <div class="marco grid gap-12 pt-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
    <section id="cierre" class="scroll-mt-6"><h2 class="text-3xl font-bold md:text-4xl">¿Cómo nos fue hoy?</h2><p class="mt-2 text-lg text-gris">Anote cada cosa apenas ocurra, todas las veces que necesite. Se guarda al agregarla. Al final, cierre el día.</p>
      <div class="mt-6 grid gap-4 sm:grid-cols-2">${TARJETAS.map(T => tarjetaDia(T, d)).join("")}</div>
      ${saldo(d)}${d.cerrado ? '<p class="mt-5 text-lg font-semibold text-logro">Día cerrado. Si le faltó algo, agréguelo en su tarjeta.</p>' : `<button class="boton boton-ambar mt-5 w-full text-lg sm:w-auto" data-a="cerrar-dia" ${S > hoyReal() ? "disabled" : ""}>Cerrar el día</button>`}</section>
    <aside class="space-y-12">${previo()}<section><h2 class="text-3xl font-bold">${falta ? `A ${m.nombre.toLowerCase()} le faltan ${pesos(falta)}` : `${m.nombre}: meta cumplida`}</h2><p class="mt-2 mb-5 text-gris">Vamos en ${pesos(tot.ingresos)} de ${pesos(g.ingresos)}</p>${barra(tot.ingresos, g.ingresos, r, "Ingresos del mes")}${r > 0 && r < 1 ? `<p class="mt-3 text-sm text-gris">La marca naranja es el ritmo de hoy: ${pesos(g.ingresos * r)}.</p>` : ""}</section>
      <section>${calendario()}<p class="mt-5 text-lg"><strong class="titulo text-3xl">${cuantos(k, "día", "días")}</strong> ${k === 1 ? "seguido" : "seguidos"} de cumplirse la palabra</p></section>${proxima()}</aside></div>`;
}
let editaPorque = false;
/* Lo anotado antes del inicio: se ve y se corrige aquí, y suma en el primer mes. */
function previo() {
  const a = D.plan.inicio, l = Object.keys(E.dias).sort().filter(k => k < a && (E.dias[k].cerrado || vigentes(E.dias[k]).length || CAMPOS.some(c => E.dias[k][c]))); if (!l.length) return "";
  const t = totales("", sumar(a, -1));
  return `<section><h2 class="text-3xl font-bold">Antes del inicio: ${pesos(t.ingresos)}</h2><p class="mt-2 text-gris">Ventas y cobros anotados antes del ${fecha(a).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}. Ya suman en la meta de ${D.plan.meses[0].nombre.toLowerCase()}.</p><ul class="mt-3">${l.map(k => `<li><button class="boton-dia" data-a="ver-dia" data-s="${k}"><span>${largo(k)}</span><strong>${pesos(E.dias[k].vprod + E.dias[k].vserv + E.dias[k].vplan)}</strong></button></li>`).join("")}</ul></section>`;
}
function calendario() {
  const i = D.plan.meses.findIndex(m => m.id === calMes), m = D.plan.meses[i], h = hoyReal();
  return `<div class="flex items-center justify-between"><h2 class="text-3xl font-bold">${m.nombre}</h2><div class="flex gap-2"><button class="boton boton-linea px-4!" data-a="cal" data-n="-1" aria-label="Mes anterior" ${i ? "" : "disabled"}>&#8249;</button><button class="boton boton-linea px-4!" data-a="cal" data-n="1" aria-label="Mes siguiente" ${i < 5 ? "" : "disabled"}>&#8250;</button></div></div>
  <div class="mt-4 grid grid-cols-7 gap-1.5 text-center text-sm text-gris" aria-hidden="true">${["lun", "mar", "mié", "jue", "vie", "sáb", "dom"].map(x => `<span>${x}</span>`).join("")}</div><div class="mt-1.5 grid grid-cols-7 gap-1.5">${"<span></span>".repeat((fecha(m.desde).getDay() + 6) % 7)}${rango(m.desde, m.hasta).map(s => { const f = s > h, c = f ? 0 : completos(s); return `<button class="dia ${s === h ? "hoy" : ""}" data-n="${f || (!habil(s) && !c) ? "x" : c}" data-a="ver-dia" data-s="${s}" ${f ? "disabled" : ""} aria-label="${largo(s)}${f ? "" : `: ${c} de 5`}">${fecha(s).getDate()}</button>`; }).join("")}</div><p class="mt-3 text-sm text-gris">Naranja es un día con los cinco pasos.</p>`;
}
function proxima() {
  const e = EST(), r = D.papelerias.rutas.find(r => r.tiendas.some(t => tienda(t.id).estado === e[0])), h = limitar(hoyReal()), v = tiendas().filter(t => { const x = tienda(t.id); return x.volver && x.volver <= h && x.estado !== e[3] && x.estado !== e[4]; });
  return `${v.length ? `<section><h2 class="text-2xl font-bold">Prometió volver</h2><ul class="mt-3 space-y-2">${v.map(t => `<li><button class="text-left font-semibold text-azul underline underline-offset-4" data-a="tienda" data-id="${esc(t.id)}">${esc(t.nombre)}${tienda(t.id).contacto ? `, con ${esc(tienda(t.id).contacto)}` : ""}</button></li>`).join("")}</ul></section>` : ""}${r ? `<section class="rounded-3xl bg-cielo p-6"><h2 class="text-2xl font-bold">Próximas puertas: ${r.zona}</h2><div class="mt-4 grid grid-cols-2 gap-4">${r.tiendas.filter(t => tienda(t.id).estado === e[0]).map(t => `<button class="local text-left" data-a="tienda" data-id="${t.id}">${localSVG(0)}<span class="mt-1 block text-sm leading-tight font-semibold">${t.nombre}</span></button>`).join("")}</div></section>` : ""}`;
}
function saldo(d) {
  const i = d.vprod + d.vserv + d.vplan, q = i - d.costo - d.gastos;
  return i || d.costo || d.gastos ? `<p id="saldo" class="mt-5 text-xl">Entraron ${pesos(i)} y ${q >= 0 ? "le quedan" : "el día deja un saldo de"} <strong class="titulo text-2xl ${q < 0 ? "text-alerta" : "text-logro"}">${pesos(q)}</strong></p>` : "";
}
/* Convierte lo escrito en una tarjeta en una entrada, o dice qué falta. */
function leerBorrador(T) {
  const b = borrador[T.t] || {}, x = { d: (b.d || "").trim(), nota: (b.nota || "").trim() };
  for (const [c] of T.c) if (dinero(c)) { const t = String(b[c] || "").replace(/[$\s.,]/g, ""); if (t && !/^\d{1,12}$/.test(t)) return { error: "Use solo números en el dinero.", campo: c }; x[c] = num(t); }
  if (T.falta && !x.v) return { error: T.falta, campo: "v" };
  if (!x.d && !x.v && !x.nota && T.t !== "resena") return { error: "Escriba al menos un dato.", campo: "d" };
  const antes = dia(S).mov.find(e => e.id === b.id);
  return { mov: crearMov({ n: 1, ...antes, ...x, t: T.t, id: b.id || `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, x: false, m: Date.now() }) };
}
const ponerMov = (l, x) => l.some(e => e.id === x.id) ? l.map(e => e.id === x.id ? x : e) : [...l, x];
function errorTarjeta(t, r) { const f = $(`[data-tarjeta="${t}"]`); $(".error", f).textContent = r.error; f.elements[r.campo].focus(); }

/* ---------- Camino ---------- */
let mesSel;
function semana() {
  const h = hoyReal(), a = sumar(h, -((fecha(h).getDay() + 6) % 7)), t = totales(a, h), n = nombresDe(a, h), l = [];
  if (t.conv) l.push(`Esta semana habló con <strong>${cuantos(t.conv, "persona", "personas")}</strong>.`);
  if (t.vis) l.push(`Esta semana tocó <strong>${cuantos(t.vis, "puerta", "puertas")}</strong>.`);
  if (n.length) l.push(`Esta semana aprendió ${n.length === 1 ? "el nombre" : "los nombres"} de <strong>${esc(lista(n.slice(0, 6)))}</strong>.`);
  if (t.pub) l.push(`Esta semana enseñó algo útil <strong>${cuantos(t.pub, "vez", "veces")}</strong>.`);
  if (t.ingresos) l.push(`Esta semana entraron <strong>${pesos(t.ingresos)}</strong>.`);
  return l.length ? [...l, "Esos pasos los dio usted. Los siguientes los damos juntos."] : ["Esta semana tiene la página en blanco.", "Una persona, un nombre y una buena pregunta bastan para escribir la primera línea."];
}
function vistaCamino() {
  const ms = D.plan.meses, i = ms.findIndex(x => x.id === mesSel), m = ms[i], g = metaDe(m), t = totalMes(m), r = ritmo(m), todo = total(), metas = ms.map(x => metaDe(x).ingresos);
  let resto = todo.ingresos, pos = 0; for (const x of metas) { pos += Math.min(1, resto / x); resto -= x; if (resto <= 0) break; }
  const rt = ms.reduce((s, x) => s + ritmo(x), 0), dif = t.ingresos - g.ingresos * r;
  const est = r === 0 && t.ingresos ? `Este tramo aún no empieza y ya lleva ${pesos(t.ingresos)}. Buena ventaja.` : r === 0 ? "Este tramo todavía no empieza. Lo que haga hoy lo prepara." : t.ingresos >= g.ingresos ? "Llegamos a esta torre. Lo que siga sumando nos impulsa a la próxima." : r >= 1 ? `Este tramo cerró a ${pesos(g.ingresos - t.ingresos)} de la meta. Miremos qué funcionó y sigamos.` : dif >= 0 ? `Vamos ${pesos(dif)} por delante del ritmo. Sostengámoslo.` : `Estamos a ${pesos(-dif)} del ritmo. Lo que más nos acerca es conversar con más personas esta semana.`;
  const rein = Math.max(0, t.resultado) * D.plan.reinversion, libre = Math.max(0, t.resultado) - rein, base = Math.max(t.ingresos, t.costo + t.gastos), pt = [["Mercancía", t.costo, "#0b447a"], ["Gastos", t.gastos, "#8fb0cc"], ["Para reinvertir", rein, "#f2a12b"], ["Queda libre", libre, "#177245"]];
  const nombres = nombresDe("", hoyReal()), hs = hitos();
  $("#v-camino").innerHTML = `${portada(`De ${millones(metas[0])} a ${millones(metas[5])} millones al mes, torre por torre`, `Manizales aprendió a subir montañas por cable. Nosotros vamos igual: un tramo, luego el siguiente. Hemos recorrido ${pesos(todo.ingresos)}.`)}
  <div class="bg-noche"><div class="hidden md:block">${cableSVG(1280, metas, pos, rt, i)}</div><div class="md:hidden">${cableSVG(520, metas, pos, rt, i)}</div></div>
  <div class="grid grid-cols-6" role="group" aria-label="Elegir mes">${ms.map((x, j) => `<button class="torre ${j === i ? "activa" : ""}" data-a="mes" data-id="${x.id}" aria-pressed="${j === i}"><span class="titulo block font-bold sm:text-lg"><span class="sm:hidden">${x.nombre.slice(0, 3)}</span><span class="hidden sm:inline">${x.nombre}</span></span><span class="block text-xs sm:text-sm">$${millones(metas[j])} M</span></button>`).join("")}</div>
  <div class="marco pt-4"><p class="text-sm text-gris">La cabina naranja es usted. La punteada marca dónde deberíamos ir hoy.</p>
    <section class="mt-10 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16"><div><h2 class="text-4xl font-bold">${m.nombre}: ${m.prioridad.toLowerCase()}</h2><p class="mt-3 text-xl leading-snug">${est}</p><p class="mt-6 mb-2 flex justify-between gap-4 font-semibold"><span>${pesos(t.ingresos)}</span><span class="text-gris">${pesos(g.ingresos)}</span></p>${barra(t.ingresos, g.ingresos, r, "Ingresos")}
      <label class="etiqueta mt-8" for="escenario">Meta que quiere seguir</label><select id="escenario" class="campo max-w-72"><option value="base" ${E.escenario.v === "base" ? "selected" : ""}>La meta del plan</option><option value="prudente" ${E.escenario.v === "prudente" ? "selected" : ""}>El piso prudente</option></select></div>
      <div class="grid grid-cols-2 gap-6 sm:grid-cols-4">${anillo(t.conv, g.conv, r, "Conversaciones", "charla")}${anillo(t.ventas, g.ventas, r, "Ventas", "caja")}${anillo(t.nserv, g.nserv, r, "Servicios", "llave")}${g.nplan || t.nplan ? anillo(t.nplan, g.nplan, r, "Planes Empresa", "maletin") : anillo(alianzas(), D.plan.alianzas, 0, "Alianzas", "persona")}</div></section>
    <section class="mt-16"><h2 class="text-3xl font-bold">Adónde va la plata de ${m.nombre.toLowerCase()}</h2>${base ? `<div class="mt-5 flex h-16 overflow-hidden rounded-2xl bg-cielo" aria-hidden="true">${pt.filter(p => p[1] > 0).map(p => `<span style="width:${p[1] / base * 100}%;background:${p[2]}"></span>`).join("")}</div><dl class="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">${pt.map(p => `<div><dt class="flex items-center gap-2 text-gris"><span class="size-3 rounded-full" style="background:${p[2]}"></span>${p[0]}</dt><dd class="titulo text-2xl font-bold">${pesos(p[1])}</dd></div>`).join("")}</dl>${t.resultado < 0 ? `<p class="mt-4 font-semibold text-alerta">Este mes han salido ${pesos(-t.resultado)} más de los que entraron. Frene compras hasta recuperar caja.</p>` : `<p class="mt-4 text-gris">Reinvertir el ${D.plan.reinversion * 100} % es lo que hace crecer el inventario. Es antes de impuestos.</p>`}` : `<p class="mt-3 max-w-xl text-lg text-gris">Al anotar su primera venta verá cuánto se fue en mercancía, cuánto reinvertir y cuánto le queda.</p>`}</section></div>
  <section class="mt-16 bg-ambar text-noche"><div class="marco py-12 md:py-16"><h2 class="text-xl font-semibold">Su semana, contada en voz alta</h2><div class="titulo mt-4 max-w-4xl space-y-1 text-2xl leading-snug md:text-4xl md:leading-tight">${semana().map(x => `<p>${x}</p>`).join("")}</div></div></section>
  <div class="marco"><section class="mt-16"><h2 class="text-3xl font-bold">${cuantos(hs.filter(h => h.ok).length, "logro", "logros")} de ${hs.length}</h2><ul class="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">${hs.map(h => `<li class="text-center"><span class="medalla ${h.ok ? "ganada" : ""}">${icono(h.ok ? h.i : "candado", "size-9")}</span><p class="mt-3 font-semibold ${h.ok ? "" : "text-gris"}">${h.n}</p>${h.ok || h.m === 1 ? "" : `<p class="text-sm text-gris">${h.m === 1e6 ? pesos(h.v) : `${h.v} de ${h.m}`}</p>`}</li>`).join("")}</ul></section>
    <section class="mt-16"><h2 class="text-3xl font-bold">${nombres.length ? `${cuantos(nombres.length, "persona", "personas")} con nombre propio` : "Aquí vivirán los nombres que aprenda"}</h2><p class="mt-2 max-w-2xl text-lg text-gris">${nombres.length ? "Antes de escribirles, recuerde qué le contaron." : "Escríbalos al cerrar cada día. Recordar un nombre es la forma más sencilla de decirle a alguien que importa."}</p>${nombres.length ? `<ul class="mt-5 flex flex-wrap gap-2">${nombres.map(x => `<li class="titulo rounded-full bg-cielo px-5 py-2 text-lg font-semibold">${esc(x)}</li>`).join("")}</ul>` : ""}</section></div>`;
}

/* ---------- Papelerías ---------- */
const TONO = ["text-gris", "text-azul", "text-[#8a5200]", "text-logro", "text-gris"];
const tarjeta = t => { const e = EST().indexOf(tienda(t.id).estado); return `<li><button class="local w-full text-left" data-a="tienda" data-id="${esc(t.id)}">${localSVG(e)}<span class="titulo mt-2 block text-lg leading-tight font-semibold">${esc(t.nombre)}</span><span class="block text-sm text-gris">${esc(t.direccion)}</span><span class="mt-1 block text-sm font-bold ${TONO[e]}">${EST()[e]}</span></button></li>`; };
function vistaPapelerias() {
  const a = alianzas(), M = D.plan.alianzas, x = extras();
  $("#v-papelerias").innerHTML = `${portada(a >= M ? "Cinco vecinos ya trabajan con nosotros" : `${cuantos(M - a, "vecino", "vecinos")} por ganar`, "Cada papelería conoce a las familias de su barrio. Usted llega a escuchar, a ayudar primero y a crecer con esa familia.", `<ul class="mt-8 grid max-w-3xl grid-cols-5 gap-2 md:gap-5" aria-label="${a} de ${M} alianzas">${rango5(M).map(i => `<li class="${i < a ? "" : "opacity-35"}">${localSVG(i < a ? 3 : 0)}</li>`).join("")}</ul>`)}
  <div class="marco">${D.papelerias.rutas.map(r => `<section class="mt-14"><div class="flex flex-wrap items-baseline justify-between gap-x-6"><h2 class="text-3xl font-bold">${r.zona}</h2><p class="text-gris">Visita: ${largo(r.fecha)}</p></div><ul class="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">${r.tiendas.map(tarjeta).join("")}</ul></section>`).join("")}
    ${x.length ? `<section class="mt-14"><h2 class="text-3xl font-bold">Las que usted encontró</h2><ul class="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">${x.map(tarjeta).join("")}</ul></section>` : ""}
    <form id="nueva" class="panel mt-16 p-6"><h2 class="text-2xl font-bold">¿Encontró otra papelería?</h2><div class="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end"><div><label class="etiqueta" for="nn">Nombre</label><input class="campo" id="nn" name="n" maxlength="80" required></div><div><label class="etiqueta" for="nd">Dirección</label><input class="campo" id="nd" name="d" maxlength="120" required></div><button class="boton boton-azul">Agregar papelería</button></div></form>
    <p class="mt-6 text-sm text-gris">Nombres y direcciones de Google Maps, consultados el 27 de diciembre de 2026. Confirme el horario antes de salir.</p></div>`;
}
const rango5 = n => Array.from({ length: n }, (_, i) => i);
const mapa = t => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${t.nombre} ${t.google ? "Manizales Caldas" : t.direccion + " Caldas Colombia"}`)}${t.google ? `&query_place_id=${encodeURIComponent(t.google)}` : ""}`;
function abrirTienda(id) {
  const t = tiendas().find(x => x.id === id); if (!t) return; const s = tienda(id), e = EST(), k = e.indexOf(s.estado);
  dialogo(`<div class="mx-auto max-w-56">${localSVG(k)}</div><h2 class="mt-4 text-3xl font-bold" id="d-titulo">${esc(t.nombre)}</h2><p class="text-lg text-gris">${esc(t.direccion)}</p>${t.consejo ? `<p class="mt-2">${esc(t.consejo)}</p>` : ""}<a class="boton boton-linea mt-4 w-full" href="${esc(mapa(t))}" target="_blank" rel="noopener">${icono("mapa", "size-5")}Fotos y cómo llegar</a>
  <fieldset class="mt-6"><legend class="etiqueta">¿Cómo va esta relación?</legend><div class="grid gap-2">${e.map((x, i) => `<label class="opcion"><input type="radio" name="estado" value="${i}" data-t="${esc(id)}" ${i === k ? "checked" : ""}><span class="size-4 rounded-full" style="background:${TOLDO[i]}"></span>${x}</label>`).join("")}</div></fieldset>
  <div class="mt-6 grid gap-4 sm:grid-cols-2"><div><label class="etiqueta" for="t-c">Nombre del dueño o encargado</label><input class="campo" id="t-c" maxlength="80" data-t="${esc(id)}" data-c="contacto" value="${esc(s.contacto)}"></div><div><label class="etiqueta" for="t-v">Prometí volver el</label><input class="campo" id="t-v" type="date" data-t="${esc(id)}" data-c="volver" value="${s.volver}"></div><div class="sm:col-span-2"><label class="etiqueta" for="t-n">¿Qué le importa a esta persona?</label><textarea class="campo" id="t-n" maxlength="500" data-t="${esc(id)}" data-c="nota">${esc(s.nota)}</textarea></div><div><label class="etiqueta" for="t-r">Clientes que nos envió y pagaron</label><input class="campo" id="t-r" type="number" min="0" data-t="${esc(id)}" data-c="referidos" value="${s.referidos || ""}" placeholder="0"></div>${s.referidos ? `<p class="self-end">Le hemos generado <strong>${pesos(s.referidos * 10000)}</strong>${s.referidos >= 3 ? ". Ya puede recibir mercancía desde marzo" : ""}.</p>` : ""}</div>${t.propia ? `<button class="mt-6 font-semibold text-alerta underline underline-offset-4" data-a="quitar" data-id="${esc(id)}">Quitar esta papelería</button>` : ""}`);
}

/* ---------- Conversar y vender ---------- */
let pasoG = 0;
const pausas = t => t.split("|").map(x => `<span class="frase">${x.trim()}</span>`).join(' <span class="pausa" title="Pausa: respire"></span> ');
function vistaConversar() {
  const C = D.conversacion, g = C.pasos[pasoG], n = C.pasos.length, voz = C.voces.find(v => v.id === g.voz);
  $("#v-conversar").innerHTML = `${portada("Primero escuche. Después, construyan juntos.", "Dos maestros en una sola conversación de cinco minutos: la cercanía de Carnegie y la claridad de Obama. Son ejemplos inspirados en ellos; dígalos con sus palabras.", `<div class="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">${C.voces.map(v => `<section class="border-l-4 border-ambar pl-5"><h2 class="text-2xl font-bold">${v.nombre}</h2><p class="mt-1 text-lg text-[#c9dcee]">${v.idea}</p><ul class="mt-3 space-y-1">${v.practicas.map(p => `<li class="flex items-center gap-2"><span class="text-ambar">${icono("cierre", "size-5")}</span>${p}</li>`).join("")}</ul></section>`).join("")}</div>`)}
  <div class="marco"><section class="mt-14" id="ensayo"><div class="flex flex-wrap items-baseline justify-between gap-3"><h2 class="text-3xl font-bold md:text-4xl">Practique en voz alta</h2><p class="text-gris">${E.practicas.v ? `La ha practicado ${cuantos(E.practicas.v, "vez", "veces")}` : "Tres veces antes de la primera visita"}</p></div>
    <ol class="mt-6 grid grid-cols-6 gap-2" aria-label="Pasos">${C.pasos.map((x, i) => `<li><button class="tramo ${i === pasoG ? "activo" : i < pasoG ? "hecho" : ""}" data-a="guion" data-i="${i}" ${i === pasoG ? 'aria-current="step"' : ""} aria-label="Paso ${i + 1}: ${x.titulo}"><span class="titulo font-bold">${i + 1}</span></button></li>`).join("")}</ol>
    <div class="mt-4 overflow-hidden rounded-3xl bg-white shadow-[0_18px_50px_-24px_rgba(5,43,80,.45)] md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]"><div class="bg-azul p-6 text-white md:p-8"><h3 class="text-3xl leading-tight font-bold" id="paso-g" tabindex="-1">${g.titulo}</h3><p class="mt-3 text-lg text-[#dcebf7]">${g.hacer}</p><p class="mt-6 text-sm text-[#c9dcee]">Unos ${g.segundos} segundos, al estilo de ${voz.nombre}</p></div>
      <div class="p-6 md:p-10"><p class="titulo text-2xl leading-relaxed font-medium md:text-3xl md:leading-relaxed">${pausas(g.decir)}</p><p class="mt-6 flex items-center gap-2 text-gris"><span class="pausa"></span> Haga una pausa y respire</p><p class="mt-4 text-lg"><strong>La clave:</strong> ${g.clave}</p>
      <div class="mt-8 flex flex-wrap gap-3">${pasoG ? '<button class="boton boton-linea" data-a="guion-mover" data-n="-1">Anterior</button>' : ""}${pasoG < n - 1 ? '<button class="boton boton-ambar" data-a="guion-mover" data-n="1">Siguiente paso</button>' : '<button class="boton boton-ambar" data-a="practicada">Ya la practiqué completa</button>'}</div></div></div></section>
    <section class="mt-16"><h2 class="text-3xl font-bold md:text-4xl">Detrás de cada «no» hay una razón</h2><p class="mt-2 text-lg text-gris">Descúbrala antes de responder.</p><div class="mt-6 grid items-start gap-4 md:grid-cols-2">${C.objeciones.map(o => `<details class="panel px-5"><summary class="titulo py-4 text-xl">«${o.dice}»</summary><div class="space-y-3 pb-6 text-lg leading-relaxed"><p class="text-gris">Quizá le preocupa: ${o.preocupa.charAt(0).toLowerCase() + o.preocupa.slice(1)}</p><p>${o.responda}</p><p class="font-bold text-azul">${o.pregunte}</p></div></details>`).join("")}</div></section>
    <section class="mt-16"><h2 class="text-3xl font-bold md:text-4xl">Cumpla lo que prometió</h2><p class="mt-2 text-lg text-gris">Mensajes de WhatsApp para volver con un motivo real.</p><div class="mt-6 grid gap-6 md:grid-cols-3">${C.mensajes.map((x, i) => `<article class="flex flex-col"><h3 class="text-xl font-semibold">${x.cuando}</h3><p class="mt-3 flex-1 rounded-3xl rounded-tl-none bg-[#d9f3e2] p-5 leading-relaxed">${x.texto}</p><button class="boton boton-linea mt-3" data-a="copiar" data-g="mensajes" data-i="${i}">Copiar mensaje</button></article>`).join("")}</div></section></div>`;
}
function vistaVender() {
  const C = D.conversacion;
  $("#v-vender").innerHTML = `${portada("Venda como un profe: explique, muestre y proponga", "La gente compra cuando entiende. Estos textos usan sus productos y sus precios; solo falta su voz.")}
  <div class="marco"><section class="mt-14"><h2 class="text-3xl font-bold md:text-4xl">Tres kits para ofrecer esta semana</h2><p class="mt-2 max-w-2xl text-lg text-gris">Antes de publicarlos, compruebe que haya existencias y que cada uno le deje al menos 18 % de margen.</p><div class="mt-6 grid gap-6 md:grid-cols-3">${C.kits.map((k, i) => `<article class="panel flex flex-col overflow-hidden"><div class="bg-azul p-6 text-white"><h3 class="text-2xl font-bold">${k.nombre}</h3><ul class="mt-3 space-y-1">${k.trae.map(x => `<li class="flex gap-2"><span class="text-ambar">${icono("cierre", "size-5")}</span>${x}</li>`).join("")}</ul></div><div class="flex flex-1 flex-col p-6"><p class="titulo text-4xl font-bold">${pesos(k.precio)}</p><p class="mt-1 text-gris">Por separado ${pesos(k.separado)}: ahorra <strong class="text-logro">${pesos(k.separado - k.precio)}</strong></p><p class="mt-4 flex-1 leading-relaxed">${k.texto}</p><button class="boton boton-ambar mt-5" data-a="copiar" data-g="kits" data-i="${i}">Copiar texto de venta</button></div></article>`).join("")}</div></section>
  <section class="mt-16"><h2 class="text-3xl font-bold md:text-4xl">Siete videos de un minuto</h2><p class="mt-2 text-lg text-gris">Diga la primera frase mirando a la cámara. Muestre. Cierre con la invitación.</p><ol class="mt-6 divide-y divide-[#c7d8e6] border-y border-[#c7d8e6]">${C.publicaciones.map((p, i) => `<li class="grid gap-3 py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_auto] md:items-center md:gap-8"><h3 class="text-2xl leading-tight font-bold">«${p.gancho}»</h3><div class="space-y-1"><p><strong>Muestre:</strong> ${p.muestre}</p><p><strong>Invite:</strong> ${p.invite}</p></div><button class="boton boton-linea" data-a="copiar" data-g="publicaciones" data-i="${i}">Copiar</button></li>`).join("")}</ol></section></div>`;
}

/* ---------- Plan ---------- */
function vistaPlan() {
  const T = D.plan.tareas, ok = (i, j) => E.tareas[`${i}-${j}`]?.v, h = T.reduce((s, b, i) => s + b.pasos.filter((_, j) => ok(i, j)).length, 0), n = T.reduce((s, b) => s + b.pasos.length, 0), sig = T.flatMap((b, i) => b.pasos.map((p, j) => [p, ok(i, j)])).find(x => !x[1]);
  $("#v-plan").innerHTML = `${portada(sig ? `Lo que sigue: ${sig[0].charAt(0).toLowerCase() + sig[0].slice(1)}` : "Cumplimos el plan completo", `Llevamos ${h} de ${n} compromisos cumplidos. Cada uno le abre la puerta al siguiente.`, '<a class="boton boton-ambar mt-7" href="plan.html" target="_blank" rel="noopener">Abrir el plan completo en otra pestaña</a>')}
  <div class="marco"><div class="mt-12 gap-6 md:columns-2 lg:columns-3">${T.map((b, i) => { const c = b.pasos.filter((_, j) => ok(i, j)).length; return `<section class="panel mb-6 break-inside-avoid p-6"><div class="flex items-baseline justify-between gap-3"><h2 class="text-2xl font-bold">${b.mes}</h2><span class="shrink-0 font-semibold ${c === b.pasos.length ? "text-logro" : "text-gris"}">${c}/${b.pasos.length}</span></div><div class="mt-3">${barra(c, b.pasos.length, 0, b.mes)}</div><ul class="mt-3">${b.pasos.map((p, j) => `<li><label class="flex min-h-12 cursor-pointer items-start gap-3 py-2.5"><input type="checkbox" class="mt-0.5 size-5 shrink-0 accent-[#177245]" data-tarea="${i}-${j}" ${ok(i, j) ? "checked" : ""}><span class="${ok(i, j) ? "text-gris line-through" : ""}">${p}</span></label></li>`).join("")}</ul></section>`; }).join("")}</div>
  <section class="mt-10"><h2 class="text-3xl font-bold md:text-4xl">El 19 %, explicado como en clase</h2><div class="mt-6 grid overflow-hidden rounded-3xl md:grid-cols-2"><div class="bg-cielo p-8"><h3 class="text-2xl font-bold">Lo suyo no sube por la ley</h3><p class="mt-2 text-lg">Mouse, teclados, diademas, cables, memorias, discos y repuestos ya pagaban IVA del 19 %.</p><p class="mt-4 text-lg font-bold">Mantenga el precio hasta que el proveedor le suba el costo.</p></div><div class="bg-azul p-8 text-white"><h3 class="text-2xl font-bold">Esto sí cambia el 1 de enero de 2027</h3><p class="mt-2 text-lg">Computadores de hasta 50 UVT, unos $2,78 millones, y celulares o tabletas de hasta 22 UVT.</p><p class="mt-4 text-lg font-bold text-ambar">Cotice los portátiles con IVA y vigencia de 3 días.</p></div></div><p class="mt-4 text-sm text-gris">Fuentes: <a class="underline" href="https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_14909_2026.htm" target="_blank" rel="noopener">DIAN, Concepto 14909 de 2026</a>, <a class="underline" href="https://actualicese.com/derogatorias-ley-rescate-economico/" target="_blank" rel="noopener">Actualícese</a> e <a class="underline" href="https://impactotic.co/tecnologia/ley-de-rescate-economico-tecnologia-iva/" target="_blank" rel="noopener">Impacto TIC</a>. Confirme con su contador cómo aplica a su régimen.</p></section></div>`;
}

/* ---------- Mis datos ---------- */
function guardados() {
  const l = Object.keys(E.dias).sort(); if (!l.length) return "Todavía no hay días guardados.";
  return `En este equipo hay <strong>${cuantos(l.length, "día guardado", "días guardados")}</strong>${l.length > 1 ? `, del ${largo(l[0])} al ${largo(l.at(-1))}` : `: ${largo(l[0])}`}, con ventas y cobros por <strong>${pesos(totales("", "9999").ingresos)}</strong>.`;
}
function abrirDatos() {
  const c = conexion();
  dialogo(`<h2 class="text-3xl font-bold" id="d-titulo">Mis datos</h2><p class="mt-2 text-lg">${c ? `Se guardan solos en <strong>registro.json</strong>, dentro de su repositorio privado ${esc(c.usuario)}/${esc(c.repo)}.` : "Hoy se guardan solo en este navegador. Conecte GitHub para tenerlos en un archivo JSON y verlos igual en el celular y el computador."}</p><p class="mt-2">${guardados()}</p><p id="d-estado" class="mt-3 font-semibold" role="status">${estadoNube()}</p>
  ${c ? '<div class="mt-4 flex flex-wrap gap-3"><button class="boton boton-azul" data-a="sincronizar">Actualizar ahora</button><button class="boton boton-linea" data-a="desconectar">Desconectar este equipo</button></div>' : `<form id="conectar" class="panel mt-5 space-y-4 p-5"><ol class="list-decimal space-y-2 pl-5"><li>En GitHub cree un repositorio <strong>privado</strong> llamado <strong>tecnoprofes-datos</strong>, con un README.</li><li><a class="font-semibold text-azul underline underline-offset-4" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Cree una llave</a> solo para ese repositorio, con permiso <strong>Contents: Read and write</strong>.</li><li>Péguela aquí. Queda guardada solo en este navegador.</li></ol><div class="grid gap-4 sm:grid-cols-2"><div><label class="etiqueta" for="gu">Usuario de GitHub</label><input class="campo" id="gu" name="usuario" autocomplete="off" autocapitalize="none" spellcheck="false" required></div><div><label class="etiqueta" for="gr">Repositorio privado</label><input class="campo" id="gr" name="repo" value="tecnoprofes-datos" autocapitalize="none" spellcheck="false" required></div></div><div><label class="etiqueta" for="gl">Llave</label><input class="campo" id="gl" name="llave" type="password" autocomplete="off" required></div><p id="error-nube" class="font-semibold text-alerta" role="alert"></p><button class="boton boton-ambar">Conectar y guardar</button></form>`}
  <h3 class="mt-8 text-xl font-bold">Copias</h3><div class="mt-3 flex flex-wrap gap-3"><button class="boton boton-linea" data-a="exportar">Descargar registro.json</button><button class="boton boton-linea" data-a="importar">Cargar un registro.json</button><button class="boton boton-linea" data-a="csv">Descargar para Excel</button></div>
  <details class="mt-6"><summary class="text-azul">Ver mi archivo JSON</summary><pre class="max-h-80 overflow-auto rounded-xl bg-noche p-4 text-sm text-white">${esc(JSON.stringify(JSON.parse(serie(E)), null, 2))}</pre></details>`);
}
const estadoNube = () => ({ local: "Guardado en este equipo", pendiente: "Hay cambios por enviar", guardando: "Guardando en GitHub", guardado: `Guardado en GitHub a las ${nube.hora}`, error: nube.error })[nube.estado];
function pintarNube() {
  const b = $("#nube"); b.dataset.estado = nube.estado; $("span", b).textContent = { local: "En este equipo", pendiente: "Por enviar", guardando: "Guardando", guardado: "En GitHub", error: "Revisar" }[nube.estado]; b.setAttribute("aria-label", `Mis datos. ${estadoNube()}`);
  const d = $("#d-estado"); if (d) { d.textContent = estadoNube(); d.classList.toggle("text-alerta", nube.estado === "error"); }
}

/* ---------- Navegación y eventos ---------- */
const VISTAS = { hoy: vistaHoy, camino: vistaCamino, papelerias: vistaPapelerias, conversar: vistaConversar, vender: vistaVender, plan: vistaPlan };
let actual = "hoy", tAviso, volverA;
function avisar(t) { const a = $("#aviso"); if ($("#dialogo").open) $("#dialogo").append(a); else document.body.append(a); a.textContent = t; a.classList.add("visible"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("visible"), 3500); }
function pintar() { VISTAS[actual](); $$("[data-vista]").forEach(v => v.hidden = v.dataset.vista !== actual); $$("[data-nav]").forEach(a => a.dataset.nav === actual ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); }
function ruta() { const h = location.hash.slice(1); if (h === "contenido") return; cerrarDialogo(); actual = VISTAS[h] ? h : "hoy"; pintar(); scrollTo(0, 0); }
/* Repinta sin perder el foco. Lo escrito en las tarjetas vive en «borrador». */
function repintar(sel) {
  pintar();
  const el = sel && $(sel); if (el) (el.disabled ? el.parentElement.querySelector("button:not(:disabled)") : el)?.focus({ preventScroll: true });
}
function dialogo(html) { const d = $("#dialogo"); if (!d.open) volverA = document.activeElement?.dataset?.id; $("#d-cuerpo").innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
function cerrarDialogo() { if ($("#dialogo").open) $("#dialogo").close(); }
const fotoDedos = () => $$("#mano .dedo-lleno").map(r => r.style.transform);
function animarDedos(p) { $$("#mano .dedo-lleno").forEach((r, i) => { const f = r.style.transform; if (p[i] === undefined || f === p[i]) return; r.style.transform = p[i]; r.getBoundingClientRect(); r.style.transform = f; }); }
function celebrar(antes) { if (completos(S) === 5 && antes < 5) $("#mano")?.classList.add("celebra"); }
function descargar(n, t, tipo) { const u = URL.createObjectURL(new Blob([t], { type: tipo })), a = Object.assign(document.createElement("a"), { href: u, download: n }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
const celda = v => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
function irDia(s) { S = anotable(s); calMes = mesDe(S).id; borrador = {}; pintar(); }
function moverGuion(i) { pasoG = i; pintar(); $("#ensayo").scrollIntoView({ block: "start" }); $("#paso-g").focus({ preventScroll: true }); }

const ACCIONES = {
  paso(b) { const antes = completos(S), f = fotoDedos(), c = b.dataset.c, n = Number(b.dataset.n); cambiar(() => tocarDia(S, { [c]: Math.max(0, dia(S)[c] + n) })); repintar(`[data-c="${c}"][data-n="${n}"]`); animarDedos(f); celebrar(antes); },
  dia(b) { irDia(sumar(S, Number(b.dataset.n))); }, hoy() { irDia(hoyReal()); }, "ver-dia"(b) { irDia(b.dataset.s); scrollTo(0, 0); },
  cal(b) { const m = D.plan.meses, i = m.findIndex(x => x.id === calMes) + Number(b.dataset.n); if (m[i]) { calMes = m[i].id; repintar(`[data-a="cal"][data-n="${b.dataset.n}"]`); } },
  "ir-cierre"() { $("#cierre").scrollIntoView(); $("#f-venta-d").focus({ preventScroll: true }); },
  "mov-editar"(b) { const x = dia(S).mov.find(e => e.id === b.dataset.id); if (!x) return; const p = n => n ? n.toLocaleString("es-CO") : ""; borrador[x.t] = { id: x.id, d: x.d, nota: x.nota, v: p(x.v), c: p(x.c) }; repintar(); $(`#f-${x.t}-d`).focus(); },
  "mov-cancelar"(b) { delete borrador[b.dataset.t]; repintar(`#f-${b.dataset.t}-d`); },
  "mov-quitar"(b) {
    const { id, t } = b.dataset; if (!confirm("¿Quitar esta entrada?")) return; if (borrador[t]?.id === id) delete borrador[t];
    cambiar(() => tocarDia(S, { mov: dia(S).mov.map(e => e.id === id ? crearMov({ id, t, x: true, m: Date.now() }) : e) }), "Entrada quitada"); repintar(`#f-${t}-d`);
  },
  "cerrar-dia"() {
    /* Lo que quedó escrito sin agregar también entra al cierre. */
    let mov = dia(S).mov;
    for (const T of TARJETAS) { const b = borrador[T.t]; if (!b || !T.c.some(([c]) => (b[c] || "").trim())) continue; const r = leerBorrador(T); if (r.error) return errorTarjeta(T.t, r); mov = ponerMov(mov, r.mov); }
    const antes = completos(S), fd = fotoDedos(); borrador = {}; cambiar(() => tocarDia(S, { mov, cerrado: true }), "Día guardado. Cumplió su palabra.");
    pintar(); animarDedos(fd); scrollTo(0, 0); celebrar(antes);
  },
  porque() { editaPorque = true; repintar("#pq"); },
  mes(b) { mesSel = b.dataset.id; pintar(); $(`#v-camino [data-id="${mesSel}"]`).focus({ preventScroll: true }); },
  tienda(b) { abrirTienda(b.dataset.id); }, cerrar: cerrarDialogo, datos: abrirDatos,
  quitar(b) { const t = E.extra[b.dataset.id]; if (t && confirm(`¿Quitar ${t.nombre}?`)) { cambiar(() => E.extra[b.dataset.id] = { ...t, quitada: true, m: Date.now() }); cerrarDialogo(); pintar(); } },
  guion(b) { moverGuion(Number(b.dataset.i)); }, "guion-mover"(b) { moverGuion(pasoG + Number(b.dataset.n)); },
  practicada() { cambiar(() => E.practicas = { v: E.practicas.v + 1, m: Date.now() }, E.practicas.v + 1 >= 3 ? "Ya está listo para tocar la primera puerta" : "Bien. Una vez más y sonará a usted"); moverGuion(0); },
  async copiar(b) { const x = D.conversacion[b.dataset.g][b.dataset.i], t = x.texto || `${x.gancho}\n\n${x.invite}`; try { await navigator.clipboard.writeText(t); avisar("Copiado. Léalo una vez y póngale su voz."); } catch { avisar("No se pudo copiar. Seleccione el texto y cópielo a mano."); } },
  async sincronizar() { await sincronizar(); if (nube.estado === "guardado") avisar("Todo quedó al día"); },
  desconectar() { if (confirm("Este equipo dejará de guardar en GitHub. Lo ya guardado se conserva. ¿Continuar?")) { desconectar(); abrirDatos(); } },
  exportar() { descargar("registro.json", JSON.stringify(JSON.parse(serie(E)), null, 2) + "\n", "application/json"); avisar("Copia descargada"); },
  importar() { $("#archivo").click(); },
  csv() { const c = ["Fecha", "Conversaciones", "Visitas", "Publicaciones", "Seguimientos", "Ventas", "Valor productos", "Costo mercancía", "Servicios", "Valor servicios", "Planes", "Valor planes", "Gastos", "Reseñas", "Día cerrado", "Nombres", "Nota"], f = Object.keys(E.dias).sort().map(k => { const d = E.dias[k]; return [k, ...CAMPOS.map(x => d[x]), d.cerrado ? "Sí" : "No", d.nombres, d.nota]; }); descargar("metas-tecnoprofes.csv", "\ufeff" + [c, ...f].map(r => r.map(celda).join(";")).join("\r\n"), "text/csv;charset=utf-8"); avisar("Archivo para Excel descargado"); }
};
function escuchar() {
  document.addEventListener("click", e => { if (e.target === $("#dialogo")) return cerrarDialogo(); const b = e.target.closest("[data-a]"); if (b && !b.disabled) ACCIONES[b.dataset.a]?.(b); });
  document.addEventListener("input", e => { const f = e.target.closest("[data-tarjeta]"); if (f) { const t = f.dataset.tarjeta; borrador[t] = { ...borrador[t], [e.target.name]: e.target.value }; $(".error", f).textContent = ""; } });
  document.addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target;
    if (f.dataset.tarjeta) {
      const T = TARJETAS.find(x => x.t === f.dataset.tarjeta), r = leerBorrador(T), corrige = borrador[T.t]?.id; if (r.error) return errorTarjeta(T.t, r);
      delete borrador[T.t]; cambiar(() => tocarDia(S, { mov: ponerMov(dia(S).mov, r.mov) }), corrige ? "Cambio guardado" : T.ok); repintar(`#f-${T.t}-d`);
    } else if (f.id === "porque") { const t = $("#pq").value.trim(); editaPorque = false; cambiar(() => E.porque = { v: t, m: Date.now() }, t ? "Guardado. Vuelva a leerlo en los días difíciles." : ""); repintar(); }
    else if (f.id === "nueva") { const n = f.elements.n.value.trim(), d = f.elements.d.value.trim(); if (n && d) { cambiar(() => E.extra["x" + Date.now()] = { nombre: n, direccion: d, quitada: false, m: Date.now() }, `${n} ya está en su ruta`); pintar(); } }
    else if (f.id === "conectar") {
      const b = $("button", f); b.disabled = true; b.textContent = "Conectando"; $("#error-nube").textContent = "";
      try { await conectar({ usuario: f.elements.usuario.value.trim(), repo: f.elements.repo.value.trim(), llave: f.elements.llave.value.trim() }); abrirDatos(); avisar("Listo. Sus datos ya viven en GitHub."); }
      catch (x) { if ($("#error-nube")) { $("#error-nube").textContent = x.message; b.disabled = false; b.textContent = "Conectar y guardar"; } }
    }
  });
  document.addEventListener("change", async e => {
    const x = e.target, id = x.dataset.t;
    if (x.id === "escenario") { cambiar(() => E.escenario = { v: x.value, m: Date.now() }); repintar("#escenario"); }
    else if (x.dataset.tarea) { const k = x.dataset.tarea; cambiar(() => E.tareas[k] = { v: x.checked, m: Date.now() }, x.checked ? "Compromiso cumplido" : ""); repintar(`[data-tarea="${k}"]`); }
    else if (id && x.name === "estado") {
      const e2 = EST(), t = tienda(id), i = Number(x.value), era = e2.indexOf(t.estado), h = hoyReal(); let v = t.visita;
      cambiar(() => { if (!era && i) { v = h; tocarDia(h, { vis: dia(h).vis + 1 }); } else if (!i && v) { tocarDia(v, { vis: Math.max(0, dia(v).vis - 1) }); v = ""; } tocarTienda(id, { estado: e2[i], visita: v }); }, !era && i ? (i === 3 ? "¡Ya somos socios! Visita sumada a hoy." : "Puerta tocada. Visita sumada a hoy.") : i === 3 ? "¡Ya somos socios!" : "");
      abrirTienda(id); $(`#dialogo [value="${i}"]`).focus(); repintar();
    }
    else if (id && x.dataset.c) { const c = x.dataset.c; cambiar(() => tocarTienda(id, { [c]: c === "referidos" ? num(x.value) : x.value }), "Guardado"); }
    else if (x.id === "archivo" && x.files[0]) {
      try { const o = JSON.parse(await x.files[0].text()); if (!o || ![1, 2].includes(o.version) || !o.dias) throw 0; E = fusionar(E, normalizar(o)); guardar(); pintar(); cerrarDialogo(); avisar("Copia cargada y unida a sus datos"); } catch { avisar("Ese archivo no es un registro.json de esta app"); } x.value = "";
    }
  });
  $("#dialogo").addEventListener("close", () => { document.body.append($("#aviso")); if (["hoy", "papelerias"].includes(actual)) repintar(); if (volverA) $(`[data-vista="${actual}"] [data-id="${CSS.escape(volverA)}"]`)?.focus({ preventScroll: true }); volverA = null; });
  document.addEventListener("focusout", () => setTimeout(() => { if (porMostrar) refrescar(); }, 200));
  $("#dialogo").addEventListener("close", () => { if (porMostrar) refrescar(); });
  addEventListener("hashchange", ruta);
  addEventListener("storage", e => { if (e.key === CLAVE && e.newValue) { try { E = fusionar(E, normalizar(JSON.parse(e.newValue))); refrescar(); } catch { /* sin cambios */ } } });
  addEventListener("online", sincronizar);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" || nube.estado === "pendiente") sincronizar(); });
}
/* Muestra los datos recién llegados sin borrar lo que se está escribiendo. */
let porMostrar = false;
function refrescar() {
  const el = document.activeElement, id = el?.id || "", tarjeta = el?.closest?.("[data-tarjeta]");
  porMostrar = $("#dialogo").open || (!tarjeta && /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName || "")); if (porMostrar) return;
  const c = tarjeta && [el.selectionStart, el.selectionEnd]; repintar(tarjeta && id ? `#${id}` : ""); if (c && id) $(`#${id}`)?.setSelectionRange?.(...c);
}
(async () => {
  try { await cargarPlan(); } catch { $("#v-hoy").innerHTML = '<p class="marco py-10 text-lg">No se pudieron leer los archivos de la carpeta «datos». Revise que estén completos y que cada JSON sea válido.</p>'; return; }
  abrirAvance(); S = hoyReal(); calMes = mesSel = mesDe(S).id; nube.avisar = c => { pintarNube(); if (c) refrescar(); };
  escuchar(); ruta(); pintarNube(); sincronizar();
})();
