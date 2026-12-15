/* ================= Finanzas › Reparto › Mi checklist del mes =================
   Lo escribe el usuario a mano: gastos mensuales y movimientos a cuentas (ahorro, inversión).
   Otto no crea, no cambia ni marca nada: solo recuerda lo que toca y aún no está marcado. */

const CHK_KINDS = { gasto: "Gasto mensual", reparto: "Mover a una cuenta" };
const chkNow = () => OttoClock.now();
const chkMonth = (d = chkNow()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const chkIso = (d = chkNow()) => `${chkMonth(d)}-${String(d.getDate()).padStart(2, "0")}`;
const chkDays = (d = chkNow()) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
const MONTH_NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function chkState() {
  if (!S.checklist) S.checklist = { items: [], done: {} };
  S.checklist.items = S.checklist.items || []; S.checklist.done = S.checklist.done || {};
  return S.checklist;
}
/* día real de este mes (un «31» en febrero pasa al último día) */
const chkDay = (it, d = chkNow()) => Math.min(Math.max(1, +it.day || 1), chkDays(d));
function chkStatus(it, d = chkNow()) {
  const done = chkState().done[chkMonth(d)]?.[it.id];
  if (done) return { k: "done", t: `Hecho el ${Number(done.slice(8, 10))}`, cls: "pos" };
  const day = chkDay(it, d), today = d.getDate();
  if (today === day) return { k: "today", t: "Toca hoy", cls: "warn" };
  if (today > day) { const n = today - day; return { k: "late", t: `Pendiente desde hace ${n} ${n === 1 ? "día" : "días"}`, cls: "neg" }; }
  const n = day - today; return { k: "soon", t: n === 1 ? "Mañana" : `En ${n} días`, cls: "" };
}
/* lo que toca hoy o antes y no está marcado */
function chkDue(d = chkNow()) { return chkState().items.filter((it) => ["today", "late"].includes(chkStatus(it, d).k)); }

function chkRow(it) {
  const st = chkStatus(it), acc = (id) => S.accounts.find((a) => a.id === id)?.name || id || "";
  const route = it.kind === "reparto" && (it.from || it.to) ? `${esc(acc(it.from) || "—")} → ${esc(acc(it.to) || "—")}` : "";
  const sub = [it.qty ? esc(it.qty) : "", route, `día ${chkDay(it)}`].filter(Boolean).join(" · ");
  return `<div class="chk-row ${st.k}"><label class="chk-box"><input type="checkbox" data-chk="${it.id}" ${st.k === "done" ? "checked" : ""} aria-label="Marcar ${esc(it.name)} como hecho"></label>
    <div class="chk-main"><b>${esc(it.name)}</b><span class="faint">${sub}</span>${it.note ? `<span class="faint">${esc(it.note)}</span>` : ""}</div>
    <span class="pill ${st.cls}">${st.t}</span><b class="num chk-amt">${it.amount ? Fmt.money(it.amount) : "—"}</b>
    <div class="row-actions" style="opacity:1"><button class="icon-btn" data-act="chkEdit" data-id="${it.id}">Editar</button><button class="icon-btn" data-act="chkDel" data-id="${it.id}">Eliminar</button></div></div>`;
}

function allocChecklist() {
  const C = chkState(), d = chkNow(), mk = chkMonth(d);
  const by = (k) => C.items.filter((x) => x.kind === k).sort((a, b) => chkDay(a) - chkDay(b) || a.name.localeCompare(b.name));
  const G = by("gasto"), R = by("reparto"), all = [...G, ...R];
  const doneN = all.filter((x) => C.done[mk]?.[x.id]).length, due = chkDue(d);
  const tot = (xs) => sum(xs, (x) => x.amount || 0), totDone = (xs) => sum(xs.filter((x) => C.done[mk]?.[x.id]), (x) => x.amount || 0);
  const perm = typeof Notification === "undefined" ? "none" : Notification.permission;
  const sect = (title, kind, xs, empty) => `<div class="chk-sect"><div class="hstack" style="justify-content:space-between"><h3 style="margin:0">${title}</h3><span class="muted num" style="font-size:12.5px">${Fmt.money(totDone(xs))} de ${Fmt.money(tot(xs))} hecho</span></div>
    ${xs.length ? xs.map(chkRow).join("") : `<div class="empty" style="padding:14px">${empty}</div>`}
    <div class="hstack"><button class="btn sm" data-act="chkNew" data-kind="${kind}">+ ${kind === "gasto" ? "Añadir gasto" : "Añadir movimiento a una cuenta"}</button></div></div>`;
  return `<div class="bento">
  ${P("c8", `${PH(`Tu checklist de ${MONTH_NAMES[d.getMonth()]}`, `<span class="pill ${doneN === all.length && all.length ? "pos" : ""}">${doneN} de ${all.length} hechas</span>`, "calendar")}
    <div class="muted" style="font-size:13px">Lo escribes tú: cada gasto o movimiento con su cantidad, su precio y el día del mes en que toca. Otto no añade, no cambia ni marca nada; solo te avisa si llega el día y no lo has marcado. Cada mes empieza sin marcar.</div>
    ${sect("Gastos mensuales", "gasto", G, "Aún no has puesto gastos. Por ejemplo, lo que pagas cada mes y cuándo.")}
    ${sect("Reparto a cuentas (ahorro e inversión)", "reparto", R, "Aún no has puesto movimientos. Por ejemplo, cuánto pasas a ahorro o inversión y qué día.")}`)}
  ${P("c4", `${PH("Este mes")}
    ${stat("Gastos mensuales", Fmt.money0(tot(G)), `${G.length} ${G.length === 1 ? "gasto" : "gastos"}`)}
    ${stat("A ahorro e inversión", Fmt.money0(tot(R)), `${R.length} ${R.length === 1 ? "movimiento" : "movimientos"}`)}
    ${stat("Sale cada mes en total", Fmt.money0(tot(all)))}
    ${due.length ? `<div class="note warn"><b>Pendiente hoy:</b> ${due.map((x) => esc(x.name)).join(", ")}</div>` : all.length ? `<div class="note">Nada pendiente hasta hoy.</div>` : ""}
    <h3 style="margin:6px 0 0">Avisos</h3>
    <div class="muted" style="font-size:12.5px">Otto te avisa al abrir la app el día que toca algo sin marcar, y cada día después hasta que lo marques.</div>
    ${perm === "granted" ? `<div class="note" style="font-size:12.5px">Avisos del sistema activados en este dispositivo.</div>` : perm === "denied" ? `<div class="note warn" style="font-size:12.5px">Este dispositivo tiene bloqueados los avisos de Otto. Actívalos en los ajustes del navegador o del móvil.</div>` : perm === "none" ? "" : `<button class="btn sm" data-act="chkNotif">Activar avisos en este dispositivo</button>`}
    <div class="faint" style="font-size:12px">Por ahora el aviso llega cuando Otto está abierto o se abre. Los avisos con Otto cerrado en el iPhone necesitan avisos push desde tu servidor; van en la siguiente fase.</div>`)}
  </div>`;
}

function chkModal(it, kind) {
  const e = it || { kind, name: "", qty: "", amount: 0, day: 1, from: "", to: "", note: "" };
  const accOpts = (v) => `<option value="">—</option>` + S.accounts.filter((a) => a.kind !== "liability").map((a) => `<option value="${a.id}" ${a.id === v ? "selected" : ""}>${esc(a.name)}</option>`).join("");
  modal(it ? "Editar" : e.kind === "gasto" ? "Nuevo gasto mensual" : "Nuevo movimiento a una cuenta", `<div class="vstack" style="gap:12px">
    <div class="field"><label for="ckName">${e.kind === "gasto" ? "Qué es" : "Qué movimiento"}</label><input class="input" id="ckName" value="${esc(e.name)}"></div>
    <div class="field"><label for="ckQty">Cantidad (opcional)</label><input class="input" id="ckQty" value="${esc(e.qty)}" placeholder="Lo que tú quieras apuntar"></div>
    <div class="hstack" style="gap:12px;flex-wrap:nowrap"><div class="field" style="flex:1"><label for="ckAmt">Precio o importe (€)</label><input class="input num" type="number" step="0.01" min="0" id="ckAmt" value="${e.amount ? (e.amount / 100).toFixed(2) : ""}"></div>
    <div class="field" style="flex:1"><label for="ckDay">Día del mes</label><input class="input num" type="number" min="1" max="31" step="1" id="ckDay" value="${e.day}"></div></div>
    ${e.kind === "reparto" ? `<div class="hstack" style="gap:12px;flex-wrap:nowrap"><div class="field" style="flex:1"><label for="ckFrom">Desde</label><select class="input" id="ckFrom">${accOpts(e.from)}</select></div><div class="field" style="flex:1"><label for="ckTo">Hacia</label><select class="input" id="ckTo">${accOpts(e.to)}</select></div></div>` : ""}
    <div class="field"><label for="ckNote">Nota (opcional)</label><input class="input" id="ckNote" value="${esc(e.note)}"></div>
    <div class="faint" style="font-size:12px">Si pones el día 31, en los meses más cortos toca el último día.</div><div id="ckErr"></div></div>`,
    `<button class="btn ghost" data-act="close">Cancelar</button><button class="btn primary" data-act="chkSave" data-id="${it ? it.id : ""}" data-kind="${e.kind}">Guardar</button>`);
}

/* ---------- avisos ---------- */
const CHK_SEEN = "otto-chk-avisado";
function chkRemind(force) {
  if (!PROFILE || S._welcome || !S.checklist?.items?.length) return;
  const due = chkDue(); if (!due.length) return;
  const key = PROFILE + "|" + chkIso();
  let seen = ""; try { seen = localStorage.getItem(CHK_SEEN) || ""; } catch (e) {}
  if (!force && seen === key) return;
  try { localStorage.setItem(CHK_SEEN, key); } catch (e) {}
  const list = due.map((x) => x.name + (x.amount ? " (" + Fmt.money(x.amount) + ")" : "")).join(", ");
  const text = `Tienes ${due.length === 1 ? "1 tarea sin marcar" : due.length + " tareas sin marcar"} de tu checklist: ${list}.`;
  try { if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification("Otto · tu checklist del mes", { body: text, icon: "otto-logo.png", tag: "otto-chk" }); } catch (e) {}
  Otto.show({ lvl: "remind", title: "Te falta marcar algo de este mes", text: text + " Están en Finanzas › Reparto.", next: false });
}
setTimeout(() => chkRemind(), 2500);
setInterval(() => { if (document.visibilityState === "visible") chkRemind(); }, 30 * 60 * 1000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") chkRemind(); });

document.addEventListener("change", (e) => {
  const t = e.target; if (!t.dataset.chk) return;
  const C = chkState(), mk = chkMonth();
  C.done[mk] = { ...(C.done[mk] || {}) };
  if (t.checked) C.done[mk][t.dataset.chk] = chkIso(); else delete C.done[mk][t.dataset.chk];
  const y = window.scrollY; save(); render(); window.scrollTo(0, y);
});

const CHK_ACT = {
  chkNew: (el) => chkModal(null, el.dataset.kind),
  chkEdit: (el) => chkModal(chkState().items.find((x) => x.id === el.dataset.id)),
  chkDel: (el) => { const C = chkState(), x = C.items.find((i) => i.id === el.dataset.id); if (!x) return; C.items = C.items.filter((i) => i !== x); commit(`«${x.name}» eliminado`); },
  chkSave: (el) => {
    const C = chkState(), name = $("#ckName").value.trim();
    if (!name) { $("#ckErr").innerHTML = `<div class="note warn">Ponle un nombre.</div>`; return; }
    const day = Math.round(+$("#ckDay").value);
    if (!(day >= 1 && day <= 31)) { $("#ckErr").innerHTML = `<div class="note warn">El día tiene que estar entre 1 y 31.</div>`; return; }
    const d = { kind: el.dataset.kind, name, qty: $("#ckQty").value.trim(), amount: Math.round((+$("#ckAmt").value || 0) * 100), day, note: $("#ckNote").value.trim(), from: $("#ckFrom")?.value || "", to: $("#ckTo")?.value || "" };
    const x = el.dataset.id && C.items.find((i) => i.id === el.dataset.id);
    if (x) Object.assign(x, d); else C.items.push({ id: "ck" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...d });
    closeModal(); commit(x ? "Guardado" : "Añadido a tu checklist");
  },
  chkNotif: async () => { try { const r = await Notification.requestPermission(); toast(r === "granted" ? "Avisos activados en este dispositivo" : "No se han activado los avisos"); } catch (e) { toast("Este navegador no permite avisos"); } render(); },
};
