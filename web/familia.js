/* Plan familiar: cuentas locales vinculadas que comparten un mismo «hogar».
   Cada miembro sigue teniendo sus datos privados; al hogar solo va lo que cada uno decide compartir
   (ingresos que declara, % que aporta, gastos y metas comunes y, si queréis, el menú).
   En este prototipo el hogar vive en el almacenamiento de este dispositivo y se actualiza al instante entre perfiles
   (también entre ventanas abiertas). En la app de escritorio se sincroniza entre PCs con una carpeta compartida cifrada. */
const Family = (() => {
  const KEY = "otto-house";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const write = (h) => { h.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) {} };
  return {
    get: read, write,
    mine() { const h = read(); return h && PROFILE && h.members.some((m) => m.pid === PROFILE.id) ? h : null; },
    member(h, pid) { return h.members.find((m) => m.pid === pid); },
    touch(msg, h = this.mine()) { if (!h) return; h.log.unshift({ t: Date.now(), pid: PROFILE.id, msg }); h.log = h.log.slice(0, 30); write(h); },
    create(name) {
      const inc = Math.round((S.profile?.income || 0) / 100) || 0;
      const h = { id: "h" + Date.now().toString(36), name, created: TODAY, members: [{ pid: PROFILE.id, income: inc, pct: 30, goalPct: {} }],
        costs: [{ id: "c1", n: "Alquiler o hipoteca", amount: 0 }, { id: "c2", n: "Luz, agua e internet", amount: 0 }, { id: "c3", n: "Compra común", amount: 0 }],
        goals: [], menu: { on: false, from: PROFILE.id }, log: [] };
      h.log.unshift({ t: Date.now(), pid: PROFILE.id, msg: `creó el plan familiar «${name}»` }); write(h); return h;
    },
    /* el menú compartido: quien lo publica lo escribe; los demás lo reciben al abrir o al momento */
    publishMenu() { const h = this.mine(); if (!h?.menu.on || h.menu.from !== PROFILE.id) return; h.menu.plan = S.plan; h.menu.start = S.planStart; h.menu.weeks = S.planWeeks; h.menu.recipes = S.recipes; h.menu.at = Date.now(); write(h); },
    pullMenu() {
      const h = this.mine(); if (!h?.menu.on || h.menu.from === PROFILE.id || !h.menu.plan || (S._menuAt || 0) >= h.menu.at) return false;
      for (const r of h.menu.recipes || []) { const i = S.recipes.findIndex((x) => x.id === r.id); if (i >= 0) S.recipes[i] = r; else S.recipes.push(r); }
      for (const r of h.menu.recipes || []) for (const [fid] of r.items) if (!S.foods.some((f) => f.id === fid)) { const f = [...buildDemo().foods].find((x) => x.id === fid); if (f) S.foods.push(f); }
      S.plan = JSON.parse(JSON.stringify(h.menu.plan)); S.planStart = h.menu.start; S.planWeeks = h.menu.weeks || 4; S._menuAt = h.menu.at; return true;
    },
  };
})();
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "ahora mismo" : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
const prof = (pid) => Profiles.list().find((p) => p.id === pid) || { id: pid, name: "Cuenta borrada", hue: 0 };

