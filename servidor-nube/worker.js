/* Otto Sync: servidor de sincronización cifrada (Cloudflare Worker + base de datos D1 enlazada como DB).
   El servidor NUNCA ve tu contraseña ni tus datos: solo guarda un bloque cifrado en tu dispositivo con AES-GCM
   y una huella (SHA-256) de la clave de acceso que deriva tu contraseña. Sin la contraseña nadie puede leerlo. */
const CHUNK = 800000; // D1 guarda filas de hasta ~1 MB: el bloque cifrado se parte en trozos
const VERSION = "1";
let ready = false;

async function init(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS acc (id TEXT PRIMARY KEY, n TEXT, salt TEXT, auth TEXT, rev INTEGER, size INTEGER, at INTEGER, fails INTEGER DEFAULT 0, fail_at INTEGER DEFAULT 0)"),
    db.prepare("CREATE TABLE IF NOT EXISTS blob (id TEXT, i INTEGER, d TEXT, PRIMARY KEY (id, i))"),
  ]);
  ready = true;
}
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const same = (a, b) => { if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const okId = (id) => typeof id === "string" && /^[A-Z0-9]{4}$/.test(id);

function writeBlob(db, id, data) {
  const st = [db.prepare("DELETE FROM blob WHERE id = ?").bind(id)];
  for (let i = 0, k = 0; i < data.length; i += CHUNK, k++) st.push(db.prepare("INSERT INTO blob (id, i, d) VALUES (?, ?, ?)").bind(id, k, data.slice(i, i + CHUNK)));
  return st;
}
async function readBlob(db, id) {
  const { results } = await db.prepare("SELECT d FROM blob WHERE id = ? ORDER BY i").bind(id).all();
  return results.map((r) => r.d).join("");
}
/* comprueba la clave de acceso, con freno: 10 fallos seguidos bloquean 15 minutos */
async function check(db, b) {
  if (!okId(b.id)) return [null, 400];
  const a = await db.prepare("SELECT * FROM acc WHERE id = ?").bind(b.id).first();
  if (!a) return [null, 401];
  const now = Date.now();
  if (a.fails >= 10 && now - a.fail_at < 15 * 60e3) return [null, 429];
  if (!same(await sha(String(b.auth || "")), a.auth)) { await db.prepare("UPDATE acc SET fails = fails + 1, fail_at = ? WHERE id = ?").bind(now, b.id).run(); return [null, 401]; }
  if (a.fails) await db.prepare("UPDATE acc SET fails = 0 WHERE id = ?").bind(b.id).run();
  return [a, 200];
}

/* ===================== Banco (Enable Banking, solo lectura) =====================
   Secretos que pones tú en Cloudflare (Worker › Settings › Variables, tipo Secret):
     EB_APP_ID   el identificador de tu aplicación en Enable Banking
     EB_KEY      la clave privada .pem que te dio Enable Banking (todo el texto)
     BANK_OWNER  tu código de cuenta de Otto (las 4 letras después de #): solo esa cuenta puede usar el banco
   El servidor NO guarda movimientos: los pide al banco cuando Otto los necesita y se los pasa cifrados por HTTPS.
   Solo guarda el identificador de la sesión del banco, que permite LEER, nunca mover dinero. */
const EB = "https://api.enablebanking.com";
const BANK_BACK = /^https:\/\/(otto\.gaelnoya\.com|[a-z0-9-]+\.otto-9qx\.pages\.dev|otto-9qx\.pages\.dev)(\/|$)|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/;
let bankReady = false, ebKey = null;
async function bankInit(db) {
  if (bankReady) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS bank (id TEXT PRIMARY KEY, session TEXT, accounts TEXT, until TEXT, aspsp TEXT, at INTEGER, reads TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS bankstate (state TEXT PRIMARY KEY, id TEXT, back TEXT, aspsp TEXT, at INTEGER)"),
  ]);
  bankReady = true;
}
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlStr = (s) => b64url(new TextEncoder().encode(s));
/* la clave puede venir como PKCS#8 ("BEGIN PRIVATE KEY") o PKCS#1 ("BEGIN RSA PRIVATE KEY"); la segunda se envuelve */
function derLen(n) { if (n < 128) return [n]; const b = []; while (n) { b.unshift(n & 255); n >>= 8; } return [0x80 | b.length, ...b]; }
function pkcs1to8(der) {
  const alg = [0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00];
  const oct = [0x04, ...derLen(der.length), ...der];
  const body = [0x02, 0x01, 0x00, ...alg, ...oct];
  return new Uint8Array([0x30, ...derLen(body.length), ...body]);
}
async function ebJwt(env) {
  if (!ebKey) {
    const pem = String(env.EB_KEY || ""), rsa = /BEGIN RSA PRIVATE KEY/.test(pem);
    let der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
    if (rsa) der = pkcs1to8(der);
    ebKey = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  }
  const now = Math.floor(Date.now() / 1000);
  const data = b64urlStr(JSON.stringify({ typ: "JWT", alg: "RS256", kid: env.EB_APP_ID })) + "." + b64urlStr(JSON.stringify({ iss: "enablebanking.com", aud: "api.enablebanking.com", iat: now, exp: now + 3600 }));
  return data + "." + b64url(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", ebKey, new TextEncoder().encode(data)));
}
async function eb(env, method, path, body) {
  const r = await fetch(EB + path, { method, headers: { authorization: "Bearer " + (await ebJwt(env)), "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw { status: r.status, detail: j?.message || j?.detail || j?.error || "error del banco" };
  return j;
}
const bankConfigured = (env) => !!(env.EB_APP_ID && env.EB_KEY && env.BANK_OWNER);
const day = (d = new Date()) => d.toISOString().slice(0, 10);

async function bankRoute(path, b, a, env, db, out, err) {
  await bankInit(db);
  if (!bankConfigured(env)) return out({ configured: false });
  if (a.id !== String(env.BANK_OWNER).trim().toUpperCase()) return out({ configured: false, owner: false });
  const row = await db.prepare("SELECT * FROM bank WHERE id = ?").bind(a.id).first();
  if (path === "/v1/bank/status") {
    return out({ configured: true, linked: !!row?.session, until: row?.until || null, aspsp: row?.aspsp || null, accounts: row ? JSON.parse(row.accounts || "[]") : [] });
  }
  if (path === "/v1/bank/start") { /* abre la página del banco para que des permiso de lectura */
    const back = String(b.back || ""); if (!BANK_BACK.test(back)) return err(400);
    const aspsp = String(b.aspsp || "Banco Santander").slice(0, 80), state = crypto.randomUUID();
    await db.prepare("DELETE FROM bankstate WHERE at < ?").bind(Date.now() - 3600e3).run();
    await db.prepare("INSERT INTO bankstate (state, id, back, aspsp, at) VALUES (?, ?, ?, ?, ?)").bind(state, a.id, back, aspsp, Date.now()).run();
    const redirect = new URL("/v1/bank/callback", b._origin).toString();
    let r, lastErr;
    for (const days of [180, 90]) { /* el banco decide el máximo: primero 180 días y, si no lo acepta, 90 */
      try { r = await eb(env, "POST", "/auth", { access: { valid_until: new Date(Date.now() + days * 864e5).toISOString() }, aspsp: { name: aspsp, country: "ES" }, state, redirect_url: redirect, psu_type: "personal" }); break; }
      catch (e) { lastErr = e; }
    }
    if (!r) return out({ error: "bank", detail: lastErr?.detail || "No se pudo abrir el banco" }, 502);
    return out({ url: r.url });
  }
  if (!row?.session) return out({ error: "notlinked" }, 409);
  if (path === "/v1/bank/tx") { /* trae movimientos y saldos desde una fecha; no se guarda nada */
    const reads = JSON.parse(row.reads || "{}"), today = day();
    const used = reads.d === today ? reads.n : 0;
    if (used >= 4 && !b.force) return out({ error: "limit", detail: "El banco permite pocas lecturas al día. Vuelve a probar mañana." }, 429);
    const min = day(new Date(Date.now() - 89 * 864e5)), partial = /^\d{4}-\d{2}-\d{2}$/.test(b.since || "") && b.since > min, from = partial ? b.since : min;
    /* primera lectura: le pedimos al banco todo el historial que permita (strategy=longest); si no lo acepta, 90 días */
    let longest = !partial;
    const accs = JSON.parse(row.accounts || "[]"), res = [];
    try {
      for (const acc of accs) {
        const tx = []; let ck = null, guard = 0;
        for (;;) {
          const q = new URLSearchParams(longest ? { strategy: "longest" } : { date_from: from }); if (ck) q.set("continuation_key", ck);
          let r;
          try { r = await eb(env, "GET", `/accounts/${encodeURIComponent(acc.uid)}/transactions?${q}`); }
          catch (e) { if (!longest || ck || e.status === 401 || e.status === 403) throw e; longest = false; continue; }
          tx.push(...(r.transactions || [])); ck = r.continuation_key || null;
          if (!ck || ++guard >= 40) break;
        }
        let balance = null;
        try { const bl = await eb(env, "GET", `/accounts/${encodeURIComponent(acc.uid)}/balances`); const pick = (bl.balances || []).find((x) => /CLBD|ITBD|CLAV|ITAV|XPCD/.test(x.balance_type)) || (bl.balances || [])[0]; if (pick) balance = { amount: pick.balance_amount?.amount, currency: pick.balance_amount?.currency, type: pick.balance_type, date: pick.reference_date || null }; } catch (e) {}
        res.push({ uid: acc.uid, name: acc.name, iban4: acc.iban4, balance, tx: tx.map((t) => ({
          ref: t.entry_reference || t.transaction_id || null, status: t.status || "BOOK",
          date: t.booking_date || t.value_date || t.transaction_date, amount: t.transaction_amount?.amount, currency: t.transaction_amount?.currency, cd: t.credit_debit_indicator,
          name: (t.credit_debit_indicator === "CRDT" ? t.debtor?.name : t.creditor?.name) || "", text: [].concat(t.remittance_information || []).join(" ").trim(), note: t.note || "", mcc: t.merchant_category_code || "",
        })) });
      }
    } catch (e) {
      if (e.status === 401 || e.status === 403 || /expired|revoked|invalid session/i.test(e.detail || "")) return out({ error: "expired", detail: "El permiso del banco ha caducado. Vuelve a conectar el Santander." }, 409);
      return out({ error: "bank", detail: e.detail || "El banco no responde" }, 502);
    }
    await db.prepare("UPDATE bank SET reads = ?, at = ? WHERE id = ?").bind(JSON.stringify({ d: today, n: used + 1 }), Date.now(), a.id).run();
    return out({ from: longest ? "max" : from, accounts: res });
  }
  if (path === "/v1/bank/unlink") {
    try { await eb(env, "DELETE", `/sessions/${encodeURIComponent(row.session)}`); } catch (e) {}
    await db.prepare("DELETE FROM bank WHERE id = ?").bind(a.id).run();
    return out({ ok: true });
  }
  return err(404);
}
/* vuelta desde la página del banco: crea la sesión de lectura y te devuelve a Otto */
async function bankCallback(url, env, db) {
  await bankInit(db);
  const code = url.searchParams.get("code"), state = url.searchParams.get("state");
  const st = state && (await db.prepare("SELECT * FROM bankstate WHERE state = ?").bind(state).first());
  const back = (ok, msg) => Response.redirect(`${(st?.back || "https://otto.gaelnoya.com/").split("#")[0].split("?")[0]}?banco=${ok ? "ok" : "error"}${msg ? "&motivo=" + encodeURIComponent(msg) : ""}#economy-movimientos`, 302);
  if (!st) return back(false, "El enlace ha caducado. Vuelve a conectar desde Otto.");
  await db.prepare("DELETE FROM bankstate WHERE state = ?").bind(state).run();
  if (!code) return back(false, url.searchParams.get("error_description") || "No diste permiso en el banco.");
  try {
    const s = await eb(env, "POST", "/sessions", { code });
    const accounts = (s.accounts || []).map((x) => ({ uid: x.uid, name: x.name || x.product || "Cuenta", iban4: String(x.account_id?.iban || "").slice(-4), currency: x.currency || "EUR" }));
    await db.prepare("INSERT OR REPLACE INTO bank (id, session, accounts, until, aspsp, at, reads) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(st.id, s.session_id, JSON.stringify(accounts), s.access?.valid_until || null, st.aspsp, Date.now(), "{}").run();
    return back(true);
  } catch (e) { return back(false, e.detail || "El banco no aceptó la conexión."); }
}

export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Access-Control-Max-Age": "86400" };
    const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const u = new URL(req.url), path = u.pathname;
    if (req.method === "GET" && (path === "/" || path === "/v1/ping")) return out({ ok: true, app: "otto-sync", v: VERSION, bank: bankConfigured(env) });
    if (req.method === "GET" && path === "/v1/bank/callback") return env.DB ? bankCallback(u, env, env.DB) : out({ error: "no-db" }, 500);
    if (req.method !== "POST") return out({ error: "method" }, 405);
    if (!env.DB) return out({ error: "no-db" }, 500);
    let b; try { b = await req.json(); } catch (e) { return out({ error: "json" }, 400); }
    const db = env.DB; await init(db);
    const err = (s) => out({ error: { 400: "bad", 401: "auth", 404: "none", 409: "conflict", 429: "locked" }[s] || "error" }, s);

    if (path === "/v1/salt") { // la sal de una cuenta; si no existe, una falsa para no revelar qué cuentas hay
      if (!okId(b.id)) return err(400);
      const a = await db.prepare("SELECT salt FROM acc WHERE id = ?").bind(b.id).first();
      return out({ salt: a ? a.salt : (await sha("otto-fake-salt:" + b.id)).slice(0, 32) });
    }
    if (path === "/v1/register") {
      if (!okId(b.id) || typeof b.salt !== "string" || typeof b.auth !== "string" || typeof b.blob !== "string" || typeof b.n !== "string") return err(400);
      const exists = await db.prepare("SELECT 1 FROM acc WHERE id = ?").bind(b.id).first();
      if (exists) return err(409);
      await db.batch([db.prepare("INSERT INTO acc (id, n, salt, auth, rev, size, at) VALUES (?, ?, ?, ?, 1, ?, ?)").bind(b.id, b.n.slice(0, 80), b.salt, await sha(b.auth), b.blob.length, Date.now()), ...writeBlob(db, b.id, b.blob)]);
      return out({ rev: 1 });
    }
    const [a, s] = await check(db, b); if (!a) return err(s);
    if (path === "/v1/pull") { // devuelve el bloque solo si hay una versión más nueva que la que tienes
      if ((b.since | 0) >= a.rev) return out({ rev: a.rev, n: a.n });
      return out({ rev: a.rev, n: a.n, blob: await readBlob(db, a.id) });
    }
    if (path === "/v1/push") { // guarda una versión nueva si partes de la última; si no, conflicto
      if (typeof b.blob !== "string") return err(400);
      if ((b.base | 0) !== a.rev) return out({ error: "conflict", rev: a.rev }, 409);
      const rev = a.rev + 1;
      await db.batch([db.prepare("UPDATE acc SET rev = ?, size = ?, at = ?, n = COALESCE(?, n) WHERE id = ? AND rev = ?").bind(rev, b.blob.length, Date.now(), typeof b.n === "string" ? b.n.slice(0, 80) : null, a.id, a.rev), ...writeBlob(db, a.id, b.blob)]);
      return out({ rev });
    }
    if (path === "/v1/rekey") { // cambio de contraseña: nueva sal, nueva clave y datos cifrados de nuevo
      if (typeof b.salt !== "string" || typeof b.newAuth !== "string" || typeof b.blob !== "string") return err(400);
      const rev = a.rev + 1;
      await db.batch([db.prepare("UPDATE acc SET salt = ?, auth = ?, rev = ?, size = ?, at = ? WHERE id = ?").bind(b.salt, await sha(b.newAuth), rev, b.blob.length, Date.now(), a.id), ...writeBlob(db, a.id, b.blob)]);
      return out({ rev });
    }
    if (path.startsWith("/v1/bank/")) { b._origin = u.origin; return bankRoute(path, b, a, env, db, out, err); }
    if (path === "/v1/delete") {
      await db.batch([db.prepare("DELETE FROM blob WHERE id = ?").bind(a.id), db.prepare("DELETE FROM acc WHERE id = ?").bind(a.id)]);
      return out({ ok: true });
    }
    return err(404);
  },
};
