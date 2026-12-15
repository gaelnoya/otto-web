/* Cuenta Otto en la nube cifrada: el mismo perfil en el móvil, el PC y la web, y todo se actualiza solo.
   Tus datos se cifran AQUÍ, en tu dispositivo (AES-GCM con una clave que sale de tu contraseña), antes de salir.
   El servidor (tu Cloudflare) solo guarda un bloque ilegible y una huella de la clave: ni Cloudflare ni nadie puede leerlo.
   Si olvidas la contraseña no hay forma de recuperar los datos: por eso es privado de verdad. */
const SYNC_URL_DEFAULT = "https://sync.gaelnoya.com";
const Sync = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u) => { let s = ""; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const hexs = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  let url = (() => { try { return localStorage.getItem("otto-sync-url") || SYNC_URL_DEFAULT; } catch (e) { return SYNC_URL_DEFAULT; } })();
  const st = { state: "off", at: 0, err: "", code: "", timer: 0, busy: false, dirty: false, poll: 0, retry: 0, newer: "", log: [] };

  /* cada fallo tiene su nombre, para saber si es tu contraseña, tu conexión, el dominio, el servidor o la versión */
  const API = "1";
  let server = { checked: 0, ok: false, v: "", code: "" };
  async function ping() {
    if (!url) return (server = { checked: Date.now(), ok: false, v: "", code: "nourl" });
    try {
      const r = await fetch(url.replace(/\/$/, "") + "/v1/ping", { cache: "no-store" }); const j = await r.json().catch(() => null);
      server = !r.ok ? { checked: Date.now(), ok: false, v: "", code: r.status >= 500 ? "server" : "nototto", status: r.status } : j?.app !== "otto-sync" ? { checked: Date.now(), ok: false, v: "", code: "nototto" } : j.v !== API ? { checked: Date.now(), ok: false, v: j.v, code: "version" } : { checked: Date.now(), ok: true, v: j.v, code: "" };
    } catch (e) { server = { checked: Date.now(), ok: false, v: "", code: navigator.onLine === false ? "offline" : "unreachable" }; }
    return server;
  }
  async function call(path, body) {
    if (!url) throw { code: "nourl" };
    let r; try { r = await fetch(url.replace(/\/$/, "") + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
    catch (e) { if (navigator.onLine === false) throw { code: "offline" }; const s = await ping(); throw { code: s.code || "unreachable" }; }
    const j = await r.json().catch(() => ({}));
    if (r.status >= 500 || j.error === "no-db") throw { code: "server", status: r.status };
    if (r.status === 404) { const s = await ping(); throw { code: s.ok ? "version" : s.code || "nototto", status: 404 }; }
    if (!r.ok) throw { code: j.error || "http" + r.status, status: r.status, body: j };
    return j;
  }
  const host = () => { try { return new URL(url).host; } catch (e) { return url || "(sin servidor)"; } };
  /* mensajes que la persona entiende, uno por causa */
  function explain(code, ctx) {
    return ({
      auth: ctx === "login" ? "Nombre, código o contraseña incorrectos. Revisa los tres: el código está en Ajustes › Tu cuenta del dispositivo donde creaste la cuenta, y allí la nube tiene que estar activada." : "La contraseña de la nube ya no coincide (¿la cambiaste en otro dispositivo?). Cierra sesión y vuelve a entrar con «Iniciar sesión».",
      locked: "Demasiados intentos fallidos con esta cuenta. Espera 15 minutos y vuelve a probar.",
      offline: ctx === "login" ? "Este dispositivo no tiene internet. Para entrar con tu cuenta la primera vez hace falta conexión." : "Este dispositivo no tiene internet. Tus cambios se guardan aquí y se subirán solos al volver la conexión.",
      unreachable: `Hay internet, pero no consigo hablar con el servidor de la nube (${host()}). Es un problema del dominio o del servidor, no de tu contraseña.`,
      nototto: `La dirección ${host()} responde, pero no es el servidor de Otto. Revisa el dominio de la nube.`,
      server: "El servidor de la nube ha fallado al responder. No es tu contraseña: vuelve a probar en unos minutos.",
      version: "El servidor de la nube tiene una versión distinta a la que espera esta app. Actualiza Otto en este dispositivo.",
      nourl: "Este Otto no tiene configurado el servidor de la nube.",
      decrypt: "La cuenta existe, pero no he podido descifrar sus datos con esa contraseña.",
    })[code] || "No he podido sincronizar (" + code + ").";
  }
  /* de la contraseña salen dos claves: una cifra tus datos (no sale nunca del dispositivo), la otra te identifica ante el servidor */
  async function derive(pw, salt) {
    const k = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode("otto-cloud:" + salt), iterations: 310000, hash: "SHA-256" }, k, 512));
    return { enc: b64(bits.slice(0, 32)), auth: hexs(bits.slice(32)) };
  }
  async function zip(bytes, how) {
    if (!window.CompressionStream) return bytes;
    const s = new Blob([bytes]).stream().pipeThrough(how === "in" ? new DecompressionStream("gzip") : new CompressionStream("gzip"));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function seal(keys, obj) {
    const key = await crypto.subtle.importKey("raw", unb64(keys.enc), "AES-GCM", false, ["encrypt"]), iv = crypto.getRandomValues(new Uint8Array(12));
    const gz = !!window.CompressionStream, body = await zip(enc.encode(JSON.stringify(obj)), "out");
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, body));
    return (gz ? "g1." : "p1.") + b64(new Uint8Array([...iv, ...ct]));
  }
  async function open(keys, blob) {
    const [tag, data] = blob.split("."), raw = unb64(data), key = await crypto.subtle.importKey("raw", unb64(keys.enc), "AES-GCM", false, ["decrypt"]);
    let pt = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, key, raw.slice(12)));
    if (tag === "g1") pt = await zip(pt, "in");
    return JSON.parse(dec.decode(pt));
  }
  const cloudOf = (p) => p?.cloud?.auth ? p.cloud : null;
  const payload = (p, data) => ({ v: 1, av: typeof APP_VERSION !== "undefined" ? APP_VERSION : "", profile: { id: p.id, name: p.name, tag: p.tag, hue: p.hue, photo: p.photo || null }, data });
  /* si dos dispositivos cambian cosas a la vez, se juntan los cambios de los dos (por elemento) en vez de perder unos */
  let base = null; const snap = (d) => { try { base = JSON.parse(JSON.stringify(d)); } catch (e) { base = null; } };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
  const byId = (a) => Array.isArray(a) && a.length > 0 && a.every((x) => isObj(x) && x.id != null);
  function merge(b, mine, theirs) {
    if (eq(mine, theirs)) return mine;
    if (b !== undefined && eq(mine, b)) return theirs;
    if (b !== undefined && eq(theirs, b)) return mine;
    if ((byId(mine) || !mine?.length) && (byId(theirs) || !theirs?.length) && Array.isArray(mine) && Array.isArray(theirs) && (byId(mine) || byId(theirs))) {
      const bm = new Map((Array.isArray(b) ? b : []).filter(isObj).map((x) => [x.id, x])), mm = new Map(mine.map((x) => [x.id, x])), had = Array.isArray(b);
      const out = mine.filter((x) => !bm.has(x.id) && !theirs.some((t) => t.id === x.id)); // nuevos de aquí
      for (const t of theirs) {
        const m = mm.get(t.id), o = bm.get(t.id);
        if (m) out.push(merge(o, m, t));
        else if (!(had && o)) out.push(t); // nuevo del otro dispositivo (si lo borré aquí, se queda borrado)
      }
      return out;
    }
    if (isObj(mine) && isObj(theirs)) {
      const o = {}; for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
        if (!(k in mine) && isObj(b) && k in b) continue; if (!(k in theirs) && isObj(b) && k in b) continue;
        o[k] = k in mine ? (k in theirs ? merge(isObj(b) ? b[k] : undefined, mine[k], theirs[k]) : mine[k]) : theirs[k];
      }
      return o;
    }
    return mine;
  }
  const vnum = (v) => String(v || "0").split(".").map((x) => +x || 0).reduce((a, x) => a * 1000 + x, 0);
  function seen(pl) { st.newer = typeof APP_VERSION !== "undefined" && pl?.av && vnum(pl.av) > vnum(APP_VERSION) ? pl.av : ""; }
  const localData = (p) => { try { return JSON.parse(localStorage.getItem(Profiles.key(p.id)) || "null"); } catch (e) { return null; } };

  function set(state, err = "", code = "") { st.state = state; st.err = err; st.code = code; if (state === "ok") { st.at = Date.now(); st.retry = 0; } if (state !== "busy" && state !== "pending") { st.log.unshift({ t: Date.now(), state, code }); st.log.length = Math.min(st.log.length, 8); } document.querySelectorAll("[data-sync-status]").forEach((el) => (el.innerHTML = statusHtml())); }
  function statusHtml() {
    const p = Profiles.current(); if (!cloudOf(p)) return `<span class="sync-dot"></span>Solo en este dispositivo`;
    const t = { ok: `Sincronizado${st.at ? " · " + ago(st.at) : ""}`, busy: "Sincronizando…", offline: "Sin conexión: se sincroniza al volver", pending: "Cambios pendientes de subir", error: st.err || "No se pudo sincronizar", nourl: "Falta conectar el servidor" }[st.state] || "Nube cifrada";
    if (st.newer && st.state === "ok") return `<span class="sync-dot pending"></span>Sincronizado · otro dispositivo usa la ${st.newer}: actualiza este`;
    return `<span class="sync-dot ${st.state}"></span>${t}`;
  }

  /* sube tus cambios; si otro dispositivo subió antes, se queda con lo más nuevo */
  async function push() {
    const p = Profiles.current(), c = cloudOf(p); if (!c || st.busy) return; if (!url) return set("nourl");
    st.busy = true; st.dirty = false; set("busy");
    try {
      if (c.pending) { await register(p); return; }
      const sent = JSON.parse(JSON.stringify(S)), blob = await seal(c, payload(p, sent));
      const r = await call("/v1/push", { id: p.tag, auth: c.auth, base: c.rev || 0, blob, n: Profiles.norm(p.name) });
      Profiles.update(p.id, { cloud: { ...cloudOf(Profiles.current()), rev: r.rev, dirty: st.dirty } }); snap(sent); set("ok");
    } catch (e) {
      if (e.code === "conflict") { await mergeIn(p, c); }
      else { st.dirty = true; failed(e); }
    } finally { st.busy = false; if (st.dirty && (st.state === "ok" || st.state === "busy" || st.state === "pending")) queue(); }
  }
  /* si falla, no se insiste cada segundo: se reintenta cada vez más espaciado (máx. 5 min) y al volver internet */
  function failed(e) {
    const code = e?.code || "error";
    set(code === "offline" ? "offline" : code === "nourl" ? "nourl" : "error", code === "offline" ? "" : explain(code), code);
    if (code === "auth" || code === "version" || code === "nourl") return;
    clearTimeout(st.timer); st.retry = Math.min((st.retry || 0) + 1, 6);
    st.timer = setTimeout(() => (st.dirty ? push() : pull()), Math.min(300000, 5000 * 2 ** (st.retry - 1)));
  }
  async function mergeIn(p, c) {
    try {
      const r = await call("/v1/pull", { id: p.tag, auth: c.auth, since: 0 }), pl = await open(c, r.blob);
      S = upgrade(merge(base ?? undefined, S, pl.data)); localStorage.setItem(Profiles.key(p.id), JSON.stringify(S));
      Profiles.update(p.id, { cloud: { ...c, rev: r.rev } }); snap(pl.data); st.dirty = true; render();
      toast("Había cambios desde otro dispositivo: los he juntado con los tuyos.");
    } catch (e) { failed(e); }
  }
  /* baja la versión más nueva si la hay (al abrir, al volver a la app y cada 20 s) */
  async function pull(force) {
    const p = Profiles.current(), c = cloudOf(p); if (!c || c.pending || !url) return false;
    if (st.dirty && !force) return false;
    try {
      const r = await call("/v1/pull", { id: p.tag, auth: c.auth, since: force ? 0 : c.rev || 0 });
      if (!r.blob) { if (!base) snap(S); set("ok"); return false; }
      const pl = await open(c, r.blob); seen(pl);
      localStorage.setItem(Profiles.key(p.id), JSON.stringify(pl.data));
      Profiles.update(p.id, { cloud: { ...c, rev: r.rev }, name: pl.profile.name, photo: pl.profile.photo });
      S = upgrade(pl.data); snap(pl.data); set("ok"); render(); return true;
    } catch (e) { failed(e); return false; }
  }
  async function register(p) {
    const c = cloudOf(p), data = localData(p) || S;
    for (let tries = 0; tries < 5; tries++) {
      const cur = Profiles.list().find((x) => x.id === p.id);
      try {
        const r = await call("/v1/register", { id: cur.tag, n: Profiles.norm(cur.name), salt: c.salt, auth: c.auth, blob: await seal(c, payload(cur, data)) });
        Profiles.update(p.id, { cloud: { ...c, pending: false, rev: r.rev } }); snap(data); set("ok"); return;
      } catch (e) { if (e.code !== "conflict") throw e; Profiles.update(p.id, { tag: Profiles.freshTag() }); } // ese código ya existe en la nube: otro
    }
  }
  function queue() { clearTimeout(st.timer); st.dirty = true; const c = cloudOf(Profiles.current()); if (c) { if (!c.dirty && !c.pending) Profiles.update(Profiles.current().id, { cloud: { ...c, dirty: true } }); if (st.state === "offline" && navigator.onLine === false) return; set("pending"); st.timer = setTimeout(push, 1500); } }

  return {
    get url() { return url; },
    setUrl(u) { url = (u || "").trim(); try { localStorage.setItem("otto-sync-url", url); } catch (e) {} },
    statusHtml, derive, seal, open, call, merge,
    on: () => !!cloudOf(Profiles.current()),
    /* al crear un perfil con nube: claves listas; se registra en cuanto haya datos */
    async prepare(pw) { const salt = b64(crypto.getRandomValues(new Uint8Array(16))); return { salt, ...(await derive(pw, salt)), pending: true, rev: 0 }; },
    changed() { if (cloudOf(Profiles.current())) queue(); },
    start() {
      if (!cloudOf(Profiles.current()) || st.started) return; st.started = true;
      ping(); const p = Profiles.current(); if (p.cloud.pending || p.cloud.dirty) push(); else pull(); // cambios hechos sin conexión antes de cerrar: se suben
      clearInterval(st.poll); st.poll = setInterval(() => { if (!document.hidden) pull(); }, 20000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) pull(); else if (st.dirty) push(); });
      addEventListener("online", () => { st.retry = 0; if (st.dirty) push(); else pull(); });
      addEventListener("offline", () => set("offline", "", "offline"));
    },
    now: () => (st.dirty ? push() : pull()),
    /* iniciar sesión en un dispositivo nuevo con Nombre#código y contraseña */
    async login(handle, pw) {
      const m = String(handle).trim().match(/^(.+?)\s*#\s*([A-Za-z0-9]{4})$/); if (!m) throw "Escríbelo así: Nombre#A7K2.";
      if (!url) throw "Este Otto todavía no está conectado al servidor de la nube.";
      const id = m[2].toUpperCase();
      let r, keys;
      const sv = await ping(); if (!sv.ok) throw explain(sv.code, "login");
      try { const { salt } = await call("/v1/salt", { id }); keys = await derive(pw, salt); r = await call("/v1/pull", { id, auth: keys.auth, since: 0 }); keys.salt = salt; }
      catch (e) { throw explain(e.code, "login"); }
      const loose = (n) => Profiles.norm(n).replace(/[^a-z0-9ñ]/g, ""); /* «gaelnoya» = «Gael Noya»: lo que protege es el código y la contraseña */
      if (loose(r.n || "") !== loose(m[1])) throw explain("auth", "login");
      let pl; try { pl = await open(keys, r.blob); } catch (e) { throw explain("decrypt"); } seen(pl);
      return Profiles.adopt(pl.profile, pw, pl.data, { ...keys, pending: false, rev: r.rev });
    },
    /* activar la nube para un perfil que solo estaba en este dispositivo */
    async enable(pw) {
      const p = Profiles.current(); if (!(await Profiles.verify(p.id, pw))) throw "Contraseña incorrecta.";
      const sv = await ping(); if (!sv.ok) throw explain(sv.code);
      Profiles.update(p.id, { cloud: await this.prepare(pw) }); save(); clearTimeout(st.timer);
      for (let i = 0; i < 40 && st.busy; i++) await new Promise((r) => setTimeout(r, 250));
      await push(); if (cloudOf(Profiles.current())?.pending) throw (st.err || explain(st.code || "unreachable")) + " Lo seguiré intentando solo.";
      this.start();
    },
    ping, explain,
    get info() { return { url, host: host(), server, state: st.state, err: st.err, code: st.code, at: st.at, newer: st.newer, log: st.log.slice(), dirty: st.dirty }; },
    /* nueva contraseña: nuevas claves y datos cifrados de nuevo */
    async rekey(pw) {
      const p = Profiles.current(), c = cloudOf(p); if (!c || c.pending) { if (c) Profiles.update(p.id, { cloud: await this.prepare(pw) }); return; }
      const salt = b64(crypto.getRandomValues(new Uint8Array(16))), nk = await derive(pw, salt);
      const r = await call("/v1/rekey", { id: p.tag, auth: c.auth, salt, newAuth: nk.auth, blob: await seal(nk, payload(p, S)) });
      Profiles.update(p.id, { cloud: { ...nk, salt, pending: false, rev: r.rev } });
    },
    async remove(p) { const c = cloudOf(p); if (c && !c.pending) await call("/v1/delete", { id: p.tag, auth: c.auth }); },
  };
})();