function vFamily() {
  const h = Family.mine(), any = Family.get();
  const H = head("Plan familiar", "Vuestro dinero", "y vuestra mesa, juntos.", "var(--g2)", h ? `<span class="pill"><span class="status-dot on"></span>Sincronizado · ${ago(h.at)}</span><button class="btn primary" data-act="famLink">+ Vincular cuenta</button>` : "");
  if (!h) {
    if (any) return H + `<div class="bento">${P("c12", emptyState(`En este dispositivo ya hay un plan familiar: «${any.name}»`, `Lo crearon ${any.members.map((m) => prof(m.pid).name).join(", ")}. Pide a un miembro que entre en su perfil y pulse «Vincular cuenta» para añadirte: tú escribirás tu contraseña para confirmar.`, "", ""))}</div>`;
    return H + `<div class="bento">${P("c12", `<div class="fam-empty"><div class="vstack" style="gap:12px;max-width:560px"><h2 class="display" style="font-size:clamp(28px,3vw,40px);margin:0">Gestionad el hogar<br><span class="soft">sin mezclar lo de cada uno.</span></h2>
      <p class="muted" style="margin:0">Vincula las cuentas de tu familia o tu pareja. Cada uno sigue con sus datos privados; al plan familiar solo va lo que decidáis compartir: cuánto aporta cada uno, los gastos de casa, las metas en común (un coche, una boda…) y, si queréis, el mismo menú y la misma lista de la compra.</p>
      <form class="hstack" data-form="famCreate" style="gap:8px;flex-wrap:wrap"><input class="input" id="famName" placeholder="Nombre del hogar, p. ej. Casa" maxlength="30" style="max-width:280px;border-radius:999px" required><button class="btn primary">Crear plan familiar</button></form></div>
      <div class="fam-art">${[0, 1, 2].map((i) => `<span class="pf-av xl h${i}"></span>`).join("")}</div></div>`)}</div>`;
  }
  const me = Family.member(h, PROFILE.id);
  if (!me.income && !me.autoInc && S.profile?.income) { me.income = Math.round(S.profile.income / 100); me.autoInc = true; Family.write(h); }
  const fund = (m) => Math.round(((m.income || 0) * (m.pct || 0)) / 100);
  const totalFund = sum(h.members, fund), totalCost = sum(h.costs, (c) => c.amount || 0), totalInc = sum(h.members, (m) => m.income || 0);
  const members = h.members.map((m) => { const p = prof(m.pid), mine = m.pid === PROFILE.id, share = totalInc ? (m.income || 0) / totalInc : 1 / h.members.length;
    return `<div class="fam-m ${mine ? "me" : ""}">${avatar(p, "")}<div class="vstack" style="gap:2px;min-width:0;flex:1"><b>${esc(p.name)}${mine ? ` <span class="faint" style="font-weight:400">(tú)</span>` : ""}</b>
      ${mine ? `<div class="hstack fam-edit" style="gap:6px"><label>Ingresos/mes <input class="input num" type="number" min="0" step="10" value="${m.income || 0}" data-fam="income"></label><label>Aporto <input class="input num" type="number" min="0" max="100" step="1" value="${m.pct || 0}" data-fam="pct"> %</label></div>`
        : `<span class="muted num">${Fmt.money0((m.income || 0) * 100)} al mes · aporta ${m.pct || 0} %</span>`}</div>
      <div class="vstack" style="gap:0;align-items:flex-end"><b class="num">${Fmt.money0(fund(m) * 100)}</b><span class="faint" style="font-size:11px">al fondo común</span>${totalCost ? `<span class="faint num" style="font-size:11px">gastos: ${Fmt.money0(totalCost * share * 100)}</span>` : ""}</div>
      ${!mine && h.members[0].pid === PROFILE.id ? `<button class="icon-btn" data-act="famUnlink" data-pid="${m.pid}" aria-label="Desvincular a ${esc(p.name)}" title="Desvincular">✕</button>` : mine && h.members[0].pid !== PROFILE.id ? `<button class="btn sm ghost" data-act="famLeave">Salir</button>` : ""}</div>`; }).join("");
  const costs = h.costs.map((c) => `<div class="fam-cost"><span>${esc(c.n)}</span><input class="input num" type="number" min="0" step="5" value="${c.amount || 0}" data-cost="${c.id}" aria-label="Importe de ${esc(c.n)}"><span class="faint">€</span><button class="icon-btn" data-act="famCostDel" data-id="${c.id}" aria-label="Quitar ${esc(c.n)}">✕</button></div>`).join("");
  const goals = h.goals.length ? h.goals.map((g) => { const monthly = sum(h.members, (m) => Math.round(((m.income || 0) * (m.goalPct?.[g.id] || 0)) / 100)), left = Math.max(0, g.tgt - g.cur), eta = monthly ? Math.ceil(left / monthly) : null, f = Math.min(1, g.cur / g.tgt);
    return `<div class="fam-goal glass flat"><div class="hstack" style="justify-content:space-between"><b style="font-size:16px">${esc(g.n)}</b><button class="icon-btn" data-act="famGoalDel" data-id="${g.id}" aria-label="Quitar meta ${esc(g.n)}">✕</button></div>
      <div class="hstack" style="justify-content:space-between;align-items:baseline"><span class="num" style="font-family:var(--display);font-size:24px;font-weight:600">${Fmt.money0(g.cur * 100)}</span><span class="muted num">de ${Fmt.money0(g.tgt * 100)}</span></div>
      <div class="bar"><i style="width:${f * 100}%;background:var(--grad)"></i></div>
      <div class="vstack" style="gap:4px">${h.members.map((m) => { const p = prof(m.pid), mine = m.pid === PROFILE.id, pc = m.goalPct?.[g.id] || 0; return `<div class="hstack" style="gap:8px;flex-wrap:nowrap">${avatar(p, "sm")}<span style="flex:1">${esc(p.name)}</span>${mine ? `<input class="input num" type="number" min="0" max="50" step="1" value="${pc}" data-goalpct="${g.id}" style="width:70px" aria-label="Porcentaje de tu sueldo para ${esc(g.n)}"> %` : `<span class="num">${pc} %</span>`}<span class="faint num" style="width:80px;text-align:right">${Fmt.money0(Math.round(((m.income || 0) * pc) / 100) * 100)}/mes</span></div>`; }).join("")}</div>
      <div class="hstack" style="justify-content:space-between"><span class="faint" style="font-size:12px">${eta ? `A este ritmo, en ${eta} mes${eta > 1 ? "es" : ""}` : "Poned un % de sueldo para calcular cuándo llegáis"}</span><button class="btn sm" data-act="famGoalAdd" data-id="${g.id}">Apuntar aportación</button></div></div>`; }).join("")
    : `<div class="faint">Aún no tenéis metas. Por ejemplo: «Coche nuevo · 12.000 €», cada uno aportando un % de su sueldo.</div>`;
  const mf = prof(h.menu.from), weekCost = Nutri.planCost(S, weekOf(TODAY), 7) * h.members.length;
  const menu = h.menu.on ? `<div class="hstack" style="gap:10px;flex-wrap:wrap">${avatar(mf, "sm")}<span>Coméis todos el menú de <b>${esc(mf.name)}</b>. ${h.menu.from === PROFILE.id ? "Cuando cambias un plato, se actualiza para todos." : `Se actualiza solo cuando ${esc(mf.name)} cambia un plato${h.menu.at ? ` (último cambio ${ago(h.menu.at)})` : ""}.`}</span></div>
      <div class="hstack" style="gap:24px;flex-wrap:wrap">${stat("Personas a la mesa", h.members.length + "")}${stat("Comida de esta semana", Fmt.money0(weekCost), "para todo el hogar si cocináis lo planificado")}</div>
      <div class="hstack" style="gap:8px">${h.menu.from !== PROFILE.id ? `<button class="btn sm" data-act="famMenuMine">Usar mi menú para todos</button>` : ""}<a class="btn sm" href="#nutrition-plan">Ver la semana</a><button class="btn sm ghost" data-act="famMenuOff">Dejar de compartir</button></div>`
    : `<p class="muted" style="margin:0">Cada uno tiene ahora su propio menú. Si compartís menú, todos veréis la misma semana y la lista de la compra contará con todas las personas.</p><div><button class="btn sm primary" data-act="famMenuOn">Compartir mi menú con el hogar</button></div>`;
  return H + `<div class="bento">
    ${P("c7", `${PH(esc(h.name), `<span class="pill">${h.members.length} miembro${h.members.length > 1 ? "s" : ""}</span>`, "inicio")}<div class="vstack" style="gap:10px">${members}</div>
      <div class="hstack" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:10px"><span class="muted">Fondo común al mes</span><b class="num" style="font-size:18px">${Fmt.money0(totalFund * 100)}</b></div>
      <span class="faint" style="font-size:12px">Cada uno solo puede cambiar sus propias cifras. Tus movimientos y tus cuentas siguen siendo privados.</span>`)}
    ${P("c5", `${PH("Gastos de casa", `<button class="btn sm" data-act="famCostNew">+ Gasto</button>`)}<div class="vstack" style="gap:6px">${costs}</div>
      <div class="hstack" style="justify-content:space-between"><span class="muted">Total al mes</span><b class="num">${Fmt.money0(totalCost * 100)}</b></div>
      ${totalCost ? `<div class="${totalFund >= totalCost ? "note" : "otto-warn"}">${totalFund >= totalCost ? `El fondo común cubre los gastos y sobran ${Fmt.money0((totalFund - totalCost) * 100)} al mes para metas.` : `Faltan ${Fmt.money0((totalCost - totalFund) * 100)} al mes: subid el % que aporta cada uno o revisad los gastos.`}</div>` : ""}
      <span class="faint" style="font-size:12px">Los gastos se reparten según lo que gana cada uno.</span>`)}
    ${P("c12", `${PH("Metas en común", `<button class="btn sm primary" data-act="famGoalNew">+ Meta</button>`)}<div class="fam-goals">${goals}</div>`)}
    ${P("c7", `${PH("Dietas en común", "", "nutrition")}${menu}`)}
    ${P("c5", `${PH("Actividad")}<div class="vstack" style="gap:8px">${h.log.slice(0, 8).map((l) => `<div class="hstack" style="gap:8px;flex-wrap:nowrap">${avatar(prof(l.pid), "sm")}<span style="flex:1;min-width:0"><b>${esc(prof(l.pid).name)}</b> ${esc(l.msg)}</span><span class="faint" style="font-size:11px;white-space:nowrap">${ago(l.t)}</span></div>`).join("") || `<span class="faint">Sin actividad todavía.</span>`}</div>
      <span class="faint" style="font-size:12px">Entre ordenadores distintos, la app de escritorio sincroniza el hogar con una carpeta compartida cifrada (OneDrive, Google Drive…).</span>`)}
  </div>`;
}

