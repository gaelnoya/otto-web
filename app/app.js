/* PERSONAL OS · prototipo Fase 1 · app.js: navegación, vistas e interacción (Liquid Glass · Graphic First). */
"use strict";

const STORE_KEY = PROFILE ? Profiles.key(PROFILE.id) : "";
let S = load();
function load() { if (!PROFILE) return buildDemo(); try { const raw = localStorage.getItem(STORE_KEY); if (raw) return upgrade(JSON.parse(raw)); } catch (e) {} const d = buildDemo(); d._welcome = true; return d; }
/* datos guardados con versiones anteriores: añade platos y alimentos nuevos del catálogo y pasa el plan a 4 semanas */
function upgrade(s) {
  for (const f of EXTRA_FOODS) if (!s.foods.some((x) => x.id === f.id)) s.foods.push({ ...f });
  const pan = s.foods.find((x) => x.id === "f_pan"); if (pan && !pan.add) pan.add = ["E282"];
  for (const r of EXTRA_RECIPES) if (!s.recipes.some((x) => x.id === r.id)) s.recipes.push(JSON.parse(JSON.stringify(r)));
  s.photos = s.photos || {}; for (const k in DEFAULT_PHOTOS) if (!(k in s.photos) && !(s._noPhoto || {})[k]) s.photos[k] = DEFAULT_PHOTOS[k];
  if (!s.planWeeks || s.planWeeks > 4) s.planWeeks = 4;
  if (!s._v || s._v < 6) { const w = s.planStart; for (let k = 0; k < 28; k++) { const day = addDays(w, k), i = k % 7, wk = Math.floor(k / 7); if (day <= TODAY) continue; if ((i + wk) % 4 === 0) s.plan[day + "|Desayuno"] = ["r_aguacate"]; if ((i + wk * 2) % 7 === 0) s.plan[day + "|Comida"] = ["r_pasta_verde"]; if ((i + wk * 3) % 7 === 0) s.plan[day + "|Cena"] = ["r_entrecot"]; } s._v = 6; }
  return s;
}
function save() { if (!PROFILE) return; try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); Family.publishMenu(); Sync.changed(); } catch (e) { if (S.photos && Object.keys(S.photos).length) toast("El prototipo no tiene espacio para más fotos en este navegador; la app las guarda en disco."); } }
function commit(msg) { save(); render(); if (msg) toast(msg); }
Fmt.currency = S.settings.currency;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CUR = monthKey(TODAY);
const PREV = (() => { const [y, m] = CUR.split("-").map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`; })();
/* si Otto sigue abierto al cambiar de día, se recarga solo para usar la fecha nueva (nunca con una ventana a medio rellenar) */
setInterval(() => { const t = OttoClock.iso(); if (t !== TODAY && document.visibilityState === "visible" && !$("#layer").innerHTML.trim()) { try { save(); } catch (e) {} location.reload(); } }, 60 * 1000);
const KIND_LABEL = { liquid: "Dinero líquido", savings: "Ahorros", investment: "Inversiones", other: "Otros activos", liability: "Pasivos y deudas" };
const KIND_COLOR = { liquid: "var(--g1)", savings: "var(--pos)", investment: "var(--info)", other: "var(--g2)", liability: "var(--neg)" };
const TX_LABEL = { income: "Ingreso", expense: "Gasto", transfer: "Transferencia", saving: "Ahorro", investment: "Inversión", debt: "Deuda", extraordinary: "Extraordinaria" };
const SLOTS = Nutri.SLOTS;
const CAT_COLOR = { c_viv: "var(--g1)", c_ali: "var(--nutrition)", c_tra: "var(--info)", c_oci: "var(--physical)", c_sus: "var(--g2)", c_sal: "var(--pos)" };
const demoTag = () => S.demo ? `<span class="pill demo">DEMO</span>` : "";
const ICON = {
  inicio: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  out: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2-3 5s1 4 3 4v9"/>',
  calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>',
  overview: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
  economy: '<path d="M3 7h18v12H3z"/><path d="M3 10h18M16 15h2"/><path d="M6 7V5h12v2"/>',
  nutrition: '<path d="M12 21a8 8 0 0 0 8-8H4a8 8 0 0 0 8 8z"/><path d="M8 9c0-2 1-3 2-4M12 9c0-3 1.5-4 3-5M16 9c0-1.5.5-2.5 1.5-3"/>',
  analytics: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  familia: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M2.5 20c.6-3.6 2.8-5.5 5.5-5.5s4.9 1.9 5.5 5.5M13.6 15.2c.9-.8 2-1.2 3.4-1.2 2.4 0 4 1.6 4.5 4.5"/>',
  faceid: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5V13h-1M9.5 16c1.5 1.2 3.5 1.2 5 0"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  cart: '<path d="M3 4h2l2.4 11h11l2-8H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  ai: '<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  wallet: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4z"/><path d="M4 7V6a2 2 0 0 1 2-2h10v3M15 13h2"/>',
  flow: '<path d="M3 6h6c4 0 4 12 8 12h4M3 18h6c4 0 4-12 8-12h4"/>',
  leaf: '<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19l7-7"/>',
  scale: '<path d="M5 5h14l-1 14H6z"/><path d="M9 9a3 3 0 0 1 6 0"/>',
  fire: '<path d="M12 21c4 0 7-3 7-7 0-5-5-6-5-11-3 2-5 5-5 8-1-1-2-2-2-3-2 2-2 4-2 6 0 4 3 7 7 7z"/>',
  grid: '<path d="M4 4h16v16H4zM4 9h16M4 14h16M9 4v16M14 4v16"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ""}</svg>`;

/* ---------------- navegación ---------------- */
const NAV = [
  { id: "inicio", label: "Inicio", c: "var(--g1)", key: "1" },
  { id: "economy", label: "Finanzas", c: "var(--economy)", key: "2", sub: [["dashboard", "Resumen"], ["movimientos", "Movimientos"], ["presupuestos", "Presupuestos"], ["distribucion", "Reparto"], ["cuentas", "Patrimonio"], ["simulador", "Simulador"], ["cartera", "Cartera"], ["resumen", "Mi panel"]] },
  { id: "nutrition", label: "Dietas", c: "var(--nutrition)", key: "3", sub: [["hoy", "Hoy"], ["plan", "Calendario"], ["recetas", "Recetas"], ["alimentos", "Alimentos"], ["despensa", "Despensa"], ["fisico", "Físico"], ["perfil", "Perfil"]] },
  { id: "analytics", label: "Análisis", c: "var(--analytics)", key: "4" },
  { id: "familia", label: "Plan familiar", c: "var(--g2)", key: "5" },
  { id: "ai", label: "Otto", c: "var(--ai)", key: "6" },
  { id: "ajustes", label: "Ajustes", c: "var(--muted)", key: "7", sub: [["visualizacion", "Visualización"], ["cuenta", "Tu cuenta"], ["apariencia", "Apariencia"], ["general", "General"], ["categorias", "Categorías"], ["ia", "Motor de IA"], ["datos", "Datos"], ["versiones", "Versiones"]] },
];
function route() {
  const h = (location.hash || "#inicio").slice(1);
  const [sec, sub] = h.split("-");
  let n = NAV.find((x) => x.id === sec) || NAV[0]; if (!navOk(n.id)) n = NAV[0];
  const vs = visSubs(n);
  return { sec: n.id, sub: n.sub ? (vs.find((s) => s[0] === sub) ? sub : vs[0][0]) : null, nav: n };
}
function go(sec, sub) { location.hash = sub ? `${sec}-${sub}` : sec; }
function renderSide() {
  const r = route();
  const item = (n) => `<a class="nav-item ${r.sec === n.id ? "active" : ""} ${["analytics", "familia", "ajustes"].includes(n.id) ? "m-hide" : ""}" href="#${n.id}">${n.id === "ai" ? `<span class="otto-mini"><img src="otto-logo.png" alt=""></span>` : icon(n.id)}<span>${n.label}</span></a>` + (n.sub && r.sec === n.id && n.id !== "ajustes" ? `<div class="nav-sub">${visSubs(n).map(([k, l]) => `<a href="#${n.id}-${k}" class="${r.sub === k ? "on" : ""}">${l}</a>`).join("")}</div>` : "");
  $("#side").innerHTML = `<div class="brand"><img class="brand-logo" src="otto-logo.png" alt=""><div><div class="brand-name">Otto</div><div class="brand-sub">Personal OS</div></div></div>` + NAV.slice(0, 5).filter((n) => navOk(n.id)).map(item).join("") + `<div class="grow"></div>` + NAV.slice(5).filter((n) => navOk(n.id)).map(item).join("") +
    `<button class="pf-chip" data-act="lockOut" title="Cerrar sesión y cambiar de perfil">${avatar(Profiles.current(), "sm")}<span class="vstack" style="gap:0;align-items:flex-start"><b>${esc(PROFILE.name)}</b><span>Cambiar de perfil</span></span></button><div class="side-foot"><span data-sync-status>${Sync.statusHtml()}</span><span>Otto · cifrado en tu dispositivo</span></div><button class="nav-item m-only ${["analytics", "familia", "ajustes"].includes(r.sec) ? "active" : ""}" data-act="moreMenu">${icon("more")}<span>Más</span></button>`;
  $("#crumbs").classList.toggle("single", !r.nav.sub);
  $("#crumbs").innerHTML = r.nav.sub ? visSubs(r.nav).map(([k, l]) => `<a href="#${r.nav.id}-${k}" class="${r.sub === k ? "on" : ""}">${l}</a>`).join("") : `<a class="on">${r.nav.label}</a>`;
}
function head(eyebrow, title, soft, c, actions = "") {
  return `<div class="hero-head rise" style="--i:0"><div><div class="eyebrow" style="--c:${c}">${eyebrow}</div><h1 class="display">${title}${soft ? `<br><span class="soft">${soft}</span>` : ""}</h1></div><div class="hstack">${actions}</div></div>`;
}
let pi = 0;
const P = (cls, inner, extra = "") => `<section class="glass panel reactive rise ${cls}" style="--i:${++pi}" ${extra}>${inner}</section>`;
const PH = (title, right = "", ic) => `<div class="panel-head"><div class="hstack" style="gap:12px">${ic ? `<span class="icon-ring">${icon(ic)}</span>` : ""}<h2>${title}</h2></div><div class="hstack">${right}</div></div>`;
function stat(label, value, sub, cls = "") { return `<div class="stat"><div class="label">${label}</div><div class="value ${cls}">${value}</div>${sub ? `<div class="faint" style="font-size:12px">${sub}</div>` : ""}</div>`; }

/* ---------------- render ---------------- */
let lastRoute = "", afterRender = [];
function render() {
  Fmt.currency = S.settings.currency; pi = 0;
  applyLevel(); $("#demoBanner").hidden = !S.demo;
  document.documentElement.classList.toggle("no-glass", !!S.ui?.noGlass);
  document.documentElement.classList.toggle("reduce-motion", !!S.ui?.reduceMotion);
  document.body.classList.toggle("welcome-mode", !!S._welcome || !PROFILE);
  if (!PROFILE) { $("#view").innerHTML = vLock(); $("#demoBanner").hidden = true; Otto.place(); return; }
  if (S._welcome) { $("#view").innerHTML = vWelcome(); $("#demoBanner").hidden = true; Otto.place(); return; }
  renderSide(); document.querySelectorAll(".tip.on").forEach((t) => t.classList.remove("on"));
  const r = route(), v = $("#view"), key = r.sec + "-" + r.sub;
  if (r.sec === "economy" && r.sub === "distribucion" && S.ui && !S.ui.sawAlloc) { S.ui.sawAlloc = true; save(); }
  const views = { familia: vFamily, inicio: LV() <= 2 ? vHomeSimple : vHome, economy: vEconomy, nutrition: vNutrition, analytics: vAnalytics, ai: vAI, ajustes: vSettings };
  v.innerHTML = `<div class="vstack" style="gap:20px">${views[r.sec](r)}</div>`;
  if (key !== lastRoute) { v.classList.remove("entering"); void v.offsetWidth; v.classList.add("entering"); clearTimeout(render._t); render._t = setTimeout(() => v.classList.remove("entering"), 1100); lastRoute = key; }
  $$("input[type=range]", v).forEach(setRangeFill);
  afterRender.forEach((f) => f()); afterRender = []; Viz.fit(); Otto.place();
}
function setRangeFill(el) { const min = +el.min || 0, max = +el.max || 100; el.style.setProperty("--v", ((+el.value - min) / (max - min)) * 100 + "%"); }
window.addEventListener("hashchange", () => { Otto.close(); render(); window.scrollTo({ top: 0 }); });
/* al abrir «+ Nuevo», Otto sale despedido hacia la izquierda; vuelve al cerrarlo */
new MutationObserver(() => Otto.kicked(!!$(".topbar .menu"))).observe($("#quickAdd").parentElement, { childList: true });

/* ================= OVERVIEW (widgets) ================= */
const SIZES = [3, 4, 5, 6, 7, 8, 12];
const WIDGETS = {
  hero: { title: "Patrimonio neto", span: 8, render: () => { const nw = Econ.netWorth(S, TODAY), prev = Econ.netWorth(S, PREV + "-31"), s = Econ.netWorthSeries(S, "month"); return `${PH("Patrimonio neto", demoTag() + `<a class="btn sm" href="#economy-cuentas">Detalle</a>`, "wallet")}<div class="hstack" style="align-items:flex-end;gap:18px"><div class="big hero-number">${Fmt.money0(nw)}</div><span class="pill ${nw >= prev ? "pos" : "neg"}">${nw >= prev ? "+" : "−"}${Fmt.money0(Math.abs(nw - prev))} este mes</span></div>` + Viz.line(s.map((p) => p.x), [{ name: "Patrimonio", color: "var(--g2)", grad: true, area: true, values: s.map((p) => p.y) }], { fy: (v) => Fmt.money0(v), h: 200, watermark: S.demo, noAxis: true, left: 8, right: 8, aria: "Evolución del patrimonio" }); } },
  composition: { title: "Composición", span: 4, render: () => { const k = Econ.byKind(S, TODAY), parts = ["liquid", "savings", "investment", "other"].map((kk) => ({ key: kk, name: KIND_LABEL[kk], value: k[kk], color: KIND_COLOR[kk], label: Fmt.money0(k[kk]) })); return `${PH("Dónde está tu dinero")}<div class="hstack" style="justify-content:center">${Viz.donut(parts, { center: Fmt.money0(sum(parts, (p) => p.value)), sub: "en activos", cs: 24 })}</div><div class="legend" style="justify-content:center">${parts.map((p) => `<span><i class="box" style="--c:${p.color}"></i>${p.name}</span>`).join("")}</div><div class="faint" style="font-size:12px;text-align:center">Deudas aparte: <span class="neg num">${Fmt.money0(k.liability)}</span></div>`; } },
  flow: { title: "Flujo del mes", span: 7, render: () => `${PH("A dónde fueron tus ingresos de " + monthLabel(PREV), `<a class="btn sm" href="#economy-distribucion">Distribución</a>`, "flow")}` + flowSankey(PREV) },
  nutrition: { title: "Nutrición de hoy", span: 5, render: () => { const d = Nutri.day(S, TODAY), t = S.nutritionTargets, next = S.meals.find((m) => m.date === TODAY && !m.consumed); return `${PH("Hoy en tu plato", `<span class="pill">${Fmt.money(d.cost)}</span>`, "leaf")}<div class="rings">${Viz.ring(d.kcal, t.kcal, "Energía", "kcal", null, 96)}${Viz.ring(d.p, t.p, "Proteína", "g", "var(--physical)", 96)}${Viz.ring(d.fib, t.fib, "Fibra", "g", "var(--pos)", 96)}</div>${next ? `<a href="#nutrition-hoy" class="glass flat lift" style="display:flex;gap:12px;align-items:center;padding:8px;border-radius:18px;text-decoration:none;color:inherit"><span class="art" style="width:64px;height:48px;border-radius:12px;overflow:hidden;flex:none">${mealArt(next, 120)}</span><span><span class="faint" style="font-size:12px">Siguiente · ${next.slot}</span><br><b>${esc(mealName(next))}</b></span></a>` : ""}`; } },
  weight: { title: "Peso", span: 4, render: () => { const w = S.measurements.filter((m) => m.metric === "weight"); if (!w.length) return `${PH("Peso", "", "scale")}${emptyState("Aún no hay mediciones", "Apunta tu peso una vez por semana, a la misma hora.", "newMeasure", "Añadir medición")}`; return `${PH("Peso", `<span class="pill">objetivo ${S.profile.target} kg</span>`, "scale")}<div class="big" style="font-size:40px">${Fmt.num(w.at(-1).value, 1)}<span class="faint" style="font-size:18px"> kg</span></div>` + Viz.line(w.map((m) => dateLabel(m.date)), [{ name: "Peso medido", color: "var(--physical)", values: w.map((m) => m.value), area: true }], { fy: (v) => Fmt.num(v, 1) + " kg", h: 150, noAxis: true, left: 6, right: 6, maxLabels: 4 }); } },
  heat: { title: "Ritmo de gasto", span: 5, render: () => `${PH("Ritmo de gasto diario", `<span class="pill">26 semanas</span>`, "fire")}` + Viz.heatmap(TODAY, 26, dailySpend(), { ft: (v) => Fmt.money(v) }) },
  budgets: { title: "Presupuestos", span: 3, render: () => { const sp = Econ.spentByRoot(S, CUR); return `${PH("Presupuestos")}<div class="rings" style="gap:10px">${S.budgets.slice(0, 4).map((b) => { const u = sp[b.cat] || 0; return Viz.ring(u, b.amount, Econ.catName(S, b.cat), "€".replace("€", ""), u > b.amount ? "var(--neg)" : u / b.amount * 100 >= b.alert ? "var(--warn)" : null, 74).replace(/<span class="num">[^<]*<\/span>/, `<span class="num">${Fmt.money0(u)}</span>`); }).join("")}</div>`; } },
  food: { title: "Gasto en comida", span: 6, render: () => { const ms = Econ.months(S).slice(-7), v = ms.map((m) => Econ.spentByRoot(S, m).c_ali || 0), b = S.budgets.find((x) => x.cat === "c_ali")?.amount; return `${PH("Gasto en alimentación", "", "leaf")}` + Viz.pills(ms.map(monthLabel), v, { fy: (x) => Fmt.money0(x), ref: b, refLabel: "Presupuesto", name: "Alimentación", h: 210 }); } },
};
function dailySpend() { const o = {}; for (const t of S.tx) if (Econ.isExpense(t)) o[t.date] = (o[t.date] || 0) + t.amount; return o; }
function flowSankey(k) {
  const inc = Econ.monthTotals(S, k).income, act = Econ.bucketActuals(S, k);
  if (inc <= 0) return `<div class="empty-mini"><b class="num">0 €</b><span class="faint">Aún no hay ingresos registrados en ${monthLabel(k)}. Cuando apuntes tu nómina verás aquí a dónde va cada euro.</span></div>`;
  const targets = S.buckets.map((b) => ({ name: b.name, value: act[b.id], color: b.color })).filter((t) => t.value > 0);
  const rest = inc - sum(targets, (t) => t.value); if (rest > 0) targets.push({ name: "Sin gastar", value: rest, color: "var(--faint)" });
  return Viz.sankey({ name: "Ingresos", value: inc }, targets, { ft: (v) => Fmt.money0(v) });
}
function layouts() {
  if (!S.layouts) S.layouts = { active: "Principal", views: { Principal: [["hero", 8], ["composition", 4], ["flow", 7], ["nutrition", 5], ["weight", 4], ["heat", 5], ["budgets", 3]], Finanzas: [["hero", 12], ["flow", 8], ["composition", 4], ["food", 6], ["heat", 6]] } };
  return S.layouts;
}
let editing = false;
function vOverview() {
  const L = layouts(), list = L.views[L.active];
  afterRender.push(bindWidgetDnD);
  const hour = OttoClock.now().getHours(), greet = hour >= 21 || hour < 6 ? "Buenas noches" : hour < 14 ? "Buenos días" : "Buenas tardes";
  const views = Object.keys(L.views).map((n) => `<button class="${n === L.active ? "on" : ""}" data-act="layout" data-v="${esc(n)}">${esc(n)}</button>`).join("");
  const t = Econ.monthTotals(S, CUR);
  return head("Mi panel · " + dateLabel(TODAY), `${greet}, ${esc(S.profile.name)}.`, `Llevas ${Fmt.money0(t.net)} ahorrados este mes.`, "var(--g1)", `<div class="seg">${views}</div>` +
    (editing ? `<button class="btn" data-act="addWidget">+ Widget</button><button class="btn" data-act="saveViewAs">Guardar vista</button><button class="btn primary" data-act="editDash">Hecho</button>` : `<button class="btn" data-act="editDash">Personalizar</button>`)) +
    (editing ? `<div class="note">Arrastra para reordenar, usa − y + para cambiar el ancho y ✕ para quitar. Se guarda en la vista «${esc(L.active)}».</div>` : "") +
    `<div class="bento ${editing ? "editing" : ""}" id="widgets">${list.map(([id, span], i) => WIDGETS[id] ? `<section class="glass panel reactive rise widget c${span}" style="--i:${i + 1}" draggable="${editing}" data-i="${i}">${editing ? `<div class="w-tools glass solid"><button class="icon-btn" data-act="wsize" data-i="${i}" data-d="-1" aria-label="Más estrecho">−</button><button class="icon-btn" data-act="wsize" data-i="${i}" data-d="1" aria-label="Más ancho">+</button><button class="icon-btn" data-act="wdel" data-i="${i}" aria-label="Quitar widget">✕</button></div>` : ""}${WIDGETS[id].render()}</section>` : "").join("")}</div>`;
}
function bindWidgetDnD() {
  const box = $("#widgets"); if (!box || !editing) return;
  let from = null;
  box.addEventListener("dragstart", (e) => { const w = e.target.closest(".widget"); if (w) { from = +w.dataset.i; e.dataTransfer.effectAllowed = "move"; } });
  box.addEventListener("dragover", (e) => { const w = e.target.closest(".widget"); if (w) { e.preventDefault(); $$(".widget", box).forEach((x) => x.classList.toggle("drag-over", x === w)); } });
  box.addEventListener("drop", (e) => { const w = e.target.closest(".widget"); if (!w || from == null) return; e.preventDefault(); const L = layouts(), list = L.views[L.active], to = +w.dataset.i; const [it] = list.splice(from, 1); list.splice(to, 0, it); commit(); });
}

/* ================= INICIO: elegir Finanzas o Dietas ================= */
function vHome() {
  const h = OttoClock.now().getHours(), greet = h >= 21 || h < 6 ? "Buenas noches" : h < 14 ? "Buenos días" : "Buenas tardes";
  const nw = Econ.netWorth(S, TODAY), k = Econ.byKind(S, TODAY), t = Econ.monthTotals(S, CUR), d = Nutri.day(S, TODAY), tg = S.nutritionTargets;
  const mSum = (cat, mk) => sum(S.tx.filter((x) => monthKey(x.date) === mk && x.cat === cat && Econ.isExpense(x)), (x) => x.amount);
  const sup = mSum("c_sup", CUR), out = mSum("c_fuera", CUR), outN = S.tx.filter((x) => monthKey(x.date) === CUR && x.cat === "c_fuera").length;
  const bAli = S.budgets.find((b) => b.cat === "c_ali")?.amount || 0, week = Nutri.planCost(S, TODAY, 7);
  const wIdx = Math.floor((Date.parse(TODAY) - Date.parse(S.planStart)) / 6048e5) + 1;
  const next = SLOTS.map((s) => ({ s, m: Nutri.mealAt(S, TODAY, s), rid: Nutri.planned(S, TODAY, s) })).find((x) => !(x.m && (x.m.consumed || x.m.out)) && x.rid);
  const parts = ["liquid", "savings", "investment", "other"].map((kk) => ({ key: kk, name: KIND_LABEL[kk], value: k[kk], color: KIND_COLOR[kk], label: Fmt.money0(k[kk]) }));
  const foodTotal = sup + out, scale = Math.max(bAli, foodTotal) || 1;
  const cta = S.demo ? `<section class="demo-cta glass rise"><img src="otto-logo.png" alt=""><div class="vstack" style="gap:2px;flex:1;min-width:200px"><b>Estás viendo un ejemplo</b><span class="muted">Te lo explico paso a paso, o empieza ya con tus datos.</span></div><button class="btn big" data-act="tourStart">Visita guiada</button><button class="btn primary big" data-act="startOver">Empezar de cero</button></section>` : "";
  const safe = `<section class="otto-safe glass rise"><div class="os-otto"><img src="otto-logo.png" alt=""></div><div class="os-bub"><div class="eyebrow" style="--c:var(--g1)">Otto te dice</div><b>Este es tu lugar seguro.</b>
    <p>${Sync.on() ? "Todo lo que apuntes, tu dinero, tus comidas o tu peso, se cifra aquí, en tu dispositivo, con tu contraseña antes de sincronizarse. En la nube solo hay un bloque ilegible: ni Cloudflare, ni nadie, ni siquiera yo podemos leerlo." : "Todo lo que apuntes aquí, tu dinero, tus comidas o tu peso, se guarda solo en este dispositivo. No se comparte con nadie y ni siquiera yo lo envío a ningún sitio."}</p>
    <div class="hstack" style="gap:6px"><span class="pill pos">${icon("shield")}${Sync.on() ? "Cifrado en tu dispositivo" : "100 % local"}</span><span class="pill">${Sync.on() ? "Nadie más puede leerlo" : "Nada se comparte"}</span><span class="pill">${PROFILE.passkey ? "Protegido con " + Bio.name : "Protegido con tu contraseña"}</span></div></div></section>`;
  return head(OttoClock.now().toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }), `${greet}, ${esc(PROFILE?.name || S.profile.name)}.`, "¿Por dónde empezamos?", "var(--g1)") + safe + cta + `
  <div class="portals">
    <a class="portal glass reactive rise" href="#economy-dashboard" style="--i:1;--pc:var(--economy)">
      <div class="portal-top"><span class="icon-ring">${icon("economy")}</span><span class="eyebrow" style="--c:var(--economy)">Finanzas</span><span class="go">Entrar →</span></div>
      <div class="portal-title">Tu dinero</div>
      <div class="portal-viz">${Viz.donut(parts, { size: 200, center: Fmt.money0(nw), sub: "patrimonio neto" })}
        <div class="vstack" style="gap:12px">${stat("Ingresos " + monthLabel(CUR), Fmt.money0(t.income), "", "pos")}${stat("Gastos", Fmt.money0(t.expense), "", "neg")}${stat("Ahorro", Fmt.money0(t.net))}</div></div>
    </a>
    <a class="portal glass reactive rise" href="#nutrition-hoy" style="--i:2;--pc:var(--nutrition)">
      <div class="portal-top"><span class="icon-ring">${icon("nutrition")}</span><span class="eyebrow" style="--c:var(--nutrition)">Dietas</span><span class="go">Entrar →</span></div>
      <div class="portal-title">Tu alimentación</div>
      <div class="portal-viz"><div class="rings" style="gap:10px">${Viz.ring(d.kcal, tg.kcal, "Energía", "kcal", null, 120)}${Viz.ring(d.p, tg.p, "Proteína", "g", "var(--physical)", 120)}</div>
        <div class="vstack" style="gap:12px">${stat("Plan", `Semana ${clamp(wIdx, 1, S.planWeeks || 4)} de ${S.planWeeks || 4}`, "desayuno, comida y cena")}${next ? `<div class="next-meal"><span class="tn">${thumb(next.rid) || icon("leaf")}</span><span><span class="faint" style="font-size:12px">Siguiente · ${next.s}</span><br><b>${esc(S.recipes.find((r) => r.id === next.rid).name)}</b></span></div>` : `<span class="pill pos" style="align-self:flex-start">Día completo</span>`}</div></div>
    </a>
  </div>
  <div class="bento">${P("c12", `${PH("Lo que conecta tu dinero y tu dieta", `<span class="pill">${monthLabel(CUR)}</span>`, "flow")}
    <div class="bridge">
      <div class="vstack" style="gap:10px;min-width:0">
        <div class="hstack" style="justify-content:space-between"><span class="muted">Comida este mes</span><b class="num big" style="font-size:28px">${Fmt.money0(foodTotal)}</b></div>
        <div class="stack-bar" role="img" aria-label="Supermercado ${Fmt.money0(sup)}, comidas fuera ${Fmt.money0(out)}, presupuesto ${Fmt.money0(bAli)}"><i style="width:${(sup / scale) * 100}%;background:var(--nutrition)" data-tip="${esc(`<b>Supermercado</b><div class="num">${Fmt.money(sup)} · Alimentación</div>`)}"></i><i style="width:${(out / scale) * 100}%;background:var(--physical)" data-tip="${esc(`<b>Comidas fuera de casa</b><div class="num">${Fmt.money(out)} · ${outN} veces · Ocio</div>`)}"></i>${bAli ? `<em style="left:${(bAli / scale) * 100}%" data-tip="Presupuesto de alimentación: ${Fmt.money0(bAli)}"></em>` : ""}</div>
        <div class="hstack faint" style="font-size:12px;gap:14px"><span><span class="swatch" style="background:var(--nutrition)"></span> Supermercado ${Fmt.money0(sup)}</span><span><span class="swatch" style="background:var(--physical)"></span> Comidas fuera ${Fmt.money0(out)} (${outN})</span>${bAli ? `<span>│ presupuesto alimentación ${Fmt.money0(bAli)}</span>` : ""}</div>
      </div>
      ${stat("Tu plan de los próximos 7 días", Fmt.money0(week), `≈ ${Fmt.money(week / 7)} al día en comida de casa`)}
      ${stat("Cada comida fuera, de media", outN ? Fmt.money(out / outN) : "—", outN ? `frente a ${Fmt.money(week / 21)} por comida del plan` : "sin comidas fuera este mes")}
    </div>
    <div class="hstack"><a class="btn sm" href="#nutrition-despensa">Lista de compra del plan</a><a class="btn sm" href="#economy-movimientos" data-act="seeOut">Ver comidas fuera en Finanzas</a></div>`)}</div>`;
}

