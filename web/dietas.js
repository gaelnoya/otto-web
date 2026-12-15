/* Dietas: plantilla semanal con fotos (idea de Gael), selector de semana, editor de cada comida,
   compra semanal comparando supermercados y nota de salud de cada alimento. */
const DAYS_L = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
let calSel = TODAY, wkSel = null, calMonth = null;
const weekOf = (d) => addDays(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7));
const planWeekList = () => [...Array(S.planWeeks || 4)].map((_, w) => addDays(S.planStart, w * 7));
const foodById = (id) => S.foods.find((f) => f.id === id);

/* ---------- salud ---------- */
function healthBadge(f, live = true) {
  if (!f) return ""; const h = Health.score(f);
  return `<span class="hb ${h.cls}" ${live ? `data-act="healthWhy" data-f="${f.id}" role="button" tabindex="0"` : ""} title="Salud: ${h.label} (${h.score}/100)${live ? ". Pulsa para ver por qué" : ""}"><i></i>${h.score}</span>`;
}
function healthBlock(f) {
  const h = Health.score(f), pr = Prices.of(f, 1000);
  return `<div class="hl-top"><div class="hl-score ${h.cls}"><b class="num">${h.score}</b><span>/100</span></div><div class="vstack" style="gap:2px"><b style="font-size:18px">${h.label}</b><span class="muted">${esc(f.name)} · ${esc(f.cat)}</span></div></div>
    <div class="hl-why">${h.why.map((w) => `<div class="hl-row"><span class="hl-dot ${w.l}"></span><div><b>${esc(w.t)}</b><div class="faint">${esc(w.d)}</div></div></div>`).join("")}</div>
    <div class="hstack" style="gap:8px;flex-wrap:wrap">${STORES.map((st) => `<span class="pill"><span class="swatch" style="background:${st.c}"></span>${st.name} · ${Fmt.money(pr[st.id])}/kg</span>`).join("")}</div>
    <div class="faint" style="font-size:11.5px">Nota calculada por Otto con el método que publica Yuka: 60 % calidad nutricional (Nutri-Score), 30 % aditivos y 10 % ecológico. Si quieres contrastarla, escanea el producto en la app de Yuka. Precios de ejemplo.</div>`;
}