const famSave = (h, msg) => { if (msg) h.log.unshift({ t: Date.now(), pid: PROFILE.id, msg }); h.log = h.log.slice(0, 30); Family.write(h); render(); };
const FAMILY_ACT = {
  ...UPDATE_ACT, ...ACCOUNT_ACT, ...TQ_ACT,
  famLink: () => {
    const h = Family.mine(), others = Profiles.list().filter((p) => !h.members.some((m) => m.pid === p.id));
    if (!others.length) { modal("Vincular cuenta", `<p style="margin:0">No hay más perfiles en este dispositivo. La otra persona tiene que crear el suyo primero: «Cambiar de perfil» › «Nuevo perfil». Después vuelve aquí.</p><p class="faint" style="margin:0;font-size:12px">Para vincular a alguien que usa otro ordenador, la app de escritorio usa la carpeta compartida del hogar.</p>`, `<button class="btn primary" data-act="close">Entendido</button>`); return; }
    modal("Vincular cuenta", `<form class="vstack" data-form="famLinkOk" style="gap:12px" autocomplete="off"><p class="muted" style="margin:0">Pide a la otra persona su código. Lo ve en Ajustes › Tu cuenta, junto a su nombre.</p>
      <div class="field"><label for="flCode">Su nombre y código</label><input class="input" id="flCode" placeholder="Nombre#A7K2" autocomplete="off" autocapitalize="characters" required><span class="faint" style="font-size:11.5px">Tu código es <b>${esc(PROFILE.name)}#${PROFILE.tag}</b>.</span></div><div id="flErr"></div><button class="btn primary">Vincular</button></form>`, "");
  },
  famUnlink: (el) => { const h = Family.mine(), p = prof(el.dataset.pid); h.members = h.members.filter((m) => m.pid !== el.dataset.pid); famSave(h, `desvinculó a ${p.name}`); },
  famLeave: () => { const h = Family.mine(); h.members = h.members.filter((m) => m.pid !== PROFILE.id); h.log.unshift({ t: Date.now(), pid: PROFILE.id, msg: "salió del plan familiar" }); Family.write(h); render(); toast("Has salido del plan familiar"); },
  famCostNew: () => { const h = Family.mine(); h.costs.push({ id: "c" + Date.now().toString(36), n: "Nuevo gasto", amount: 0 }); famSave(h); setTimeout(() => { const ins = $$("[data-cost]"); ins.at(-1)?.focus(); }, 30); },
  famCostDel: (el) => { const h = Family.mine(), c = h.costs.find((x) => x.id === el.dataset.id); h.costs = h.costs.filter((x) => x !== c); famSave(h, `quitó el gasto «${c.n}»`); },
  famGoalNew: () => modal("Nueva meta en común", `<form class="vstack" data-form="famGoalOk" style="gap:12px"><div class="field"><label for="fgN">Qué queréis conseguir</label><input class="input" id="fgN" placeholder="Coche, boda, viaje…" required></div><div class="field"><label for="fgT">Cuánto hace falta (€)</label><input class="input num" id="fgT" type="number" min="1" step="any" required></div><div class="field"><label for="fgP">Tu aportación: % de tu sueldo</label><input class="input num" id="fgP" type="number" min="0" max="50" step="1" value="5"><span class="faint" style="font-size:11.5px">Cada miembro pone el suyo desde su perfil.</span></div><button class="btn primary">Crear meta</button></form>`, ""),
  famGoalDel: (el) => { const h = Family.mine(), g = h.goals.find((x) => x.id === el.dataset.id); h.goals = h.goals.filter((x) => x !== g); famSave(h, `quitó la meta «${g.n}»`); },
  famGoalAdd: (el) => modal("Apuntar aportación", `<form class="vstack" data-form="famGoalAddOk" data-id="${el.dataset.id}" style="gap:12px"><div class="field"><label for="fgA">Importe (€)</label><input class="input num" id="fgA" type="number" min="1" step="any" required></div><button class="btn primary">Apuntar</button></form>`, ""),
  famMenuOn: () => { const h = Family.mine(); h.menu = { on: true, from: PROFILE.id }; Family.write(h); Family.publishMenu(); famSave(Family.mine(), "compartió su menú con el hogar"); },
  famMenuMine: () => { const h = Family.mine(); h.menu.from = PROFILE.id; Family.write(h); Family.publishMenu(); famSave(Family.mine(), "puso su menú para todos"); },
  famMenuOff: () => { const h = Family.mine(); h.menu.on = false; famSave(h, "dejó de compartir el menú"); },
};
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-form^=fam]"); if (!f) return; e.preventDefault(); const k = f.dataset.form;
  if (k === "famCreate") { const n = $("#famName").value.trim(); if (n) { Family.create(n); render(); toast("Plan familiar creado"); } return; }
  const h = Family.mine();
  if (k === "famLinkOk") { const raw = $("#flCode").value.trim(), m = raw.match(/^(.*?)\s*#\s*([A-Za-z0-9]{4})$/), err = (t) => ($("#flErr").innerHTML = `<div class="otto-warn">${esc(t)}</div>`);
    if (!m) return err("Escríbelo así: Nombre#A7K2 (el código tiene 4 caracteres).");
    const p = Profiles.byTag(m[2]); if (!p || (m[1] && Profiles.norm(m[1]) !== Profiles.norm(p.name))) return err("No encuentro a nadie con ese nombre y código en este dispositivo.");
    if (p.id === PROFILE.id) return err("Ese es tu propio código."); if (h.members.some((x) => x.pid === p.id)) return err(`${p.name} ya está en el plan familiar.`);
    const pid = p.id; h.members.push({ pid, income: 0, pct: 30, goalPct: {} }); closeModal(); famSave(h, `vinculó a ${prof(pid).name}`); toast(`${prof(pid).name} ya está en el plan familiar`); }
  if (k === "famGoalOk") { const id = "g" + Date.now().toString(36), n = $("#fgN").value.trim(), t = Math.round(+$("#fgT").value); if (!n || !t) return; h.goals.push({ id, n, tgt: t, cur: 0 }); const m = Family.member(h, PROFILE.id); m.goalPct = m.goalPct || {}; m.goalPct[id] = Math.max(0, +$("#fgP").value || 0); closeModal(); famSave(h, `creó la meta «${n}»`); }
  if (k === "famGoalAddOk") { const g = h.goals.find((x) => x.id === f.dataset.id), a = Math.round(+$("#fgA").value); if (!g || !a) return; g.cur += a; closeModal(); famSave(h, `aportó ${Fmt.money0(a * 100)} a «${g.n}»`); }
});
document.addEventListener("change", (e) => {
  const t = e.target, h = PROFILE && Family.mine(); if (!h) return;
  if (t.dataset.fam) { const m = Family.member(h, PROFILE.id); m[t.dataset.fam] = Math.max(0, Math.round(+t.value || 0)); famSave(h, t.dataset.fam === "pct" ? `cambió su aportación al ${m.pct} %` : "actualizó sus ingresos"); }
  else if (t.dataset.cost) { const c = h.costs.find((x) => x.id === t.dataset.cost); c.amount = Math.max(0, Math.round(+t.value || 0)); famSave(h, `puso «${c.n}» en ${Fmt.money0(c.amount * 100)}`); }
  else if (t.dataset.goalpct) { const m = Family.member(h, PROFILE.id); m.goalPct = m.goalPct || {}; m.goalPct[t.dataset.goalpct] = Math.max(0, Math.round(+t.value || 0)); famSave(h, `aporta un ${m.goalPct[t.dataset.goalpct]} % a «${h.goals.find((g) => g.id === t.dataset.goalpct)?.n}»`); }
});
/* otra ventana u otro perfil cambió el hogar: se actualiza al momento */
addEventListener("storage", (e) => { if (e.key !== "otto-house" || !PROFILE) return; if (Family.pullMenu()) save(); if (!$("#layer").innerHTML) render(); });
