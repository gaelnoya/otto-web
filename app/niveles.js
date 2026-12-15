/* niveles.js: Ajustes › Visualización. Cinco niveles de complejidad que eliges tú.
   Cambian qué apartados ves, cuántos paneles y gráficos, los detalles de cada movimiento y el tamaño del texto. */

const LEVELS = [
  { n: 1, name: "Súper sencillo", tag: "Lo justo, en grande", text: "Inicio con tres respuestas: cuánto te queda este mes, qué toca pagar o mover y qué comes hoy. Solo Movimientos, Mi checklist y Hoy. Letra grande, sin gráficos." },
  { n: 2, name: "Sencillo", tag: "Lo de cada día", text: "Como el anterior, más tus presupuestos, tu patrimonio, el calendario de comidas y las recetas. Gráficos sencillos." },
  { n: 3, name: "Normal", tag: "Todo lo habitual", text: "La app completa del día a día: todos los paneles de Finanzas y Dietas, el plan familiar y los gráficos." },
  { n: 4, name: "Avanzado", tag: "Para analizar", text: "Añade Análisis, Cartera de inversión, Simulador, Mi panel, la base de alimentos y más información en cada pantalla, con letra algo más compacta." },
  { n: 5, name: "Complejo", tag: "Todo, con datos en bruto", text: "Todo lo anterior más el texto original del banco en cada movimiento, los identificadores, el motor de IA y los diagnósticos. Pantallas densas." },
];
const LV = () => clamp(+(S?.ui?.level) || 3, 1, 5);

/* nivel mínimo para ver cada apartado ("sección" o "sección-subapartado") */
const NAV_MIN = {
  analytics: 4, familia: 3,
  "economy-presupuestos": 2, "economy-cuentas": 2, "economy-simulador": 4, "economy-cartera": 4, "economy-resumen": 4,
  "nutrition-recetas": 2, "nutrition-despensa": 2, "nutrition-fisico": 3, "nutrition-perfil": 3, "nutrition-alimentos": 4,
  "ajustes-apariencia": 2, "ajustes-general": 2, "ajustes-categorias": 3, "ajustes-versiones": 3, "ajustes-ia": 5,
};
const navOk = (sec, sub) => LV() >= (NAV_MIN[sub ? sec + "-" + sub : sec] || 1);
const visSubs = (n) => (n.sub || []).filter(([k]) => navOk(n.id, k));
function applyLevel() { document.documentElement.dataset.lv = LV(); }

/* ---------- Inicio para los niveles 1 y 2 ---------- */
function vHomeSimple() {
  const lv = LV(), h = OttoClock.now().getHours(), greet = h >= 21 || h < 6 ? "Buenas noches" : h < 14 ? "Buenos días" : "Buenas tardes";
  const t = Econ.monthTotals(S, CUR), left = t.income - t.expense;
  const liquid = sum(S.accounts.filter((a) => a.kind === "liquid"), (a) => Econ.value(S, a, TODAY));
  const items = (S.checklist?.items || []).map((it) => ({ it, st: chkStatus(it) })).filter((x) => x.st.k !== "done").sort((a, b) => chkDay(a.it) - chkDay(b.it));
  const due = items.filter((x) => ["today", "late"].includes(x.st.k)), nextItem = due[0] || items[0];
  const meals = SLOTS.map((s) => ({ s, m: Nutri.mealAt(S, TODAY, s), rid: Nutri.planned(S, TODAY, s) })).filter((x) => x.rid);
  const nextMeal = meals.find((x) => !(x.m && (x.m.consumed || x.m.out)));
  const rname = (id) => S.recipes.find((r) => r.id === id)?.name || "—";
  const card = (cls, eyebrow, big, sub, href, btn, act) => `<a class="glass reactive rise big-card ${cls}" href="${href}" ${act ? `data-act="${act}"` : ""}><span class="eyebrow">${eyebrow}</span><b class="big-num">${big}</b><span class="big-sub">${sub}</span><span class="btn ${cls === "main" ? "primary" : ""}">${btn}</span></a>`;
  const top = Object.entries(Econ.spentByRoot(S, CUR)).sort((a, b) => b[1] - a[1]).slice(0, lv === 1 ? 3 : 5);
  return `<div class="hero-head rise"><div><div class="eyebrow" style="--c:var(--g1)">${OttoClock.now().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}</div><h1 class="display">${greet}, ${esc(PROFILE?.name || S.profile.name)}.</h1></div></div>
  <div class="big-cards">
    ${card("main", "Este mes te quedan", Fmt.money0(left), `Entró ${Fmt.money0(t.income)} y has gastado ${Fmt.money0(t.expense)}. En tus cuentas tienes ${Fmt.money0(liquid)}.`, "#economy-movimientos", "Ver mis movimientos")}
    ${card(due.length ? "warn" : "", due.length ? "Te toca hoy" : "Lo próximo", nextItem ? esc(nextItem.it.name) : "Nada pendiente", nextItem ? `${nextItem.it.amount ? Fmt.money(nextItem.it.amount) + " · " : ""}${nextItem.st.t}${due.length > 1 ? ` · y ${due.length - 1} más` : ""}` : "Apunta tus gastos fijos del mes y te aviso el día que toquen.", "#economy-distribucion", nextItem ? "Abrir mi checklist" : "Crear mi checklist")}
    ${card("", nextMeal ? `Hoy, ${nextMeal.s.toLowerCase()}` : "Hoy comes", nextMeal ? esc(rname(nextMeal.rid)) : meals.length ? "Todo hecho" : "Sin plan", nextMeal ? "Toca para ver la receta o marcarla" : "Prepara tu semana de comidas", "#nutrition-hoy", "Ver hoy")}
  </div>
  <div class="hstack rise big-actions"><button class="btn primary big" data-act="newTx">Apuntar un gasto</button><button class="btn big" data-act="importCsv">Traer del banco</button>${lv >= 2 ? `<a class="btn big" href="#economy-presupuestos">Presupuestos</a>` : ""}</div>
  ${top.length ? `<div class="bento">${P("c12", `${PH("En qué se va tu dinero este mes")}<div class="simple-bars">${top.map(([id, v]) => `<div class="sb-row"><span>${esc(Econ.catName(S, id))}</span><i style="--w:${(v / top[0][1]) * 100}%;background:${CAT_COLOR[id] || "var(--accent)"}"></i><b class="num">${Fmt.money0(v)}</b></div>`).join("")}</div>`)}</div>` : ""}`;
}

