/* =====================================================================
   Otto: el asistente local de Otto Personal OS.
   Funciona con reglas y cálculos sobre tus datos: no usa un modelo de
   lenguaje ni consume tokens. El modelo local (Ollama) es opcional y solo
   amplía las preguntas libres y la foto del plato.
   ===================================================================== */

/* Referencias orientativas (no son asesoramiento financiero ni médico) */
const STD = {
  needs: 50, wants: 30, save: 20,           // regla 50/30/20 sobre ingresos netos
  housing: 35,                               // vivienda (alquiler/hipoteca + suministros) ≤ 30–35 %
  food: 15,                                  // alimentación en casa 10–15 %
  debt: 35,                                  // cuotas de deuda ≤ 35 %
  efMin: 3, efMax: 6,                        // fondo de emergencia: 3–6 meses de gastos
  minSave: 5,                                // si el ingreso es justo: empieza por un 5 % y sube un punto al mes
};

const OttoBrain = {
  income() { const a = Econ.monthTotals(S, CUR).income, b = Econ.monthTotals(S, PREV).income; return Math.max(a, b, S.profile.income || 0); },
  avgExpense() {
    const ms = Econ.months(S).filter((m) => m < CUR).slice(-3);
    const v = ms.length ? sum(ms, (m) => Econ.monthTotals(S, m).expense) / ms.length : 0;
    return v || S.profile.fixedMonthly || 0;
  },
  steps() {
    if (S.demo) return null;
    const st = [
      { done: S.tx.length > 0, t: "Apunta tu primer gasto", go: "#economy-movimientos", act: "newTx", l: "Apuntar gasto" },
      { done: S.meals.length > 0, t: "Confirma una comida de hoy o haz una foto del plato", go: "#nutrition-hoy", l: "Ir a Hoy" },
      { done: !!S.ui?.sawAlloc, t: "Revisa el reparto que te propuse", go: "#economy-distribucion", l: "Ver reparto" },
      { done: Object.keys(S.photos || {}).length > 0, t: "Añade la foto de una receta que cocines", go: "#nutrition-recetas", l: "Ver recetas" },
    ];
    return st;
  },
  alerts() {
    const out = [], W = (title, text, go, l) => out.push({ lvl: "warn", title, text, go, l }), T = (title, text, go, l) => out.push({ lvl: "tip", title, text, go, l }), G = (title, text) => out.push({ lvl: "ok", title, text });
    const inc = this.income(), k = Econ.byKind(S, TODAY), spent = Econ.spentByRoot(S, CUR);
    const steps = this.steps();
    /* checklist del mes que escribe el usuario: solo recuerda, no toca nada */
    if (typeof chkDue === "function") chkDue().forEach((it) => out.push({ lvl: "remind", title: `Sin marcar: ${it.name}`, text: `Tocaba el día ${chkDay(it)}${it.amount ? " · " + Fmt.money(it.amount) : ""}. Márcalo en tu checklist cuando lo hagas.`, go: "economy-distribucion" }));
    /* recordatorio de la compra semanal: de lunes a jueves la de esta semana; de viernes a domingo, la de la siguiente */
    if (typeof shopFor === "function" && S.plan) {
      const dow = (new Date(TODAY + "T12:00:00Z").getUTCDay() + 6) % 7, w = addDays(weekOf(TODAY), dow >= 4 ? 7 : 0);
      if (planWeekList().includes(w) && !(S.shopDone || {})[w]) { const sh = shopFor(w); if (sh.rows.length) out.push({ lvl: "remind", title: dow >= 4 ? "Toca la compra de la semana que viene" : "Te falta la compra de esta semana", text: `Son ${sh.rows.length} productos para tu plan. En ${sh.cheap.name} te sale por unos ${Fmt.money0(sh.tot[sh.cheap.id])}, ${Fmt.money0(sh.tot[sh.dear.id] - sh.tot[sh.cheap.id])} menos que en ${sh.dear.name}.`, go: "#nutrition-plan", l: "Ver la lista", wk: w }); }
    }
    if (steps && steps.some((s) => !s.done)) { const n = steps.filter((s) => s.done).length, nx = steps.find((s) => !s.done); out.push({ lvl: "step", title: `Primeros pasos · ${n} de ${steps.length}`, text: nx.t + ".", go: nx.go, l: nx.l, act: nx.act }); }
    for (const b of S.budgets) {
      const v = spent[b.cat] || 0, name = Econ.catName(S, b.cat);
      if (v > b.amount) W(`Te has pasado en ${name}`, `Llevas ${Fmt.money0(v)} de ${Fmt.money0(b.amount)} este mes (+${Fmt.money0(v - b.amount)}). Compénsalo recortando Ocio lo que queda de mes, o sube el presupuesto si se quedó corto.`, "#economy-presupuestos", "Ver presupuestos");
      else if (b.amount && v >= (b.amount * b.alert) / 100) T(`${name} al ${Math.round((v / b.amount) * 100)} %`, `Te quedan ${Fmt.money0(b.amount - v)} hasta fin de mes.`, "#economy-presupuestos", "Ver presupuestos");
    }
    const pt = Econ.monthTotals(S, PREV);
    if (pt.income > 0 && PREV !== CUR) {
      const rate = pt.net / pt.income;
      if (rate < 0) W(`En ${monthLabel(PREV)} gastaste más de lo que ingresaste`, `La diferencia fue ${Fmt.money0(-pt.net)}. Antes de nada, revisa qué partida se disparó en el resumen.`, "#economy-dashboard", "Ver resumen");
      else if (rate < 0.1) T(`Ahorraste un ${Math.round(rate * 100)} % en ${monthLabel(PREV)}`, `La referencia es un ${STD.save} %. Si ahora es mucho, empieza por un ${STD.minSave} % y súbelo un punto cada mes. Truco: muévelo a ahorro el mismo día que cobras.`, "#economy-distribucion", "Ajustar reparto");
      else if (rate >= 0.2) G(`Buen mes: ahorraste un ${Math.round(rate * 100)} %`, `Estás en la referencia del ${STD.save} % o por encima.`);
      const viv = Econ.spentByRoot(S, PREV).c_viv || 0;
      if (viv / pt.income > STD.housing / 100) W("La vivienda pesa mucho", `Se lleva el ${Math.round((viv / pt.income) * 100)} % de tus ingresos; lo razonable es no pasar del ${STD.housing} %. Revisa suministros y seguros antes que nada.`, "#economy-presupuestos", "Ver gastos");
    }
    const em = this.avgExpense(), cash = k.liquid + k.savings;
    if (em > 0) {
      const m = cash / em;
      if (m < 1) W("Colchón de emergencia muy justo", `Tu dinero disponible cubre ${nf(m, 1)} meses de gastos. Primer objetivo: 1 mes (${Fmt.money0(em)}). Después, ${STD.efMin}–${STD.efMax} meses.`, "#economy-dashboard", "Ver objetivos");
      else if (m < STD.efMin) T(`Colchón: ${nf(m, 1)} meses`, `La referencia es tener entre ${STD.efMin} y ${STD.efMax} meses de gastos (${Fmt.money0(em * STD.efMin)}–${Fmt.money0(em * STD.efMax)}) en una cuenta aparte.`, "#economy-dashboard", "Ver objetivos");
    }
    const outs = S.tx.filter((t) => t.cat === "c_fuera" && t.date > addDays(TODAY, -7));
    if (outs.length >= 3) { const avg = sum(outs, (t) => t.amount) / outs.length, home = Nutri.planCost(S, TODAY, 7) / 21; T(`${outs.length} comidas fuera esta semana`, `De media ${Fmt.money(avg)} cada una, frente a ${Fmt.money(home)} por comida del plan. No es un problema si lo tenías previsto en Ocio.`, "#nutrition-plan", "Ver calendario"); }
    const exp = S.inventory.filter((l) => l.qty > 0 && l.expires <= addDays(TODAY, 2));
    if (exp.length) T(`${exp.length} producto${exp.length > 1 ? "s" : ""} caduca${exp.length > 1 ? "n" : ""} pronto`, exp.map((l) => Nutri.food(S, l.food).name).join(", ") + ". Úsalos en las próximas comidas.", "#nutrition-despensa", "Ver despensa");
    const st = S.strategies.find((x) => x.id === S.activeStrategy);
    if (st) { const tot = sum(Object.values(st.targets)); if (Math.abs(tot - 10000) > 50) W("Tu reparto no suma 100 %", `Ahora suma ${Fmt.pct(tot, 0)}. Cada euro debería tener un destino.`, "#economy-distribucion", "Ajustar reparto"); }
    if (!S.demo && S.tx.length && S.tx[0].date < addDays(TODAY, -5)) T("Hace días que no apuntas nada", "Dos minutos al día bastan. Si te cuesta, apunta solo los gastos de más de 10 €.", "#economy-movimientos", "Apuntar");
    return out;
  },
  tips(r) {
    const inc = this.income(), sec = r.sec, sub = r.sub;
    const L = {
      inicio: [["La regla 50/30/20", `Una referencia sencilla: ${STD.needs} % para lo necesario, ${STD.wants} % para caprichos y ${STD.save} % para ahorrar.${inc ? ` Con ${Fmt.money0(inc)} serían ${Fmt.money0(inc * 0.5)}, ${Fmt.money0(inc * 0.3)} y ${Fmt.money0(inc * 0.2)}.` : ""}`], ["Págate primero", "El día que cobras, mueve el ahorro a otra cuenta. Lo que queda es lo que puedes gastar."]],
      economy: [["Un movimiento, una historia", "Pon una descripción que entiendas dentro de un año: «Mercadona semana» mejor que «compra»."], ["Fondo de emergencia", `Entre ${STD.efMin} y ${STD.efMax} meses de gastos, en una cuenta separada que no toques.`]],
      "economy-presupuestos": [["Presupuestos realistas", "Empieza con lo que gastaste el mes pasado y recorta un 5–10 %. Un presupuesto imposible se abandona."], ["Alimentación", `En casa suele quedarse entre el 10 y el ${STD.food} % de los ingresos.`]],
      "economy-distribucion": [["Aunque sea poco", `Si no llegas al ${STD.save} %, empieza por un ${STD.minSave} %. Lo importante es el hábito; súbelo un punto al mes.`], ["Deudas primero", `Si tienes deudas caras (tarjetas, préstamos al consumo), destinar ahí parte del ahorro suele rendir más que invertir. Las cuotas no deberían pasar del ${STD.debt} %.`]],
      "economy-cartera": [["Primero el colchón", "Antes de invertir, ten varios meses de gastos en una cuenta disponible y paga las deudas caras. Las acciones nunca son seguras: pueden caer mucho y tardar años en recuperarse."]],
      "economy-simulador": [["El tiempo pesa más que la cantidad", "Aportar poco durante muchos años suele superar a aportar mucho durante pocos, por el interés compuesto. Las rentabilidades son hipótesis, no promesas."]],
      nutrition: [["Cocinar es ahorrar", "Una comida del plan cuesta una fracción de una fuera. No hace falta renunciar: decide cuántas comidas fuera quieres al mes y apúntalas."], ["Proteína", "Una referencia habitual para perder grasa entrenando es 1,6–2,2 g por kg de peso. Es orientativo, no una prescripción."]],
      "nutrition-plan": [["Planifica la compra", "Con el plan de la semana, la despensa calcula lo que falta. Comprar con lista evita caprichos y desperdicio."]],
      analytics: [["Correlación no es causa", "Que dos cosas suban juntas no significa que una cause la otra. Úsalo para hacerte preguntas."]],
      ajustes: [["Tus datos, en tu PC", "Nada sale de este equipo. Activa el cifrado si compartes el ordenador."]],
    };
    return [...(L[sec + "-" + sub] || []), ...(L[sec] || []), ...L.inicio].map(([title, text]) => ({ lvl: "tip", title, text }));
  },
  /* Avisos antes de guardar un movimiento: cosas que se salen de lo normal */
  checkTx(t, editId) {
    const w = [], inc = this.income(), others = S.tx.filter((x) => x.id !== editId);
    if (t.date > TODAY) w.push("La fecha es futura. Si es un gasto programado, está bien; si no, revisa el día.");
    if (t.date < addDays(TODAY, -365)) w.push("La fecha tiene más de un año. ¿Seguro que es correcta?");
    if (others.some((x) => x.amount === t.amount && x.date === t.date && x.desc.toLowerCase() === t.desc.toLowerCase())) w.push("Ya hay un movimiento igual ese mismo día. Podría estar duplicado.");
    if (Econ.isExpense(t) || ["transfer", "saving", "investment", "debt"].includes(t.kind)) {
      const acc = S.accounts.find((a) => a.id === t.account);
      if (acc && ["liquid", "savings"].includes(acc.kind)) { const before = Econ.balance({ ...S, tx: others }, acc.id); if (before - t.amount < 0) w.push(`${acc.name} quedaría en negativo (${Fmt.money0(before - t.amount)}).`); }
    }
    if (Econ.isExpense(t)) {
      if (inc && t.amount > inc * 0.3) w.push(`Es el ${Math.round((t.amount / inc) * 100)} % de tus ingresos del mes. Para gastos así, mejor planificarlo con antelación.`);
      const root = Econ.rootCat(S, t.cat), same = others.filter((x) => Econ.isExpense(x) && x.cat === t.cat && x.date > addDays(TODAY, -120)).map((x) => x.amount).sort((a, b) => a - b);
      if (same.length >= 4) { const med = same[Math.floor(same.length / 2)]; if (t.amount > med * 3) w.push(`Es ${nf(t.amount / med, 1)} veces lo que sueles gastar en ${Econ.catName(S, t.cat)} (${Fmt.money0(med)}).`); }
      const b = root && S.budgets.find((x) => x.cat === root.id);
      if (b && monthKey(t.date) === CUR) { const spent = sum(others.filter((x) => monthKey(x.date) === CUR && Econ.isExpense(x) && Econ.rootCat(S, x.cat)?.id === root.id), (x) => x.amount); if (spent <= b.amount && spent + t.amount > b.amount) w.push(`Con esto superas el presupuesto de ${root.name} en ${Fmt.money0(spent + t.amount - b.amount)}.`); }
    }
    if (t.cat === "c_fuera") { const n = others.filter((x) => x.cat === "c_fuera" && x.date > addDays(t.date, -7) && x.date <= t.date).length; if (n >= 2) w.push(`Sería tu comida fuera número ${n + 1} en 7 días.`); }
    return w;
  },
};