/* ================= ECONOMY ================= */
function vEconomy(r) {
  const n = r.nav, sub = r.sub;
  const acts = `<button class="btn" data-act="importCsv">Importar del banco</button><button class="btn" data-act="purchase">Compra alimentaria</button><button class="btn primary" data-act="newTx">+ Movimiento</button>`;
  const T = { dashboard: ["Tu dinero,", "de un vistazo."], movimientos: ["Movimientos", "Cada euro, con su historia."], cuentas: ["Patrimonio", "Lo que tienes menos lo que debes."], distribucion: ["Distribución", "Decide a dónde va cada euro."], presupuestos: ["Presupuestos", "Límites que tú eliges."], simulador: ["¿Y si…?", "Escenarios, no promesas."], cartera: ["Cartera de inversión", "Analiza, simula y apunta. Tú decides."] }[sub];
  if (sub === "resumen") return vOverview();
  const body = { dashboard: LV() <= 2 ? ecoSimple : ecoDash, movimientos: ecoTx, cuentas: ecoAccounts, distribucion: ecoAlloc, presupuestos: ecoBudgets, simulador: ecoSim, cartera: ecoCartera }[sub]();
  return head("Finanzas", T[0], T[1], n.c, acts) + body;
}
let nwStep = "month";
function ecoDash() {
  const t = Econ.monthTotals(S, CUR), k = Econ.byKind(S, TODAY), nw = Econ.netWorth(S, TODAY), prevNw = Econ.netWorth(S, PREV + "-31");
  const s = Econ.netWorthSeries(S, nwStep), ms = Econ.months(S).slice(-12);
  const sp = Econ.spentByRoot(S, PREV);
  const goals = S.goals ? S.goals.map((g) => ({ n: g.n, cur: g.kind === "emergency" ? k.liquid + k.savings : g.cur || 0, tgt: g.tgt })) : [{ n: "Fondo de emergencia", cur: k.liquid + k.savings, tgt: 1200000 }, { n: "Préstamo del coche", cur: 720000 + k.liability, tgt: 720000 }, { n: "Cartera 15.000 €", cur: k.investment, tgt: 1500000 }];
  return `<div class="bento">
    ${P("c8 r2", `${PH("Patrimonio neto", `${demoTag()}<div class="seg">${[["day", "D"], ["week", "S"], ["month", "M"], ["quarter", "T"], ["year", "A"]].map(([k2, l]) => `<button class="${nwStep === k2 ? "on" : ""}" data-act="nwStep" data-v="${k2}" title="${{ day: "Diario", week: "Semanal", month: "Mensual", quarter: "Trimestral", year: "Anual" }[k2]}">${l}</button>`).join("")}</div>`, "wallet")}
      <div class="hstack" style="align-items:flex-end;gap:18px"><div class="big hero-number">${Fmt.money0(nw)}</div><span class="pill ${nw >= prevNw ? "pos" : "neg"}">${nw >= prevNw ? "+" : "−"}${Fmt.money0(Math.abs(nw - prevNw))} vs ${monthLabel(PREV)}</span></div>
      ${Viz.line(s.map((p) => p.x), [{ name: "Patrimonio neto", color: "var(--g2)", grad: true, area: true, values: s.map((p) => p.y) }], { fy: (v) => Fmt.money0(v), h: 260, watermark: S.demo })}
      <div class="bento" style="gap:10px">${[["Liquidez", k.liquid, ""], ["Ingresos " + monthLabel(CUR), t.income, "pos"], ["Gastos " + monthLabel(CUR), t.expense, "neg"], ["Ahorro " + monthLabel(CUR), t.net, t.net >= 0 ? "pos" : "neg"]].map(([l, v, c]) => `<div class="c3">${stat(l, Fmt.money0(v), "", c)}</div>`).join("")}</div>`)}
    ${P("c4", `${PH("Composición")}<div class="hstack" style="justify-content:center">${Viz.donut(["liquid", "savings", "investment", "other"].map((kk) => ({ key: kk, name: KIND_LABEL[kk], value: k[kk], color: KIND_COLOR[kk], label: Fmt.money0(k[kk]) })), { center: Fmt.money0(nw - k.liability), sub: "activos", size: 190, cs: 22 })}</div><div class="legend" style="justify-content:center">${["liquid", "savings", "investment", "other"].map((kk) => `<span><i class="box" style="--c:${KIND_COLOR[kk]}"></i>${KIND_LABEL[kk]}</span>`).join("")}</div>`)}
    ${P("c4", `${PH("Objetivos")}${goals.map((g) => { const f = clamp(g.cur / g.tgt, 0, 1); return `<div class="vstack" style="gap:6px"><div class="hstack" style="justify-content:space-between"><span>${g.n}</span><b class="num">${Math.round(f * 100)} %</b></div><div class="bar" style="--c:var(--g1)" data-tip="${esc(`<b>${g.n}</b><div class="num">${Fmt.money0(g.cur)} de ${Fmt.money0(g.tgt)}</div>`)}"><i style="width:${f * 100}%;background:var(--grad)"></i></div></div>`; }).join("")}`)}
    ${P("c5", `${PH("En qué gastaste · " + monthLabel(PREV), "", "grid")}${Viz.treemap(S.categories.filter((c) => !c.parent && c.domain === "expense").map((c) => ({ name: c.name, value: sp[c.id] || 0, color: CAT_COLOR[c.id] || "var(--faint)" })), { ft: (v) => Fmt.money0(v), h: 300 })}`)}
    ${P("c7", `${PH("Flujo de ingresos · " + monthLabel(PREV), "", "flow")}${flowSankey(PREV)}`)}
    ${P("c12", `${PH("Ingresos y gastos · 12 meses", `<div class="legend"><span><i style="--c:var(--g1)"></i>Ingresos</span><span><i style="--c:var(--g3)"></i>Gastos</span></div>`)}${Viz.line(ms.map(monthLabel), [{ name: "Ingresos", color: "var(--g1)", values: ms.map((m) => Econ.monthTotals(S, m).income) }, { name: "Gastos", color: "var(--g3)", values: ms.map((m) => Econ.monthTotals(S, m).expense) }], { fy: (v) => Fmt.money0(v), h: 220, maxLabels: 12, watermark: S.demo })}`)}
  </div>`;
}
let txFilter = { q: "", kind: "", month: "" };
function ecoTx() {
  const ms = Econ.months(S).reverse();
  let list = S.tx.filter((t) => (!txFilter.kind || t.kind === txFilter.kind) && (!txFilter.month || monthKey(t.date) === txFilter.month) && (!txFilter.q || (t.desc + " " + Econ.catName(S, t.cat) + " " + t.tags.join(" ")).toLowerCase().includes(txFilter.q.toLowerCase())));
  const shown = list.slice(0, 60), acc = (id) => S.accounts.find((a) => a.id === id)?.name || "—";
  const month = txFilter.month || CUR, days = [...Array(month === CUR ? 26 : 30)].map((_, i) => `${month}-${String(i + 1).padStart(2, "0")}`), ds = dailySpend();
  return `<div class="bento">${LV() < 2 ? "" : P("c12", `${PH("Gasto diario · " + monthLabel(month), `<span class="pill">clic en un filtro para cambiar de mes</span>`)}${Viz.pills(days.map((d) => String(+d.slice(8))), days.map((d) => ds[d] || 0), { fy: (v) => Fmt.money0(v), name: "Gasto", h: 170, left: 50 })}`)}
  ${P("c12 solid", `<div class="hstack">
      <input class="input" id="txq" placeholder="Buscar descripción, categoría o etiqueta" value="${esc(txFilter.q)}" style="max-width:320px">
      <select class="input" id="txkind" style="max-width:180px"><option value="">Todos los tipos</option>${Object.entries(TX_LABEL).map(([k, l]) => `<option value="${k}" ${txFilter.kind === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select class="input" id="txmonth" style="max-width:160px"><option value="">Todos los meses</option>${ms.map((m) => `<option value="${m}" ${txFilter.month === m ? "selected" : ""}>${monthLabel(m)}</option>`).join("")}</select>
      <span class="spacer"></span><span class="muted num">${list.length} movimientos · neto ${Fmt.money(sum(list, (t) => Econ.isIncome(t) ? t.amount : Econ.isExpense(t) ? -t.amount : 0))}</span></div>
    <div class="table-wrap"><table class="txtable"><thead><tr><th>Fecha</th><th>Descripción</th><th>Tipo</th><th>Categoría</th><th>Cuenta</th><th class="r">Importe</th><th></th></tr></thead><tbody>
    ${shown.map((t) => { const sign = Econ.isIncome(t) ? 1 : Econ.isExpense(t) ? -1 : 0; const parent = S.categories.find((c) => c.id === t.cat)?.parent; const rc = Econ.rootCat(S, t.cat); return `<tr><td class="num muted">${dateLabel(t.date)} ${t.date.slice(2, 4)}</td><td><span class="hstack" style="gap:10px;flex-wrap:nowrap"><span class="swatch" style="background:${rc ? CAT_COLOR[rc.id] || "var(--faint)" : "var(--line-2)"}"></span>${esc(t.desc)}</span>${LV() >= 5 && (t.raw || t.id) ? `<div class="faint mono" style="font-size:11px">${t.raw ? esc(t.raw) + " · " : ""}${t.id}</div>` : ""} ${t.tags.map((g) => `<span class="tag">${esc(g)}</span>`).join("")}</td><td><span class="pill">${TX_LABEL[t.kind]}</span></td><td class="muted">${t.cat ? (parent ? esc(Econ.catName(S, parent)) + " › " : "") + esc(Econ.catName(S, t.cat)) : "—"}</td><td class="muted">${esc(acc(t.account))}${t.to ? " → " + esc(acc(t.to)) : ""}</td><td class="r num ${sign > 0 ? "pos" : sign < 0 ? "" : "muted"}" style="font-weight:600">${sign > 0 ? "+" : sign < 0 ? "−" : ""}${Fmt.money(t.amount)}</td><td><div class="row-actions"><button class="icon-btn" data-act="editTx" data-id="${t.id}">Editar</button><button class="icon-btn" data-act="dupTx" data-id="${t.id}">Duplicar</button><button class="icon-btn" data-act="delTx" data-id="${t.id}">Eliminar</button></div></td></tr>`; }).join("") || `<tr><td colspan="7" class="empty">No hay movimientos con estos filtros</td></tr>`}
    </tbody></table></div>${list.length > shown.length ? `<div class="faint" style="font-size:12px">Mostrando 60 de ${list.length}. La app real virtualiza la tabla.</div>` : ""}
    <div class="note">Transferencias, ahorros, inversiones y pagos de deuda mueven saldo entre tus cuentas y no cuentan como ingreso ni gasto.</div>`)}</div>`;
}
function ecoAccounts() {
  const k = Econ.byKind(S, TODAY), nw = Econ.netWorth(S, TODAY), assets = k.liquid + k.savings + k.investment + k.other;
  const groups = ["liquid", "savings", "investment", "other", "liability"];
  const strip = ["liquid", "savings", "investment", "other"].map((g) => `<span data-tip="${esc(`<b>${KIND_LABEL[g]}</b><div class="num">${Fmt.money0(k[g])} · ${Fmt.num((k[g] / assets) * 100, 1)} %</div>`)}" style="flex:${k[g]};background:${KIND_COLOR[g]};border-radius:14px;min-width:6px;transition:flex var(--d-3) var(--ease-out)"></span>`).join("");
  const debtW = (-k.liability / assets) * 100;
  return `<div class="bento">${P("c12", `${PH("Activos frente a pasivos", `<button class="btn sm" data-act="newValuation">Registrar valoración</button><button class="btn sm primary" data-act="newAccount">+ Cuenta o activo</button>`, "wallet")}
    <div class="hstack" style="align-items:flex-end;gap:16px"><div class="big hero-number">${Fmt.money0(nw)}</div><span class="muted">patrimonio neto = ${Fmt.money0(assets)} en activos − ${Fmt.money0(-k.liability)} en deudas</span></div>
    <div style="display:flex;gap:6px;height:56px">${strip}</div>
    <div style="display:flex;height:22px"><span data-tip="${esc(`<b>Deudas</b><div class="num">${Fmt.money0(k.liability)}</div>`)}" style="width:${debtW}%;border-radius:10px;background:url(#hatch);background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--neg) 45%,transparent) 0 4px,transparent 4px 9px);border:1px solid color-mix(in srgb,var(--neg) 50%,transparent)"></span><span class="faint" style="font-size:12px;padding-left:10px;align-self:center">Deudas: ${Fmt.num(debtW, 1)} % de tus activos</span></div>
    <div class="legend">${["liquid", "savings", "investment", "other"].map((g) => `<span><i class="box" style="--c:${KIND_COLOR[g]}"></i>${KIND_LABEL[g]} <b class="num" style="color:var(--text)">${Fmt.money0(k[g])}</b></span>`).join("")}</div>`)}
  ${groups.map((g) => { const accs = S.accounts.filter((a) => a.kind === g); return P("c4", `${PH(KIND_LABEL[g], `<b class="num ${g === "liability" ? "neg" : ""}">${Fmt.money0(k[g])}</b>`)}${accs.length ? accs.map((a) => { const bal = Econ.balance(S, a.id, TODAY), val = Econ.value(S, a, TODAY), vals = S.valuations.filter((v) => v.account === a.id), hasV = (a.kind === "investment" || a.kind === "other") && vals.length; return `<div class="vstack" style="gap:6px"><div class="hstack" style="justify-content:space-between"><span>${esc(a.name)}</span><b class="num">${Fmt.money(val)}</b></div>${hasV ? Viz.line(vals.map((v) => monthLabel(v.date.slice(0, 7))), [{ name: "Valoración", color: KIND_COLOR[g], values: vals.map((v) => v.value), area: true }], { fy: (v) => Fmt.money0(v), h: 90, noAxis: true, left: 4, right: 4, noEnd: false, maxLabels: 2 }) + `<span class="faint" style="font-size:12px">Valoración ${dateLabel(vals.at(-1).date)} · aportado ${Fmt.money0(bal)}${a.kind === "investment" ? ` · <span class="${val - bal >= 0 ? "pos" : "neg"}">${val - bal >= 0 ? "+" : ""}${Fmt.money0(val - bal)}</span>` : ""}</span>` : ""}</div>`; }).join("") : `<div class="empty">Sin cuentas de este tipo</div>`}`); }).join("")}
  ${P("c4", `${PH("Valoración ≠ movimiento")}<p class="muted" style="margin:0">Una valoración registra lo que vale un activo en una fecha. No es dinero que entra o sale: solo cambia el patrimonio. Las aportaciones sí son movimientos de tipo Inversión.</p>`)}</div>`;
}
/* --- distribución --- */
let allocScope = "checklist", allocBase = null;
function ecoAlloc() {
  return `<div class="hstack rise" style="--i:1"><div class="seg"><button class="${allocScope === "checklist" ? "on" : ""}" data-act="allocScope" data-v="checklist">Mi checklist</button><button class="${allocScope === "income" ? "on" : ""}" data-act="allocScope" data-v="income">Ingresos</button><button class="${allocScope === "wealth" ? "on" : ""}" data-act="allocScope" data-v="wealth">Patrimonio</button></div><span class="muted" style="font-size:12.5px">${allocScope === "checklist" ? "Tus gastos y movimientos de cada mes, escritos por ti." : "Dos sistemas independientes: uno reparte lo que ganas cada mes; el otro, cómo está repartido lo que ya tienes."}</span></div>` + (allocScope === "checklist" ? allocChecklist() : allocScope === "income" ? allocIncome() : allocWealth());
}
const allocInc = () => allocBase ?? Econ.monthTotals(S, PREV).income;
function stratParts(st) { const inc = allocInc(); return S.buckets.map((b) => ({ key: b.id, name: b.name, value: st.targets[b.id] || 0, color: b.color, label: `${Fmt.pct(st.targets[b.id] || 0, 1)} · ${Fmt.money0((inc * (st.targets[b.id] || 0)) / 10000)}` })); }
function allocIncome() {
  const st = S.strategies.find((x) => x.id === S.activeStrategy), inc = allocInc(), total = sum(Object.values(st.targets));
  const act = Econ.bucketActuals(S, PREV), incPrev = Econ.monthTotals(S, PREV).income, mode = S.allocMode || "prop", locks = S.allocLocks || {};
  afterRender.push(updateAllocTotals);
  return `<div class="bento">
  ${P("c5 r2", `${PH("Objetivo", `<select class="input" id="stratSel" style="width:auto;border-radius:999px">${S.strategies.map((x) => `<option value="${x.id}" ${x.id === st.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>`)}
    <div class="hstack" style="justify-content:center;padding:6px 0">${Viz.donut(stratParts(st), { size: 300, center: Fmt.money0((inc * total) / 10000), sub: "asignados de " + Fmt.money0(inc), cs: 30 }).replace('class="donut"', 'class="donut" id="allocDonut"')}</div>
    <div class="vstack" id="allocLegend" style="gap:6px"></div>
    <div id="allocWarn"></div>
    <div class="hstack"><button class="btn" data-act="normalize">Normalizar a 100 %</button><button class="btn" data-act="newStrategy">Duplicar estrategia</button></div>`)}
  ${P("c7", `${PH("Ajusta el reparto", `<div class="seg" title="Qué pasa con las demás partidas al mover una"><button class="${mode === "prop" ? "on" : ""}" data-act="allocMode" data-v="prop">Compensar las demás</button><button class="${mode === "free" ? "on" : ""}" data-act="allocMode" data-v="free">Libre</button></div>`)}
    <div class="hstack"><label class="muted" for="allocBase" style="font-size:12px">Ingreso a repartir (€)</label><input class="input num" id="allocBase" type="number" step="10" value="${(inc / 100).toFixed(0)}" style="width:120px;border-radius:999px"><span class="faint" style="font-size:12px">${mode === "prop" ? "Al mover una partida, las no bloqueadas se ajustan para seguir sumando 100 %." : "Cada partida se mueve sola; verás avisos si no suma 100 %."}</span></div>
    ${S.buckets.map((b) => { const tg = st.targets[b.id] || 0; return `<div class="alloc-row"><button class="lock ${locks[b.id] ? "on" : ""}" data-act="lock" data-id="${b.id}" title="${locks[b.id] ? "Desbloquear" : "Bloquear"}" aria-label="Bloquear ${esc(b.name)}">${locks[b.id] ? "■" : "□"}</button><span class="hstack" style="gap:8px"><span class="swatch" style="background:${b.color}"></span>${esc(b.name)}</span>
      <input type="range" min="0" max="10000" step="25" value="${tg}" data-alloc="${b.id}" style="--c:${b.color}" aria-label="Porcentaje ${esc(b.name)}">
      <input class="input num" type="number" min="0" max="100" step="0.5" value="${tg / 100}" data-allocpct="${b.id}" aria-label="Porcentaje">
      <input class="input num" type="number" min="0" step="1" value="${Math.round((inc * tg) / 10000 / 100)}" data-allocamt="${b.id}" aria-label="Importe en euros"></div>`; }).join("")}
    <div class="hstack"><button class="btn sm" data-act="addBucket">+ Partida</button></div>`)}
  ${P("c7", `${PH("Objetivo frente a real · " + monthLabel(PREV))}<div class="vstack" id="allocCompare" style="gap:12px">${S.buckets.map((b) => { const real = incPrev ? Math.round((act[b.id] / incPrev) * 10000) : 0; return `<div class="vstack" style="gap:5px"><div class="hstack" style="justify-content:space-between"><span>${esc(b.name)}</span><span class="num muted" style="font-size:12px" data-dev="${b.id}"></span></div><div class="bar" style="height:10px" data-tip="${esc(`<b>${esc(b.name)}</b><div class="num">Real ${Fmt.pct(real, 1)} · ${Fmt.money0(act[b.id])}</div>`)}"><i style="width:${Math.min(100, real / 100)}%;background:${b.color}"></i><span class="mark" data-mark="${b.id}" style="left:${(st.targets[b.id] || 0) / 100}%"></span></div></div>`; }).join("")}</div><div class="faint" style="font-size:12px">Barra: lo que realmente fue a cada partida. Marca: tu objetivo.</div>`)}
  ${P("c12", `${PH("Comparar estrategias")}<div class="bento">${S.strategies.map((x) => `<div class="c4 vstack" style="align-items:center;gap:6px"><button class="btn ghost" data-act="pickStrat" data-id="${x.id}" style="padding:0;border-radius:50%">${Viz.donut(stratParts(x), { size: 150, center: x.id === st.id ? "Activa" : "", sub: "", cs: 14 })}</button><b>${esc(x.name)}</b><span class="faint num" style="font-size:12px">Ahorro + inversión: ${Fmt.pct((x.targets.b_sav || 0) + (x.targets.b_inv || 0), 0)}</span></div>`).join("")}</div>`)}
  </div>`;
}
function updateAllocTotals() {
  const st = S.strategies.find((x) => x.id === S.activeStrategy); if (!st || !$("#allocDonut")) return;
  const total = sum(Object.values(st.targets)), inc = allocInc(), act = Econ.bucketActuals(S, PREV), incPrev = Econ.monthTotals(S, PREV).income;
  const parts = stratParts(st);
  if (total < 10000) parts.push({ key: "free", name: "Sin asignar", value: 10000 - total, color: "var(--line-2)", label: Fmt.pct(10000 - total, 1) });
  Viz.updateDonut($("#allocDonut"), parts, Fmt.money0((inc * total) / 10000), `asignados de ${Fmt.money0(inc)} · ${Fmt.pct(total, 0)}`);
  $("#allocLegend").innerHTML = S.buckets.map((b) => `<div class="hstack" style="justify-content:space-between"><span class="hstack" style="gap:8px"><span class="swatch" style="background:${b.color}"></span>${esc(b.name)}</span><span class="num"><b>${Fmt.pct(st.targets[b.id] || 0, 1)}</b> <span class="muted">${Fmt.money0((inc * (st.targets[b.id] || 0)) / 10000)}</span></span></div>`).join("");
  $("#allocWarn").innerHTML = total === 10000 ? `<div class="note pos">Reparto completo: suma exactamente 100 %.</div>` : total > 10000 ? `<div class="note neg">Excesivo: asignas ${Fmt.pct(total - 10000, 1)} más de lo que ingresas (${Fmt.money0((inc * (total - 10000)) / 10000)}).</div>` : `<div class="note warn">Incompleto: queda ${Fmt.pct(10000 - total, 1)} sin asignar (${Fmt.money0((inc * (10000 - total)) / 10000)}).</div>`;
  S.buckets.forEach((b) => { const real = incPrev ? Math.round((act[b.id] / incPrev) * 10000) : 0, dev = real - (st.targets[b.id] || 0), el = $(`[data-dev="${b.id}"]`), mk = $(`[data-mark="${b.id}"]`); if (el) el.innerHTML = `real ${Fmt.pct(real, 0)} · objetivo ${Fmt.pct(st.targets[b.id] || 0, 0)} · <span class="${Math.abs(dev) <= 200 ? "pos" : dev > 0 ? "neg" : "warn"}">${dev > 0 ? "+" : ""}${Fmt.pct(dev, 1)}</span>`; if (mk) mk.style.left = (st.targets[b.id] || 0) / 100 + "%"; });
}
function setAllocTarget(id, bp) {
  const st = S.strategies.find((x) => x.id === S.activeStrategy), locks = S.allocLocks || {};
  bp = clamp(Math.round(bp), 0, 10000);
  if ((S.allocMode || "prop") === "prop") {
    const others = S.buckets.map((b) => b.id).filter((k) => k !== id && !locks[k]);
    const lockedSum = sum(S.buckets.filter((b) => b.id !== id && locks[b.id]), (b) => st.targets[b.id] || 0);
    bp = Math.min(bp, 10000 - lockedSum);
    const room = 10000 - lockedSum - bp, curOthers = sum(others, (k) => st.targets[k] || 0);
    if (others.length) { let acc = 0; others.forEach((k, i) => { const v = i === others.length - 1 ? room - acc : Math.round(curOthers ? ((st.targets[k] || 0) / curOthers) * room : room / others.length); st.targets[k] = Math.max(0, v); acc += st.targets[k]; }); }
  }
  st.targets[id] = bp;
  const inc = allocInc();
  S.buckets.forEach((b) => { const v = st.targets[b.id] || 0, r = $(`[data-alloc="${b.id}"]`), p = $(`[data-allocpct="${b.id}"]`), a = $(`[data-allocamt="${b.id}"]`); if (r && document.activeElement !== r) r.value = v; if (r) setRangeFill(r); if (p && document.activeElement !== p) p.value = v / 100; if (a && document.activeElement !== a) a.value = Math.round((inc * v) / 10000 / 100); });
  updateAllocTotals(); save();
}
function allocWealth() {
  const k = Econ.byKind(S, TODAY), assets = k.liquid + k.savings + k.investment + k.other, ws = S.wealthStrategy;
  const parts = ["liquid", "savings", "investment", "other"];
  const total = sum(Object.values(ws.targets));
  const ring = (src, label) => Viz.donut(parts.map((kk) => ({ key: kk, name: KIND_LABEL[kk], value: src(kk), color: KIND_COLOR[kk], label: label(kk) })), { size: 210, center: "", sub: "" });
  return `<div class="bento">
  ${P("c7", `${PH(esc(ws.name))}<div class="hstack" style="justify-content:space-around">${`<div class="vstack" style="align-items:center">${ring((kk) => k[kk], (kk) => `${Fmt.money0(k[kk])} · ${Fmt.num((k[kk] / assets) * 100, 1)} %`)}<b>Ahora</b></div><div class="vstack" style="align-items:center">${ring((kk) => ws.targets[kk], (kk) => Fmt.pct(ws.targets[kk], 0))}<b>Objetivo</b></div>`}</div>
    ${parts.map((kk) => { const tg = ws.targets[kk]; return `<div class="alloc-row" style="grid-template-columns:minmax(110px,1fr) minmax(160px,2.2fr) 70px 98px"><span class="hstack" style="gap:8px"><span class="swatch" style="background:${KIND_COLOR[kk]}"></span>${KIND_LABEL[kk]}</span><input type="range" min="0" max="10000" step="100" value="${tg}" data-wealth="${kk}" style="--c:${KIND_COLOR[kk]}" aria-label="Objetivo ${KIND_LABEL[kk]}"><span class="r num">${Fmt.pct(tg, 0)}</span><span class="r num muted">${Fmt.money0((assets * tg) / 10000)}</span></div>`; }).join("")}
    <div class="note ${total === 10000 ? "pos" : "warn"}">Objetivo total ${Fmt.pct(total, 0)}.</div><div><button class="btn" data-act="normalizeWealth">Normalizar a 100 %</button></div>`)}
  ${P("c5", `${PH("Rebalanceo sugerido")}${parts.map((kk) => { const diff = Math.round((assets * ws.targets[kk]) / 10000) - k[kk], mx = assets * 0.4; return `<div class="vstack" style="gap:5px"><div class="hstack" style="justify-content:space-between"><span>${KIND_LABEL[kk]}</span><b class="num ${diff >= 0 ? "pos" : "neg"}">${diff >= 0 ? "+" : "−"}${Fmt.money0(Math.abs(diff))}</b></div><div style="position:relative;height:8px;background:var(--line);border-radius:99px"><span style="position:absolute;top:0;bottom:0;border-radius:99px;background:${diff >= 0 ? "var(--pos)" : "var(--neg)"};${diff >= 0 ? "left:50%" : "right:50%"};width:${Math.min(50, (Math.abs(diff) / mx) * 50)}%"></span><span style="position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:var(--line-2)"></span></div></div>`; }).join("")}<div class="note">Cálculo informativo sobre tus valoraciones actuales. No es una recomendación de inversión.</div>`)}
  </div>`;
}
/* --- presupuestos --- */
function ecoBudgets() {
  const sp = Econ.spentByRoot(S, CUR), ms = Econ.months(S).slice(-8);
  return `<div class="bento">${P("c12", `${PH("Presupuestos de " + monthLabel(CUR), `<span class="pill">día 26 de 30</span><button class="btn sm" data-act="newBudget">+ Presupuesto</button>`)}
    <div class="rings" style="justify-content:space-around;gap:24px">${S.budgets.map((b) => { const u = sp[b.cat] || 0, f = u / b.amount; return `<div class="vstack" style="align-items:center;gap:4px">${Viz.ring(u, b.amount, Econ.catName(S, b.cat), "€", f >= 1 ? "var(--neg)" : f * 100 >= b.alert ? "var(--warn)" : null, 120).replace(/<span class="num">[^<]*<\/span>/, `<span class="num">${Fmt.money0(u)} de ${Fmt.money0(b.amount)}</span>`)}${f >= 1 ? `<span class="pill neg">Superado en ${Fmt.money0(u - b.amount)}</span>` : f * 100 >= b.alert ? `<span class="pill warn">Alerta al ${b.alert} %</span>` : `<span class="pill">Quedan ${Fmt.money0(b.amount - u)}</span>`}</div>`; }).join("")}</div>`)}
  ${P("c7", `${PH("Evolución · Alimentación", "", "leaf")}${Viz.pills(ms.map(monthLabel), ms.map((m) => Econ.spentByRoot(S, m).c_ali || 0), { fy: (v) => Fmt.money0(v), ref: S.budgets.find((b) => b.cat === "c_ali")?.amount, refLabel: "Presupuesto actual", name: "Gastado", highlight: ms.length - 1 })}`)}
  ${P("c5 solid", `${PH("Ajustes")}<div class="table-wrap"><table><thead><tr><th>Categoría</th><th class="r">Importe (€)</th><th class="r">Alerta %</th></tr></thead><tbody>${S.budgets.map((b, i) => `<tr><td>${esc(Econ.catName(S, b.cat))}</td><td class="r"><input class="input num" type="number" value="${b.amount / 100}" data-budget="${i}" style="width:96px"></td><td class="r"><input class="input num" type="number" value="${b.alert}" data-alert="${i}" style="width:70px"></td></tr>`).join("")}</tbody></table></div>`)}</div>`;
}
/* --- simulador --- */
let sim = null;
function simDefaults() {
  const ms = Econ.months(S).slice(-7, -1), inc = sum(ms, (k) => Econ.monthTotals(S, k).income) / ms.length, exp = sum(ms, (k) => Econ.monthTotals(S, k).expense) / ms.length, k = Econ.byKind(S, TODAY);
  return { income: Math.round(inc / 100), expense: Math.round(exp / 100), initial: Math.round((k.savings + k.investment) / 100), ret: 5, infl: 2.5, growth: 2, horizon: 10 };
}
function ecoSim() {
  sim = sim || simDefaults();
  const monthly = Math.max(0, sim.income - sim.expense);
  const pts = simulate({ initial: sim.initial * 100, monthly: monthly * 100, annualReturn: sim.ret / 100, inflation: sim.infl / 100, growth: sim.growth / 100, years: sim.horizon }), last = pts.at(-1);
  const F = (id, label, v, min, max, step, unit) => `<div class="field"><label for="${id}" class="hstack" style="justify-content:space-between"><span>${label}</span><b class="num" style="color:var(--text)">${Fmt.num(v, step < 1 ? 1 : 0)} ${unit}</b></label><input type="range" id="${id}" data-sim="${id}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
  const share = last.contributed / last.value;
  return `<div class="bento">
  ${P("c8 r2", `${PH("Resultado proyectado a " + sim.horizon + (sim.horizon === 1 ? " año" : " años"), `<div class="seg">${[1, 5, 10, 20].map((h) => `<button class="${sim.horizon === h ? "on" : ""}" data-act="simH" data-v="${h}">${h} ${h === 1 ? "año" : "años"}</button>`).join("")}</div>`)}
    <div class="hstack" style="align-items:flex-end;gap:18px"><div class="big hero-number">${Fmt.money0(last.value)}</div><span class="pill proj">Proyección, no garantía</span></div>
    <div style="display:flex;height:16px;border-radius:99px;overflow:hidden;gap:3px"><span style="flex:${share};background:var(--g1);border-radius:99px" data-tip="${esc(`<b>Capital aportado</b><div class="num">${Fmt.money0(last.contributed)}</div>`)}"></span><span style="flex:${1 - share};background:repeating-linear-gradient(45deg,var(--g3) 0 5px,color-mix(in srgb,var(--g3) 40%,transparent) 5px 10px);border-radius:99px" data-tip="${esc(`<b>Rendimiento hipotético</b><div class="num">${Fmt.money0(last.value - last.contributed)}</div>`)}"></span></div>
    <div class="legend"><span><i class="box" style="--c:var(--g1)"></i>Aportado ${Fmt.money0(last.contributed)}</span><span><i class="box" style="--c:var(--g3)"></i>Rendimiento hipotético ${Fmt.money0(last.value - last.contributed)}</span><span><i class="dash" style="--c:var(--muted)"></i>En euros de hoy ${Fmt.money0(last.real)}</span></div>
    ${Viz.line(pts.map((p) => "Año " + p.year), [{ name: "Proyectado", color: "var(--g3)", values: pts.map((p) => p.value), area: true, style: "dot", width: 2.5 }, { name: "Aportado", color: "var(--g1)", values: pts.map((p) => p.contributed), area: true }, { name: "Euros de hoy", color: "var(--muted)", values: pts.map((p) => p.real), style: "dash", width: 1.5 }], { fy: (v) => Fmt.money0(v), zero: true, maxLabels: 11, h: 280 })}`)}
  ${P("c4", `${PH("Supuestos")}${F("income", "Ingresos mensuales", sim.income, 0, 8000, 50, "€")}${F("expense", "Gastos mensuales", sim.expense, 0, 8000, 50, "€")}${F("initial", "Capital inicial", sim.initial, 0, 100000, 500, "€")}<button class="btn sm" data-act="simReset">Usar mis últimos 6 meses</button>`)}
  ${P("c4", `${PH("Hipótesis de mercado")}${F("ret", "Rentabilidad anual", sim.ret, 0, 12, 0.5, "%")}${F("infl", "Inflación anual", sim.infl, 0, 8, 0.1, "%")}${F("growth", "Subida anual de la aportación", sim.growth, 0, 10, 0.5, "%")}<div class="note warn" style="font-size:12px">Hipotético. No es una garantía ni una recomendación.</div>`)}
  </div>`;
}

/* ================= NUTRITION ================= */
function vNutrition(r) {
  const n = r.nav, sub = r.sub;
  const acts = `<button class="btn" data-act="purchase">Registrar compra</button><button class="btn" data-act="eatOut">${icon("out")}Comí fuera</button><button class="btn" data-act="addMeal">+ Comida</button><button class="btn primary" data-act="scanPlate">${icon("camera")}Foto del plato</button>`;
  const T = { hoy: ["Hoy,", dateLabel(TODAY) + "."], alimentos: ["Alimentos", "Qué aporta cada uno, de un vistazo."], recetas: ["Recetas", "Lo que cocinas, con sus números."], plan: ["Tu semana,", "plato a plato."], despensa: ["Despensa", "Lo que tienes y lo que falta."], fisico: ["Tu cuerpo,", "en tendencia."], perfil: ["Perfil", "Datos que ajustan tus cálculos."] }[sub];
  const body = { hoy: nuToday, alimentos: nuFoods, recetas: nuRecipes, plan: nuPlan, despensa: nuPantry, fisico: nuPhysical, perfil: nuProfile }[sub]();
  return head("Dietas", T[0], T[1], n.c, acts) + body;
}
const nf = (v, d = 0) => Fmt.num(v, d);
const recipeSeed = (id) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
/* Fotos: solo las que adjunta el usuario. Sin foto, un hueco que invita a añadirla. */
function photo(key, label) { const src = S.photos?.[key]; return src ? `<span class="photo-wrap"><img class="photo" src="${src}" alt="${esc(label)}"><span class="photo-tools"><span class="pt" data-act="addPhoto" data-id="${esc(key)}" role="button" tabindex="0" aria-label="Cambiar foto de ${esc(label)}">Cambiar</span><span class="pt" data-act="delPhoto" data-id="${esc(key)}" role="button" tabindex="0" aria-label="Quitar foto de ${esc(label)}">Quitar</span></span></span>` : `<span class="photo-empty" data-act="addPhoto" data-id="${esc(key)}" role="button" tabindex="0" aria-label="Añadir foto de ${esc(label)}">${icon("camera")}<span>Añadir foto</span></span>`; }
function thumb(rid) { const src = S.photos?.["recipe:" + rid]; return src ? `<img class="photo" src="${src}" alt="">` : ""; }
function recipeArt(rid) { const r = S.recipes.find((x) => x.id === rid); return photo("recipe:" + rid, r ? r.name : "receta"); }
function mealArt(m) { if (m.out) return photo("meal:" + m.id, "comida fuera"); const it = m.items.find((x) => x.recipe); return it ? recipeArt(it.recipe) : photo("meal:" + m.id, mealName(m)); }
function mealName(m) { if (m.out) return "Fuera · " + m.out.place; if (m.fromPhoto) { const n = [...new Set(m.items.map((it) => it.recipe ? S.recipes.find((r) => r.id === it.recipe).name : Nutri.food(S, it.food).name))]; return n.slice(0, 3).join(", ") + (n.length > 3 ? ` y ${n.length - 3} más` : ""); } return m.items.map((it) => it.recipe ? S.recipes.find((r) => r.id === it.recipe).name : Nutri.food(S, it.food).name).join(" + "); }
function nuToday() {
  const d = Nutri.day(S, TODAY), t = S.nutritionTargets;
  return `<div class="bento">
  ${P("c5", `${PH("Objetivos del día", `<span class="pill">${Fmt.money(d.cost)} en comida</span>`)}<div class="rings">${Viz.ring(d.kcal, t.kcal, "Energía", "kcal", null, 132)}${Viz.ring(d.p, t.p, "Proteína", "g", "var(--physical)", 132)}</div><div class="rings">${Viz.ring(d.c, t.c, "Carbohidratos", "g", "var(--info)", 92)}${Viz.ring(d.f, t.f, "Grasas", "g", "var(--nutrition)", 92)}${Viz.ring(d.fib, t.fib, "Fibra", "g", "var(--pos)", 92)}</div>
    <h3>Reparto de la energía</h3>${Viz.macroBar(d.p, d.c, d.f)}
    <div class="hstack" style="justify-content:space-between;font-size:12.5px"><span class="muted">Coste por gramo de proteína</span><b class="num">${Fmt.money(d.cost / (d.p || 1), { dec: 3 })}</b></div>
    <div class="faint" style="font-size:12px">Objetivos configurables en Perfil. Referencias orientativas, no prescripción médica.</div>`)}
  <div class="c7 vstack" style="gap:16px">${SLOTS.map((s) => mealCard(TODAY, s)).join("")}
  <div class="note">Confirmar el consumo descuenta los ingredientes de la despensa (lote más antiguo primero) sin crear ningún gasto. Si comes fuera, se registra el gasto en Finanzas y no se descuenta nada.</div></div></div>`;
}
function mealCard(date, s) {
  const m = Nutri.mealAt(S, date, s), rid = Nutri.planned(S, date, s), open = date <= TODAY;
  const art = (inner) => `<div class="art" style="width:200px;flex:none;min-height:160px">${inner}</div>`;
  const shell = (artHtml, body) => `<section class="glass panel reactive rise meal-card" style="--i:${++pi};padding:0;overflow:hidden;flex-direction:row;gap:0">${artHtml}<div class="vstack" style="padding:18px;flex:1;min-width:0;gap:10px">${body}</div></section>`;
  if (m?.out) return shell(art(mealArt(m)), `<div class="panel-head"><div><div class="eyebrow" style="--c:var(--physical)">${esc(s)} · fuera de casa</div><h2 style="margin-top:4px">${esc(m.out.place)}</h2></div><span class="pill">${esc(Econ.catName(S, S.tx.find((x) => x.id === m.out.txId)?.cat))}</span></div>
      <div class="hstack" style="gap:16px"><span class="big num" style="font-size:26px">${Fmt.money(m.out.amount)}</span><span class="muted num" style="font-size:12.5px">${m.out.people || 1} persona${(m.out.people || 1) > 1 ? "s" : ""}${m.out.kcal ? " · ~" + nf(m.out.kcal) + " kcal estimadas" : ""}</span></div>
      ${m.out.note ? `<div class="muted" style="font-size:13px">${esc(m.out.note)}</div>` : ""}<div class="hstack"><a class="btn sm" href="#economy-movimientos" data-act="seeOut">Ver en Finanzas</a><button class="btn sm ghost" data-act="undoOut" data-id="${m.id}">Deshacer</button></div>`);
  if (!m && !rid) return shell(art(`<span class="photo-empty" style="cursor:default">${icon("calendar")}</span>`), `<div class="eyebrow" style="--c:var(--nutrition)">${esc(s)}</div><h2>Sin planificar</h2><div class="hstack"><button class="btn sm" data-act="addMeal">+ Añadir</button>${open ? `<button class="btn sm" data-act="eatOut" data-date="${date}" data-slot="${s}">Comí fuera</button>` : ""}</div>`);
  const mm = m || { items: [{ recipe: rid, qty: 1 }] }, v = Nutri.meal(S, mm);
  const status = m?.consumed && !m.out ? `<div class="hstack" style="gap:6px"><span class="pill pos">Consumida</span><button class="btn sm ghost" data-act="unconsume" data-id="${m.id}">Quitar</button></div>` : m?.consumed ? `<span class="pill pos">Consumida</span>` : open ? `<div class="hstack" style="gap:6px"><button class="btn sm" data-act="eatOut" data-date="${date}" data-slot="${s}">Comí fuera</button><button class="btn sm primary" data-act="consumePlan" data-date="${date}" data-slot="${s}">Confirmar consumo</button></div>` : `<span class="pill">Planificada</span>`;
  return shell(art(mealArt(mm)), `<div class="panel-head"><div><div class="eyebrow" style="--c:var(--nutrition)">${esc(s)}${m ? "" : " · del plan"}</div><h2 style="margin-top:4px">${esc(mealName(mm))}</h2></div>${status}</div>
      <div class="hstack" style="gap:16px"><span class="big num" style="font-size:26px">${nf(v.kcal)}<span class="faint" style="font-size:13px"> kcal</span></span><span class="muted num" style="font-size:12.5px">P ${nf(v.p)} g · C ${nf(v.c)} g · G ${nf(v.f)} g</span><span class="pill">${Fmt.money(v.cost)}</span></div>
      ${m ? `<div class="hstack">${m.items.map((it, j) => `<label class="pill" style="gap:6px;padding:3px 4px 3px 10px">${esc(it.recipe ? S.recipes.find((r) => r.id === it.recipe).name : Nutri.food(S, it.food).name)}<input class="input num" type="number" step="${it.recipe ? 0.5 : 5}" value="${it.qty}" data-mealqty="${m.id}|${j}" ${m.consumed ? "disabled" : ""} style="width:64px;padding:2px 6px;border-radius:999px">${it.recipe ? "rac." : "g"}</label>`).join("")}</div>` : ""}`);
}

let foodQ = "", foodView = "map";
function nuFoods() {
  const list = S.foods.filter((f) => !foodQ || (f.name + f.brand + f.cat).toLowerCase().includes(foodQ.toLowerCase()));
  const st = { raw: "Crudo", cooked: "Cocinado", prepared: "Preparado" };
  const cols = [["kcal", "Energía", "kcal"], ["p", "Proteína", "g"], ["c", "Carbohidratos", "g"], ["f", "Grasas", "g"], ["sf", "Saturadas", "g"], ["fib", "Fibra", "g"], ["sug", "Azúcares", "g"], ["na", "Sodio", "mg"], ["priceKg", "€/kg", ""]];
  const mx = Object.fromEntries(cols.map(([k]) => [k, Math.max(...S.foods.map((f) => f[k])) || 1]));
  const color = { kcal: "var(--g3)", p: "var(--physical)", c: "var(--info)", f: "var(--nutrition)", sf: "var(--nutrition)", fib: "var(--pos)", sug: "var(--warn)", na: "var(--neg)", priceKg: "var(--g1)" };
  const map = `<div class="table-wrap"><table style="border-collapse:separate;border-spacing:4px"><thead><tr><th></th>${cols.map(([, l]) => `<th style="text-align:center">${l}</th>`).join("")}<th></th></tr></thead><tbody>${list.map((f) => `<tr><td style="border:0;white-space:nowrap"><span class="hstack" style="gap:8px;flex-wrap:nowrap"><b style="font-weight:550">${esc(f.name)}</b>${healthBadge(f)}</span><div class="faint" style="font-size:11.5px">${esc(f.cat)} · ${st[f.state]}</div></td>${cols.map(([k, l, u]) => { const v = f[k], a = Math.sqrt(v / mx[k]); return `<td style="border:0;padding:0"><div data-tip="${esc(`<b>${esc(f.name)}</b><div class="num">${l}: ${k === "priceKg" ? Fmt.money(v) : nf(v, 1) + " " + u} por 100 g</div>`)}" style="height:34px;border-radius:10px;background:${color[k]};opacity:${v ? 0.12 + a * 0.88 : 0.06};min-width:44px"></div></td>`; }).join("")}<td style="border:0"><div class="row-actions" style="opacity:1"><button class="icon-btn" data-act="editFood" data-id="${f.id}">Editar</button><button class="icon-btn" data-act="dupFood" data-id="${f.id}">Duplicar</button></div></td></tr>`).join("")}</tbody></table></div>`;
  const table = `<div class="table-wrap"><table><thead><tr><th>Alimento</th><th>Estado</th>${cols.map(([, l]) => `<th class="r">${l}</th>`).join("")}<th></th></tr></thead><tbody>${list.map((f) => `<tr><td><span class="hstack" style="gap:8px;flex-wrap:nowrap"><b style="font-weight:550">${esc(f.name)}</b>${healthBadge(f)}</span>${f.brand ? `<div class="faint" style="font-size:12px">${esc(f.brand)}</div>` : ""}</td><td><span class="pill">${st[f.state]}</span></td>${cols.map(([k]) => `<td class="r num">${k === "priceKg" ? Fmt.money(f[k]) : nf(f[k], k === "kcal" || k === "na" ? 0 : 1)}</td>`).join("")}<td><div class="row-actions"><button class="icon-btn" data-act="editFood" data-id="${f.id}">Editar</button><button class="icon-btn" data-act="dupFood" data-id="${f.id}">Duplicar</button></div></td></tr>`).join("")}</tbody></table></div>`;
  return `<div class="bento">${P("c12", `${PH("Mapa de nutrientes por 100 g", `<div class="seg"><button class="${foodView === "map" ? "on" : ""}" data-act="foodView" data-v="map">Mapa</button><button class="${foodView === "table" ? "on" : ""}" data-act="foodView" data-v="table">Cifras exactas</button></div>`, "grid")}
    <div class="hstack"><input class="input" id="foodq" placeholder="Buscar alimento, marca o categoría" value="${esc(foodQ)}" style="max-width:320px;border-radius:999px"><span class="spacer"></span><button class="btn" data-act="importFoods">Importar base de datos</button><button class="btn primary" data-act="newFood">+ Alimento</button></div>
    ${foodView === "map" ? map : table}<div class="faint" style="font-size:12px">Intensidad = cantidad relativa frente al alimento con más de ese nutriente. Pasa el cursor para ver la cifra exacta. Los nutrientes se guardan en una tabla ampliable.</div>`)}</div>`;
}
let recipeSel = "r_pollo";
function nuRecipes() {
  const { total, per, r } = Nutri.recipe(S, recipeSel), t = S.nutritionTargets;
  return `<div class="bento">
  ${P("c12", `<div class="recipe-grid">${S.recipes.map((x) => { const c = Nutri.recipe(S, x.id); return `<button class="rcard glass flat ${x.id === recipeSel ? "on" : ""}" data-act="pickRecipe" data-id="${x.id}"><span class="art">${recipeArt(x.id, 220)}</span><span class="meta"><b>${esc(x.name)}</b><span class="faint num" style="font-size:12px">${nf(c.per.kcal)} kcal · ${nf(c.per.p)} g prot. · ${Fmt.money(c.per.cost)}/rac.</span></span></button>`; }).join("")}<button class="rcard glass flat" data-act="newRecipe" style="align-items:center;justify-content:center;min-height:200px;color:var(--muted)"><span style="font-size:28px">+</span><span>Nueva receta</span></button></div>`)}
  ${P("c7", `<div class="recipe-hero">${recipeArt(r.id)}<div class="cap"><div class="eyebrow" style="--c:#fff;color:#fff">Receta · ${r.servings} raciones</div><div class="big">${esc(r.name)}</div></div></div>
    <div class="bento" style="gap:10px">${[["Peso total", nf(total.grams) + " g"], ["Coste total", Fmt.money(total.cost)], ["Por ración", nf(per.kcal) + " kcal"], ["Coste por ración", Fmt.money(per.cost)]].map(([l, v]) => `<div class="c3">${stat(l, v)}</div>`).join("")}</div>
    <h3>Reparto de la energía por ración</h3>${Viz.macroBar(per.p, per.c, per.f)}
    <h3>Una ración frente a tu objetivo diario</h3><div class="vstack" style="gap:8px">${[["Energía", per.kcal, t.kcal, "kcal", "var(--g3)"], ["Proteína", per.p, t.p, "g", "var(--physical)"], ["Carbohidratos", per.c, t.c, "g", "var(--info)"], ["Grasas", per.f, t.f, "g", "var(--nutrition)"], ["Fibra", per.fib, t.fib, "g", "var(--pos)"]].map(([l, v, tg, u, c]) => `<div class="hstack" style="flex-wrap:nowrap"><span style="width:110px;font-size:12.5px" class="muted">${l}</span><div class="bar" style="flex:1"><i style="width:${Math.min(100, (v / tg) * 100)}%;background:${c}"></i></div><span class="num" style="width:120px;text-align:right;font-size:12.5px">${nf(v, u === "kcal" ? 0 : 1)} ${u} · ${Math.round((v / tg) * 100)} %</span></div>`).join("")}</div>`)}
  ${P("c5 solid", `${PH("Ingredientes", `<div class="hstack" style="gap:4px"><span class="muted" style="font-size:12.5px">Raciones</span><button class="btn sm" data-act="serv" data-d="-1" ${r.servings <= 1 ? "disabled" : ""} aria-label="Menos raciones">−</button><b class="num big" style="font-size:22px;min-width:26px;text-align:center">${r.servings}</b><button class="btn sm" data-act="serv" data-d="1" aria-label="Más raciones">+</button></div>`)}
    ${r.items.map(([fid, g], i) => { const v = Nutri.ofFood(S, fid, g); return `<div class="hstack" style="flex-wrap:nowrap;gap:10px;padding:6px 0;border-bottom:1px solid var(--line)"><span class="swatch" style="width:14px;height:14px;border-radius:50%;background:${Viz.FOOD_COLOR[fid] || "var(--faint)"};box-shadow:0 0 0 1px var(--line-2)"></span><span style="flex:1;min-width:0">${esc(Nutri.food(S, fid).name)}<div class="faint num" style="font-size:11.5px">${nf(v.kcal)} kcal · ${nf(v.p, 1)} g prot. · ${Fmt.money(v.cost)}</div></span><input class="input num" type="number" step="5" value="${g}" data-ing="${i}" style="width:84px;border-radius:999px"><span class="faint">g</span><button class="icon-btn" data-act="delIng" data-i="${i}" aria-label="Quitar">✕</button></div>`; }).join("")}
    <div class="hstack"><select class="input" id="ingFood" style="flex:1;border-radius:999px">${S.foods.map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join("")}</select><input class="input num" id="ingQty" type="number" value="100" style="width:84px;border-radius:999px"><button class="btn sm" data-act="addIng">Añadir</button></div>
    <div class="faint" style="font-size:12px">Cambiar las raciones reparte el mismo total entre más o menos platos; para cocinar más, cambia los gramos.</div>`)}
  </div>`;
}
/* la vista semanal (nuPlan) vive en dietas.js */
function bindPlannerDnD() {
  let payload = null;
  $$("[data-drag-recipe]").forEach((el) => el.addEventListener("dragstart", (e) => { payload = { recipe: el.dataset.dragRecipe }; e.dataTransfer.setData("text/plain", "r"); }));
  $$("[data-drag-from]").forEach((el) => el.addEventListener("dragstart", (e) => { e.stopPropagation(); payload = { from: el.dataset.dragFrom }; e.dataTransfer.setData("text/plain", "m"); }));
  $$("[data-cell]").forEach((c) => {
    c.addEventListener("dragover", (e) => { e.preventDefault(); c.classList.add("over"); });
    c.addEventListener("dragleave", () => c.classList.remove("over"));
    c.addEventListener("drop", (e) => {
      e.preventDefault(); c.classList.remove("over"); if (!payload) return; const key = c.dataset.cell, [d, s] = key.split("|"), m = Nutri.mealAt(S, d, s);
      if (m && (m.consumed || m.out)) { toast("Esa comida ya está registrada"); payload = null; return; }
      if (payload.recipe) S.plan[key] = [payload.recipe];
      else if (payload.from !== key) { const a = S.plan[payload.from] || [], b = S.plan[key] || []; S.plan[key] = a; S.plan[payload.from] = b; }
      payload = null; commit();
    });
  });
}
function nuPantry() {
  const need = Nutri.planNeeds(S);
  const shop = Object.entries(need).map(([fid, g]) => ({ fid, g, stock: Nutri.stock(S, fid) })).filter((x) => x.g > x.stock).map((x) => ({ ...x, buy: Math.ceil((x.g - x.stock) / 50) * 50 }));
  const lots = S.inventory.filter((l) => l.qty > 0).sort((a, b) => a.expires.localeCompare(b.expires)), horizon = 21;
  return `<div class="bento">
  ${P("c7", `${PH("Caducidades · próximas 3 semanas", `<span class="pill">${lots.length} lotes · ${Fmt.money(sum(S.inventory, (l) => Math.round((l.cost * l.qty) / 1000)))}</span>`)}
    <div class="vstack" style="gap:7px">${lots.map((l) => { const days = Math.round((Date.parse(l.expires) - Date.parse(TODAY)) / 864e5), f = clamp(days / horizon, 0.02, 1), c = days <= 2 ? "var(--neg)" : days <= 7 ? "var(--warn)" : "var(--pos)"; return `<div class="hstack" style="flex-wrap:nowrap;gap:10px" data-tip="${esc(`<b>${esc(Nutri.food(S, l.food).name)}</b><div class="num">${nf(l.qty)} ${l.unit} · ${esc(l.loc)}</div><div>Caduca ${dateLabel(l.expires)} ${l.expires.slice(0, 4)}</div>`)}"><span class="swatch" style="width:12px;height:12px;border-radius:50%;background:${Viz.FOOD_COLOR[l.food]}"></span><span style="width:150px;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(Nutri.food(S, l.food).name)}</span><div class="bar" style="flex:1;height:10px"><i style="width:${f * 100}%;background:${c}"></i></div><span class="num muted" style="width:70px;text-align:right;font-size:12px">${days > horizon ? "+3 sem." : days + " días"}</span></div>`; }).join("")}</div>`)}
  ${P("c5", `${PH("Lista de compra", `<span class="pill">plan − despensa</span>`)}
    ${shop.length ? shop.map((x) => `<label class="hstack" style="flex-wrap:nowrap;gap:10px;padding:6px 10px;border-radius:999px;background:var(--field);border:1px solid var(--line)"><input type="checkbox" data-shop="${x.fid}" checked><span style="flex:1">${esc(Nutri.food(S, x.fid).name)}</span><span class="num muted" style="font-size:12px">${nf(x.buy)} g</span><b class="num" style="font-size:12.5px">${Fmt.money(Math.round((Nutri.food(S, x.fid).priceKg * x.buy) / 1000))}</b></label>`).join("") + `<div class="hstack" style="justify-content:space-between"><span class="muted num">Estimado ${Fmt.money(sum(shop, (x) => Math.round((Nutri.food(S, x.fid).priceKg * x.buy) / 1000)))}</span><button class="btn primary" data-act="purchaseFromList">Registrar esta compra</button></div>` : `<div class="empty">Tienes todo lo que pide el plan</div>`}
    <div class="note">Registrar la compra crea un único gasto en Finanzas y añade los productos a la despensa con su precio.</div>`)}
  ${P("c12 solid", `${PH("Inventario")}<div class="table-wrap"><table><thead><tr><th>Producto</th><th class="r">Cantidad</th><th class="r">€/kg compra</th><th>Compra</th><th>Caduca</th><th>Lugar</th></tr></thead><tbody>${lots.map((l) => `<tr><td>${esc(Nutri.food(S, l.food).name)}</td><td class="r num">${nf(l.qty)} ${l.unit}</td><td class="r num">${Fmt.money(l.cost)}</td><td class="num muted">${dateLabel(l.bought)}</td><td class="num">${dateLabel(l.expires)} ${l.expires.slice(2, 4)}</td><td class="muted">${esc(l.loc)}</td></tr>`).join("")}</tbody></table></div>`)}</div>`;
}
function emptyState(title, text, act, label) { return `<div class="empty-state"><img src="otto-logo.png" alt=""><b>${esc(title)}</b><span class="muted">${esc(text)}</span>${act ? `<button class="btn primary" data-act="${act}">${esc(label)}</button>` : ""}</div>`; }
function nuPhysical() {
  if (!S.measurements.some((m) => m.metric === "weight")) return `<div class="bento">${P("c12", emptyState("Empieza con tu peso de hoy", "Con una medición por semana, Otto te enseñará la tendencia sin agobiarte con las subidas y bajadas de cada día.", "newMeasure", "Añadir medición"))}</div>`;
  const w = S.measurements.filter((m) => m.metric === "weight"), wa = S.measurements.filter((m) => m.metric === "waist"), bf = S.measurements.filter((m) => m.metric === "body_fat");
  const avg = w.map((_, i) => { const s = w.slice(Math.max(0, i - 3), i + 1); return Math.round((sum(s, (x) => x.value) / s.length) * 10) / 10; });
  const prog = clamp((w[0].value - w.at(-1).value) / (w[0].value - S.profile.target), 0, 1);
  return `<div class="bento">
  ${P("c8 r2", `${PH("Peso", `<div class="legend"><span><i style="--c:var(--physical)"></i>Medido</span><span><i class="dash" style="--c:var(--muted)"></i>Media 4 semanas (calculada)</span></div><button class="btn sm primary" data-act="newMeasure">+ Medición</button>`, "scale")}
    <div class="hstack" style="align-items:flex-end;gap:18px"><div class="big hero-number">${nf(w.at(-1).value, 1)}<span class="faint" style="font-size:.4em"> kg</span></div><span class="pill pos">${nf(w.at(-1).value - w[0].value, 1)} kg en ${w.length} semanas</span></div>
    ${Viz.line(w.map((m) => dateLabel(m.date)), [{ name: "Medido", color: "var(--physical)", values: w.map((m) => m.value), area: true }, { name: "Media 4 sem.", color: "var(--muted)", values: avg, style: "dash", width: 1.5 }], { fy: (v) => nf(v, 1) + " kg", h: 280, left: 58, watermark: S.demo })}`)}
  ${P("c4", `${PH("Hacia tu objetivo")}<div class="hstack" style="justify-content:center">${Viz.ring(prog * 100, 100, "Camino recorrido", "%", null, 150)}</div><div class="faint" style="text-align:center;font-size:12.5px">${nf(w[0].value, 1)} kg → ${S.profile.target} kg · faltan ${nf(w.at(-1).value - S.profile.target, 1)} kg</div>`)}
  ${P("c4", `${PH("Composición")}${stat("Cintura", nf(wa.at(-1).value, 1) + " cm", "medido " + dateLabel(wa.at(-1).date) + " · cinta métrica")}${stat(`Grasa corporal <span class="pill est">Estimado</span>`, nf(bf.at(-1).value, 1) + " %", "Fórmula US Navy · margen ±3 %")}`)}
  ${P("c12", `${PH("Fotos de progreso", `<span class="pill">Cifrado local opcional</span>`)}<div class="photo-grid">${["25 jun", "23 jul", "20 ago", "17 sep", "15 oct", "12 nov"].map((d, i) => `<div class="photo lift" style="background:radial-gradient(60% 50% at 50% 35%,color-mix(in srgb,var(--g2) ${40 - i * 3}%,transparent),transparent),linear-gradient(160deg,var(--g1),var(--g3));opacity:${0.55 + i * 0.07}"><span>${d}</span></div>`).join("")}</div><div class="faint" style="font-size:12px">Marcadores del prototipo. En la app las fotos se guardan en tu carpeta de datos y nunca salen del ordenador.</div>`)}
  </div>`;
}
function nuProfile() {
  const p = S.profile, t = S.nutritionTargets;
  const age = 2026 - +p.birth.slice(0, 4) - (TODAY.slice(5) < p.birth.slice(5) ? 1 : 0);
  const bmr = Math.round(10 * p.weight + 6.25 * p.height - 5 * age + (p.sex === "Hombre" ? 5 : -161));
  const F = (k, l, type = "text") => `<div class="field"><label for="pf_${k}">${l}</label><input class="input" id="pf_${k}" data-profile="${k}" type="${type}" value="${esc(p[k])}"></div>`;
  return `<div class="bento">${P("c7 solid", `${PH("Datos personales")}<div class="form-grid">${F("name", "Nombre")}${F("birth", "Fecha de nacimiento", "date")}${F("height", "Altura (cm)", "number")}${F("weight", "Peso actual (kg)", "number")}${F("target", "Peso objetivo (kg)", "number")}
    <div class="field"><label for="pf_sex">Sexo biológico (solo para fórmulas)</label><select class="input" id="pf_sex" data-profile="sex">${["Hombre", "Mujer", "Prefiero no indicarlo"].map((o) => `<option ${p.sex === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
    ${F("activity", "Actividad física")}${F("goal", "Objetivo físico")}${F("prefs", "Preferencias alimentarias")}${F("allergies", "Alergias y restricciones")}<div class="field full"><label for="pf_notes">Observaciones</label><textarea class="input" id="pf_notes" data-profile="notes" rows="2">${esc(p.notes)}</textarea></div></div>`)}
  ${P("c5", `${PH("Objetivos diarios")}<div class="form-grid">${[["kcal", "Calorías (kcal)"], ["p", "Proteína (g)"], ["c", "Carbohidratos (g)"], ["f", "Grasas (g)"], ["fib", "Fibra (g)"]].map(([k, l]) => `<div class="field"><label for="nt_${k}">${l}</label><input class="input num" id="nt_${k}" type="number" data-target="${k}" value="${t[k]}"></div>`).join("")}</div>
    ${Viz.macroBar(t.p, t.c, t.f)}
    <div class="note"><b style="color:var(--text)">Metabolismo basal estimado: ${nf(bmr)} kcal</b><br>Mifflin-St Jeor con tu peso, altura, edad (${age}) y sexo. Error típico ±10 %. Estimación orientativa, no un diagnóstico.</div>`)}</div>`;
}

/* ================= ANALYTICS ================= */
function pearson(a, b) { const idx = a.map((_, i) => i).filter((i) => a[i] != null && b[i] != null), n = idx.length; if (n < 3) return 0; const ma = sum(idx, (i) => a[i]) / n, mb = sum(idx, (i) => b[i]) / n; let num = 0, da = 0, db = 0; for (const i of idx) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return da && db ? num / Math.sqrt(da * db) : 0; }
function vAnalytics() {
  const ms = Econ.months(S).slice(-12), closed = ms.slice(0, -1);
  if (ms.length < 3 || S.measurements.filter((m) => m.metric === "weight").length < 2) return head("Análisis", "Cruces entre dinero,", "comida y cuerpo.", "var(--analytics)") + `<div class="bento">${P("c12", emptyState("Aún es pronto para cruzar datos", `Necesito al menos tres meses de movimientos y algunas mediciones de peso. Llevas ${ms.length} mes${ms.length === 1 ? "" : "es"}. Mientras, Otto te avisa de lo importante en el día a día.`, "", ""))}</div>`;
  const food = ms.map((m) => Econ.spentByRoot(S, m).c_ali || 0), exp = ms.map((m) => Econ.monthTotals(S, m).expense), inc = ms.map((m) => Econ.monthTotals(S, m).income);
  const share = food.map((f, i) => Math.round((f / exp[i]) * 1000) / 10);
  const nw = ms.map((m) => Econ.netWorth(S, m === CUR ? TODAY : m + "-31"));
  const w = S.measurements.filter((m) => m.metric === "weight");
  const wByMonth = ms.map((m) => { const x = w.filter((v) => monthKey(v.date) === m); return x.length ? Math.round((sum(x, (v) => v.value) / x.length) * 10) / 10 : null; });
  const ocio = ms.map((m) => Econ.spentByRoot(S, m).c_oci || 0), net = ms.map((m) => Econ.monthTotals(S, m).net);
  const series = { inc: inc.slice(0, -1), food: food.slice(0, -1), ocio: ocio.slice(0, -1), net: net.slice(0, -1), w: wByMonth.slice(0, -1), nw: nw.slice(0, -1) };
  const nodes = [{ id: "inc", name: "Ingresos", color: "var(--pos)", desc: "Ingresos mensuales" }, { id: "net", name: "Ahorro", color: "var(--g1)", desc: "Ingresos − gastos" }, { id: "nw", name: "Patrimonio", color: "var(--info)", desc: "Fin de mes" }, { id: "w", name: "Peso", color: "var(--physical)", desc: "Media mensual" }, { id: "food", name: "Comida", color: "var(--nutrition)", desc: "Gasto en alimentación" }, { id: "ocio", name: "Ocio", color: "var(--g2)", desc: "Gasto en ocio" }];
  const edges = []; nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => edges.push({ a: a.id, b: b.id, r: pearson(series[a.id], series[b.id]) })));
  const yearFood = sum(food);
  const trend = (nw.at(-2) - nw[0]) / (nw.length - 2), projLabels = [...ms.map(monthLabel), "dic 26", "ene 27", "feb 27", "mar 27"];
  return head("Análisis", "Cruces entre dinero,", "comida y cuerpo.", "var(--analytics)", `${demoTag()}<span class="pill">Real · <span style="border-bottom:1px dashed">Est.</span> · <span style="border-bottom:1px dotted">Proyección</span></span>`) +
  `<div class="bento">
  ${P("c7", `${PH("Ritmo de gasto diario", `<span class="pill">${Fmt.money0(yearFood)} en comida en 12 meses · ${Fmt.money(Math.round(yearFood / 365))}/día</span>`, "fire")}${Viz.heatmap(TODAY, 30, dailySpend(), { ft: (v) => Fmt.money(v) })}<div class="faint" style="font-size:12px">Cada celda es un día; más intensa, más gasto. Los picos a principio de mes son alquiler y cuotas.</div>`)}
  ${P("c5 r2", `${PH("Qué se mueve junto", "", "flow")}${Viz.relations(nodes, edges, { w: 460, h: 440 })}<div class="faint" style="font-size:12px">Correlación de Pearson sobre ${closed.length} meses cerrados. Línea gruesa = relación fuerte; violeta positiva, naranja negativa. Correlación no implica causa.</div>`)}
  ${P("c7", `${PH("Patrimonio y tendencia", `<div class="legend"><span><i style="--c:var(--g1)"></i>Real</span><span><i class="dot" style="--c:var(--g3)"></i>Proyección lineal</span></div>`)}${Viz.line(projLabels, [{ name: "Patrimonio", color: "var(--g1)", values: [...nw, null, null, null, null], area: true }, { name: "Proyección", color: "var(--g3)", style: "dot", width: 2.5, values: [...nw.map((v, i) => i === nw.length - 1 ? v : null), nw.at(-1) + trend, nw.at(-1) + 2 * trend, nw.at(-1) + 3 * trend, nw.at(-1) + 4 * trend] }], { fy: (v) => Fmt.money0(v), h: 230, maxLabels: 8, watermark: S.demo })}`)}
  ${P("c6", `${PH("% del gasto que va a comida")}${Viz.pills(ms.map(monthLabel), share, { fy: (v) => Fmt.num(v, 0) + " %", ft: (v) => Fmt.num(v, 1) + " %", name: "Alimentación / gastos", left: 46, h: 220 })}`)}
  ${P("c6", `${PH("Peso medio y gasto en comida")}${Viz.line(ms.map(monthLabel), [{ name: "Peso medio", color: "var(--physical)", values: wByMonth }], { fy: (v) => nf(v, 1) + " kg", h: 140, left: 56, maxLabels: 6 })}${Viz.line(ms.map(monthLabel), [{ name: "Gasto en comida", color: "var(--nutrition)", values: food, area: true }], { fy: (v) => Fmt.money0(v), h: 120, left: 56, maxLabels: 6 })}`)}
  ${P("c12 solid", `${PH("Comparar periodos")}<div class="table-wrap"><table><thead><tr><th>Indicador</th><th class="r">${monthLabel(ms.at(-3))}</th><th class="r">${monthLabel(PREV)}</th><th style="width:40%">Variación</th></tr></thead><tbody>
    ${[["Ingresos", (m) => Econ.monthTotals(S, m).income, 1], ["Gastos", (m) => Econ.monthTotals(S, m).expense, -1], ["Alimentación", (m) => Econ.spentByRoot(S, m).c_ali || 0, -1], ["Ocio", (m) => Econ.spentByRoot(S, m).c_oci || 0, -1], ["Ahorro", (m) => Econ.monthTotals(S, m).net, 1]].map(([l, f, good]) => { const a = f(ms.at(-3)), b = f(PREV), d = b - a, pct = a ? d / Math.abs(a) : 0, ok = d * good >= 0; return `<tr><td>${l}</td><td class="r num">${Fmt.money0(a)}</td><td class="r num">${Fmt.money0(b)}</td><td><div class="hstack" style="flex-wrap:nowrap"><div style="position:relative;flex:1;height:8px;background:var(--line);border-radius:99px"><span style="position:absolute;top:0;bottom:0;border-radius:99px;background:${ok ? "var(--pos)" : "var(--neg)"};${d >= 0 ? "left:50%" : "right:50%"};width:${Math.min(50, Math.abs(pct) * 100)}%"></span></div><span class="num ${ok ? "pos" : "neg"}" style="width:110px;text-align:right">${d > 0 ? "+" : ""}${Fmt.money0(d)}</span></div></td></tr>`; }).join("")}
  </tbody></table></div>`)}
  </div>`;
}

/* ================= AI ASSISTANT ================= */
let chat = [{ role: "bot", text: "Hola, soy Otto. Respondo con tus datos, en tu PC, y te enseño qué he consultado. Si te propongo un cambio, te pediré confirmación antes de aplicarlo." }];
const AI_TOOLS = [["gasto_por_categoria(periodo)", "Gastos por categoría"], ["patrimonio_neto(fecha)", "Activos − pasivos a una fecha"], ["presupuestos_estado(mes)", "Asignado, consumido y alertas"], ["nutricion_dia(fecha)", "Calorías, macros y coste"], ["peso_tendencia(desde)", "Serie de peso"], ["proponer_presupuesto(cat, importe)", "Escritura: requiere confirmación"]];
function aiAnswer(q) {
  const ql = q.toLowerCase();
  if (ql.includes("aliment") || (ql.includes("comida") && ql.includes("gast"))) {
    const v = Econ.spentByRoot(S, CUR).c_ali || 0, b = S.budgets.find((x) => x.cat === "c_ali"), n = S.tx.filter((t) => monthKey(t.date) === CUR && Econ.rootCat(S, t.cat)?.id === "c_ali").length;
    return { text: `En ${monthLabel(CUR)} llevas ${Fmt.money(v)} en Alimentación (${n} movimientos), el ${Math.round((v / b.amount) * 100)} % de tu presupuesto de ${Fmt.money0(b.amount)}. Al ritmo actual cerrarías el mes en unos ${Fmt.money0(Math.round((v / 26) * 30))} (estimación lineal).`, used: `gasto_por_categoria(${CUR}) · ${n} filas de transactions · budgets[Alimentación]`, propose: (v / 26) * 30 > b.amount ? { cat: "c_ali", amount: Math.ceil(((v / 26) * 30) / 1000) * 1000 } : null };
  }
  if (ql.includes("patrimonio")) { const a = Econ.netWorth(S, TODAY), b = Econ.netWorth(S, TODAY.slice(0, 4) + "-01-01"); return { text: `Tu patrimonio neto hoy es ${Fmt.money(a)}. Desde el 1 de enero ha cambiado ${a - b >= 0 ? "+" : ""}${Fmt.money(a - b)}, incluida la última valoración del fondo y del coche.`, used: "patrimonio_neto(2026-11-26) · patrimonio_neto(2026-01-01) · 6 cuentas · 2 valoraciones" }; }
  if (ql.includes("peso")) { const w = S.measurements.filter((m) => m.metric === "weight"); return { text: `Has pasado de ${nf(w[0].value, 1)} kg a ${nf(w.at(-1).value, 1)} kg en ${w.length} semanas (${nf((w.at(-1).value - w[0].value) / w.length, 2)} kg/semana). Te quedan ${nf(w.at(-1).value - S.profile.target, 1)} kg para el objetivo.`, used: `peso_tendencia(${w[0].date}) · ${w.length} mediciones de báscula` }; }
  if (ql.includes("proteína") || ql.includes("hoy")) { const d = Nutri.day(S, TODAY); return { text: `Hoy suman ${nf(d.kcal)} kcal y ${nf(d.p)} g de proteína (objetivo ${S.nutritionTargets.p} g). El coste de lo previsto hoy es ${Fmt.money(d.cost)}.`, used: `nutricion_dia(${TODAY}) · ${S.meals.filter((m) => m.date === TODAY).length} comidas` }; }
  if (/consejo|ahorr|ayuda|qué hago|empez|reparto|50/.test(ql)) { const a = OttoBrain.alerts().find((x) => x.lvl !== "ok") || OttoBrain.tips(route())[0]; return { text: `${a.title}. ${a.text}`, used: "reglas de Otto sobre tus datos" }; }
  return { text: "Aún no sé responder a eso. Prueba con: gasto en alimentación, patrimonio, peso, proteína de hoy o «dame un consejo». Con un modelo local activado podré entender preguntas más libres.", used: "ninguna consulta" };
}
function vAI() {
  const st = S.ai.status;
  return head("Otto", "Pregúntame lo que quieras", "o mándame una foto.", "var(--ai)", `<span class="pill"><span class="status-dot ${st === "on" ? "on" : st === "off" ? "off" : st === "wait" ? "wait" : ""}"></span>${st === "on" ? "Motor conectado" : st === "off" ? "Motor no disponible" : st === "wait" ? "Comprobando…" : "Sin comprobar"}</span><a class="btn" href="#ajustes-ia">Configurar motor</a>`) +
  `<div class="bento">${ottoProductPanel()}${P("c8", `<div class="chat" id="chat">${chat.map((m, i) => `<div class="msg ${m.role}">${esc(m.text)}${m.used ? `<div class="used">Datos usados: ${esc(m.used)}</div>` : ""}${m.propose ? `<div class="used"><b>Propuesta:</b> fijar el presupuesto de Alimentación en ${Fmt.money0(m.propose.amount)}.<div class="hstack" style="margin-top:8px">${m.done ? `<span class="pill ${m.done === "ok" ? "pos" : ""}">${m.done === "ok" ? "Aplicado" : "Descartado"}</span>` : `<button class="btn sm primary" data-act="aiConfirm" data-i="${i}">Confirmar cambio</button><button class="btn sm" data-act="aiReject" data-i="${i}">Descartar</button>`}</div></div>` : ""}</div>`).join("")}</div>
    <div class="hstack">${["Dame un consejo", "¿Cuánto llevo gastado en alimentación este mes?", "¿Cómo ha evolucionado mi patrimonio este año?", "¿Cuánta proteína llevo hoy?"].map((q) => `<button class="btn sm" data-act="aiAsk" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
    <form class="hstack" id="aiForm"><input class="input" id="aiInput" placeholder="Pregúntale a Otto…" style="flex:1;border-radius:999px"><button class="btn primary">Enviar</button></form>
    <div class="faint" style="font-size:12px">Otto responde con cálculos sobre tus datos, en tu PC y sin consumir tokens. Un modelo local (Ollama) es opcional para preguntas más libres.</div>`)}
  ${P("c4", `${PH("Funciones autorizadas", "", "ai")}${AI_TOOLS.map(([f, d]) => `<div class="vstack" style="gap:1px;padding:6px 0;border-bottom:1px solid var(--line)"><span class="mono" style="font-size:12px">${f}</span><span class="faint" style="font-size:12px">${d}</span></div>`).join("")}
    <div class="note">El modelo nunca escribe SQL ni accede a archivos. Las funciones de escritura devuelven un borrador que tú confirmas.</div><label class="hstack"><input type="checkbox" id="aiRO" ${S.ai.readOnly ? "checked" : ""}> Solo lectura (por defecto)</label>`)}</div>`;
}

/* ================= SETTINGS ================= */
function vSettings(r) {
  const n = r.nav, sub = r.sub;
  const T = { visualizacion: ["Visualización", "Otto a tu medida."], cuenta: ["Tu cuenta", "Foto, nombre y contraseña."], versiones: ["Versiones", "Qué ha cambiado en cada una."], general: ["General", "Moneda, idioma y zona horaria."], apariencia: ["Apariencia", "Materiales, temas y movimiento."], categorias: ["Categorías", "Tu propia estructura."], ia: ["Motor de IA", "Local y bajo tu control."], datos: ["Tus datos", "Copias, cifrado y exportación."] }[sub];
  const body = { visualizacion: setVisual, cuenta: setAccount, versiones: setVersions, general: setGeneral, apariencia: setLook, categorias: setCats, ia: setAI, datos: setData }[sub]();
  return head("Ajustes", T[0], T[1], n.c) + body;
}
function clockPanel() {
  const n = OttoClock.now(), dev = new Date(), f = (d) => d.toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const local = `${OttoClock.iso(n)}T${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
  return `<div class="vstack" style="gap:10px;margin-top:6px"><h3 style="margin:0">Fecha y hora de Otto</h3>
    <div class="hstack" style="justify-content:space-between"><span class="muted">Otto cree que hoy es</span><b>${f(n)}</b></div>
    <div class="hstack" style="justify-content:space-between"><span class="muted">El reloj de este dispositivo marca</span><span>${f(dev)}</span></div>
    <form class="hstack" style="gap:8px;flex-wrap:wrap" onsubmit="event.preventDefault();ACT.clockSet()"><input class="input" type="datetime-local" id="clockIn" value="${local}" style="max-width:240px"><button class="btn sm primary">Usar esta fecha y hora</button>${OttoClock.manual() ? `<button type="button" class="btn sm ghost" data-act="clockReset">Volver a la del dispositivo</button>` : ""}</form>
    <div class="faint" style="font-size:12px">${OttoClock.manual() ? "Estás usando tu propia fecha. Desde aquí, Otto cuenta el tiempo solo, como un reloj." : "Si la fecha no es la correcta, pon la buena: a partir de ahí Otto cuenta el tiempo solo, como un reloj."} Se guarda en este dispositivo.</div></div>`;
}
function setGeneral() {
  return `<div class="bento">${P("c8 solid", `<div class="form-grid">
    <div class="field"><label for="setCur">Moneda</label><select class="input" id="setCur">${[["EUR", "Euro (€)"], ["USD", "Dólar (US$)"], ["GBP", "Libra (£)"]].map(([k, l]) => `<option value="${k}" ${S.settings.currency === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <div class="field"><label for="setLang">Idioma</label><select class="input" id="setLang"><option value="es-ES" selected>Español</option><option disabled>English (fase posterior)</option></select></div>
    <div class="field"><label for="setTz">Zona horaria</label><select class="input" id="setTz">${["Europe/Madrid", "Atlantic/Canary", "Europe/London", "America/Mexico_City", "America/Bogota"].map((z) => `<option ${S.settings.tz === z ? "selected" : ""}>${z}</option>`).join("")}</select></div>
    <div class="field"><label>Unidades</label><select class="input" disabled><option>Métrico (g, kg, ml, cm)</option></select></div></div>
    ${clockPanel()}
    <div class="note">Cambiar la moneda cambia cómo se muestran las cifras. No convierte ni reescribe movimientos históricos: cada uno conserva su moneda.</div>`)}</div>`;
}
function setLook() {
  const t = themePref(), ui = S.ui || {};
  const mat = (cls, name, desc) => `<div class="glass ${cls} material lift"><b style="font-family:var(--display);font-size:17px">${name}</b><span class="muted" style="font-size:12.5px">${desc}</span></div>`;
  return `<div class="bento">
  ${P("c12", `${PH("Materiales de cristal")}<div class="mat-stage"><div class="bento">${`<div class="c3">${mat("ultra", "Glass Ultra", "Muy translúcido y flotante: sidebar, barra superior.")}</div><div class="c3">${mat("", "Glass Medium", "Paneles principales con transparencia equilibrada.")}</div><div class="c3">${mat("solid", "Glass Solid", "Tablas, formularios y texto denso: siempre legible.")}</div><div class="c3"><div class="glass material lift" style="align-items:flex-start;gap:10px"><button class="btn primary">Glass Highlight</button><button class="btn">Botón secundario</button><span class="muted" style="font-size:12.5px">Interactivos con reflejo y borde luminoso.</span></div></div>`}</div></div>`)}
  ${P("c6", `${PH("Tema")}<div class="seg">${[["light", "Light"], ["dark", "Dark"], ["system", "System (Windows)"]].map(([k, l]) => `<button class="${t === k ? "on" : ""}" data-theme-set="${k}">${l}</button>`).join("")}</div>
    <h3>Colores con significado</h3><div class="hstack">${[["Marca", "var(--grad)"], ["Positivo", "var(--pos)"], ["Negativo", "var(--neg)"], ["Alerta", "var(--warn)"], ["Finanzas", "var(--economy)"], ["Nutrition", "var(--nutrition)"], ["Físico", "var(--physical)"], ["Analytics", "var(--analytics)"]].map(([l, v]) => `<span class="pill"><span class="swatch" style="background:${v}"></span>${l}</span>`).join("")}</div>
    <h3>Tipos de dato</h3><div class="legend"><span><i style="--c:var(--text)"></i>Real</span><span><i class="dash" style="--c:var(--text)"></i>Estimado</span><span><i class="dot" style="--c:var(--text)"></i>Proyección</span><span class="pill demo">DEMO</span></div>`)}
  ${P("c6", `${PH("Rendimiento y accesibilidad")}<label class="hstack" style="justify-content:space-between"><span>Reducir transparencia<br><span class="faint" style="font-size:12px">Cristal opaco sin desenfoque, para equipos con GPU limitada.</span></span><input type="checkbox" id="uiNoGlass" ${ui.noGlass ? "checked" : ""}></label>
    <label class="hstack" style="justify-content:space-between"><span>Reducir movimiento<br><span class="faint" style="font-size:12px">También se activa solo si Windows lo pide.</span></span><input type="checkbox" id="uiReduce" ${ui.reduceMotion ? "checked" : ""}></label>
    <label class="hstack" style="justify-content:space-between"><span>Otto discreto<br><span class="faint" style="font-size:12px">Sin contador de avisos. Otto solo habla si lo pulsas.</span></span><input type="checkbox" id="uiOttoQuiet" ${ui.ottoQuiet ? "checked" : ""}></label>
    <div class="hstack"><a class="btn" href="#economy-resumen" data-act="editDashGo">Personalizar dashboard</a></div>`)}</div>`;
}
function setCats() {
  const roots = S.categories.filter((c) => !c.parent && !c.archived);
  return `<div class="bento">${P("c9 solid", `<div class="hstack"><input class="input" id="newCat" placeholder="Nueva categoría" style="max-width:240px"><select class="input" id="newCatParent" style="max-width:220px"><option value="">Sin categoría padre</option>${roots.map((c) => `<option value="${c.id}">Dentro de ${esc(c.name)}</option>`).join("")}</select><select class="input" id="newCatDomain" style="max-width:140px"><option value="expense">Gasto</option><option value="income">Ingreso</option></select><button class="btn primary" data-act="addCat">Añadir</button></div>
  <table><thead><tr><th>Nombre</th><th>Tipo</th><th class="r">Movimientos</th><th></th></tr></thead><tbody>${roots.map((c) => [c, ...S.categories.filter((x) => x.parent === c.id && !x.archived)]).flat().map((c) => { const n = S.tx.filter((t) => t.cat === c.id).length; return `<tr><td style="padding-left:${c.parent ? 30 : 8}px"><span class="hstack" style="flex-wrap:nowrap"><span class="swatch" style="background:${CAT_COLOR[c.parent || c.id] || "var(--faint)"}"></span><input class="input" data-catname="${c.id}" value="${esc(c.name)}" style="max-width:260px;background:transparent;border-color:transparent"></span></td><td class="muted">${c.domain === "income" ? "Ingreso" : "Gasto"}</td><td class="r num muted">${n}</td><td class="r"><button class="icon-btn" data-act="archCat" data-id="${c.id}">${n ? "Archivar" : "Eliminar"}</button></td></tr>`; }).join("")}</tbody></table>
  <div class="note">Renombrar no cambia importes ni fechas. Una categoría con movimientos no se borra: se archiva y su historial se conserva.</div>
  ${S.categories.some((c) => c.archived) ? `<div class="faint" style="font-size:12px">Archivadas: ${S.categories.filter((c) => c.archived).map((c) => esc(c.name)).join(", ")}</div>` : ""}`)}</div>`;
}
function setAI() {
  const st = S.ai.status;
  return `<div class="bento">${P("c7 solid", `<div class="form-grid">
    <div class="field"><label for="aiEngine">Motor</label><select class="input" id="aiEngine"><option selected>Ollama</option><option disabled>llama.cpp (fase 7)</option></select></div>
    <div class="field"><label for="aiEndpoint">Dirección del motor</label><input class="input mono" id="aiEndpoint" value="${esc(S.ai.endpoint)}"></div>
    <div class="field"><label for="aiModel">Modelo</label><select class="input" id="aiModel">${(st === "on" ? ["llama3.1:8b", "qwen2.5:7b", "mistral:7b"] : [S.ai.model]).map((m) => `<option ${S.ai.model === m ? "selected" : ""}>${m}</option>`).join("")}</select></div>
    <div class="field"><label for="aiTemp">Temperatura <b class="num">${S.ai.temperature}</b></label><input type="range" id="aiTemp" min="0" max="1" step="0.1" value="${S.ai.temperature}"></div></div>
    <div class="hstack"><button class="btn primary" data-act="aiDetect">Detectar motor</button><button class="btn" data-act="aiSimOn">Simular motor disponible</button><span class="hstack" style="gap:6px"><span class="status-dot ${st === "on" ? "on" : st === "off" ? "off" : st === "wait" ? "wait" : ""}"></span>${{ on: "Ollama responde · 3 modelos (simulado)", off: "No responde en " + esc(S.ai.endpoint) + ". La app funciona igual sin IA.", wait: "Comprobando…", unknown: "Sin comprobar" }[st]}</span></div>
    <div class="note">Nunca se descarga un modelo sin tu permiso.</div>`)}
  ${P("c5", `${PH("Privacidad", "", "ai")}${[["Envío a APIs externas", "Bloqueado"], ["SQL generado por el modelo", "Bloqueado"], ["Acceso a archivos", "Bloqueado"], ["Consultas", S.ai.readOnly ? "Solo lectura" : "Lectura + propuestas"], ["Registro de datos usados", "Activado"]].map(([a, b]) => `<div class="hstack" style="justify-content:space-between;padding:4px 0"><span>${a}</span><span class="pill ${b === "Lectura + propuestas" ? "warn" : "pos"}">${b}</span></div>`).join("")}`)}</div>`;
}
function setData() {
  return `<div class="bento">${P("c6", `${PH("Copias de seguridad")}${[["Automática diaria", `<span class="pill pos">Activa · 30 copias</span>`], ["Antes de cada migración", `<span class="pill pos">Siempre</span>`], ["Última copia", `<span class="num muted">${S.lastBackup || "26 nov 2026, 09:00"}</span>`], ["Ubicación", `<span class="mono muted" style="font-size:12px">Documentos\\PersonalOS\\Backups</span>`]].map(([a, b]) => `<div class="hstack" style="justify-content:space-between">${a}${b}</div>`).join("")}<div class="hstack"><button class="btn primary" data-act="backupNow">Crear copia ahora</button><button class="btn" data-act="restore">Restaurar…</button></div>`)}
  ${P("c6", `${PH("Cifrado local")}<label class="hstack"><input type="checkbox" id="encToggle" ${S.encrypt ? "checked" : ""}> Cifrar copias de seguridad y fotos de progreso</label><div class="note warn">Si olvidas la contraseña, los datos cifrados no se pueden recuperar.</div>`)}
  ${P("c6", `${PH("Exportar e importar")}<p class="muted" style="margin:0">Exporta todo a un archivo .posbackup (base de datos, fotos y manifiesto) o a CSV por tabla.</p><div class="hstack"><button class="btn" data-act="exportJson">Copiar datos como JSON</button><button class="btn" data-act="importCsv">Importar movimientos</button></div>`)}
  ${P("c6", `${PH("Reiniciar mis datos")}<p class="muted" style="margin:0">Borra todos tus movimientos, cuentas, presupuestos, checklist, cartera y dietas, y Otto te guía desde el principio. Se mantienen tu perfil, tu contraseña, la nube y tus ajustes.</p><div class="hstack"><button class="btn danger" data-act="resetAll">Reiniciar mis datos</button>${S.demo ? `<button class="btn" data-act="resetDemo">Volver a los datos de ejemplo</button>` : ""}</div>`)}
  ${P("c6", `${PH("Modo DEMO")}<label class="hstack"><input type="checkbox" id="demoToggle" ${S.demo ? "checked" : ""}> Mostrar el banner DEMO</label><p class="muted" style="margin:0">El banner te recuerda que estás viendo datos de ejemplo.</p>`)}</div>`;
}

/* ================= modales ================= */
function modal(title, body, foot, wide) {
  $("#layer").innerHTML = `<div class="modal-back" data-act="closeBg"><div class="modal glass ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2 style="font-size:16px">${esc(title)}</h2><button class="icon-btn" data-act="close" aria-label="Cerrar">✕</button></div><div class="modal-body">${body}</div><div class="modal-foot">${foot}</div></div></div>`;
  const f = $("#layer input, #layer select"); if (f) f.focus();
}
function closeModal() { $("#layer").innerHTML = ""; }
let lastConsumed = null, lastPhoto = null;
function toast(t, act) { const el = document.createElement("div"); el.className = "toast glass solid"; el.textContent = t; if (act) { const b = document.createElement("button"); b.className = "btn sm"; b.style.marginLeft = "10px"; b.textContent = "Deshacer"; b.dataset.act = act; b.addEventListener("click", () => el.remove()); el.appendChild(b); } $("#toasts").appendChild(el); setTimeout(() => el.remove(), act ? 6000 : 3200); }
function catOptions(domain, sel) { return S.categories.filter((c) => !c.archived && (!domain || c.domain === domain)).map((c) => `<option value="${c.id}" ${sel === c.id ? "selected" : ""}>${c.parent ? "— " : ""}${esc(c.name)}</option>`).join(""); }
function accOptions(sel, kinds) { return S.accounts.filter((a) => !kinds || kinds.includes(a.kind)).map((a) => `<option value="${a.id}" ${sel === a.id ? "selected" : ""}>${esc(a.name)}</option>`).join(""); }
function txModal(t) {
  const e = t || { kind: "expense", amount: 0, date: TODAY, account: "acc_cc", cat: "c_sup", desc: "", tags: [] };
  modal(t ? "Editar movimiento" : "Nuevo movimiento", `<div class="seg" id="mKindSeg">${Object.entries(TX_LABEL).map(([k, l]) => `<button type="button" class="${e.kind === k ? "on" : ""}" data-kind="${k}">${l}</button>`).join("")}</div>
    <div class="form-grid"><div class="field"><label for="mAmount">Importe (€)</label><input class="input num" id="mAmount" type="number" step="0.01" min="0" value="${(e.amount / 100).toFixed(2)}"></div>
    <div class="field"><label for="mDate">Fecha</label><input class="input" id="mDate" type="date" value="${e.date}"></div>
    <div class="field"><label for="mAcc">Cuenta</label><select class="input" id="mAcc">${accOptions(e.account)}</select></div>
    <div class="field" id="mToWrap"><label for="mTo">Cuenta destino</label><select class="input" id="mTo">${accOptions(e.to)}</select></div>
    <div class="field" id="mCatWrap"><label for="mCat">Categoría › subcategoría</label><select class="input" id="mCat">${catOptions(null, e.cat)}</select></div>
    <div class="field full"><label for="mDesc">Descripción</label><input class="input" id="mDesc" value="${esc(e.desc)}"></div>
    <div class="field full"><label for="mTags">Etiquetas (separadas por comas)</label><input class="input" id="mTags" value="${esc(e.tags.join(", "))}"></div></div><div id="mErr"></div><input type="hidden" id="mKind" value="${e.kind}"><input type="hidden" id="mId" value="${t ? t.id : ""}">`,
    `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="saveTx">${t ? "Guardar cambios" : "Registrar"}</button>`);
  syncKind();
}
function syncKind() { const k = $("#mKind").value, tr = ["transfer", "saving", "investment", "debt"].includes(k); $("#mToWrap").hidden = !tr; $("#mCatWrap").hidden = tr; }
function purchaseModal(prefill) {
  const rows = prefill || [{ fid: "f_pollo", g: 600, price: 479 }, { fid: "f_broc", g: 500, price: 150 }, { fid: "f_yogur", g: 500, price: 230 }];
  window._pRows = rows.map((r) => ({ ...r }));
  modal("Registrar compra alimentaria", `<div class="form-grid"><div class="field"><label for="pShop">Tienda</label><input class="input" id="pShop" value="Mercadona"></div><div class="field"><label for="pAcc">Pagado desde</label><select class="input" id="pAcc">${accOptions("acc_cc", ["liquid"])}</select></div><div class="field"><label for="pDate">Fecha</label><input class="input" id="pDate" type="date" value="${TODAY}"></div><div class="field"><label for="pLoc">Guardar en</label><select class="input" id="pLoc"><option>Nevera</option><option>Despensa</option><option>Congelador</option></select></div></div>
    <div id="pRows"></div><button class="btn sm" data-act="pAdd" style="align-self:flex-start">+ Producto</button>
    <div class="note" id="pSummary"></div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="pSave">Confirmar compra</button>`, true);
  drawPRows();
}
function drawPRows() {
  $("#pRows").innerHTML = `<table><thead><tr><th>Producto</th><th class="r">Cantidad (g)</th><th class="r">Precio pagado (€)</th><th class="r">€/kg</th><th></th></tr></thead><tbody>${window._pRows.map((r, i) => `<tr><td><select class="input" data-prow="${i}" data-f="fid">${S.foods.map((f) => `<option value="${f.id}" ${f.id === r.fid ? "selected" : ""}>${esc(f.name)}</option>`).join("")}</select></td><td class="r"><input class="input num" type="number" value="${r.g}" data-prow="${i}" data-f="g" style="width:90px"></td><td class="r"><input class="input num" type="number" step="0.01" value="${(r.price / 100).toFixed(2)}" data-prow="${i}" data-f="price" style="width:90px"></td><td class="r num muted">${r.g ? Fmt.money(Math.round((r.price * 1000) / r.g)) : "—"}</td><td><button class="icon-btn" data-act="pDel" data-i="${i}">✕</button></td></tr>`).join("")}</tbody></table>`;
  const tot = sum(window._pRows, (r) => r.price);
  $("#pSummary").innerHTML = `Al confirmar, en una sola operación: <b>1 gasto de ${Fmt.money(tot)}</b> en Alimentación › Supermercado, <b>${window._pRows.length} lotes</b> en la despensa con su precio de compra y actualización del presupuesto de Alimentación.`;
}

/* ================= paleta de búsqueda ================= */
function openPalette() {
  $("#layer").innerHTML = `<div class="modal-back" data-act="closeBg"><div class="modal palette glass" role="dialog" aria-label="Pregúntale a Otto"><input id="palIn" placeholder="Pregúntale a Otto o busca una pantalla, movimiento, receta…" autocomplete="off"><div class="pal-list" id="palList"></div></div></div>`;
  const inp = $("#palIn"); inp.focus(); let sel = 0, items = [];
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    const pages = NAV.flatMap((n) => n.sub ? n.sub.map(([k, l]) => ({ t: n.label + " › " + l, k: "Pantalla", go: () => go(n.id, k) })) : [{ t: n.label, k: "Pantalla", go: () => go(n.id) }]);
    const txs = S.tx.slice(0, 400).map((t) => ({ t: t.desc + " · " + Fmt.money(t.amount) + " · " + dateLabel(t.date), k: "Movimiento", go: () => { go("economy", "movimientos"); txFilter.q = t.desc; render(); } }));
    const foods = S.foods.map((f) => ({ t: f.name, k: "Alimento", go: () => { foodQ = f.name; go("nutrition", "alimentos"); render(); } }));
    const recs = S.recipes.map((r) => ({ t: r.name, k: "Receta", go: () => { recipeSel = r.id; go("nutrition", "recetas"); render(); } }));
    const acts = [{ t: "Nuevo movimiento", k: "Acción", go: () => txModal() }, { t: "Registrar compra alimentaria", k: "Acción", go: () => purchaseModal() }, { t: "Cambiar a tema oscuro", k: "Acción", go: () => setTheme("dark") }, { t: "Cambiar a tema claro", k: "Acción", go: () => setTheme("light") }];
    const all = [...acts, ...pages, ...recs, ...foods, ...txs], raw = inp.value.trim();
    const ask = raw.length > 2 ? [{ t: `Preguntar a Otto: «${raw}»`, k: "Otto", go: () => { go("ai"); setTimeout(() => askAI(raw), 0); } }] : [];
    items = (q ? [...ask, ...all.filter((x) => x.t.toLowerCase().includes(q))] : [...acts, ...pages]).slice(0, 12); sel = 0;
    $("#palList").innerHTML = items.map((x, i) => `<div class="pal-item ${i === sel ? "on" : ""}" data-pi="${i}">${esc(x.t)}<span class="k">${x.k}</span></div>`).join("") || `<div class="empty">Sin resultados</div>`;
  };
  const pick = (i) => { const it = items[i]; closeModal(); if (it) it.go(); };
  inp.addEventListener("input", draw);
  inp.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = clamp(sel + (e.key === "ArrowDown" ? 1 : -1), 0, items.length - 1); $$(".pal-item").forEach((x, i) => x.classList.toggle("on", i === sel)); } if (e.key === "Enter") pick(sel); });
  $("#palList").addEventListener("click", (e) => { const it = e.target.closest("[data-pi]"); if (it) pick(+it.dataset.pi); });
  draw();
}

/* ================= tema ================= */
function themePref() { try { return localStorage.getItem("pos-theme") || "system"; } catch (e) { return "system"; } }
function setTheme(t) { const r = document.documentElement; r.classList.add("theme-anim"); setTimeout(() => r.classList.remove("theme-anim"), 700); try { localStorage.setItem("pos-theme", t); } catch (e) {} applyTheme(); render(); }
function applyTheme() { const t = themePref(); if (t === "system") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; $$("#themeSeg button").forEach((b) => b.classList.toggle("on", b.dataset.themeSet === t)); }

/* ================= foto del plato ================= */
function pickImage(cb) {
  let inp = $("#photoIn");
  if (!inp) { inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.id = "photoIn"; inp.hidden = true; document.body.appendChild(inp); }
  inp.onchange = () => { const f = inp.files[0]; if (!f) return; const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => { const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); inp.value = ""; cb(c.toDataURL("image/jpeg", 0.82), f); };
    img.onerror = () => { toast("No se pudo leer esa imagen"); inp.value = ""; }; img.src = url; };
  inp.click();
}
let _scan = null;
function plateModal(src, slot) {
  const h = OttoClock.now().getHours(); slot = slot || SLOTS.find((s) => { const m = Nutri.mealAt(S, TODAY, s); return !(m && (m.consumed || m.out)); }) || (h < 12 ? "Desayuno" : h < 17 ? "Comida" : "Cena");
  const rid = Nutri.planned(S, TODAY, slot), r = rid && S.recipes.find((x) => x.id === rid);
  /* Sin modelo de visión en el prototipo: la propuesta parte de lo planificado para esa comida (una ración). */
  const rows = r ? r.items.map(([fid, g]) => ({ fid, g: Math.max(5, Math.round(g / r.servings / 5) * 5) })) : [];
  _scan = { src, rows };
  const ai = S.ai.status === "on";
  modal("Qué lleva tu plato", `<div class="scan scanning" id="scanBox"><div class="vstack" style="gap:8px"><div class="scan-photo"><img id="scanImg" src="${src}" alt="Foto del plato"><div class="scan-none">${icon("camera")}<span>Sin foto: la comida se guardará igual</span></div><div class="scan-beam"></div><div class="scan-tiles glass ultra" id="scanTiles"></div></div><div class="hstack" style="justify-content:center"><button class="btn sm" data-act="scanChange">Cambiar foto</button><button class="btn sm ghost" data-act="scanNoPhoto">Quitar foto</button></div></div>
    <div class="vstack" style="gap:10px;min-width:0"><div class="hstack" style="justify-content:space-between"><span class="eyebrow" style="--c:var(--ai)">${ai ? "Detectado por " + esc(S.ai.model) : "Propuesta de ejemplo"}</span><span class="pill ${ai ? "" : "est"}">${ai ? "Revisa los gramos" : "Sin modelo de visión"}</span></div>
      <div class="vstack" id="scanRows" style="gap:0"><div class="scan-wait"><span class="dot"></span>Analizando la foto…</div></div>
      <div class="hstack" style="flex-wrap:nowrap"><select class="input" id="scanFood" style="flex:1;border-radius:999px">${S.foods.map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join("")}</select><button class="btn sm" data-act="scanAdd">+ Ingrediente</button></div>
      <div class="form-grid"><div class="field"><label for="scanSlot">Comida</label><select class="input" id="scanSlot">${SLOTS.map((s) => `<option ${s === slot ? "selected" : ""}>${s}</option>`).join("")}</select></div><label class="hstack" style="align-self:end;gap:8px;font-size:13px"><input type="checkbox" id="scanPantry" checked> Descontar de la despensa</label></div>
      <div id="scanErr"></div>
      <div class="faint" style="font-size:12px">${ai ? "" : "Este prototipo no lleva modelo de visión, así que la lista parte de lo que tenías planificado. "}En la app, el modelo de visión local (vía Ollama) mira la foto, propone ingredientes y gramos, y los busca en tu base de alimentos; las calorías y macros salen de tu base, no del modelo. La foto no sale de tu PC.</div></div></div>`,
    `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="scanOk">Registrar comida</button>`, true);
  const go = () => { $("#scanBox")?.classList.remove("scanning"); drawScan(true); };
  if (document.documentElement.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches) go(); else setTimeout(go, 1400);
}
function drawScan(rows) {
  if (!_scan || !$("#scanTiles")) return;
  const tot = _scan.rows.reduce((t, r) => Nutri.add(t, Nutri.ofFood(S, r.fid, r.g || 0)), Nutri.zero());
  $("#scanTiles").innerHTML = [["Energía", nf(tot.kcal) + " kcal"], ["Carbos", nf(tot.c) + " g"], ["Grasas", nf(tot.f) + " g"], ["Proteína", nf(tot.p) + " g"]].map(([l, v]) => `<div><span>${l}</span><b class="num">${v}</b></div>`).join("");
  if (rows) $("#scanRows").innerHTML = _scan.rows.length ? _scan.rows.map((r, i) => { const v = Nutri.ofFood(S, r.fid, r.g); return `<div class="scan-row" style="--i:${i}"><span style="flex:1;min-width:0"><b style="font-weight:550">${esc(Nutri.food(S, r.fid).name)}</b><div class="faint num" style="font-size:12px" data-scankcal="${i}">${nf(v.kcal)} kcal</div></span><input class="input num" type="number" min="0" step="5" value="${r.g}" data-scan="${i}" aria-label="Gramos de ${esc(Nutri.food(S, r.fid).name)}"><span class="faint">g</span><button class="icon-btn" data-act="scanDel" data-i="${i}" aria-label="Quitar">✕</button></div>`; }).join("") : `<div class="empty">Añade lo que lleva el plato.</div>`;
}

/* ================= acciones ================= */
const ACT = {
  close: closeModal, closeBg: (el, e) => { if (e.target === el) closeModal(); },
  layout: (el) => { layouts().active = el.dataset.v; commit(); },
  editDash: () => { editing = !editing; if (!editing) save(); render(); },
  editDashGo: () => { editing = true; setTimeout(() => render(), 0); },
  wsize: (el) => { const L = layouts(), w = L.views[L.active][+el.dataset.i], ix = SIZES.indexOf(w[1]); w[1] = SIZES[clamp((ix < 0 ? 3 : ix) + +el.dataset.d, 0, SIZES.length - 1)]; commit(); },
  allocMode: (el) => { S.allocMode = el.dataset.v; commit(el.dataset.v === "prop" ? "Al mover una partida, las demás se compensan" : "Modo libre: puedes superar o no llegar al 100 %"); },
  lock: (el) => { S.allocLocks = S.allocLocks || {}; S.allocLocks[el.dataset.id] = !S.allocLocks[el.dataset.id]; commit(); },
  pickStrat: (el) => { S.activeStrategy = el.dataset.id; commit("Estrategia activa cambiada"); },
  foodView: (el) => { foodView = el.dataset.v; render(); },
  wdel: (el) => { const L = layouts(); L.views[L.active].splice(+el.dataset.i, 1); commit("Widget quitado de la vista"); },
  addWidget: () => { const L = layouts(), used = L.views[L.active].map((x) => x[0]); const free = Object.keys(WIDGETS).filter((k) => !used.includes(k)); modal("Añadir widget", free.length ? `<div class="vstack">${free.map((k) => `<button class="btn" data-act="addW" data-k="${k}" style="justify-content:space-between">${WIDGETS[k].title}<span class="faint">${["", "S", "M", "L"][WIDGETS[k].size]}</span></button>`).join("")}</div>` : `<div class="empty">Ya tienes todos los widgets en esta vista</div>`, `<button class="btn" data-act="close">Cerrar</button>`); },
  addW: (el) => { const L = layouts(); L.views[L.active].push([el.dataset.k, WIDGETS[el.dataset.k].size]); closeModal(); commit("Widget añadido"); },
  saveViewAs: () => modal("Guardar como vista nueva", `<div class="field"><label for="vName">Nombre de la vista</label><input class="input" id="vName" placeholder="Por ejemplo: Revisión semanal"></div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="saveView">Guardar</button>`),
  saveView: () => { const n = $("#vName").value.trim(); if (!n) return; const L = layouts(); L.views[n] = L.views[L.active].map((x) => [...x]); L.active = n; closeModal(); commit("Vista «" + n + "» guardada"); },
  nwStep: (el) => { nwStep = el.dataset.v; render(); },
  newTx: () => txModal(),
  editTx: (el) => txModal(S.tx.find((t) => t.id === el.dataset.id)),
  dupTx: (el) => { const t = S.tx.find((x) => x.id === el.dataset.id); const c = { ...t, id: uid("tx_"), date: TODAY, tags: [...t.tags] }; S.tx.unshift(c); commit("Movimiento duplicado con fecha de hoy"); },
  delTx: (el) => { const t = S.tx.find((x) => x.id === el.dataset.id); modal("Eliminar movimiento", `<p style="margin:0">¿Eliminar «${esc(t.desc)}» de ${Fmt.money(t.amount)} del ${dateLabel(t.date)}? Los saldos y presupuestos se recalcularán.</p>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="delTxOk" data-id="${t.id}" style="background:var(--neg);border-color:var(--neg)">Eliminar</button>`); },
  delTxOk: (el) => { S.tx = S.tx.filter((x) => x.id !== el.dataset.id); closeModal(); commit("Movimiento eliminado"); },
  saveTx: () => {
    const amount = Math.round(parseFloat($("#mAmount").value || "0") * 100), kind = $("#mKind").value, tr = ["transfer", "saving", "investment", "debt"].includes(kind);
    const desc = $("#mDesc").value.trim();
    const err = !amount || amount < 0 ? "Introduce un importe mayor que 0." : !desc ? "Añade una descripción." : tr && $("#mTo").value === $("#mAcc").value ? "La cuenta destino debe ser distinta de la de origen." : "";
    if (err) { $("#mErr").innerHTML = `<div class="note neg">${err}</div>`; return; }
    const id = $("#mId").value, t0 = { id: id || uid("tx_"), kind, amount, date: $("#mDate").value, account: $("#mAcc").value, to: tr ? $("#mTo").value : undefined, cat: tr ? null : $("#mCat").value, desc, tags: $("#mTags").value.split(",").map((x) => x.trim()).filter(Boolean), sign: kind === "extraordinary" ? -1 : undefined };
    const t = t0;
    if (!ottoGate(t, id, "#mErr")) return;
    if (id) S.tx[S.tx.findIndex((x) => x.id === id)] = t; else S.tx.unshift(t);
    S.tx.sort((a, b) => b.date.localeCompare(a.date)); closeModal(); commit(id ? "Movimiento actualizado" : "Movimiento registrado");
  },
  allocScope: (el) => { allocScope = el.dataset.v; render(); },
  normalize: () => { const st = S.strategies.find((x) => x.id === S.activeStrategy); st.targets = normalizeBp(st.targets); commit("Distribución normalizada a 100 %"); },
  normalizeWealth: () => { S.wealthStrategy.targets = normalizeBp(S.wealthStrategy.targets); commit("Distribución normalizada a 100 %"); },
  newStrategy: () => { const st = S.strategies.find((x) => x.id === S.activeStrategy); const c = { id: uid("st_"), name: st.name + " (copia)", scope: "income", targets: { ...st.targets } }; S.strategies.push(c); S.activeStrategy = c.id; commit("Estrategia duplicada: ajústala y compárala"); },
  addBucket: () => modal("Nueva partida", `<div class="field"><label for="bName">Nombre</label><input class="input" id="bName" placeholder="Por ejemplo: Viajes"></div><div class="field"><label for="bCat">Se alimenta de la categoría</label><select class="input" id="bCat">${catOptions("expense")}</select></div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="addBucketOk">Añadir</button>`),
  addBucketOk: () => { const n = $("#bName").value.trim(); if (!n) return; const cat = $("#bCat").value; S.buckets.forEach((b) => { b.map = b.map.filter((m) => m !== cat); }); S.buckets.push({ id: uid("b_"), name: n, color: "var(--ai)", map: [cat] }); closeModal(); commit("Partida añadida con 0 %"); },
  newBudget: () => modal("Nuevo presupuesto mensual", `<div class="form-grid"><div class="field"><label for="nbCat">Categoría</label><select class="input" id="nbCat">${S.categories.filter((c) => !c.parent && c.domain === "expense" && !S.budgets.some((b) => b.cat === c.id)).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></div><div class="field"><label for="nbAmt">Importe (€)</label><input class="input num" id="nbAmt" type="number" value="100"></div><div class="field"><label for="nbPer">Periodo</label><select class="input" id="nbPer"><option>Mensual</option><option>Personalizado (fechas)</option></select></div><div class="field"><label for="nbAl">Avisar al llegar al (%)</label><input class="input num" id="nbAl" type="number" value="85"></div></div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="newBudgetOk">Crear</button>`),
  newBudgetOk: () => { const c = $("#nbCat").value; if (!c) { closeModal(); return; } S.budgets.push({ cat: c, amount: Math.round(+$("#nbAmt").value * 100), alert: +$("#nbAl").value }); closeModal(); commit("Presupuesto creado"); },
  clockSet: () => { const v = $("#clockIn")?.value; const d = v ? new Date(v) : null; if (!d || isNaN(d)) { toast("Pon una fecha y hora válidas"); return; } OttoClock.set(d); save(); location.reload(); },
  clockReset: () => { OttoClock.reset(); save(); location.reload(); },
  simH: (el) => { sim.horizon = +el.dataset.v; render(); },
  simReset: () => { sim = simDefaults(); render(); },
  newAccount: () => modal("Nueva cuenta o activo", `<div class="form-grid"><div class="field"><label for="naName">Nombre</label><input class="input" id="naName"></div><div class="field"><label for="naKind">Tipo</label><select class="input" id="naKind">${Object.entries(KIND_LABEL).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></div><div class="field"><label for="naBal">Saldo o valor inicial (€)</label><input class="input num" id="naBal" type="number" value="0"></div></div><div class="faint" style="font-size:12px">Para deudas, introduce el importe pendiente; se guardará en negativo.</div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="newAccountOk">Crear</button>`),
  newAccountOk: () => { const n = $("#naName").value.trim(); if (!n) return; const k = $("#naKind").value; let v = Math.round(+$("#naBal").value * 100); if (k === "liability") v = -Math.abs(v); S.accounts.push({ id: uid("acc_"), name: n, kind: k, opening: v }); closeModal(); commit("Cuenta creada"); },
  newValuation: () => modal("Registrar valoración", `<div class="form-grid"><div class="field"><label for="nvAcc">Activo</label><select class="input" id="nvAcc">${accOptions(null, ["investment", "other"])}</select></div><div class="field"><label for="nvDate">Fecha</label><input class="input" id="nvDate" type="date" value="${TODAY}"></div><div class="field"><label for="nvVal">Valor (€)</label><input class="input num" id="nvVal" type="number"></div></div><div class="note">Una valoración no mueve dinero: no crea ingresos ni gastos.</div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="newValOk">Guardar</button>`),
  newValOk: () => { const v = +$("#nvVal").value; if (!v) return; S.valuations.push({ account: $("#nvAcc").value, date: $("#nvDate").value, value: Math.round(v * 100) }); closeModal(); commit("Valoración registrada"); },
  importCsv: () => modal("Importar movimientos (CSV o Excel)", `<div class="field"><label for="csvFile">Archivo</label><input class="input" id="csvFile" type="file" accept=".csv,.txt"></div><div class="field"><label for="csvText">O pega el contenido CSV</label><textarea class="input mono" id="csvText" rows="5">fecha;descripcion;importe
2026-11-24;Mercadona;-54,30
2026-11-20;Cine;-18,00
2026-11-25;Bizum de Laura;25,00</textarea></div><div id="csvPrev"></div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn" data-act="csvPreview">Vista previa</button><button class="btn primary" data-act="csvImport" disabled id="csvGo">Importar</button>`, true),
  csvPreview: () => {
    const lines = $("#csvText").value.trim().split(/\r?\n/), sep = lines[0].includes(";") ? ";" : ",", headers = lines[0].split(sep);
    const rows = lines.slice(1).map((l) => l.split(sep));
    const guess = (re) => Math.max(0, headers.findIndex((h) => re.test(h.toLowerCase())));
    const map = { date: guess(/fecha|date/), desc: guess(/desc|concepto|detalle/), amount: guess(/importe|amount|cantidad/) };
    const parsed = rows.map((r) => { const a = Math.round(parseFloat((r[map.amount] || "0").replace(/\./g, "").replace(",", ".")) * 100); const date = (r[map.date] || "").trim(), desc = (r[map.desc] || "").trim(); const dup = S.tx.find((t) => t.date === date && t.amount === Math.abs(a) && t.desc.toLowerCase() === desc.toLowerCase()); return { date, desc, amount: a, dup: !!dup, ok: /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(a) }; });
    window._csv = parsed;
    $("#csvPrev").innerHTML = `<h3>Correspondencia de columnas</h3><div class="form-grid">${[["date", "Fecha"], ["desc", "Descripción"], ["amount", "Importe"]].map(([k, l]) => `<div class="field"><label>${l}</label><select class="input" disabled>${headers.map((h, i) => `<option ${map[k] === i ? "selected" : ""}>${esc(h)}</option>`).join("")}</select></div>`).join("")}</div>
      <table><thead><tr><th>Fecha</th><th>Descripción</th><th class="r">Importe</th><th>Estado</th></tr></thead><tbody>${parsed.map((p) => `<tr><td class="num">${esc(p.date)}</td><td>${esc(p.desc)}</td><td class="r num ${p.amount < 0 ? "neg" : "pos"}">${Fmt.money(p.amount)}</td><td>${!p.ok ? `<span class="pill neg">Error de formato</span>` : p.dup ? `<span class="pill warn">Posible duplicado · se omitirá</span>` : `<span class="pill pos">Nuevo</span>`}</td></tr>`).join("")}</tbody></table>`;
    $("#csvGo").disabled = !parsed.some((p) => p.ok && !p.dup);
  },
  csvImport: () => { const ok = (window._csv || []).filter((p) => p.ok && !p.dup); ok.forEach((p) => S.tx.unshift({ id: uid("tx_"), date: p.date, kind: p.amount < 0 ? "expense" : "income", amount: Math.abs(p.amount), account: "acc_cc", cat: p.amount < 0 ? "c_oci" : "c_ext", desc: p.desc, tags: ["importado"] })); S.tx.sort((a, b) => b.date.localeCompare(a.date)); closeModal(); commit(`${ok.length} movimientos importados. Revisa sus categorías.`); },
  purchase: () => purchaseModal(),
  purchaseFromList: () => { const need = Nutri.planNeeds(S); const rows = Object.entries(need).map(([fid, g]) => ({ fid, g, stock: Nutri.stock(S, fid) })).filter((x) => x.g > x.stock && $(`[data-shop="${x.fid}"]`)?.checked).map((x) => { const buy = Math.ceil((x.g - x.stock) / 50) * 50; return { fid: x.fid, g: buy, price: Math.round((Nutri.food(S, x.fid).priceKg * buy) / 1000) }; }); purchaseModal(rows); },
  pAdd: () => { window._pRows.push({ fid: S.foods[0].id, g: 100, price: Math.round(S.foods[0].priceKg / 10) }); drawPRows(); },
  pDel: (el) => { window._pRows.splice(+el.dataset.i, 1); drawPRows(); },
  pSave: () => {
    const rows = window._pRows.filter((r) => r.g > 0); if (!rows.length) return;
    const op = uid("op_"), date = $("#pDate").value, total = sum(rows, (r) => r.price);
    S.tx.unshift({ id: uid("tx_"), operation: op, date, kind: "expense", amount: total, account: $("#pAcc").value, cat: "c_sup", desc: $("#pShop").value || "Compra", tags: ["compra", "despensa"] });
    rows.forEach((r) => { S.inventory.push({ id: uid("l"), operation: op, food: r.fid, qty: r.g, unit: "g", cost: Math.round((r.price * 1000) / r.g), bought: date, expires: addDays(date, 7), loc: $("#pLoc").value }); });
    S.tx.sort((a, b) => b.date.localeCompare(a.date)); closeModal(); commit(`Compra registrada: 1 gasto de ${Fmt.money(total)} y ${rows.length} lotes en la despensa`);
  },
  /* quitar un consumo marcado sin querer: devuelve a la despensa lo que se descontó */
  unconsume: (el) => {
    const m = S.meals.find((x) => x.id === el.dataset.id); if (!m || m.out) return;
    for (const [lid, g] of m.taken || []) { const l = S.inventory.find((x) => x.id === lid); if (l) l.qty += g; }
    if (m.fromPlan) S.meals = S.meals.filter((x) => x !== m); else { m.consumed = false; delete m.taken; }
    closeModal(); commit("Consumo quitado. La despensa vuelve a como estaba.");
  },
  unconsumeLast: () => { if (lastConsumed) ACT.unconsume({ dataset: { id: lastConsumed } }); lastConsumed = null; },
  consume: (el) => {
    const m = S.meals.find((x) => x.id === el.dataset.id), need = {};
    for (const it of m.items) { if (it.recipe) { const r = S.recipes.find((x) => x.id === it.recipe); for (const [fid, g] of r.items) need[fid] = (need[fid] || 0) + (g / r.servings) * it.qty; } else need[it.food] = (need[it.food] || 0) + it.qty; }
    const missing = [], taken = [];
    for (const fid in need) { let rest = need[fid]; for (const l of S.inventory.filter((x) => x.food === fid && x.qty > 0).sort((a, b) => a.bought.localeCompare(b.bought))) { const take = Math.min(l.qty, rest), was = l.qty; l.qty = Math.round(l.qty - take); rest -= take; if (was !== l.qty) taken.push([l.id, was - l.qty]); if (rest <= 0) break; } if (rest > 0.5) missing.push(Nutri.food(S, fid).name); }
    m.consumed = true; m.taken = taken; save(); render(); lastConsumed = m.id; toast(missing.length ? `Consumo registrado. Sin existencias de: ${missing.join(", ")}` : "Consumo registrado y despensa actualizada.", "unconsumeLast");
  },
  saveTemplate: (el) => { const m = S.meals.find((x) => x.id === el.dataset.id); toast("Plantilla «" + m.slot + " habitual» guardada"); },
  addMeal: () => modal("Añadir a una comida de hoy", `<div class="form-grid"><div class="field"><label for="amSlot">Comida</label><select class="input" id="amSlot">${SLOTS.map((s) => `<option>${s}</option>`).join("")}</select></div><div class="field"><label for="amWhat">Alimento o receta</label><select class="input" id="amWhat">${S.recipes.map((r) => `<option value="r:${r.id}">Receta · ${esc(r.name)}</option>`).join("")}${S.foods.map((f) => `<option value="f:${f.id}">${esc(f.name)}</option>`).join("")}</select></div><div class="field"><label for="amQty">Cantidad (g o raciones)</label><input class="input num" id="amQty" type="number" value="1"></div></div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="addMealOk">Añadir</button>`),
  addMealOk: () => { const [t, id] = $("#amWhat").value.split(":"), q = +$("#amQty").value, slot = $("#amSlot").value; let m = S.meals.find((x) => x.date === TODAY && x.slot === slot && !x.consumed); if (!m) { m = { id: uid("m"), date: TODAY, slot, items: [], consumed: false }; S.meals.push(m); } m.items.push(t === "r" ? { recipe: id, qty: q } : { food: id, qty: q < 5 ? 100 : q }); closeModal(); go("nutrition", "hoy"); commit("Añadido a " + slot); },
  pickRecipe: (el) => { recipeSel = el.dataset.id; render(); },
  serv: (el) => { const r = S.recipes.find((x) => x.id === recipeSel); r.servings = Math.max(1, r.servings + +el.dataset.d); commit(); },
  delIng: (el) => { const r = S.recipes.find((x) => x.id === recipeSel); r.items.splice(+el.dataset.i, 1); commit(); },
  addIng: () => { const r = S.recipes.find((x) => x.id === recipeSel); r.items.push([$("#ingFood").value, +$("#ingQty").value || 100]); commit(); },
  newRecipe: () => { const r = { id: uid("r_"), name: "Receta nueva", servings: 2, items: [] }; S.recipes.push(r); recipeSel = r.id; modal("Nombre de la receta", `<div class="field"><label for="rnName">Nombre</label><input class="input" id="rnName" value="Receta nueva"></div>`, `<button class="btn primary" data-act="renRecipe">Guardar</button>`); },
  renRecipe: () => { S.recipes.find((x) => x.id === recipeSel).name = $("#rnName").value || "Receta nueva"; closeModal(); commit(); },
  calSel: (el) => { calSel = el.dataset.d; render(); },
  regenPlan: () => modal("Restablecer plan por defecto", `<p style="margin:0">Se rehace el plan de 4 semanas desde el lunes de esta semana con la rotación por defecto de desayunos, comidas y cenas. Las comidas que ya confirmaste o hiciste fuera se conservan.</p>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="regenPlanOk">Restablecer</button>`),
  regenPlanOk: () => { const d = new Date(TODAY + "T12:00:00Z"), mon = addDays(TODAY, -((d.getUTCDay() + 6) % 7)); S.planStart = mon; S.planWeeks = 4; S.plan = Nutri.defaultPlan(mon, 4); wkSel = null; closeModal(); commit("Plan de 4 semanas restablecido"); },
  consumePlan: (el) => { const date = el.dataset.date, s = el.dataset.slot; let m = Nutri.mealAt(S, date, s); if (!m) { const rid = Nutri.planned(S, date, s); if (!rid) return; m = { id: uid("m"), date, slot: s, items: [{ recipe: rid, qty: 1 }], consumed: false, fromPlan: true }; S.meals.push(m); } ACT.consume({ dataset: { id: m.id } }); },
  eatOut: (el) => {
    const date = el.dataset.date || TODAY, slot = el.dataset.slot || (OttoClock.now().getHours() < 12 ? "Desayuno" : OttoClock.now().getHours() < 17 ? "Comida" : "Cena");
    modal("Comí fuera de casa", `<div class="form-grid"><div class="field"><label for="eoDate">Fecha</label><input class="input" id="eoDate" type="date" value="${date}" max="${TODAY}"></div><div class="field"><label for="eoSlot">Comida</label><select class="input" id="eoSlot">${SLOTS.map((s) => `<option ${s === slot ? "selected" : ""}>${s}</option>`).join("")}</select></div>
      <div class="field"><label for="eoAmt">Importe que pagaste (€)</label><input class="input num" id="eoAmt" type="number" step="0.01" min="0" placeholder="0,00"></div><div class="field"><label for="eoPlace">Lugar</label><input class="input" id="eoPlace" placeholder="Restaurante, bar…"></div>
      <div class="field"><label for="eoPeople">Personas en la cuenta</label><input class="input num" id="eoPeople" type="number" min="1" value="1"></div><div class="field"><label for="eoAcc">Pagado con</label><select class="input" id="eoAcc">${accOptions("acc_cc", ["liquid"])}</select></div>
      <div class="field"><label for="eoCat">Categoría del gasto</label><select class="input" id="eoCat">${catOptions("expense", "c_fuera")}</select></div><div class="field"><label for="eoKcal">Energía estimada (kcal, opcional)</label><input class="input num" id="eoKcal" type="number" min="0" placeholder="Para tu balance del día"></div>
      <div class="field" style="grid-column:1/-1"><label for="eoNote">Qué comiste (opcional)</label><input class="input" id="eoNote" placeholder="Por ejemplo: menú del día, pasta y postre"></div></div><div id="eoErr"></div>
      <div class="note">Se crea un gasto en Finanzas con el lugar y las personas. La comida planificada queda sustituida y no se descuenta nada de la despensa.</div>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="eatOutOk">Registrar gasto</button>`);
  },
  eatOutOk: () => {
    const amount = Math.round(parseFloat($("#eoAmt").value || "0") * 100), place = $("#eoPlace").value.trim(), date = $("#eoDate").value, slot = $("#eoSlot").value, prev = Nutri.mealAt(S, date, slot);
    const err = !amount || amount < 0 ? "Introduce el importe que pagaste." : !place ? "Indica dónde comiste." : date > TODAY ? "La fecha no puede ser futura." : prev?.consumed || prev?.out ? `Ya registraste ${slot.toLowerCase()} de ese día.` : "";
    if (err) { $("#eoErr").innerHTML = `<div class="note neg">${err}</div>`; return; }
    const people = Math.max(1, +$("#eoPeople").value || 1), note = $("#eoNote").value.trim(), cat = $("#eoCat").value;
    const t = { id: uid("tx_"), kind: "expense", amount, date, account: $("#eoAcc").value, cat, desc: `${slot} fuera · ${place}`, tags: ["comida-fuera", slot.toLowerCase()], meta: { place, people } };
    if (!ottoGate(t, null, "#eoErr")) return;
    S.tx.unshift(t); S.tx.sort((a, b) => b.date.localeCompare(a.date));
    if (prev) S.meals = S.meals.filter((m) => m !== prev);
    S.meals.push({ id: uid("m"), date, slot, items: [], consumed: true, out: { place, amount, people, kcal: +$("#eoKcal").value || 0, txId: t.id, note } });
    closeModal(); commit(`Gasto de ${Fmt.money(amount)} registrado en ${Econ.rootCat(S, cat)?.name} › ${Econ.catName(S, cat)}`);
  },
  undoOut: (el) => { const m = S.meals.find((x) => x.id === el.dataset.id); if (!m) return; S.tx = S.tx.filter((x) => x.id !== m.out.txId); S.meals = S.meals.filter((x) => x !== m); commit("Comida fuera deshecha y su gasto eliminado"); },
  seeOut: () => { txFilter = { q: "comida-fuera", kind: "", month: "" }; if (location.hash === "#economy-movimientos") render(); else location.hash = "economy-movimientos"; },
  addPhoto: (el) => { const key = el.dataset.id; pickImage((src) => { S.photos = S.photos || {}; S.photos[key] = src; commit("Foto añadida"); }); },
  scanPlate: (el) => pickImage((src) => plateModal(src, el.dataset.slot)),
  scanAdd: () => { const fid = $("#scanFood").value; _scan.rows.push({ fid, g: 100 }); drawScan(true); },
  scanDel: (el) => { _scan.rows.splice(+el.dataset.i, 1); drawScan(true); },
  scanOk: () => {
    if (!_scan.rows.length) return; const slot = $("#scanSlot").value, prev = Nutri.mealAt(S, TODAY, slot);
    if (prev?.consumed || prev?.out) { $("#scanErr").innerHTML = `<div class="note neg">Ya registraste ${slot.toLowerCase()} de hoy. Elige otra comida.</div>`; return; }
    if (prev) S.meals = S.meals.filter((m) => m !== prev);
    const m = { id: uid("m"), date: TODAY, slot, items: _scan.rows.filter((r) => r.g > 0).map((r) => ({ food: r.fid, qty: r.g })), consumed: false, fromPhoto: true };
    S.meals.push(m); S.photos = S.photos || {}; if (_scan.src) S.photos["meal:" + m.id] = _scan.src; const pantry = $("#scanPantry").checked; closeModal();
    if (pantry) ACT.consume({ dataset: { id: m.id } }); else { m.consumed = true; commit(`${slot} registrada desde la foto`); }
  },
  delPhoto: (el) => { const k = el.dataset.id; lastPhoto = { k, src: S.photos[k] }; delete S.photos[k]; (S._noPhoto = S._noPhoto || {})[k] = 1; commit(); toast("Foto quitada", "undoPhoto"); },
  undoPhoto: () => { if (!lastPhoto) return; S.photos[lastPhoto.k] = lastPhoto.src; delete (S._noPhoto || {})[lastPhoto.k]; lastPhoto = null; commit("Foto recuperada"); },
  scanChange: () => pickImage((src) => { _scan.src = src; $("#scanImg").src = src; $("#scanBox").classList.remove("no-photo"); }),
  scanNoPhoto: () => { _scan.src = null; $("#scanBox").classList.add("no-photo"); },
  newFood: (el) => foodModal(),
  editFood: (el) => foodModal(S.foods.find((f) => f.id === el.dataset.id)),
  dupFood: (el) => { const f = S.foods.find((x) => x.id === el.dataset.id); S.foods.push({ ...f, id: uid("f_"), name: f.name + " (copia)" }); commit("Alimento duplicado"); },
  importFoods: () => modal("Importar base de datos de alimentos", `<p style="margin:0" class="muted">La app real permitirá importar archivos CSV o bases públicas (por ejemplo BEDCA u Open Food Facts descargadas previamente) con vista previa y correspondencia de nutrientes, igual que la importación de movimientos.</p>`, `<button class="btn" data-act="close">Entendido</button>`),
  saveFood: () => { const id = $("#fId").value, g = (k) => +$("#f_" + k).value || 0; const f = { id: id || uid("f_"), name: $("#f_name").value.trim() || "Alimento", brand: $("#f_brand").value, cat: $("#f_cat").value, state: $("#f_state").value, kcal: g("kcal"), p: g("p"), c: g("c"), f: g("f"), sf: g("sf"), fib: g("fib"), sug: g("sug"), na: g("na"), priceKg: Math.round(g("priceKg") * 100) }; if (id) S.foods[S.foods.findIndex((x) => x.id === id)] = f; else S.foods.push(f); closeModal(); commit("Alimento guardado"); },
  newMeasure: () => modal("Nueva medición", `<div class="form-grid"><div class="field"><label for="nmMetric">Medida</label><select class="input" id="nmMetric"><option value="weight">Peso (kg)</option><option value="waist">Cintura (cm)</option><option value="chest">Pecho (cm)</option><option value="hip">Cadera (cm)</option><option value="arm">Brazo (cm)</option><option value="leg">Pierna (cm)</option><option value="body_fat">Grasa corporal (%)</option><option value="muscle">Masa muscular (kg)</option></select></div><div class="field"><label for="nmVal">Valor</label><input class="input num" id="nmVal" type="number" step="0.1"></div><div class="field"><label for="nmDate">Fecha</label><input class="input" id="nmDate" type="date" value="${TODAY}"></div><div class="field"><label for="nmMethod">Procedencia</label><input class="input" id="nmMethod" value="Báscula"></div></div><label class="hstack"><input type="checkbox" id="nmEst"> Es un valor estimado, no medido</label>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="newMeasureOk">Guardar</button>`),
  newMeasureOk: () => { const v = +$("#nmVal").value; if (!v) return; const metric = $("#nmMetric").value; S.measurements.push({ metric, date: $("#nmDate").value, value: v, unit: { weight: "kg", body_fat: "%", muscle: "kg" }[metric] || "cm", method: $("#nmMethod").value, estimated: $("#nmEst").checked }); S.measurements.sort((a, b) => a.date.localeCompare(b.date)); if (metric === "weight") S.profile.weight = v; closeModal(); commit("Medición guardada"); },
  aiAsk: (el) => askAI(el.dataset.q),
  aiConfirm: (el) => { const m = chat[+el.dataset.i]; const b = S.budgets.find((x) => x.cat === m.propose.cat); b.amount = m.propose.amount; m.done = "ok"; chat.push({ role: "bot", text: `Hecho: presupuesto de Alimentación fijado en ${Fmt.money0(m.propose.amount)}. Queda anotado en el registro de acciones de la IA.` }); commit(); },
  aiReject: (el) => { chat[+el.dataset.i].done = "no"; render(); },
  aiDetect: () => { S.ai.status = "wait"; render(); setTimeout(() => { S.ai.status = "off"; commit(); }, 900); },
  aiSimOn: () => { S.ai.status = "on"; commit("Motor simulado como disponible"); },
  addCat: () => { const n = $("#newCat").value.trim(); if (!n) return; S.categories.push({ id: uid("c_"), name: n, domain: $("#newCatDomain").value, parent: $("#newCatParent").value || null }); commit("Categoría añadida"); },
  archCat: (el) => { const c = S.categories.find((x) => x.id === el.dataset.id), n = S.tx.filter((t) => t.cat === c.id).length; if (n) { c.archived = true; commit(`«${c.name}» archivada. Sus ${n} movimientos conservan la categoría.`); } else { S.categories = S.categories.filter((x) => x.id !== c.id && x.parent !== c.id); commit("Categoría eliminada"); } },
  backupNow: () => { S.lastBackup = new Date().toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" }); commit("Copia creada (simulada en el prototipo)"); },
  restore: () => modal("Restaurar copia", `<p class="muted" style="margin:0">En la app real elegirás una copia de la lista; antes de restaurar se crea otra copia del estado actual para poder deshacerlo.</p><table><tbody>${["26 nov 2026, 09:00", "25 nov 2026, 09:00", "24 nov 2026, 09:00"].map((d) => `<tr><td>${d}</td><td class="r muted">4,2 MB</td></tr>`).join("")}</tbody></table>`, `<button class="btn" data-act="close">Cerrar</button>`),
  exportJson: () => { const txt = JSON.stringify(S); navigator.clipboard?.writeText(txt).then(() => toast(`Copiados ${Math.round(txt.length / 1024)} KB de datos al portapapeles`), () => toast("No se pudo copiar en este visor")); },
  resetDemo: () => modal("Restablecer datos de ejemplo", `<p style="margin:0">Se perderán los cambios que hayas hecho en este prototipo. ¿Continuar?</p>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="resetOk">Restablecer</button>`),
  resetAll: () => modal("Reiniciar mis datos", `<p style="margin:0">Se borran <b>todos</b> tus datos de Otto en este perfil${Profiles.current()?.cloud?.auth ? " y en la nube (tus otros dispositivos también se quedarán vacíos)" : ""}. Se mantienen tu perfil, tu contraseña y tus ajustes.</p><p class="muted" style="margin:8px 0 0">Si quieres guardar una copia antes, cancela y pulsa «Copiar datos como JSON».</p><label class="hstack" style="margin-top:10px"><input type="checkbox" id="resetSure"> Sí, quiero borrar mis datos y empezar de cero</label>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn danger" data-act="resetAllOk" id="resetGo" disabled>Borrar y empezar</button>`),
  resetAllOk: () => {
    if (!$("#resetSure")?.checked) return;
    const keep = { profile: S.profile, ui: S.ui, ai: S.ai, theme: S.theme, currency: S.currency };
    const n = buildEmpty(); for (const [k, v] of Object.entries(keep)) if (v !== undefined) n[k] = v;
    /* el banco sigue conectado, pero Otto vuelve a traer todo su historial en la próxima apertura */
    if (S.bank?.linked) n.bank = { map: {}, last: "", linked: true, full: true };
    S = n; closeModal();
    try { localStorage.removeItem("otto-chk-avisado"); } catch (e) {}
    save(); location.hash = "inicio"; setTimeout(() => location.reload(), 1500); /* deja tiempo a la nube para subir el reinicio */
  },
  resetOk: () => { S = buildDemo(); sim = null; chat = chat.slice(0, 1); closeModal(); commit("Datos de ejemplo restablecidos"); },
};
function foodModal(f) {
  const e = f || { name: "", brand: "", cat: "", state: "raw", kcal: 0, p: 0, c: 0, f: 0, sf: 0, fib: 0, sug: 0, na: 0, priceKg: 0 };
  const N = (k, l, step = 0.1) => `<div class="field"><label for="f_${k}">${l}</label><input class="input num" id="f_${k}" type="number" step="${step}" value="${k === "priceKg" ? e[k] / 100 : e[k]}"></div>`;
  modal(f ? "Editar alimento" : "Nuevo alimento", `<div class="form-grid"><div class="field"><label for="f_name">Nombre</label><input class="input" id="f_name" value="${esc(e.name)}"></div><div class="field"><label for="f_brand">Marca</label><input class="input" id="f_brand" value="${esc(e.brand)}"></div><div class="field"><label for="f_cat">Categoría</label><input class="input" id="f_cat" value="${esc(e.cat)}"></div><div class="field"><label for="f_state">Los valores corresponden a</label><select class="input" id="f_state">${[["raw", "Producto crudo"], ["cooked", "Producto cocinado"], ["prepared", "Producto preparado"]].map(([k, l]) => `<option value="${k}" ${e.state === k ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
    <h3>Por 100 g</h3><div class="form-grid">${N("kcal", "Calorías (kcal)", 1)}${N("p", "Proteínas (g)")}${N("c", "Carbohidratos (g)")}${N("f", "Grasas (g)")}${N("sf", "Grasas saturadas (g)")}${N("fib", "Fibra (g)")}${N("sug", "Azúcares (g)")}${N("na", "Sodio (mg)", 1)}${N("priceKg", "Precio (€/kg)", 0.01)}</div><div class="faint" style="font-size:12px">Vitaminas y minerales: en la app real se añaden como filas de nutrientes, sin límite.</div><input type="hidden" id="fId" value="${f ? f.id : ""}">`,
    `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="saveFood">Guardar</button>`, true);
}
function askAI(q) {
  if (!q) return; chat.push({ role: "user", text: q });
  const a = aiAnswer(q); chat.push({ role: "bot", ...a }); render(); const c = $("#chat"); if (c) c.scrollTop = c.scrollHeight;
}

/* ================= eventos globales ================= */
document.addEventListener("click", (e) => {
  const ts = e.target.closest("[data-theme-set]"); if (ts) { setTheme(ts.dataset.themeSet); return; }
  const k = e.target.closest("#mKindSeg [data-kind]"); if (k) { $("#mKind").value = k.dataset.kind; $$("#mKindSeg button").forEach((b) => b.classList.toggle("on", b === k)); syncKind(); return; }
  const a = e.target.closest("[data-act]"); if (a && ACT[a.dataset.act]) { if (a.tagName === "A" && a.dataset.act !== "editDashGo") e.preventDefault(); ACT[a.dataset.act](a, e); }
  if (!e.target.closest("#quickAdd") && !e.target.closest(".menu")) $$(".menu").forEach((m) => m.remove());
});
$("#openSearch").addEventListener("click", openPalette);
$("#openSearch").addEventListener("keydown", (e) => { if (e.key === "Enter") openPalette(); });
$("#quickAdd").addEventListener("click", (e) => {
  if ($(".menu")) { $(".menu").remove(); return; }
  const m = document.createElement("div"); m.className = "menu glass";
  m.innerHTML = [["newTx", "Movimiento"], ["purchase", "Compra alimentaria"], ["addMeal", "Comida"], ["newMeasure", "Medición física"], ["newValuation", "Valoración de activo"]].map(([a, l]) => `<button data-act="${a}">${l}</button>`).join("");
  e.currentTarget.parentElement.appendChild(m);
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); return; }
  if (e.key === "Escape") { closeModal(); $$(".menu").forEach((m) => m.remove()); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") { e.preventDefault(); txModal(); }
  if ((e.ctrlKey || e.metaKey) && /^[1-6]$/.test(e.key)) { e.preventDefault(); go(NAV[+e.key - 1].id); }
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && $("#layer .modal-foot .btn.primary")) $("#layer .modal-foot .btn.primary").click();
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "txq") { txFilter.q = t.value; const pos = t.selectionStart; render(); const n = $("#txq"); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (t.id === "foodq") { foodQ = t.value; const pos = t.selectionStart; render(); const n = $("#foodq"); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (t.dataset.scan != null && _scan) { const i = +t.dataset.scan; _scan.rows[i].g = Math.max(0, +t.value || 0); $(`[data-scankcal="${i}"]`).textContent = nf(Nutri.ofFood(S, _scan.rows[i].fid, _scan.rows[i].g).kcal) + " kcal"; drawScan(false); return; }
  if (t.dataset.wz && S._welcome) { wzRead(); const tot = wz.viv + wz.sum + wz.tra + wz.sus + wz.cuota + wz.food, b = $("#wzBar"); if (b && wz.income) { b.style.width = Math.min(100, (tot / wz.income) * 100) + "%"; b.style.background = tot / wz.income > 0.6 ? "var(--neg)" : "var(--grad)"; $("#wzPct").textContent = Math.round((tot / wz.income) * 100) + " %"; } return; }
  if (t.type === "range") setRangeFill(t);
  if (t.dataset.alloc || t.dataset.allocpct || t.dataset.allocamt) {
    const id = t.dataset.alloc || t.dataset.allocpct || t.dataset.allocamt, inc = allocInc();
    const bp = t.dataset.alloc ? +t.value : t.dataset.allocpct ? Math.round(+t.value * 100) : inc ? Math.round(((+t.value * 100) / inc) * 10000) : 0;
    setAllocTarget(id, bp || 0); return;
  }
  if (t.id === "allocBase") { allocBase = Math.round(+t.value * 100) || 0; const st = S.strategies.find((x) => x.id === S.activeStrategy); S.buckets.forEach((b) => { const el = $(`[data-allocamt="${b.id}"]`); if (el) el.value = Math.round((allocBase * (st.targets[b.id] || 0)) / 10000 / 100); }); updateAllocTotals(); return; }
  if (t.dataset.sim) { sim[t.dataset.sim] = +t.value; const y = window.scrollY; render(); window.scrollTo(0, y); const n = $(`[data-sim="${t.dataset.sim}"]`); n && n.focus(); return; }
  if (t.dataset.prow != null) { const r = window._pRows[+t.dataset.prow], f = t.dataset.f; r[f] = f === "fid" ? t.value : f === "price" ? Math.round(+t.value * 100) : +t.value; if (f === "fid") r.price = Math.round((Nutri.food(S, r.fid).priceKg * r.g) / 1000); drawPRows(); return; }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "resetSure") { const b = $("#resetGo"); if (b) b.disabled = !e.target.checked; }
  const t = e.target;
  if (t.id === "txkind") { txFilter.kind = t.value; render(); }
  if (t.id === "txmonth") { txFilter.month = t.value; render(); }
  if (t.id === "stratSel") { S.activeStrategy = t.value; commit(); }
  if (t.dataset.wealth) { S.wealthStrategy.targets[t.dataset.wealth] = +t.value; commit(); }
  if (t.dataset.budget != null) { S.budgets[+t.dataset.budget].amount = Math.round(+t.value * 100); commit("Presupuesto actualizado"); }
  if (t.dataset.alert != null) { S.budgets[+t.dataset.alert].alert = +t.value; commit(); }
  if (t.dataset.planset) { S.plan[t.dataset.planset] = t.value ? [t.value] : []; commit(); }
  if (t.dataset.mealqty) { const [id, j] = t.dataset.mealqty.split("|"); S.meals.find((m) => m.id === id).items[+j].qty = +t.value; commit(); }
  if (t.dataset.ing != null) { S.recipes.find((x) => x.id === recipeSel).items[+t.dataset.ing][1] = +t.value; commit(); }
  if (t.dataset.profile) { S.profile[t.dataset.profile] = t.type === "number" ? +t.value : t.value; commit("Perfil actualizado"); }
  if (t.dataset.target) { S.nutritionTargets[t.dataset.target] = +t.value; commit("Objetivo actualizado"); }
  if (t.dataset.catname) { S.categories.find((c) => c.id === t.dataset.catname).name = t.value; commit("Categoría renombrada"); }
  if (t.id === "setCur") { S.settings.currency = t.value; commit("Moneda de visualización cambiada"); }
  if (t.id === "setTz") { S.settings.tz = t.value; commit("Zona horaria actualizada"); }
  if (t.id === "aiEndpoint") { S.ai.endpoint = t.value; S.ai.status = "unknown"; commit(); }
  if (t.id === "aiModel") { S.ai.model = t.value; commit(); }
  if (t.id === "aiTemp") { S.ai.temperature = +t.value; commit(); }
  if (t.id === "aiRO") { S.ai.readOnly = t.checked; commit(); }
  if (t.id === "demoToggle") { S.demo = t.checked; commit(); }
  if (t.id === "uiNoGlass") { S.ui = { ...(S.ui || {}), noGlass: t.checked }; commit(t.checked ? "Transparencia reducida" : "Cristal activado"); }
  if (t.id === "uiOttoQuiet") { S.ui = { ...(S.ui || {}), ottoQuiet: t.checked }; commit(t.checked ? "Otto estará más callado" : "Otto volverá a avisarte"); }
  if (t.id === "uiReduce") { S.ui = { ...(S.ui || {}), reduceMotion: t.checked }; commit(); }
  if (t.id === "encToggle") { S.encrypt = t.checked; commit(t.checked ? "Cifrado activado para copias y fotos" : "Cifrado desactivado"); }
  if (t.id === "csvFile" && t.files[0]) { const r = new FileReader(); r.onload = () => { $("#csvText").value = r.result; ACT.csvPreview(); }; r.readAsText(t.files[0]); }
});
document.addEventListener("submit", (e) => { if (e.target.id === "aiForm") { e.preventDefault(); const v = $("#aiInput").value.trim(); askAI(v); } });
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => render());

/* Avisos de Otto antes de guardar: la primera vez se muestran; si vuelves a pulsar, se guarda igualmente. */
function ottoGate(t, editId, errSel) {
  const box = $(errSel), w = OttoBrain.checkTx(t, editId), sig = JSON.stringify([t.amount, t.date, t.cat, t.account]);
  if (!w.length || box.dataset.ok === sig) return true;
  box.dataset.ok = sig; box.innerHTML = `<div class="otto-warn"><img src="otto-logo.png" alt=""><div><b>Otto: esto se sale de lo normal</b><ul>${w.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><span class="faint" style="font-size:12px">Si es correcto, pulsa otra vez para guardarlo.</span></div></div>`;
  const b = $("#layer .modal-foot .btn.primary"); if (b) b.textContent = "Guardar igualmente"; Otto3D.hop(); return false;
}
Object.assign(ACT, OTTO_ACT, PROFILE_ACT, DIET_ACT, FAMILY_ACT, INV_ACT, CHK_ACT, BANK_ACT, LV_ACT);
Otto3D.mount($("#otto"));
$("#otto").addEventListener("click", () => Otto.toggle());
$("#otto").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); Otto.toggle(); } });
addEventListener("resize", () => Otto.place());
applyTheme();
if (PROFILE && Family.pullMenu()) save();
render();
if (PROFILE) setTimeout(() => Updates.check(), 1200);
if (PROFILE) setTimeout(() => Bio.offer(), 1900);
if (PROFILE) Sync.start();
addEventListener("scroll", () => document.querySelectorAll(".tip.on").forEach((t) => t.classList.remove("on")), { passive: true });
if (PROFILE && S.ui?.ottoIntro && !S._welcome) { S.ui.ottoIntro = false; save(); setTimeout(() => Otto.toggle(), 900); }
