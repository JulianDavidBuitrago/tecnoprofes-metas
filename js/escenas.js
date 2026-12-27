"use strict";
/* Dibujos de la app: la mano, el cable aéreo, los locales y los anillos. */
const ICONOS = {
  charla: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', puerta: '<path d="M6 21V4h12v17M3 21h18M14 12h.01"/>', camara: '<path d="M4 7h4l2-3h4l2 3h4v12H4z"/><circle cx="12" cy="13" r="3.500"/>',
  vuelta: '<path d="M20 12a8 8 0 1 1-3-6.200M20 3v4h-4"/>', cierre: '<path d="m5 12 5 5L20 6"/>', caja: '<path d="m12 3 9 4.500v9L12 21l-9-4.500v-9zM3 7.500l9 4.500 9-4.500M12 12v9"/>',
  llave: '<path d="M14.500 6.500a4.500 4.500 0 0 1 5.700-1.200l-3 3 1.500 1.500 3-3a4.500 4.500 0 0 1-6.200 5.700L8 20l-4-4z"/>', maletin: '<path d="M3 8h18v12H3zM8 8V4h8v4M3 13h18"/>', recibo: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', nube: '<path d="M7 18a4 4 0 0 1 0-8 6 6 0 0 1 11.500 1.500A3.500 3.500 0 0 1 18 18z"/>', mapa: '<path d="M12 21s7-6.300 7-11.500a7 7 0 0 0-14 0C5 14.700 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', candado: '<path d="M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3"/>', estrella: '<path d="m12 3 2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 16.800 6.600 19.700l1.100-6.100-4.500-4.200 6.100-.8z"/>'
};
const icono = (n, c = "size-6") => `<svg class="${c} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n]}</svg>`;

function manoSVG(ds) {
  const F = [{ x: 80, y: 172, h: 134, t: "rotate(-40 98 288)" }, { x: 92, y: 62, h: 150 }, { x: 136, y: 34, h: 176 }, { x: 180, y: 44, h: 166 }, { x: 224, y: 92, h: 122 }];
  const n = ds.filter(d => d.v >= d.m).length;
  return `<svg class="mano" id="mano" viewBox="0 0 300 390" role="img" aria-label="${n} de 5 pasos completos">
    <defs>${F.map((f, i) => `<clipPath id="r${i}"><rect x="${f.x}" y="${f.y}" width="36" height="${f.h}" rx="18"/></clipPath>`).join("")}</defs>
    ${F.map((f, i) => { const p = Math.min(1, ds[i].v / ds[i].m); return `<g class="dedo ${p >= 1 ? "completo" : ""}" ${f.t ? `transform="${f.t}"` : ""}><g clip-path="url(#r${i})"><rect x="${f.x}" y="${f.y}" width="36" height="${f.h}" fill="#1d5488"/><rect class="dedo-lleno" x="${f.x}" y="${f.y}" width="36" height="${f.h}" fill="#f3efe6" style="transform:scaleY(${p})"/><rect class="dedo-punta" x="${f.x}" y="${f.y}" width="36" height="38" fill="#f2a12b"/><rect x="${f.x}" y="${f.y + 38}" width="36" height="6" fill="#052b50"/><rect x="${f.x}" y="${f.y + (f.h > 130 ? 92 : 78)}" width="36" height="6" fill="#052b50"/></g></g>`; }).join("")}
    <rect x="84" y="198" width="184" height="136" rx="40" fill="#f3efe6"/><path d="M155 247a30 30 0 1 0 42 0M176 234v34" fill="none" stroke="${n === 5 ? "#f2a12b" : "#052b50"}" stroke-width="12" stroke-linecap="round"/>
    <rect x="162" y="330" width="28" height="26" fill="#f3efe6"/><circle cx="176" cy="362" r="20" fill="#f3efe6"/><circle cx="176" cy="362" r="8" fill="#052b50"/></svg>`;
}