/* ---------- compra semanal ---------- */
function shopFor(w) {
  const cur = weekOf(TODAY), from = w === cur ? TODAY : w, days = 7 - Math.round((Date.parse(from) - Date.parse(w)) / 864e5);
  const need = Nutri.planNeeds(S, from, days), extra = (S.shopExtra || {})[w] || [];
  for (const x of extra) need[x.fid] = (need[x.fid] || 0) + x.g;
  const rows = Object.entries(need).map(([fid, g]) => {
    const f = foodById(fid); if (!f) return null;
    const stock = w === cur ? Nutri.stock(S, fid) : 0, buy = Math.ceil(Math.max(0, g - stock) / 50) * 50; if (!buy) return null;
    const pr = Prices.of(f, buy), best = STORES.reduce((a, b) => (pr[b.id] < pr[a.id] ? b : a)).id;
    return { f, g: buy, pr, best };
  }).filter(Boolean).sort((a, b) => b.pr[b.best] - a.pr[a.best]);
  const tot = Object.fromEntries(STORES.map((st) => [st.id, sum(rows, (r) => r.pr[st.id])])), mix = sum(rows, (r) => r.pr[r.best]);
  const cheap = STORES.reduce((a, b) => (tot[b.id] < tot[a.id] ? b : a)), dear = STORES.find((s) => s !== cheap);
  return { rows, tot, mix, cheap, dear, done: (S.shopDone || {})[w] };
}
function shopPanel(w, wi) {
  const sh = shopFor(w), nextMon = addDays(w, 0), cur = weekOf(TODAY);
  if (!sh.rows.length) return P("c12", `${PH(`Compra de la semana ${wi + 1}`, "", "cart")}<div class="faint">No te falta nada para esta semana: lo que pide el plan ya está en tu despensa o ya está consumido.</div>`);
  const save = (sh.tot[sh.dear.id] || 0) - sh.tot[sh.cheap.id], split = sh.tot[sh.cheap.id] - sh.mix;
  const status = sh.done ? `<span class="pill pos">Compra hecha</span>` : w < cur ? "" : `<span class="pill warn-pill">${w === cur ? "Pendiente esta semana" : "Hazla antes del " + dateLabel(nextMon)}</span>`;
  return P("c12", `${PH(`Compra de la semana ${wi + 1}`, `${status}${sh.done ? `<button class="btn sm ghost" data-act="shopUndo" data-w="${w}">Deshacer</button>` : `<button class="btn sm" data-act="shopDone" data-w="${w}">Ya la hice</button>`}<button class="btn sm primary" data-act="purchase">Registrar compra</button>`, "cart")}
    <div class="shop-otto"><img src="otto-logo.png" alt=""><div><b>Otto recomienda ${sh.cheap.name}</b><span class="muted"> Esta semana te sale ${Fmt.money(save)} más barata que en ${sh.dear.name}.${split > 20 ? ` Si compras cada cosa donde es más barata ahorras ${Fmt.money(split)} más, pero son dos viajes.` : ""}</span></div></div>
    <div class="table-wrap"><table class="shop"><thead><tr><th>Alimento</th><th>Salud</th><th class="r">Cantidad</th>${STORES.map((st) => `<th class="r"><span class="swatch" style="background:${st.c}"></span>${st.name}</th>`).join("")}</tr></thead>
    <tbody>${sh.rows.map((r) => `<tr><td><b style="font-weight:550">${esc(r.f.name)}</b></td><td>${healthBadge(r.f)}</td><td class="r num">${r.g >= 1000 ? nf(r.g / 1000, 2) + " kg" : r.g + " g"}</td>${STORES.map((st) => `<td class="r num ${r.best === st.id ? "best" : "faint"}" data-l="${st.name}">${Fmt.money(r.pr[st.id])}</td>`).join("")}</tr>`).join("")}</tbody>
    <tfoot><tr><td colspan="3"><b>Total</b> <span class="faint">· mezclando súpers: ${Fmt.money(sh.mix)}</span></td>${STORES.map((st) => `<td class="r num ${st === sh.cheap ? "best" : ""}" data-l="${st.name}"><b>${Fmt.money(sh.tot[st.id])}</b></td>`).join("")}</tr></tfoot></table></div>
    <div class="hstack" style="gap:10px;flex-wrap:wrap"><span class="faint" style="font-size:12px;flex:1;min-width:240px">Cantidades redondeadas a 50 g${w === cur ? ", ya restado lo que tienes en la despensa" : ""}. Precios leídos de las webs de Mercadona y Consum para Valencia (${esc(S.settings.cp || "46001")}) · ${S.pricesAt ? "actualizados " + dateLabel(S.pricesAt) : "sin actualizar"}. En este prototipo la lectura es simulada. Pulsa la nota de salud para ver el porqué.</span><button class="btn sm" data-act="pricesUpdate">Actualizar precios</button></div>`);
}

/* ---------- selector de semana ---------- */
function weekPicker(weeks) {
  const m0 = calMonth || wkSel.slice(0, 7), [y, mo] = m0.split("-").map(Number), rows = [];
  for (let w = weekOf(m0 + "-01"); w.slice(0, 7) <= m0; w = addDays(w, 7)) rows.push(w);
  return `<div class="wp glass flat"><div class="wp-h"><button class="icon-btn" data-act="wkMonth" data-dir="-1" aria-label="Mes anterior">‹</button><b>${MONTHS_L[mo - 1]} ${y}</b><button class="icon-btn" data-act="wkMonth" data-dir="1" aria-label="Mes siguiente">›</button></div>
    <div class="wp-row dow">${["L", "M", "X", "J", "V", "S", "D"].map((d) => `<span>${d}</span>`).join("")}</div>
    ${rows.map((w) => { const i = weeks.indexOf(w); return `<div class="wp-row ${i >= 0 ? "plan" : ""} ${w === wkSel ? "on" : ""}" data-act="wkPick" data-w="${w}" role="button" tabindex="0" aria-label="Semana del ${dateLabel(w)}${i >= 0 ? `, semana ${i + 1} del plan` : ""}">${[...Array(7)].map((_, k) => { const d = addDays(w, k); return `<span class="${d.slice(0, 7) !== m0 ? "out" : ""} ${d === TODAY ? "today" : ""}">${+d.slice(8)}</span>`; }).join("")}</div>`; }).join("")}
    <div class="wp-chips">${weeks.map((w, i) => `<button class="${w === wkSel ? "on" : ""}" data-act="wkPick" data-w="${w}">S${i + 1}</button>`).join("")}</div></div>`;
}
const MONTHS_L = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