/* ---------- Finanzas › Resumen para los niveles 1 y 2 ---------- */
function ecoSimple() {
  const t = Econ.monthTotals(S, CUR), prev = Econ.monthTotals(S, PREV), sp = Econ.spentByRoot(S, CUR);
  const rows = Object.entries(sp).sort((a, b) => b[1] - a[1]), max = rows[0]?.[1] || 1;
  const diff = t.expense - prev.expense;
  return `<div class="big-cards">
    <div class="glass big-card main rise"><span class="eyebrow">Te quedan este mes</span><b class="big-num">${Fmt.money0(t.income - t.expense)}</b><span class="big-sub">Entró ${Fmt.money0(t.income)} · gastado ${Fmt.money0(t.expense)}</span></div>
    <div class="glass big-card rise"><span class="eyebrow">Frente al mes pasado</span><b class="big-num ${diff > 0 ? "neg" : "pos"}">${diff > 0 ? "+" : diff < 0 ? "−" : ""}${Fmt.money0(Math.abs(diff))}</b><span class="big-sub">${diff > 0 ? "Llevas gastado más que en todo " + monthLabel(PREV) : "Vas gastando menos que en " + monthLabel(PREV)}</span></div>
  </div>
  <div class="bento">${P("c12", `${PH("Tus gastos de " + monthLabel(CUR))}${rows.length ? `<div class="simple-bars">${rows.map(([id, v]) => { const b = S.budgets.find((x) => x.cat === id)?.amount; return `<div class="sb-row"><span>${esc(Econ.catName(S, id))}${LV() >= 2 && b ? `<small class="faint"> de ${Fmt.money0(b)}</small>` : ""}</span><i style="--w:${(v / max) * 100}%;background:${b && v > b ? "var(--neg)" : CAT_COLOR[id] || "var(--accent)"}"></i><b class="num">${Fmt.money0(v)}</b></div>`; }).join("")}</div>` : `<p class="muted">Aún no hay gastos este mes. Tráelos del banco o apúntalos a mano.</p>`}
    <div class="hstack"><button class="btn primary" data-act="importCsv">Traer del banco</button><a class="btn" href="#economy-movimientos">Ver todos los movimientos</a></div>`)}</div>`;
}

/* ---------- Ajustes › Visualización ---------- */
function setVisual() {
  const cur = LV();
  return `<div class="bento">${P("c12", `${PH("¿Cuánto quieres ver?", `<span class="pill">Ahora: ${LEVELS[cur - 1].name}</span>`)}
    <p class="muted" style="margin:0 0 12px">Elige cómo de completa quieres Otto. Puedes cambiarlo cuando quieras; tus datos no cambian, solo lo que se muestra.</p>
    <div class="lv-grid">${LEVELS.map((l) => `<button class="lv-card glass reactive ${l.n === cur ? "on" : ""}" data-act="setLevel" data-v="${l.n}" aria-pressed="${l.n === cur}">
      <span class="lv-dots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= l.n ? "f" : ""}"></i>`).join("")}</span>
      <b>${l.name}</b><span class="lv-tag">${l.tag}</span><span class="lv-text">${l.text}</span>${l.n === cur ? `<span class="pill pos">En uso</span>` : ""}</button>`).join("")}</div>`)}</div>`;
}

const LV_ACT = {
  setLevel: (el) => { S.ui = S.ui || {}; S.ui.level = +el.dataset.v; applyLevel(); commit(`Visualización: ${LEVELS[S.ui.level - 1].name}`); },
};