/* ---------------- Otto en pantalla ---------------- */
const Otto = {
  i: 0, list: [], open: false, tourI: -1,
  items() { const r = route(); return [...OttoBrain.alerts(), ...OttoBrain.tips(r)]; },
  place() {
    const el = $("#otto"); if (!el) return; const r = route(), welcome = !!S._welcome || !PROFILE;
    const hero = (welcome || r.sec === "inicio" || r.sec === "ai") && innerWidth > 860;
    el.classList.toggle("hero", hero); el.classList.toggle("dock", !hero); el.classList.toggle("welcome", welcome); el.classList.toggle("big", hero && !welcome && r.sec === "ai");
    Otto3D?.theme?.(document.documentElement.dataset.theme === "light" || (!document.documentElement.dataset.theme && !matchMedia("(prefers-color-scheme: dark)").matches));
    Otto3D?.outfit?.(welcome ? null : r.sec === "nutrition" ? "chef" : r.sec === "economy" ? "money" : null);
    const n = S.ui?.ottoQuiet ? 0 : OttoBrain.alerts().filter((a) => a.lvl === "warn" || a.lvl === "step" || a.lvl === "remind").length;
    const b = $("#ottoBadge"); b.hidden = !n || welcome; b.textContent = n;
    el.setAttribute("aria-label", n ? `Otto: ${n} aviso${n > 1 ? "s" : ""}. Pulsa para verlos.` : "Otto: pulsa para un consejo");
    if (window.Otto3D) { Otto3D.setStill(document.documentElement.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches); Otto3D.refresh(); }
    if (this.open) this.position();
  },
  position() {
    const el = $("#otto"), bb = $("#ottoBubble"), main = $(".main");
    if (el.classList.contains("welcome")) { bb.style.position = "absolute"; bb.style.top = el.offsetTop + el.offsetHeight - 10 + "px"; bb.style.right = main.clientWidth - el.offsetLeft - el.offsetWidth + "px"; bb.style.bottom = "auto"; bb.classList.remove("left", "up"); }
    else if (el.classList.contains("hero") && this.tourI < 0) { bb.style.position = "absolute"; bb.style.top = el.offsetTop + 24 + "px"; bb.style.right = main.clientWidth - el.offsetLeft - 6 + "px"; bb.style.bottom = "auto"; bb.classList.add("left"); bb.classList.remove("up"); }
    else { bb.style.position = "fixed"; bb.style.top = "auto"; bb.style.right = innerWidth < 761 ? "12px" : "22px"; bb.style.bottom = Math.max(el.offsetHeight + 30, innerHeight - el.getBoundingClientRect().top + 10) + "px"; bb.classList.add("up"); bb.classList.remove("left"); }
  },
  show(item, meta = "") {
    const bb = $("#ottoBubble"), kind = { warn: "Aviso", tip: "Consejo", ok: "Bien hecho", step: "Primeros pasos", guide: "Guía", remind: "Recordatorio", update: "Actualización" }[item.lvl] || "Otto";
    bb.innerHTML = `<div class="ob-head"><b>Otto</b><span class="pill ${item.lvl === "warn" ? "neg" : item.lvl === "ok" ? "pos" : ""}">${kind}</span><span class="spacer"></span><button class="icon-btn" data-act="ottoClose" aria-label="Cerrar">✕</button></div>
      <div class="ob-title">${esc(item.title)}</div><div class="ob-text">${esc(item.text)}</div>
      ${item.tour ? `<div class="hstack" style="gap:6px"><button class="btn sm ghost" data-act="tourSkip">${item.last ? "Seguir mirando" : "Omitir"}</button><span class="spacer"></span><span class="faint num" style="font-size:11.5px">${meta}</span>${this.tourI > 0 ? `<button class="btn sm" data-act="tourPrev">Atrás</button>` : ""}${item.last ? `<button class="btn sm primary" data-act="startOverOk">Empezar de cero</button>` : `<button class="btn sm primary" data-act="tourNext">Siguiente</button>`}</div>` : item.go || item.act || item.next !== false ? `<div class="hstack" style="gap:6px">${item.act ? `<button class="btn sm primary" data-act="${item.act}">${esc(item.l)}</button>` : item.go ? `<a class="btn sm primary" href="${item.go}" data-act="ottoGo" data-go="${item.go}">${esc(item.l || "Ver")}</a>` : ""}${item.next !== false ? `<button class="btn sm ghost" data-act="ottoNext">Otro consejo</button>` : ""}<span class="spacer"></span><span class="faint num" style="font-size:11.5px">${meta}</span></div>` : ""}
      ${item.tour || item.lvl === "update" ? "" : `<div class="faint" style="font-size:11px">Referencias orientativas. Otto calcula en tu PC, sin internet.</div>`}`;
    bb.hidden = false; this.open = true; this.position(); bb.classList.remove("in"); void bb.offsetWidth; bb.classList.add("in");
  },
  toggle() {
    if (this.open) { this.close(); return; }
    this.list = this.items(); this.i = 0; Otto3D?.hop?.();
    if (!this.list.length) return; this.show(this.list[0], `1/${this.list.length}`);
  },
  next() { if (!this.list.length) return; this.i = (this.i + 1) % this.list.length; Otto3D?.hop?.(); this.show(this.list[this.i], `${this.i + 1}/${this.list.length}`); },
  close() { $("#ottoBubble").hidden = true; this.open = false; },
  unfocus() { document.querySelectorAll(".tour-focus").forEach((e) => e.classList.toggle("tour-focus", false)); },
  tour(i) {
    if (i < 0 || i >= TOUR.length) { this.endTour(); return; }
    const st = TOUR[i]; this.tourI = i; this.close();
    if (location.hash.slice(1) !== st.go) location.hash = st.go;
    setTimeout(() => {
      if (this.tourI !== i) return;
      this.unfocus();
      const el = $("#view " + st.el) || $("#view .bento > *");
      if (el) { el.classList.add("tour-focus"); el.scrollIntoView({ block: "center", behavior: "smooth" }); }
      Otto3D?.hop?.(); this.show({ lvl: "guide", tour: true, last: !!st.last, title: st.title, text: st.text }, `${i + 1}/${TOUR.length}`);
    }, 450);
  },
  endTour() { this.tourI = -1; this.unfocus(); this.close(); },
  kicked(on) {
    const el = $("#otto"); if (!el || el.classList.contains("kicked") === on) return;
    el.classList.toggle("kicked", on);
    if (on) { if (this.open) this.close(); Otto3D?.kick?.(); } else Otto3D?.hop?.();
  },
  say(title, text, lvl = "tip") { if (S.ui?.ottoQuiet && lvl !== "guide") return; Otto3D?.hop?.(); this.show({ lvl, title, text, next: false }); },
};