/* ---------- vista semana ---------- */
function nuPlan() {
  const weeks = planWeekList();
  if (!wkSel || !weeks.includes(wkSel)) wkSel = weeks.includes(weekOf(TODAY)) ? weekOf(TODAY) : weeks[0];
  const wi = weeks.indexOf(wkSel), days = [...Array(7)].map((_, i) => addDays(wkSel, i)), tg = S.nutritionTargets.kcal;
  afterRender.push(bindPlannerDnD);
  const cell = (d, s) => {
    const m = Nutri.mealAt(S, d, s), rid = Nutri.planned(S, d, s), r = rid && S.recipes.find((x) => x.id === rid), k = `${d}|${s}`;
    if (m?.out) return `<button class="wk-cell out" data-cell="${k}" data-act="mealEdit" data-k="${k}" aria-label="${s} del ${dateLabel(d)}: fuera"><span class="wk-ph none">${icon("out")}</span><span class="wk-cap"><b>Fuera · ${Fmt.money0(m.out.amount)}</b><span>${esc(m.out.place)}</span></span></button>`;
    const src = rid && S.photos?.["recipe:" + rid], per = r ? Nutri.recipe(S, rid).per : null;
    return `<button class="wk-cell ${m?.consumed ? "done" : ""} ${src ? "has" : ""}" data-cell="${k}" ${r && !m?.consumed ? `draggable="true" data-drag-from="${k}"` : ""} data-act="mealEdit" data-k="${k}" aria-label="${s} del ${dateLabel(d)}: ${r ? esc(r.name) : "sin plan"}. Pulsa para editar">
      ${src ? `<img class="wk-ph" src="${src}" alt="" loading="lazy" draggable="false">` : `<span class="wk-ph none" style="--c:${r ? Viz.FOOD_COLOR[r.items[0]?.[0]] || "var(--g2)" : "var(--line-2)"}">${icon("camera")}</span>`}
      ${m?.consumed ? `<span class="wk-ok" title="Consumida">✓</span>` : ""}
      <span class="wk-cap"><b>${r ? esc(r.name) : "Sin plan"}</b>${per ? `<span class="num">${nf(per.kcal)} kcal · ${Fmt.money(per.cost)}</span>` : ""}</span></button>`;
  };
  const board = `<div class="wk-board"><span></span>${days.map((d, i) => `<div class="wk-dow ${d === TODAY ? "today" : ""}"><b>${DAYS_L[i]}</b><span>${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]}</span></div>`).join("")}
    ${SLOTS.map((s) => `<div class="wk-slot"><span>${s === "Desayuno" ? "Desayunos" : s === "Comida" ? "Comidas" : "Cenas"}</span></div>` + days.map((d) => cell(d, s)).join("")).join("")}</div>`;
  const wCost = Nutri.planCost(S, wkSel, 7), avg = sum(days, (d) => Nutri.dayPlanned(S, d).kcal) / 7, outs = S.meals.filter((m) => m.out && days.includes(m.date));
  const chips = S.recipes.map((r) => `<div class="chip" draggable="true" data-drag-recipe="${r.id}"><span class="tn" style="--c:${Viz.FOOD_COLOR[r.items[0]?.[0]] || "var(--field)"}">${thumb(r.id)}</span><span>${esc(r.name)}</span></div>`).join("");
  return `<div class="bento">
  ${P("c12", `${PH(`Semana ${wi + 1} de ${weeks.length}`, `<span class="pill">${dateLabel(days[0])} – ${dateLabel(days[6])}</span><button class="icon-btn" data-act="wkStep" data-dir="-1" ${wi ? "" : "disabled"} aria-label="Semana anterior">‹</button><button class="icon-btn" data-act="wkStep" data-dir="1" ${wi < weeks.length - 1 ? "" : "disabled"} aria-label="Semana siguiente">›</button>`, "calendar")}
    <div class="wk">
      <div class="wk-main"><div class="wk-scroll">${board}</div>
        <span class="faint" style="font-size:12px">Pulsa un plato para cambiarlo o editar sus ingredientes. Arrástralo a otro día para intercambiarlos.</span></div>
      <aside class="wk-side"><div class="eyebrow" style="--c:var(--nutrition)">Seleccionar semana</div>${weekPicker(weeks)}
        <div class="wk-stats">${stat("Coste de la semana", Fmt.money0(wCost), "si cocinas todo lo planificado")}${stat("Media al día", nf(avg) + " kcal", `objetivo ${nf(tg)} kcal`)}${outs.length ? stat("Comidas fuera", outs.length + "", Fmt.money(sum(outs, (m) => m.out.amount))) : ""}</div>
        <button class="btn sm ghost" data-act="regenPlan">Restablecer plan de 4 semanas</button></aside>
    </div>`)}
  ${shopPanel(wkSel, wi)}
  ${P("c12", `${PH("Tus platos", `<button class="btn sm" data-act="newRecipe">+ Plato</button>`)}<div class="hstack" style="gap:8px">${chips}</div><span class="faint" style="font-size:12px">Arrastra un plato a cualquier hueco de la semana.</span>`)}
  </div>`;
}

