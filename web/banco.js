/* banco.js: importar el extracto del banco (Santander y otros) en Finanzas › Movimientos.
   Lee .xlsx, .xls, .csv o el .xls en HTML que dan algunos bancos. Nada sale del dispositivo:
   el archivo se lee aquí y Otto solo añade movimientos nuevos, sin tocar los que ya tienes. */

/* reglas de categoría: palabra en el concepto → categoría. Lo que tú ya clasificaste manda sobre esto */
const BANK_RULES = [
  [/alquiler|arrendamiento|comunidad de propietarios/, "c_alq"],
  [/iberdrola|endesa|naturgy|holaluz|totalenergies|octopus|aguas|canal de isabel|emasesa|aigues|movistar|vodafone|orange|digi|masmovil|pepephone|jazztel|lowi|simyo|butano|gas natural/, "c_sum"],
  [/\bcena\b|\bcenar\b|copas|almuerzo|kebab|doner|durum|shawarma|restaurante|rest\.|bar |cafeteria|cafe |coffee|starbucks|burger|mcdonald|kfc|popeyes|five guys|goiko|foster|vips|tgb|100 montaditos|montaditos|telepizza|domino|pizzer|tagliatella|ginos|sushi|wok|buffet|ramen|tapas|cerveceria|taberna|asador|braseria|meson|bocater|churreria|heladeria|glovo|just eat|uber eats|deliveroo|tierra burrito|taco|rodilla|pans & company|udon/, "c_fuera"],
  [/mercadona|consum|carrefour|lidl|aldi|\bdia\b|alcampo|eroski|hipercor|caprabo|bonpreu|ahorramas|gadis|froiz|spar|supermercado|super |fruteria|carniceria|pescaderia|panaderia|horno |masymas|coviran|condis|family cash|costco/, "c_sup"],
  [/repsol|cepsa|galp|\bbp\b|shell|petronor|ballenoil|plenoil|gasolin|estacion de servicio|e\.s\.|renfe|metro |emt |tmb|alsa|cabify|uber|bolt|blablacar|parking|aparcamiento|peaje|autopista|itv|taller|neumatic|vueling|ryanair|iberia|easyjet/, "c_tra"],
  [/netflix|spotify|hbo|\bmax\b|disney|prime video|amazon prime|apple\.com|icloud|google one|youtube|dazn|movistar plus|filmin|gimnasio|gym|basic-fit|altafit|vivagym|chatgpt|openai|anthropic|claude\.ai|patreon|twitch/, "c_sus"],
  [/farmacia|clinica|hospital|dentista|dental|optica|sanitas|adeslas|asisa|dkv|mapfre salud|medico|fisio|psicolog/, "c_sal"],
  [/cine|yelmo|cinesa|teatro|entradas|ticketmaster|steam|playstation|xbox|nintendo|zara|primark|h&m|pull&bear|bershka|decathlon|amazon|amzn|aliexpress|shein|fnac|mediamarkt|ikea|el corte ingles|peluqueria|barberia/, "c_oci"],
];
/* nombres feos de algunos comercios → nombre normal */
const BANK_ALIAS = [[/amzn|amazon/, "Amazon"], [/apple\.com|itunes/, "Apple"], [/google \*|google play/, "Google"], [/paypal \*?ebay/, "eBay"], [/netflix/, "Netflix"], [/spotify/, "Spotify"], [/glovo/, "Glovo"], [/just eat/, "Just Eat"], [/uber \*?eats/, "Uber Eats"], [/uber/, "Uber"], [/cabify/, "Cabify"], [/aliexpress/, "AliExpress"], [/mercadona/, "Mercadona"], [/lidl/, "Lidl"], [/carrefour/, "Carrefour"], [/consum/, "Consum"], [/repsol/, "Repsol"], [/cepsa/, "Cepsa"], [/renfe/, "Renfe"], [/mcdonald/, "McDonald's"], [/burger king/, "Burger King"], [/starbucks/, "Starbucks"], [/telepizza/, "Telepizza"], [/primark/, "Primark"], [/zara/, "Zara"], [/decathlon/, "Decathlon"], [/ikea/, "IKEA"]];
/* palabras del banco que no dicen nada: se quitan del nombre */
const BANK_NOISE = /\b(pago movil en|pago movil|pago en|pago con tarjeta en|pago tarjeta|compra internet en|compra en|compra|con tarjeta|tarjeta|tarj|transaccion contactless|contactless|apple pay|google pay|samsung pay|recibo|adeudo|cargo|abono|domiciliacion|transferencia inmediata|transferencia|a favor de|de fecha|fecha de operacion|operacion|ref|referencia|n[ºo]|concepto|es\d{2}[\d ]+)\b/g;
const bankNorm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const bankTitle = (s) => s.toLowerCase().replace(/(^|[\s\-'(])([a-zñÀ-ſ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Sl|Sa|Slu)\b/g, (m) => m.toUpperCase()).replace(/\b(De|Del|La|El|Los|Las|Y|En)\b/g, (m, i) => m.toLowerCase());
/* ¿es una tontería? ("x", ".", "jajaja", "asdf", solo emojis o números) */
const bankJunk = (s) => { const n = bankNorm(s).replace(/[^a-zñ ]/g, " ").replace(/\s+/g, " ").trim(); return !n || n.length < 3 || /^(.)\1+$/.test(n.replace(/ /g, "")) || /^(ja|je|ji|ha|xd|lol|asd|asdf|qwe|nada|pago|bizum|concepto|varios|cosas|eso|esto|ok|vale|gracias|test|prueba)+$/.test(n.replace(/ /g, "")); };

/* convierte el texto del banco en algo legible: { name, note, who } */
function bankClean(raw) {
  let s = String(raw || "").replace(/\s+/g, " ").trim();
  const n = bankNorm(s); let m;
  if ((m = n.match(/bizum (?:de|a favor de|recibido de|enviado a|a)\s+(.+?)(?:\s+concepto\s+(.+))?$/))) {
    const who = bankTitle(m[1].replace(/[^a-zñ .]/g, " ").trim()), what = m[2] && !bankJunk(m[2]) ? m[2].trim() : "";
    return { name: "Bizum " + (/(enviado a|bizum a )/.test(n) ? "a " : "de ") + who + (what ? " · " + what.charAt(0).toUpperCase() + what.slice(1) : ""), who, bizum: true };
  }
  if (/cajero|reintegro|retirada de efectivo/.test(n)) return { name: "Retirada de efectivo", cash: true };
  let note = ""; const ci = n.search(/\bconcepto\b/);
  let body = n; if (ci >= 0) { const c = n.slice(ci + 8).replace(/^[\s:]+/, "").trim(); if (!bankJunk(c)) note = c.charAt(0).toUpperCase() + c.slice(1); body = n.slice(0, ci); }
  for (const [re, nice] of BANK_ALIAS) if (re.test(body)) return { name: nice, note };
  let t = body.replace(/,?\s*tarj(eta)?\.?\s*:?\s*\*?\d{4,}/g, " ").replace(/\*+\d+/g, " ").replace(/\b\d{1,2}[\/.\-]\d{1,2}([\/.\-]\d{2,4})?\b/g, " ").replace(/\b\d{5,}\b/g, " ")
    .replace(BANK_NOISE, " ").replace(/[,;:|*#]+/g, " ").replace(/\s+/g, " ").trim();
  if (!t || bankJunk(t)) t = body.trim() || n;
  return { name: bankTitle(t).slice(0, 60), note };
}
/* clave del comercio para reconocerlo la próxima vez: "Mercadona Valencia" → "mercadona valencia" */
const bankKey = (s) => bankNorm(bankClean(s).name).replace(/[^a-zñ ]/g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 3).join(" ");

/* ¿a dónde fue el dinero? Devuelve { kind, cat, to, src } */
function bankGuess(desc, amount, account) {
  const k = bankKey(desc), n = bankNorm(desc) + " ", c = bankClean(desc);
  if (k) { /* lo que tú ya clasificaste antes manda */
    const past = S.tx.find((t) => t.account === account && bankKey(t.raw || t.desc) === k && ((amount > 0) === (t.kind === "income") || t.to));
    if (past) return { kind: past.kind, cat: past.cat || null, to: past.to || null, src: "como la última vez" };
  }
  const own = S.accounts.filter((a) => a.id !== account && a.kind !== "liability");
  /* traspasos entre tus cuentas: por el nombre de la cuenta en Otto o por palabras típicas */
  const named = own.find((a) => bankNorm(a.name).length >= 4 && n.includes(bankNorm(a.name)));
  if (amount < 0) {
    if (c.cash) { const cash = own.find((a) => /efectivo|cash/.test(bankNorm(a.name))); if (cash) return { kind: "transfer", to: cash.id, src: "retirada de cajero" }; }
    const inv = /myinvestor|indexa|trade republic|degiro|interactive brokers|finizens|inbestme|renta 4|\bfondos?\b|\bbroker\b|\binversion|\bbolsa\b|\betfs?\b/.test(n), sav = /traspaso|\bahorros?\b|hucha|apartado|cuenta propia|a mi cuenta|entre cuentas|openbank|\bn26\b|revolut|\bbbva\b|\bing\b|caixabank|sabadell|bankinter|\bdeposito/.test(n);
    const target = named || (inv && own.find((a) => a.kind === "investment")) || (sav && own.find((a) => a.kind === "savings"));
    if (target) return { kind: target.kind === "investment" ? "investment" : target.kind === "savings" ? "saving" : "transfer", to: target.id, src: named ? "nombre de tu cuenta" : "traspaso a tus cuentas" };
  } else {
    if (named || /traspaso|entre cuentas|de mi cuenta|cuenta propia/.test(n)) { const from = named || own.find((a) => a.kind === "savings"); if (from) return { kind: "transfer", from: from.id, src: "traspaso desde tus cuentas" }; }
    return { kind: "income", cat: /nomina|salario|paga extra/.test(n) ? "c_nom" : "c_ext", src: /nomina|salario/.test(n) ? "nómina" : c.bizum ? "bizum recibido" : "ingreso" };
  }
  for (const [re, cat] of BANK_RULES) if (re.test(n)) return { kind: "expense", cat, src: "por el comercio" };
  return { kind: "expense", cat: null, src: c.bizum ? "bizum enviado: ¿qué fue?" : "" };
}

/* ---------- lectura del archivo ---------- */
let _xlsxLoading = null;
function bankLoadXlsx() {
  if (window.XLSX) return Promise.resolve();
  return (_xlsxLoading ||= new Promise((ok, ko) => { const s = document.createElement("script"); s.src = "xlsx.full.min.js" + (typeof APP_VERSION !== "undefined" ? "?v=" + APP_VERSION : ""); s.onload = ok; s.onerror = () => { _xlsxLoading = null; ko(new Error("No he podido cargar el lector de Excel.")); }; document.head.appendChild(s); }));
}
async function bankReadFile(file) {
  const buf = await file.arrayBuffer();
  const head = new TextDecoder("latin1").decode(buf.slice(0, 600)).toLowerCase();
  const isText = /\.(csv|txt)$/i.test(file.name) && !head.startsWith("pk");
  if (isText) { /* CSV: probamos UTF-8 y, si salen símbolos raros, Latin-1 */
    let t = new TextDecoder("utf-8").decode(buf); if (t.includes("�")) t = new TextDecoder("latin1").decode(buf);
    return bankCsvRows(t);
  }
  await bankLoadXlsx();
  const wb = XLSX.read(buf, { type: "array", cellDates: true, raw: false, dense: false });
  let best = [];
  for (const n of wb.SheetNames) { const rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: "" }); if (rows.length > best.length) best = rows; }
  return best;
}
function bankCsvRows(t) {
  const lines = t.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  const sep = [";", "\t", ","].map((s) => [s, (lines.slice(0, 15).join("\n").match(new RegExp(s === "\t" ? "\\t" : s, "g")) || []).length]).sort((a, b) => b[1] - a[1])[0][0];
  return lines.map((l) => { const out = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map((c) => c.trim()); });
}

/* ---------- interpretar columnas ---------- */
function bankFindHeader(rows) {
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
    const h = rows[i].map(bankNorm);
    const hasDate = h.some((c) => /fecha|date|f\. ?oper|f\. ?valor/.test(c)), hasAmt = h.some((c) => /importe|cantidad|amount|cargo|abono|debe|haber/.test(c));
    if (hasDate && hasAmt) return i;
  }
  return -1;
}
function bankMap(header) {
  const h = header.map(bankNorm), find = (re, not) => h.findIndex((c) => re.test(c) && !(not && not.test(c)));
  let date = find(/fecha operacion|f\. ?operacion|fecha oper/); if (date < 0) date = find(/fecha|date/, /valor/); if (date < 0) date = find(/fecha|date/);
  return {
    date, desc: find(/concepto|descripcion|detalle|movimiento|description|comercio/),
    amount: find(/importe|cantidad|amount/, /saldo/), debit: find(/cargo|debe|gasto/), credit: find(/abono|haber|ingreso/),
    balance: find(/saldo|balance/), extra: find(/observaciones|mas datos|info|referencia/),
  };
}
function bankDate(v) {
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, "0")}-${String(v.getDate()).padStart(2, "0")}`;
  if (typeof v === "number" && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 864e5)); return d.toISOString().slice(0, 10); }
  const s = String(v || "").trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  if ((m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/))) { const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  return "";
}
/* importe en céntimos: admite 1.234,56 / 1,234.56 / -54,3 € / números de Excel */
function bankCents(v) {
  if (typeof v === "number") return Math.round(v * 100);
  let s = String(v || "").replace(/[€\s ]|EUR/gi, "");
  if (!s) return NaN;
  const neg = /^\(.*\)$/.test(s) || /-$/.test(s); s = s.replace(/[()]/g, "").replace(/-$/, "");
  const lc = s.lastIndexOf(","), ld = s.lastIndexOf(".");
  if (lc > ld) s = s.replace(/\./g, "").replace(",", "."); else if (ld > lc && lc >= 0) s = s.replace(/,/g, "");
  else if (lc < 0 && ld >= 0 && s.length - ld === 4 && !/^-?0\./.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s); return isNaN(n) ? NaN : Math.round((neg ? -1 : 1) * n * 100);
}
function bankParse(rows) {
  const hi = bankFindHeader(rows);
  if (hi < 0) throw new Error("No encuentro las columnas de fecha e importe. ¿Es el extracto de movimientos?");
  const map = bankMap(rows[hi]), out = [];
  for (const r of rows.slice(hi + 1)) {
    const date = bankDate(r[map.date]);
    let amount = map.amount >= 0 ? bankCents(r[map.amount]) : NaN;
    if (isNaN(amount) && (map.debit >= 0 || map.credit >= 0)) { const d = bankCents(r[map.debit]), c = bankCents(r[map.credit]); amount = (isNaN(c) ? 0 : Math.abs(c)) - (isNaN(d) ? 0 : Math.abs(d)); if (!d && !c) amount = NaN; }
    const desc = String(r[map.desc] ?? "").replace(/\s+/g, " ").trim() || (map.extra >= 0 ? String(r[map.extra]).trim() : "");
    if (!date && !desc) continue; /* filas vacías o de pie de página */
    out.push({ date, desc: desc || "Movimiento del banco", amount, balance: map.balance >= 0 ? bankCents(r[map.balance]) : NaN, ok: !!date && !isNaN(amount) && amount !== 0 });
  }
  return { rows: out, map, header: rows[hi] };
}

/* duplicados: misma fecha, importe y comercio (también si lo apuntaste tú a mano).
   Se cuentan, para no perder dos cafés iguales el mismo día */
function bankMarkDups(list, account) {
  const have = {}, key = (d, a, txt) => d + "|" + a + "|" + (bankKey(txt) || bankNorm(txt));
  for (const t of S.tx) {
    let sign = 0;
    if (t.account === account) sign = Econ.isIncome(t) ? 1 : -1; else if (t.to === account) sign = 1; else continue;
    for (const txt of new Set([t.raw, t.desc].filter(Boolean))) { const k = key(t.date, sign * t.amount, txt); have[k] = (have[k] || 0) + 1; }
  }
  for (const p of list) { if (!p.ok) continue; const k = key(p.date, p.amount, p.raw); if (have[k]) { have[k]--; p.dup = true; } else p.dup = false; }
}


/* ===================== Conexión automática con el banco (Enable Banking, solo lectura) =====================
   Otto pide los movimientos a tu servidor de la nube, que los pide al banco con tu permiso de lectura.
   Una vez al día (al abrir Otto) trae lo nuevo, lo limpia, lo clasifica y cuadra el saldo con el del banco.
   Nunca puede mover dinero: el permiso del banco es solo para leer. */
const bankHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const BankLink = {
  creds() { const p = Profiles.current(); return p?.cloud?.auth && p.tag ? { id: p.tag, auth: p.cloud.auth } : null; },
  st() { S.bank = S.bank || { map: {}, last: "", linked: false }; S.bank.map = S.bank.map || {}; return S.bank; },
  async api(path, body = {}) { const c = this.creds(); if (!c) throw { code: "nocloud" }; return Sync.call(path, { ...c, ...body }); },
  async status() { try { return await this.api("/v1/bank/status"); } catch (e) { return { error: e.code || "error" }; } },
  async connect() {
    try { const r = await this.api("/v1/bank/start", { back: location.origin + location.pathname, aspsp: "Banco Santander" }); if (r.url && /^https:\/\//.test(r.url)) location.href = r.url; else throw { body: r }; }
    catch (e) { toast(e.body?.detail || "No he podido abrir la página del banco. Prueba en un rato."); }
  },
  async disconnect() { try { await this.api("/v1/bank/unlink"); } catch (e) {} const b = this.st(); b.linked = false; commit("Banco desconectado. Tus movimientos se quedan en Otto."); },
  busy: false,
  async sync(manual) {
    if (this.busy) return; const b = this.st(); this.busy = true;
    if (manual) toast("Pidiendo tus movimientos al banco…");
    try {
      const since = b.last ? new Date(Date.parse(b.last) - 5 * 864e5).toISOString().slice(0, 10) : "";
      const r = await this.api("/v1/bank/tx", { since, force: !!manual || !b.last });
      let added = 0, sinCat = 0, moved = 0; const newAcc = [];
      for (const ba of r.accounts || []) {
        let accId = b.map[ba.uid];
        if (!accId || !S.accounts.find((a) => a.id === accId)) {
          const nm = `Santander${ba.iban4 ? " ···" + ba.iban4 : ""}`;
          const ex = S.accounts.find((a) => a.bank === ba.uid) || S.accounts.find((a) => bankNorm(a.name) === bankNorm(nm)) || S.accounts.find((a) => !a.bank && bankNorm(a.name) === "santander");
          if (ex) { accId = ex.id; ex.bank = ba.uid; if (bankNorm(ex.name) === "santander") ex.name = nm; } else { accId = uid("acc_"); S.accounts.push({ id: accId, name: nm, kind: "liquid", opening: 0, bank: ba.uid }); newAcc.push(nm); }
          b.map[ba.uid] = accId;
        }
        const rows = (ba.tx || []).filter((t) => (!t.status || t.status === "BOOK") && t.date && t.amount != null).map((t) => {
          const cents = Math.round(parseFloat(t.amount) * 100) * (t.cd === "DBIT" ? -1 : 1);
          const nm = (t.name || "").trim(), tx = (t.text || "").trim();
          const raw = (nm && bankNorm(tx).includes(bankNorm(nm)) ? tx : [nm, tx].filter(Boolean).join(" ")).replace(/\s+/g, " ").trim() || t.note || "Movimiento del banco";
          return { date: t.date.slice(0, 10), raw, desc: raw, amount: cents, ok: cents !== 0, ext: "bk_" + bankHash(ba.uid + "|" + (t.ref || t.date + "|" + cents + "|" + raw)) };
        }).filter((p) => p.ok && !S.tx.some((x) => x.id === p.ext));
        bankMarkDups(rows, accId);
        for (const p of rows) {
          if (p.dup) continue;
          Object.assign(p, { cat: null, to: null, from: null }, bankGuess(p.raw, p.amount, accId)); bankName(p);
          const base = { id: p.ext, date: p.date, amount: Math.abs(p.amount), desc: p.desc, raw: p.raw, tags: ["banco"] };
          if (p.to) S.tx.push({ ...base, kind: p.kind || "transfer", account: accId, to: p.to, cat: null });
          else if (p.from) S.tx.push({ ...base, kind: "transfer", account: p.from, to: accId, cat: null });
          else S.tx.push({ ...base, kind: p.amount < 0 ? "expense" : "income", account: accId, cat: p.cat || null });
          added++; if (p.to || p.from) moved++; else if (!p.cat) sinCat++;
        }
        /* el saldo de Otto cuadra con el del banco */
        if (ba.balance && ba.balance.amount != null) { const acc = S.accounts.find((a) => a.id === accId), want = Math.round(parseFloat(ba.balance.amount) * 100); S.tx.sort((x, y) => y.date.localeCompare(x.date)); const have = Econ.value(S, acc, "9999-12-31"); acc.opening += want - have; acc.bankBalance = want; acc.bankAt = new Date().toISOString(); }
      }
      S.tx.sort((x, y) => y.date.localeCompare(x.date));
      b.last = TODAY; b.linked = true; b.at = new Date().toISOString(); delete b.full;
      if (r.accounts?.length) { const ds = r.accounts.flatMap((a) => (a.tx || []).map((t) => t.date)).filter(Boolean).sort(); if (ds.length && (!b.oldest || ds[0] < b.oldest)) b.oldest = ds[0].slice(0, 10); }
      commit(added ? `${added} movimientos nuevos del banco${moved ? `, ${moved} ${moved === 1 ? "traspaso" : "traspasos"}` : ""}${sinCat ? `. ${sinCat} sin categoría` : ""}.` : manual ? "El banco no tiene movimientos nuevos." : undefined);
      if (added && !manual) Otto.show({ lvl: "tip", title: "Tus movimientos del banco", text: `He traído ${added} movimientos nuevos del Santander y los he ordenado${sinCat ? `; ${sinCat} no sé dónde van, ¿me ayudas?` : "."}`, go: "economy-movimientos", next: false });
      if (newAcc.length) toast(`Cuenta nueva en Patrimonio: ${newAcc.join(", ")}`);
    } catch (e) {
      const code = e.body?.error || e.code;
      if (code === "expired" || code === "notlinked") { b.linked = false; save(); Otto.show({ lvl: "warn", title: "Vuelve a conectar el banco", text: "El permiso de lectura del Santander ha caducado (dura unos meses). Conéctalo otra vez desde Finanzas › Movimientos.", go: "economy-movimientos", next: false }); }
      else if (manual) toast(e.body?.detail || (code === "nocloud" ? "Activa la nube en Ajustes › Tu cuenta para conectar el banco." : "El banco no responde ahora. Lo intento más tarde."));
    } finally { this.busy = false; }
  },
  /* al abrir Otto: vuelta desde la página del banco y actualización diaria */
  async boot() {
    if (!PROFILE || S._welcome) return;
    const q = new URLSearchParams(location.search), ret = q.get("banco");
    if (ret) {
      history.replaceState(null, "", location.pathname + location.hash);
      if (ret === "ok") { this.st().linked = true; save(); toast("Santander conectado. Traigo tus movimientos…"); return this.sync(true); }
      return toast("No se pudo conectar el banco: " + (q.get("motivo") || "inténtalo otra vez").slice(0, 160));
    }
    const b = this.st();
    if (b.linked && b.last !== TODAY && this.creds()) return this.sync(false);
    /* si el servidor tiene el banco conectado pero este Otto no lo sabe (p. ej. tras reiniciar los datos), lo retoma solo */
    if (!b.linked && !b.last && b.checked !== TODAY && this.creds()) { b.checked = TODAY; const s = await this.status(); if (s.linked) { b.linked = true; return this.sync(false); } save(); }
  },
};
async function bankLinkPanel() {
  const box = $("#bkLink"); if (!box) return;
  if (!BankLink.creds()) { box.innerHTML = `<div class="note">Para que Otto traiga tus movimientos solo, cada día, activa primero la nube en <a href="#ajustes-cuenta">Ajustes › Tu cuenta</a>.</div>`; return; }
  box.innerHTML = `<p class="muted">Comprobando la conexión con el banco…</p>`;
  const s = await BankLink.status(), b = BankLink.st();
  if (!$("#bkLink")) return;
  if (s.error || !s.configured) { box.innerHTML = `<div class="note">${s.owner === false ? "La conexión con el banco solo está activada para la cuenta del dueño del servidor." : s.error ? "No llego al servidor de la nube ahora mismo." : "La conexión automática con el banco aún no está activada en tu servidor. Mientras, sube el Excel del banco aquí abajo."}</div>`; return; }
  if (s.linked !== b.linked) { b.linked = s.linked; save(); }
  const until = s.until ? new Date(s.until).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "";
  box.innerHTML = s.linked
    ? `<div class="hstack" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><b>Santander conectado</b> <span class="pill pos">Solo lectura</span><div class="faint" style="font-size:12px">${(s.accounts || []).map((a) => esc(a.name) + (a.iban4 ? " ···" + esc(a.iban4) : "")).join(", ")}${b.at ? " · actualizado " + new Date(b.at).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}${b.oldest ? " · historial desde el " + new Date(b.oldest + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : ""}${until ? " · permiso hasta el " + until : ""}</div></div><div class="hstack"><button class="btn primary" data-act="bankSyncNow">Actualizar ahora</button><button class="btn" data-act="bankFull" title="Vuelve a pedir al banco todo el historial que permita. No duplica movimientos.">Traer todo el historial</button><button class="btn ghost" data-act="bankUnlink">Desconectar</button></div></div>`
    : `<div class="hstack" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><b>Conexión automática</b><div class="faint" style="font-size:12px">Das permiso de solo lectura en la página del Santander y Otto trae tus movimientos cada día. Nunca ve tu contraseña ni puede mover dinero.</div></div><button class="btn primary" data-act="bankConnect">Conectar Santander</button></div>`;
}

/* ---------- pantalla ---------- */
let _bank = null;
function bankModal() {
  if (!S.accounts.some((a) => a.kind !== "liability")) S.accounts.push({ id: uid("acc_"), name: "Santander", kind: "liquid", opening: 0 });
  const liquid = S.accounts.filter((a) => a.kind === "liquid" || a.kind === "savings");
  const def = liquid.find((a) => /santander/i.test(a.name)) || liquid[0] || S.accounts[0];
  modal("Movimientos del banco", `
    <div id="bkLink" class="glass" style="padding:14px;border-radius:var(--r-md);margin-bottom:12px"></div>
    <h3 style="margin:4px 0">O sube el extracto a mano</h3>
    <p class="muted" style="margin:0 0 6px">Sube el Excel o CSV de movimientos que descargas de tu banco. El archivo se lee en este dispositivo: no se envía a ningún sitio y Otto no necesita tu contraseña del banco.</p>
    <div class="form-grid">
      <div class="field"><label for="bkFile">Archivo del banco</label><input class="input" id="bkFile" type="file" accept=".xls,.xlsx,.csv,.txt,.html"></div>
      <div class="field"><label for="bkAcc">¿De qué cuenta es?</label><select class="input" id="bkAcc">${S.accounts.filter((a) => a.kind !== "liability").map((a) => `<option value="${a.id}" ${a.id === def?.id ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></div>
    </div>
    <details class="note" style="margin-top:4px"><summary>¿Cómo lo descargo del Santander?</summary>
      <ol style="margin:6px 0 0 18px;padding:0">
        <li>Entra en santander.es (en el ordenador es más fácil).</li>
        <li>Abre tu cuenta y ve a <b>Movimientos</b>.</li>
        <li>Elige las fechas (por ejemplo, el último mes).</li>
        <li>Pulsa <b>Descargar</b> o el icono de descarga y elige <b>Excel</b>.</li>
        <li>Sube aquí ese archivo. Si repites fechas, Otto se salta lo que ya tenga.</li>
      </ol></details>
    <div id="bkPrev"></div>`,
    `<button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="bankImport" id="bkGo" disabled>Importar</button>`, true);
  _bank = null; bankLinkPanel();
}
async function bankLoad() {
  const f = $("#bkFile")?.files?.[0], box = $("#bkPrev"); if (!f || !box) return;
  box.innerHTML = `<p class="muted">Leyendo ${esc(f.name)}…</p>`;
  try {
    const parsed = bankParse(await bankReadFile(f));
    _bank = parsed; bankRefresh();
  } catch (e) { _bank = null; box.innerHTML = `<div class="note" style="color:var(--neg)">${esc(e.message || "No he podido leer el archivo.")}</div>`; $("#bkGo").disabled = true; }
}
/* nombre final: "Traspaso a Cuenta ahorro · Ahorro diciembre", "Mercadona", "Bizum a Pedro · Cena" */
function bankName(p) {
  const c = bankClean(p.raw), acc = (id) => S.accounts.find((a) => a.id === id)?.name || "tu cuenta";
  p.desc = c.cash && p.to ? "Retirada de efectivo" : p.to ? `${p.kind === "investment" ? "Aportación a" : "Traspaso a"} ${acc(p.to)}${c.note ? " · " + c.note : ""}` : p.from ? `Traspaso desde ${acc(p.from)}${c.note ? " · " + c.note : ""}` : c.bizum ? c.name : c.name + (c.note && !c.cash ? " · " + c.note : "");
}
function bankRefresh() {
  if (!_bank) return;
  const account = $("#bkAcc").value, list = _bank.rows;
  if (_bank.acc !== account) { for (const p of list) delete p.kind; _bank.acc = account; }
  for (const p of list) if (!p.raw) { p.raw = p.desc; p.desc = bankClean(p.raw).name; }
  bankMarkDups(list, account);
  for (const p of list) if (p.ok && p.kind === undefined) { Object.assign(p, { cat: null, to: null, from: null }, bankGuess(p.raw, p.amount, account)); bankName(p); }
  const fresh = list.filter((p) => p.ok && !p.dup), dups = list.filter((p) => p.dup).length, bad = list.filter((p) => !p.ok).length;
  const moved = fresh.filter((p) => p.to || p.from).length, sin = fresh.filter((p) => !p.cat && !p.to && !p.from).length;
  const inc = sum(fresh.filter((p) => p.amount > 0), (p) => p.amount), out = sum(fresh.filter((p) => p.amount < 0), (p) => -p.amount);
  const dated = list.filter((p) => p.ok && !isNaN(p.balance)).sort((a, b) => b.date.localeCompare(a.date));
  const bankBal = dated[0], accObj = S.accounts.find((a) => a.id === account);
  const own = S.accounts.filter((a) => a.id !== account && a.kind !== "liability");
  const cats = S.categories.filter((c) => !c.archived && c.domain === "expense"), icats = S.categories.filter((c) => !c.archived && c.domain === "income");
  const val = (p) => p.to ? "a:" + p.to : p.from ? "a:" + p.from : p.cat ? "c:" + p.cat : "";
  const opt = (p) => { const v = val(p); return `<option value="">Sin categoría</option><optgroup label="${p.amount < 0 ? "Gasto" : "Ingreso"}">` + (p.amount < 0 ? cats : icats).map((c) => `<option value="c:${c.id}" ${v === "c:" + c.id ? "selected" : ""}>${c.parent ? "· " : ""}${esc(c.name)}</option>`).join("") + `</optgroup><optgroup label="${p.amount < 0 ? "Traspaso a tu cuenta" : "Traspaso desde tu cuenta"}">` + own.map((a) => `<option value="a:${a.id}" ${v === "a:" + a.id ? "selected" : ""}>${p.amount < 0 ? "→ " : "← "}${esc(a.name)}</option>`).join("") + `</optgroup>`; };
  $("#bkPrev").innerHTML = `
    <div class="hstack" style="gap:8px;margin:10px 0;flex-wrap:wrap"><span class="pill pos">${fresh.length} nuevos</span>${moved ? `<span class="pill">${moved} traspasos entre tus cuentas</span>` : ""}${sin ? `<span class="pill warn">${sin} sin categoría</span>` : ""}${dups ? `<span class="pill">${dups} ya estaban · se saltan</span>` : ""}${bad ? `<span class="pill neg">${bad} sin fecha o importe · se saltan</span>` : ""}<span class="muted num">Entra ${Fmt.money(inc)} · sale ${Fmt.money(out)}</span></div>
    ${bankBal && accObj ? `<div class="note">Saldo según el banco el ${dateLabel(bankBal.date)}: <b class="num">${Fmt.money(bankBal.balance)}</b>. Después de importar, compáralo con «${esc(accObj.name)}» en Patrimonio; si no cuadra, falta algún movimiento anterior.</div>` : ""}
    <div style="max-height:46vh;overflow:auto;margin-top:8px"><table><thead><tr><th>Fecha</th><th>Nombre</th><th class="r">Importe</th><th>A dónde fue</th></tr></thead><tbody>
    ${list.map((p, i) => { const live = p.ok && !p.dup; return `<tr style="${live ? "" : "opacity:.45"}"><td class="num">${p.date ? dateLabel(p.date) + " " + p.date.slice(2, 4) : "—"}</td><td>${live ? `<input class="input" data-bkname="${i}" value="${esc(p.desc)}" style="min-width:180px">` : esc(p.desc)}<div class="faint" style="font-size:11px;max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(p.raw)}">${esc(p.raw)}</div></td><td class="r num ${p.amount > 0 ? "pos" : ""}">${isNaN(p.amount) ? "—" : (p.amount > 0 ? "+" : "−") + Fmt.money(Math.abs(p.amount))}</td><td>${live ? `<select class="input" data-bkcat="${i}" style="min-width:170px">${opt(p)}</select>${p.src ? `<div class="faint" style="font-size:11px">${esc(p.src)}</div>` : ""}` : p.dup ? `<span class="pill">Ya estaba</span>` : `<span class="pill neg">No se entiende</span>`}</td></tr>`; }).join("")}
    </tbody></table></div>
    <p class="faint" style="font-size:12px;margin:8px 0 0">Otto ha limpiado los nombres (debajo, en gris, el texto original del banco). Cámbialos si quieres: lo que corrijas aquí lo recordará la próxima vez.</p>`;
  $("#bkGo").disabled = !fresh.length;
}
document.addEventListener("change", (e) => {
  if (e.target.id === "bkFile") bankLoad();
  else if (e.target.id === "bkAcc") bankRefresh();
  else if (e.target.dataset?.bkcat && _bank) {
    const p = _bank.rows[+e.target.dataset.bkcat], v = e.target.value; p.cat = p.to = p.from = null; p.src = "elegido por ti";
    if (v.startsWith("a:")) { const a = S.accounts.find((x) => x.id === v.slice(2)); if (p.amount < 0) { p.to = a.id; p.kind = a.kind === "investment" ? "investment" : a.kind === "savings" ? "saving" : "transfer"; } else { p.from = a.id; p.kind = "transfer"; } }
    else { p.kind = p.amount < 0 ? "expense" : "income"; p.cat = v ? v.slice(2) : null; }
    bankName(p); const inp = document.querySelector(`[data-bkname="${e.target.dataset.bkcat}"]`); if (inp) inp.value = p.desc;
  }
});
document.addEventListener("input", (e) => { if (e.target.dataset?.bkname && _bank) _bank.rows[+e.target.dataset.bkname].desc = e.target.value.trim(); });

const BANK_ACT = {
  bankConnect: () => BankLink.connect(),
  bankFull: () => { const b = BankLink.st(); b.last = ""; BankLink.sync(true).then(() => bankLinkPanel()); },
  bankSyncNow: () => { closeModal(); BankLink.sync(true); },
  bankUnlink: () => modal("Desconectar el banco", `<p style="margin:0">Otto dejará de traer movimientos del Santander. Lo que ya está en Otto se queda. Puedes volver a conectarlo cuando quieras.</p>`, `<button class="btn" data-act="close">Cancelar</button><button class="btn danger" data-act="bankUnlinkOk">Desconectar</button>`),
  bankUnlinkOk: () => { closeModal(); BankLink.disconnect(); },
  importCsv: () => bankModal(),
  bankImport: () => {
    if (!_bank) return;
    const account = $("#bkAcc").value, ok = _bank.rows.filter((p) => p.ok && !p.dup);
    for (const p of ok) {
      const base = { id: uid("tx_"), date: p.date, amount: Math.abs(p.amount), desc: p.desc || bankClean(p.raw).name, raw: p.raw, tags: ["banco"] };
      if (p.to) S.tx.push({ ...base, kind: p.kind || "transfer", account, to: p.to, cat: null });
      else if (p.from) S.tx.push({ ...base, kind: "transfer", account: p.from, to: account, cat: null });
      else S.tx.push({ ...base, kind: p.amount < 0 ? "expense" : "income", account, cat: p.cat || null });
    }
    S.tx.sort((a, b) => b.date.localeCompare(a.date));
    const sin = ok.filter((p) => !p.cat && !p.to && !p.from).length; _bank = null; closeModal();
    commit(`${ok.length} movimientos importados${sin ? `. ${sin} sin categoría: búscalos con la etiqueta «banco»` : ""}.`);
  },
};

setTimeout(() => BankLink.boot(), 2500);
