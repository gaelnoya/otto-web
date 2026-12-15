/* Foto de un tique o de la cuenta de un restaurante: Otto lo apunta como GASTO (no como alimento) y te pregunta
   qué parte pagaste tú: todo, un porcentaje (p. ej. 50 %) o solo los productos que marques.
   En la app la lectura la hace el modelo de visión local (Ollama); en este prototipo Otto propone líneas de ejemplo
   que corriges a mano. */
let _tq = null;
const TQ_SAMPLES = {
  super: { place: "Mercadona", cat: "c_sup", lines: [["Leche semidesnatada 6 ud", 5.34], ["Pechuga de pollo", 6.2], ["Plátanos", 1.89], ["Pan de molde", 1.45], ["Gel de ducha", 2.1]] },
  rest: { place: "Restaurante", cat: "c_fuera", lines: [["Pizza margarita", 12.5], ["Ensalada César", 9.8], ["Agua 2 ud", 4.4], ["Tiramisú", 5.5], ["Café", 1.6]] },
};
function isReceipt(w, h, name) {
  if (/tique|ticket|recibo|factura|cuenta|receipt|bill/i.test(name || "")) return true;
  return h / w > 1.45 && !guessProduct(name); // los tiques son largos y estrechos
}
function startTique(src, name) {
  const s = /mercadona|consum|super|compra/i.test(name || "") ? TQ_SAMPLES.super : TQ_SAMPLES.rest;
  const acc = S.accounts.find((a) => a.id === "acc_cc") || S.accounts.find((a) => a.kind === "liquid") || S.accounts[0];
  _tq = { src, place: s.place, date: TODAY, cat: s.cat, acc: acc?.id || "", lines: s.lines.map(([n, eur]) => ({ n, eur, mine: false })), mode: "all", pct: 50 };
  _prod = null;
}
const tqTotal = () => sum(_tq.lines, (l) => +l.eur || 0);
function tqMine() {
  const t = tqTotal();
  if (_tq.mode === "pct") return (t * clamp(+_tq.pct || 0, 0, 100)) / 100;
  if (_tq.mode === "mine") return sum(_tq.lines.filter((l) => l.mine), (l) => +l.eur || 0);
  return t;
}
function tqSummary() {
  const t = tqTotal(), m = tqMine(), eur = (x) => Fmt.money(Math.round(x * 100));
  const how = _tq.mode === "pct" ? `el ${nf(+_tq.pct || 0)} % de la cuenta` : _tq.mode === "mine" ? `${_tq.lines.filter((l) => l.mine).length} de ${_tq.lines.length} productos` : "la cuenta entera";
  return `<div class="tq-sum"><span class="muted">Tu parte</span><b class="num">${eur(m)}</b><span class="faint">de ${eur(t)} · ${how}</span></div>
    <button class="btn primary big" data-act="tqSave" ${m > 0 ? "" : "disabled"}>Apuntar ${eur(m)} como gasto</button>`;
}
function tiquePanel() {
  const seg = (v, l) => `<button class="seg-b ${_tq.mode === v ? "on" : ""}" data-act="tqMode" data-v="${v}">${l}</button>`;
  return P("c12 otto-lab", `<div class="ol">
    <div class="ol-drop has"><img src="${_tq.src}" alt="Foto del tique"><div class="hstack" style="gap:6px"><button class="btn sm" data-act="prodPhoto">Otra foto</button><button class="btn sm ghost" data-act="tqToProd">No es un tique, es un producto</button></div></div>
    <div class="ol-res">
      <div class="eyebrow" style="--c:var(--economy)">Otto · tique</div>
      <h2 class="display" style="font-size:clamp(28px,3vw,40px);margin:0">Esto es un gasto,<br><span class="soft">no un alimento.</span></h2>
      <p class="muted" style="margin:0">Lo apunto en Finanzas. En este prototipo la lectura del tique es de ejemplo: corrige lo que haga falta.</p>
      <div class="form-grid">
        <div class="field"><label for="tqPlace">Comercio</label><input class="input" id="tqPlace" data-tq="place" value="${esc(_tq.place)}"></div>
        <div class="field"><label for="tqDate">Fecha</label><input class="input" id="tqDate" type="date" data-tq="date" value="${_tq.date}"></div>
        <div class="field"><label for="tqCat">Categoría</label><select class="input" id="tqCat" data-tq="cat">${catOptions("expense", _tq.cat)}</select></div>
        <div class="field"><label for="tqAcc">Pagado con</label><select class="input" id="tqAcc" data-tq="acc">${accOptions(_tq.acc)}</select></div>
      </div>
      <div class="vstack" style="gap:8px"><b>¿Qué parte es tuya?</b><div class="seg">${seg("all", "Todo")}${seg("pct", "Un porcentaje")}${seg("mine", "Solo lo mío")}</div>
        ${_tq.mode === "pct" ? `<div class="hstack" style="gap:8px"><label class="pill" style="gap:6px;padding:4px 6px 4px 12px">Pagué el <input class="input num" type="number" min="0" max="100" step="1" data-tq="pct" value="${_tq.pct}" style="width:64px;padding:3px 8px;border-radius:999px"> %</label>${[[50, "A medias"], [33.33, "Entre 3"], [25, "Entre 4"]].map(([v, l]) => `<button class="btn sm ${Math.abs(_tq.pct - v) < 0.01 ? "primary" : ""}" data-act="tqPct" data-v="${v}">${l}</button>`).join("")}</div>` : ""}
        ${_tq.mode === "mine" ? `<span class="faint" style="font-size:12.5px">Marca lo que tomaste o compraste tú.</span>` : ""}</div>
      <div class="tq-lines ${_tq.mode === "mine" ? "pick" : ""}">${_tq.lines.map((l, i) => `<div class="tq-l">${_tq.mode === "mine" ? `<input type="checkbox" data-tql="${i}|mine" ${l.mine ? "checked" : ""} aria-label="Lo pagué yo">` : ""}<input class="input" data-tql="${i}|n" value="${esc(l.n)}" aria-label="Producto"><input class="input num" type="number" step="0.01" min="0" data-tql="${i}|eur" value="${l.eur}" aria-label="Precio en euros"><button class="icon-btn" data-act="tqDel" data-i="${i}" aria-label="Quitar línea">✕</button></div>`).join("")}
        <button class="btn sm ghost" style="align-self:flex-start" data-act="tqAdd">+ Línea</button></div>
      <div id="tqSum" class="hstack" style="gap:14px;flex-wrap:wrap;align-items:center">${tqSummary()}</div>
      <button class="btn sm ghost" style="align-self:flex-start" data-act="tqCancel">Descartar</button>
    </div></div>`);
}
const TQ_ACT = {
  tqMode: (el) => { _tq.mode = el.dataset.v; render(); },
  tqPct: (el) => { _tq.mode = "pct"; _tq.pct = +el.dataset.v; render(); },
  tqAdd: () => { _tq.lines.push({ n: "", eur: 0, mine: _tq.mode === "mine" }); render(); setTimeout(() => $$("[data-tql$='|n']").at(-1)?.focus(), 30); },
  tqDel: (el) => { _tq.lines.splice(+el.dataset.i, 1); render(); },
  tqCancel: () => { _tq = null; render(); },
  tqToProd: () => { const src = _tq.src; _tq = null; _prod = { src, fid: "" }; render(); },
  tqToTique: () => { startTique(_prod.src, ""); render(); },
  tqSave: () => {
    const m = Math.round(tqMine() * 100), t = Math.round(tqTotal() * 100); if (!m) return;
    const share = _tq.mode === "pct" ? `${nf(+_tq.pct)} %` : _tq.mode === "mine" ? "solo lo mío" : "todo";
    S.tx.unshift({ id: uid("tx_"), kind: "expense", amount: m, date: _tq.date || TODAY, account: _tq.acc, cat: _tq.cat, desc: _tq.place || "Tique", tags: ["tique"],
      meta: { receipt: { total: t, share, pct: _tq.mode === "pct" ? +_tq.pct : null, items: _tq.lines.filter((l) => _tq.mode !== "mine" || l.mine).map((l) => [l.n, Math.round(l.eur * 100)]) } } });
    const msg = `Gasto apuntado: ${Fmt.money(m)} en ${_tq.place || "el tique"}${m < t ? ` (tu parte de ${Fmt.money(t)})` : ""}`; _tq = null; commit(msg);
  },
};
document.addEventListener("input", (e) => {
  if (!_tq) return; const f = e.target.closest?.("[data-tq],[data-tql]"); if (!f) return;
  if (f.dataset.tq) _tq[f.dataset.tq] = f.value;
  else { const [i, k] = f.dataset.tql.split("|"), l = _tq.lines[+i]; if (!l) return; l[k] = k === "mine" ? f.checked : k === "eur" ? Math.max(0, +f.value || 0) : f.value; }
  const s = $("#tqSum"); if (s) s.innerHTML = tqSummary();
});
document.addEventListener("change", (e) => { if (_tq && e.target.closest?.("[data-tql$='|mine']")) { const s = $("#tqSum"); if (s) s.innerHTML = tqSummary(); } });