/* ---------- editor de una comida ---------- */
let me = null;
function mePer() {
  let t = Nutri.zero(); for (const [fid, g] of me.items) if (foodById(fid)) t = Nutri.add(t, Nutri.ofFood(S, fid, +g || 0));
  const per = {}; for (const k in t) per[k] = t[k] / Math.max(1, me.servings); return per;
}
function meMacros() { const p = mePer(); return `<span class="pill num">${nf(p.kcal)} kcal</span><span class="pill num">P ${nf(p.p)} g</span><span class="pill num">C ${nf(p.c)} g</span><span class="pill num">G ${nf(p.f)} g</span><span class="pill num">${Fmt.money(p.cost)} por ración</span>`; }
function mealEditor(k) {
  const [d, s] = k.split("|"), m = Nutri.mealAt(S, d, s);
  if (m?.out) return modal(`${s} · ${dateLabel(d)}`, `<p style="margin:0">Comiste fuera en <b>${esc(m.out.place)}</b> por <b>${Fmt.money(m.out.amount)}</b>. El gasto está en Ocio › Comidas fuera de casa.</p>`, `<button class="btn" data-act="undoOut" data-id="${m.id}">Deshacer «Comí fuera»</button><button class="btn primary" data-act="close">Cerrar</button>`);
  const rid = Nutri.planned(S, d, s), r = rid && S.recipes.find((x) => x.id === rid);
  me = { k, rid: r ? rid : "", items: r ? r.items.map((x) => [...x]) : [], servings: r?.servings || 1, only: false };
  drawMe();
}
function drawMe() {
  const [d, s] = me.k.split("|"), m = Nutri.mealAt(S, d, s), done = !!m?.consumed, open = d <= TODAY, r = S.recipes.find((x) => x.id === me.rid);
  const used = new Set(me.items.map((x) => x[0]));
  const body = `<div class="me-top"><div class="me-photo">${me.rid ? photo("recipe:" + me.rid, r?.name || "plato") : `<span class="photo-empty">Elige un plato</span>`}</div>
    <div class="vstack" style="gap:10px;flex:1;min-width:0"><div class="field"><label for="meRecipe">Plato</label><select class="input" id="meRecipe" ${done ? "disabled" : ""}><option value="">— Sin plan —</option>${S.recipes.map((x) => `<option value="${x.id}" ${x.id === me.rid ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>
    <div class="hstack" style="gap:6px;flex-wrap:wrap" id="meMacros">${me.rid ? meMacros() : ""}</div>${done ? `<div class="hstack" style="gap:8px;flex-wrap:wrap"><span class="pill pos">Ya consumida</span><button class="btn sm" data-act="unconsume" data-id="${m.id}">Quitar consumo</button><span class="faint" style="font-size:12px">¿Le diste sin querer? Se devuelve a la despensa.</span></div>` : ""}</div></div>
    ${me.rid ? `<div class="me-h"><b>Ingredientes</b><span class="faint">de ${me.servings} ${me.servings > 1 ? "raciones" : "ración"}</span></div>
    <div class="me-items">${me.items.map(([fid, g], i) => { const f = foodById(fid); return f ? `<div class="me-row"><span class="tn" style="--c:${Viz.FOOD_COLOR[fid] || "var(--field)"}"></span><span class="nm">${esc(f.name)}</span>${healthBadge(f, false)}<input class="input num" type="number" min="0" step="5" value="${g}" data-me-g="${i}" aria-label="Gramos de ${esc(f.name)}"><span class="faint">g</span><button class="icon-btn" data-act="meDel" data-i="${i}" aria-label="Quitar ${esc(f.name)}">✕</button></div>` : ""; }).join("")}</div>
    <div class="me-add"><select class="input" id="meAddF" aria-label="Alimento para añadir">${S.foods.filter((f) => !used.has(f.id)).map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join("")}</select><input class="input num" id="meAddG" type="number" value="100" min="0" step="5" aria-label="Gramos"><button class="btn sm" data-act="meAdd">+ Añadir</button></div>
    <div class="hstack" style="gap:16px;flex-wrap:wrap;align-items:flex-end"><div class="field" style="width:150px"><label for="meServ">Raciones que salen</label><input class="input num" id="meServ" type="number" min="1" step="1" value="${me.servings}"></div>
    <label class="hstack" style="gap:8px;padding-bottom:10px"><input type="checkbox" id="meOnly" ${me.only ? "checked" : ""}> Cambiar solo para este día</label></div>
    <div class="faint" style="font-size:12px">${me.only ? "Se guardará como tu versión del plato solo en este hueco." : `Los cambios de ingredientes se aplican a «${esc(r?.name || "")}» en todo tu plan.`}</div>` : ""}
    <div id="meErr"></div>`;
  const foot = (open && !done && me.rid ? `<button class="btn" data-act="meOut">${icon("out")}Comí fuera</button><button class="btn" data-act="meConsume">Confirmar consumo</button>` : "") + `<span class="spacer"></span><button class="btn ghost" data-act="close">Cancelar</button><button class="btn primary" data-act="meSave">Guardar</button>`;
  modal(`${s} · ${DAYS_L[(new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7]} ${dateLabel(d)}`, body, foot, true);
  const L = $("#layer");
  $$("[data-me-g]", L).forEach((el) => el.addEventListener("input", () => { me.items[+el.dataset.meG][1] = Math.max(0, +el.value || 0); $("#meMacros").innerHTML = meMacros(); }));
  $("#meServ")?.addEventListener("input", (e) => { me.servings = Math.max(1, Math.round(+e.target.value || 1)); $("#meMacros").innerHTML = meMacros(); });
  $("#meOnly")?.addEventListener("change", (e) => { me.only = e.target.checked; drawMe(); });
  $("#meRecipe")?.addEventListener("change", (e) => { const x = S.recipes.find((y) => y.id === e.target.value); me.rid = x ? x.id : ""; me.items = x ? x.items.map((i) => [...i]) : []; me.servings = x?.servings || 1; drawMe(); });
}

/* ---------- Otto: foto del producto ---------- */
let _prod = null;
function ottoProductPanel() {
  if (_tq) return tiquePanel();
  const f = _prod?.fid && foodById(_prod.fid);
  return P("c12 otto-lab", `<div class="ol">
    <div class="ol-drop ${_prod ? "has" : ""}">${_prod ? `<img src="${_prod.src}" alt="Foto del producto"><div class="hstack" style="gap:6px"><button class="btn sm" data-act="prodPhoto">Otra foto</button><button class="btn sm ghost" data-act="tqToTique">Es un tique, no un producto</button></div>` : `<button class="ol-pick" data-act="prodPhoto">${icon("camera")}<b>Mándame una foto</b><span>De un producto: te digo lo sano que es, por qué y dónde es más barato. De un tique o la cuenta: lo apunto como gasto y me dices qué parte pagaste tú.</span></button>`}</div>
    <div class="ol-res">${!_prod ? `<div class="eyebrow" style="--c:var(--ai)">Otto · analizador</div><h2 class="display" style="font-size:clamp(28px,3vw,40px);margin:0">¿Es sano?<br><span class="soft">¿Dónde es más barato?</span></h2><p class="muted" style="margin:0;max-width:420px">Todo se calcula en tu PC. Otto lee el código de barras o la etiqueta con el modelo local y busca el producto en tu base de alimentos (en la app, también en Open Food Facts).</p>`
      : `<div class="field"><label for="prodSel">${f ? "He reconocido este producto. Si no es, cámbialo:" : "No he podido leerlo solo. ¿Qué producto es?"}</label><select class="input" id="prodSel"><option value="">Elige el producto…</option>${S.foods.map((x) => `<option value="${x.id}" ${x.id === _prod.fid ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>
      ${f ? healthBlock(f) + `<div class="hstack" style="gap:8px"><button class="btn primary" data-act="prodShop">Añadir a la compra de esta semana</button><a class="btn" href="#nutrition-plan">Ver la compra</a></div>` : ""}`}</div></div>`);
}
function guessProduct(name) {
  const n = (name || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return S.foods.find((f) => f.name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/\s+/).some((w) => w.length > 3 && n.includes(w)))?.id || "";
}

const DIET_ACT = {
  mealEdit: (el) => mealEditor(el.dataset.k),
  meAdd: () => { const fid = $("#meAddF").value, g = Math.max(0, +$("#meAddG").value || 0); if (!fid || !g) return; me.items.push([fid, g]); drawMe(); },
  meDel: (el) => { me.items.splice(+el.dataset.i, 1); drawMe(); },
  meSave: () => {
    if (me.rid && !me.items.length) { $("#meErr").innerHTML = `<div class="otto-warn">Añade al menos un ingrediente, o elige «Sin plan».</div>`; return; }
    const r = S.recipes.find((x) => x.id === me.rid);
    if (!r) { S.plan[me.k] = []; closeModal(); commit("Hueco vaciado"); return; }
    const changed = JSON.stringify(r.items) !== JSON.stringify(me.items) || r.servings !== me.servings;
    if (changed && me.only) {
      const id = "r_mi" + Date.now().toString(36); S.recipes.push({ id, name: r.name.replace(/ \(mi versión\)$/, "") + " (mi versión)", servings: me.servings, items: me.items });
      if (S.photos?.["recipe:" + r.id]) S.photos["recipe:" + id] = S.photos["recipe:" + r.id]; S.plan[me.k] = [id];
    } else { if (changed) { r.items = me.items; r.servings = me.servings; } S.plan[me.k] = [r.id]; }
    closeModal(); commit(changed ? (me.only ? "Guardada tu versión para este día" : `«${r.name}» actualizado en todo el plan`) : "Guardado");
  },
  meConsume: () => { const [date, slot] = me.k.split("|"); closeModal(); ACT.consumePlan({ dataset: { date, slot } }); },
  meOut: () => { const [date, slot] = me.k.split("|"); closeModal(); ACT.eatOut({ dataset: { date, slot } }); },
  wkPick: (el) => { const w = el.dataset.w; if (!planWeekList().includes(w)) { toast("Esa semana no está en tu plan de 4 semanas"); return; } wkSel = w; calMonth = null; render(); },
  wkStep: (el) => { const ws = planWeekList(), i = ws.indexOf(wkSel) + +el.dataset.dir; if (ws[i]) { wkSel = ws[i]; calMonth = null; render(); } },
  wkMonth: (el) => { const [y, m] = (calMonth || wkSel.slice(0, 7)).split("-").map(Number), d = new Date(Date.UTC(y, m - 1 + +el.dataset.dir, 1)); calMonth = d.toISOString().slice(0, 7); render(); },
  pricesUpdate: (el) => { el.disabled = true; el.textContent = "Leyendo webs…"; setTimeout(() => { S.pricesAt = TODAY; S.priceSeed = ((S.priceSeed || 0) + 1) % 5; commit("Precios actualizados desde Mercadona y Consum"); }, 900); },
  shopDone: (el) => { S.shopDone = S.shopDone || {}; S.shopDone[el.dataset.w] = TODAY; commit("Compra marcada como hecha"); },
  shopUndo: (el) => { delete (S.shopDone || {})[el.dataset.w]; commit(); },
  healthWhy: (el) => { const f = foodById(el.dataset.f); if (f) modal("Salud · " + f.name, `<div class="vstack" style="gap:14px">${healthBlock(f)}</div>`, `<button class="btn primary" data-act="close">Entendido</button>`); },
  prodPhoto: () => pickImage((src, file) => { const im = new Image(); im.onload = () => { if (isReceipt(im.width, im.height, file?.name)) startTique(src, file?.name); else { _tq = null; _prod = { src, fid: guessProduct(file?.name) }; } Otto3D?.hop?.(); render(); }; im.src = src; }),
  prodShop: () => { const w = weekOf(TODAY); S.shopExtra = S.shopExtra || {}; (S.shopExtra[w] = S.shopExtra[w] || []).push({ fid: _prod.fid, g: 250 }); commit("Añadido a la compra de esta semana"); },
};
document.addEventListener("change", (e) => { if (e.target.id === "prodSel" && _prod) { _prod.fid = e.target.value; render(); } });
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".hb[data-act], .wp-row[data-act]")) { e.preventDefault(); e.target.click(); } });