/* ---------------- Visita guiada del ejemplo ---------------- */
const TOUR = [
  { go: "inicio", el: ".portals", title: "Dos mundos, una sola casa", text: "Inicio te deja elegir: Finanzas o Dietas, con el mismo peso. Pulsa cualquiera de las dos tarjetas para entrar." },
  { go: "inicio", el: ".bridge", title: "Comer también es dinero", text: "Aquí ves lo que se va en súper y en comidas fuera frente a tu presupuesto de alimentación. Si cocinas lo planificado, esta barra baja." },
  { go: "economy-dashboard", el: ".bento > :first-child", title: "Tu resumen del mes", text: "Ingresos, gastos y patrimonio de un vistazo. Los números son de una persona ficticia: los tuyos empezarán en cero." },
  { go: "economy-movimientos", el: ".table-wrap", title: "Cada euro, apuntado", text: "Los movimientos se añaden con + Nuevo. Si algo se sale de lo normal (un gasto enorme, un presupuesto que revienta), te aviso antes de guardar." },
  { go: "economy-presupuestos", el: ".bento > :first-child", title: "Presupuestos con aviso", text: "Cada anillo es un límite mensual. Cuando pasas del porcentaje de alerta se pone en naranja; si lo superas, en rojo." },
  { go: "economy-distribucion", el: ".bento > :first-child", title: "Reparto del sueldo", text: "Decide qué parte va a fijos, comida, ahorro, inversión y ocio. Como referencia uso el 50/30/20, pero lo adaptas a tu vida." },
  { go: "nutrition-hoy", el: ".bento > :first-child", title: "Dietas: tu día", text: "Calorías y macros de hoy frente a tu objetivo, con lo que te cuesta cada comida. Puedes subir una foto del plato y te propongo ingredientes y gramos." },
  { go: "nutrition-plan", el: ".cal", title: "Cinco semanas ya planificadas", text: "Desayuno, comida y cena para cinco semanas. Arrastra para cambiar platos. Si cenas fuera, pulsa «Comí fuera» y el gasto va a Ocio › Comidas fuera de casa." },
  { go: "nutrition-despensa", el: ".bento > :first-child", title: "La despensa sabe lo que falta", text: "Comparo el plan con lo que tienes y te preparo la lista de la compra, avisando de lo que caduca pronto." },
  { go: "analytics", el: ".bento > :first-child", title: "Cruces entre dinero, comida y cuerpo", text: "Cuando haya unos meses de datos, aquí verás si comer mejor te sale más caro, o cómo cambia tu peso con el plan." },
  { go: "inicio", el: ".demo-cta", title: "¿Empezamos con lo tuyo?", text: "Eso es todo el ejemplo. Cuando quieras, empieza de cero y te guío paso a paso con tus propios números, por pocos que sean.", last: true },
];