/* Cable aéreo: cada torre es un mes y su altura, la meta. pos y ritmo van de 0 a 6. */
function cableSVG(W, metas, pos, ritmo, sel) {
  const H = 420, n = metas.length, mx = Math.max(...metas), x = i => W * (i + .5) / n, y = i => 300 - 220 * Math.sqrt(metas[i] / mx);
  const P = [[0, 318], ...metas.map((_, i) => [x(i), y(i)])];
  const punto = t => { t = Math.max(0, Math.min(n, t)); const i = Math.min(n - 1, Math.floor(t)), f = t - i, a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(Math.PI * f) * 14]; };
  const cable = P.slice(1).map((b, i) => { const a = P[i]; return `Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 28} ${b[0]} ${b[1]}`; }).join("");
  const mont = (b, s) => `M0 ${H}L0 ${b}${s.map(([u, v]) => `L${W * u} ${v}`).join("")}L${W} ${H}Z`;
  const [cx, cy] = punto(pos), [gx, gy] = punto(ritmo), borde = v => Math.max(34, Math.min(W - 34, v)), k = borde(cx);
  return `<svg viewBox="0 0 ${W} ${H}" class="block h-auto w-full" aria-hidden="true">
    <rect width="${W}" height="${H}" fill="#052b50"/><circle cx="${W * .87}" cy="78" r="46" fill="#f2a12b" opacity=".95"/>
    <path d="${mont(250, [[.12, 190], [.25, 236], [.42, 150], [.56, 214], [.76, 108], [.84, 142], [.92, 96], [1, 150]])}" fill="#0b447a"/><path d="M${W * .88} 119L${W * .92} 96L${W * .96} 123L${W * .942} 118L${W * .922} 129L${W * .9} 116Z" fill="#dcebf7"/>
    <path d="${mont(330, [[.1, 290], [.22, 322], [.36, 262], [.5, 306], [.66, 226], [.8, 282], [1, 210]])}" fill="#1d5488"/>
    <path d="${mont(372, [[.14, 350], [.3, 372], [.5, 336], [.7, 356], [.88, 318], [1, 340]])}" fill="#2f6da3"/>
    ${metas.map((_, i) => `<g stroke="${i === sel ? "#f2a12b" : "#dcebf7"}" stroke-width="5" stroke-linecap="round"><path d="M${x(i) - 13} ${H}L${x(i)} ${y(i)}L${x(i) + 13} ${H}M${x(i) - 16} ${y(i)}h32" fill="none"/></g>`).join("")}
    <path d="M0 318${cable}" fill="none" stroke="#f3efe6" stroke-width="3"/>
    ${ritmo > 0 && ritmo < n ? `<g transform="translate(${borde(gx)} ${gy})" fill="none" stroke="#f3efe6" stroke-width="2.500" stroke-dasharray="5 4"><path d="M0 0v18"/><rect x="-26" y="18" width="52" height="38" rx="9"/></g>` : ""}
    <g transform="translate(${k} ${cy})"><g class="cabina"><path d="M0 0v18" stroke="#f3efe6" stroke-width="4"/><circle r="6" fill="#f3efe6"/><rect x="-30" y="16" width="60" height="44" rx="10" fill="#f2a12b"/><rect x="-22" y="24" width="19" height="17" rx="3" fill="#052b50"/><rect x="3" y="24" width="19" height="17" rx="3" fill="#052b50"/><circle cx="12.500" cy="31" r="4" fill="#f3efe6"/><path d="M6 41a6.500 6.500 0 0 1 13 0z" fill="#f3efe6"/></g></g></svg>`;
}

/* Local comercial: el toldo cambia de color según el estado. */
const TOLDO = ["#9db4c8", "#3c78ae", "#f2a12b", "#177245", "#6d7f8f"];
function localSVG(i) {
  const c = TOLDO[i], luz = i === 3 ? "#ffe2ae" : i === 0 || i === 4 ? "#c7d8e6" : "#eaf4fb";
  return `<svg viewBox="0 0 160 118" class="block h-auto w-full" aria-hidden="true"><rect x="10" y="34" width="140" height="80" fill="#fff" stroke="#052b50" stroke-width="3"/><rect x="22" y="60" width="66" height="38" fill="${luz}" stroke="#052b50" stroke-width="3"/><rect x="100" y="60" width="36" height="54" fill="${i === 3 ? "#f2a12b" : "#0b447a"}" stroke="#052b50" stroke-width="3"/><circle cx="107" cy="88" r="2.500" fill="#fff"/>
    ${[0, 1, 2, 3, 4, 5, 6].map(j => `<path d="M${10 + j * 20} 12h20v32a10 10 0 0 1-20 0z" fill="${j % 2 ? "#fff" : c}" stroke="#052b50" stroke-width="2.500"/>`).join("")}<path d="M4 114h152" stroke="#052b50" stroke-width="4"/>
    ${i === 3 ? '<path d="m44 79 8 8 15-17" fill="none" stroke="#177245" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' : i === 2 ? '<path d="M38 70h34v15H54l-8 7v-7h-8z" fill="#f2a12b" stroke="#052b50" stroke-width="2.500"/>' : i === 4 ? '<path d="M28 80h54" stroke="#6d7f8f" stroke-width="5"/>' : ""}</svg>`;
}

function anillo(v, meta, ritmo, nombre, ico) {
  const p = meta ? Math.min(1, v / meta) : 1, r = 52, L = 2 * Math.PI * r, a = ritmo * 360 - 90, q = d => [64 + d * Math.cos(a * Math.PI / 180), 64 + d * Math.sin(a * Math.PI / 180)];
  const [x1, y1] = q(43), [x2, y2] = q(61);
  return `<div class="text-center"><div class="relative mx-auto max-w-36"><svg viewBox="0 0 128 128" class="block w-full" aria-hidden="true"><circle cx="64" cy="64" r="${r}" fill="none" stroke="#dcebf7" stroke-width="13"/>${p > 0 ? `<circle cx="64" cy="64" r="${r}" fill="none" stroke="${p >= 1 ? "#177245" : "#0b447a"}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${L * p} ${L}" transform="rotate(-90 64 64)"/>` : ""}${ritmo > 0 && ritmo < 1 ? `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#f2a12b" stroke-width="5" stroke-linecap="round"/>` : ""}</svg>
    <div class="absolute inset-0 grid place-content-center justify-items-center text-azul">${icono(ico, "size-5")}<span class="titulo text-3xl leading-none font-bold text-tinta">${v}</span></div></div><p class="mt-2 font-semibold">${nombre}</p><p class="text-sm text-gris">${p >= 1 ? "Meta cumplida" : `de ${meta}`}</p></div>`;
}