/* ---------------- Bienvenida y guía inicial ---------------- */
let wz = { step: 0, name: "", income: 0, payday: 1, cc: 0, sav: 0, cash: 0, debt: 0, viv: 0, sum: 0, tra: 0, sus: 0, cuota: 0, food: 0 };
const WZ_SAY = [
  ["Hola, soy Otto", "Te ayudo a ordenar tu dinero y tu comida, aunque sea poco lo que entra. Todo se queda en tu PC."],
  ["Empecemos por lo que entra", "Pon lo que cobras al mes, ya limpio de impuestos. Si varía, pon una media prudente."],
  ["Una foto de hoy", "¿Cuánto tienes ahora mismo? Deja en 0 lo que no tengas. Las deudas, en positivo: yo las resto."],
  ["Lo que pagas sí o sí", "Gastos que se repiten cada mes. Si no sabes la cifra exacta, una aproximación vale; luego lo ajustas."],
  ["Mi propuesta", "Con tus números te propongo un reparto. Puedes cambiarlo cuando quieras en Finanzas › Reparto."],
];
function wzPlan() {
  const inc = wz.income * 100, fixed = (wz.viv + wz.sum + wz.tra + wz.sus + wz.cuota) * 100, food = wz.food * 100, needs = fixed + food, rest = inc - needs;
  let save = inc ? clamp(Math.round(((rest * 0.4) / inc) * 100), STD.minSave, 30) : STD.minSave; if (rest <= 0) save = 0;
  const pct = (v) => (inc ? Math.round((v / inc) * 10000) : 0);
  const t = { b_fix: pct((wz.viv + wz.sum + wz.sus) * 100), b_ali: pct(food), b_sav: Math.round(save * 100 * 0.7), b_inv: Math.round(save * 100 * 0.3) };
  const otr = pct((wz.tra + wz.cuota) * 100), left = Math.max(0, 10000 - t.b_fix - t.b_ali - t.b_sav - t.b_inv - otr); t.b_oci = Math.round(left * 0.6); t.b_otr = otr + left - t.b_oci;
  const warns = [];
  if (inc && needs > inc) warns.push(`Tus gastos fijos y la comida (${Fmt.money0(needs)}) superan tus ingresos (${Fmt.money0(inc)}). Lo primero es recortar alguno de ellos o buscar ingresos extra; mientras, no te propongo ahorro.`);
  if (inc && (wz.viv + wz.sum) * 100 > inc * STD.housing / 100) warns.push(`La vivienda se lleva el ${Math.round(((wz.viv + wz.sum) * 100 / inc) * 100)} % de tus ingresos. Lo razonable es no pasar del ${STD.housing} %.`);
  if (inc && wz.cuota * 100 > inc * STD.debt / 100) warns.push(`Las cuotas de deuda pasan del ${STD.debt} % de tus ingresos. Prioriza devolver la deuda más cara.`);
  if (inc && food > inc * 0.2) warns.push(`La comida supera el 20 % de tus ingresos. Planificar el menú suele bajarlo.`);
  return { inc, fixed, food, needs, rest, save, t, warns, ef: needs * STD.efMin };
}
function vWelcome() {
  const s = wz.step, F = (id, label, v, hint = "") => `<div class="field"><label for="wz_${id}">${label}</label><input class="input num" id="wz_${id}" data-wz="${id}" type="number" min="0" step="1" value="${v || ""}" placeholder="0">${hint ? `<span class="faint" style="font-size:11.5px">${hint}</span>` : ""}</div>`;
  const dots = `<div class="wz-dots">${[1, 2, 3, 4].map((i) => `<span class="${i <= s ? "on" : ""}"></span>`).join("")}</div>`;
  const nav = (next = "Siguiente") => `<div class="hstack" style="justify-content:space-between;margin-top:6px"><button class="btn ghost" data-act="wzBack">Atrás</button><button class="btn primary" data-act="wzNext">${next}</button></div><div id="wzErr"></div>`;
  let body = "";
  if (s === 0) body = `<div class="wz-brand"><img src="otto-logo.png" alt=""><div><b>Otto</b><span>Personal OS</span></div></div>
    <h1 class="display">Hola.<br><span class="soft">Ordenemos tu dinero y tu mesa.</span></h1>
    <p class="muted" style="max-width:520px;margin:0">Te haré unas pocas preguntas para dejarlo todo preparado. Tarda dos minutos y puedes cambiarlo después.</p>
    <div class="wz-choices"><button class="wz-choice glass reactive primary-choice" data-act="wzStart"><b>Empezar desde cero</b><span>Con tus datos reales. Te guío paso a paso.</span></button>
    <button class="wz-choice glass reactive" data-act="wzDemo"><b>Ver un ejemplo</b><span>Datos ficticios para curiosear. Podrás empezar de cero desde Ajustes.</span></button></div>`;
  if (s === 1) body = `${dots}<h1 class="display">¿Cuánto entra<br><span class="soft">cada mes?</span></h1><div class="form-grid">
    <div class="field"><label for="wz_name">Cómo quieres que te llame</label><input class="input" id="wz_name" data-wz="name" value="${esc(wz.name)}" placeholder="Tu nombre"></div>
    ${F("income", "Ingresos netos al mes (€)", wz.income, "Nómina, pensión, lo que sea: lo que llega a tu cuenta.")}
    ${F("payday", "Día del mes en que cobras", wz.payday)}</div>${nav()}`;
  if (s === 2) body = `${dots}<h1 class="display">Tu dinero<br><span class="soft">hoy.</span></h1><div class="form-grid">
    ${F("cc", "Cuenta corriente (€)", wz.cc)}${F("sav", "Ahorros (€)", wz.sav)}${F("cash", "Efectivo (€)", wz.cash)}${F("debt", "Deudas pendientes (€)", wz.debt, "Préstamos, tarjetas… el total que debes.")}</div>${nav()}`;
  if (s === 3) {
    const inc = wz.income || 0, tot = wz.viv + wz.sum + wz.tra + wz.sus + wz.cuota + wz.food;
    body = `${dots}<h1 class="display">Lo que pagas<br><span class="soft">sí o sí.</span></h1><div class="form-grid">
    ${F("viv", "Alquiler o hipoteca", wz.viv)}${F("sum", "Luz, agua, gas, internet", wz.sum)}${F("tra", "Transporte", wz.tra)}${F("sus", "Suscripciones", wz.sus)}${F("cuota", "Cuotas de deudas", wz.cuota)}${F("food", "Comida en casa (aprox.)", wz.food, "Si no lo sabes, unos 200–300 € por persona.")}</div>
    <div class="wz-meter"><div class="hstack" style="justify-content:space-between"><span class="muted">Fijos sobre tus ingresos</span><b class="num" id="wzPct">${inc ? Math.round((tot / inc) * 100) + " %" : "—"}</b></div><div class="bar" style="height:10px"><i id="wzBar" style="width:${inc ? Math.min(100, (tot / inc) * 100) : 0}%;background:${inc && tot / inc > 0.6 ? "var(--neg)" : "var(--grad)"}"></i></div><span class="faint" style="font-size:12px">Referencia: lo necesario no debería pasar del ${STD.needs}–60 %.</span></div>${nav("Ver mi plan")}`;
  }
  if (s === 4) {
    const p = wzPlan(), names = { b_fix: "Vivienda y fijos", b_ali: "Comida", b_sav: "Ahorro", b_inv: "Inversión", b_oci: "Ocio y caprichos", b_otr: "Transporte, deudas y otros" }, col = { b_fix: "var(--economy)", b_ali: "var(--nutrition)", b_sav: "var(--pos)", b_inv: "var(--info)", b_oci: "var(--physical)", b_otr: "var(--faint)" };
    const parts = Object.entries(p.t).filter(([, v]) => v > 0).map(([k, v]) => ({ key: k, name: names[k], value: v, color: col[k], label: Fmt.pct(v, 0) }));
    body = `${dots}<h1 class="display">Tu plan,<br><span class="soft">${esc(wz.name || "")} ${wz.name ? "· " : ""}${Fmt.money0(p.inc)} al mes.</span></h1>
    <div class="wz-plan"><div>${Viz.donut(parts, { size: 230, center: Fmt.pct((p.t.b_sav + p.t.b_inv), 0), sub: "para tu futuro" })}</div>
    <div class="vstack" style="gap:8px;min-width:0">${Object.entries(p.t).map(([k, v]) => `<div class="hstack" style="justify-content:space-between"><span class="hstack" style="gap:8px"><span class="swatch" style="background:${col[k]}"></span>${names[k]}</span><span class="num"><b>${Fmt.pct(v, 0)}</b> <span class="muted">${Fmt.money0((p.inc * v) / 10000)}</span></span></div>`).join("")}
    <div class="note">Fondo de emergencia: primer objetivo ${Fmt.money0(p.needs || 0)} (1 mes), meta ${Fmt.money0(p.ef)} (${STD.efMin} meses).</div>
    ${p.warns.map((w) => `<div class="note warn">${esc(w)}</div>`).join("")}</div></div>
    <p class="faint" style="font-size:12px;margin:0">Comparado con la referencia 50/30/20: lo necesario ${Fmt.pct(p.t.b_fix + p.t.b_ali, 0)} (ref. ${STD.needs} %), ahorro e inversión ${Fmt.pct(p.t.b_sav + p.t.b_inv, 0)} (ref. ${STD.save} %). Son referencias, no reglas.</p>
    <div class="hstack" style="justify-content:space-between"><button class="btn ghost" data-act="wzBack">Atrás</button><button class="btn primary" data-act="wzFinish">Usar este plan</button></div>`;
  }
  return `<div class="welcome rise" style="--i:0">${body}</div>`;
}
function wzRead() { $$("[data-wz]").forEach((el) => { const k = el.dataset.wz; wz[k] = k === "name" ? el.value.trim() : Math.max(0, +el.value || 0); }); }
function wzSay() { const [t, x] = WZ_SAY[Math.min(wz.step, 4)]; Otto.say(t, x, "guide"); }
function buildFromWizard() {
  const base = buildDemo(), p = wzPlan(), inc = p.inc;
  const accounts = [{ id: "acc_cc", name: "Cuenta corriente", kind: "liquid", opening: wz.cc * 100 }, { id: "acc_sav", name: "Ahorros", kind: "savings", opening: wz.sav * 100 }];
  if (wz.cash) accounts.push({ id: "acc_cash", name: "Efectivo", kind: "liquid", opening: wz.cash * 100 });
  if (wz.debt) accounts.push({ id: "acc_debt", name: "Deudas", kind: "liability", opening: -wz.debt * 100 });
  const budgets = [];
  if (wz.viv + wz.sum) budgets.push({ cat: "c_viv", amount: (wz.viv + wz.sum) * 100, alert: 90 });
  if (wz.food) budgets.push({ cat: "c_ali", amount: wz.food * 100, alert: 85 });
  if (wz.tra) budgets.push({ cat: "c_tra", amount: wz.tra * 100, alert: 90 });
  if (wz.sus) budgets.push({ cat: "c_sus", amount: wz.sus * 100, alert: 100 });
  budgets.push({ cat: "c_oci", amount: Math.round((inc * p.t.b_oci) / 10000), alert: 80 });
  const mon = addDays(TODAY, -((new Date(TODAY + "T12:00:00Z").getUTCDay() + 6) % 7));
  return {
    ...base, accounts, tx: [], valuations: [], budgets, meals: [], inventory: [], measurements: [],
    strategies: [{ id: "st_otto", name: "Plan de Otto", scope: "income", targets: p.t }], activeStrategy: "st_otto",
    goals: [{ n: "Fondo de emergencia · 1 mes", kind: "emergency", tgt: Math.max(p.needs, 10000) }, { n: `Fondo de emergencia · ${STD.efMin} meses`, kind: "emergency", tgt: Math.max(p.ef, 30000) }],
    planStart: mon, planWeeks: 4, plan: Nutri.defaultPlan(mon, 4), photos: { ...DEFAULT_PHOTOS }, _v: 6,
    profile: { ...base.profile, name: wz.name || "", income: inc, payday: wz.payday || 1, fixedMonthly: p.needs, weight: null, target: null },
    demo: false, ui: { ottoIntro: true },
    ...(S.bank?.linked ? { bank: { map: {}, last: "", linked: true, full: true } } : {}),
  };
}
const OTTO_ACT = {
  ottoGo: (el) => { const it = Otto.list[Otto.i]; if (it?.wk) wkSel = it.wk; location.hash = el.dataset.go.slice(1); Otto.close(); if (it?.wk) render(); },
  ottoNext: () => Otto.next(),
  ottoClose: () => Otto.endTour(),
  tourStart: () => Otto.tour(0),
  tourNext: () => Otto.tour(Otto.tourI + 1),
  tourPrev: () => Otto.tour(Otto.tourI - 1),
  tourSkip: () => { Otto.endTour(); toast("Visita omitida. La tienes en Inicio cuando quieras."); },
  wzStart: () => { wz.step = 1; render(); wzSay(); },
  wzDemo: () => { delete S._welcome; Otto.close(); location.hash = "inicio"; commit(); setTimeout(() => Otto.tour(0), 600); },
  wzBack: () => { wzRead(); wz.step = Math.max(0, wz.step - 1); render(); wzSay(); },
  wzNext: () => {
    wzRead();
    if (wz.step === 1 && !wz.income) { $("#wzErr").innerHTML = `<div class="note warn">Necesito al menos una cifra aproximada de ingresos para proponerte un plan. Si ahora no tienes, pon 0 en todo y lo ajustamos luego.</div>`; if (!$("#wzErr").dataset.ok) { $("#wzErr").dataset.ok = 1; return; } }
    wz.step++; render(); wzSay();
  },
  wzFinish: () => { const n = buildFromWizard(); try { localStorage.setItem(STORE_KEY, JSON.stringify(n)); } catch (e) {} S = n; Otto.close(); location.hash = "inicio"; location.reload(); },
  startOver: () => modal("Empezar de cero", `<p style="margin:0">Se borran los datos de este prototipo y Otto te guiará desde el principio. ¿Continuar?</p>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="startOverOk">Empezar de cero</button>`),
  startOverOk: () => { try { localStorage.removeItem(STORE_KEY); } catch (e) {} location.hash = "inicio"; location.reload(); },
};
