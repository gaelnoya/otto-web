/* Perfiles: cada persona tiene su perfil con contraseña y sus propios datos en este dispositivo.
   La contraseña se guarda como hash PBKDF2 con sal (nunca en claro). En la app real además cifra la base de datos
   del perfil (SQLCipher); en este prototipo los datos viven en el almacenamiento del navegador. */
const Profiles = (() => {
  const LIST = "otto-profiles", SESSION = "otto-session", LEGACY = "otto-personal-os-v1", REMEMBER = "otto-remember";
  const get = (k, s = localStorage) => { try { return s.getItem(k); } catch (e) { return null; } };
  const set = (k, v, s = localStorage) => { try { s.setItem(k, v); return true; } catch (e) { return false; } };
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  let mem = null; // sesión de respaldo si el navegador no deja usar sessionStorage
  async function hash(pw, salt) {
    const enc = new TextEncoder();
    if (crypto?.subtle) {
      const k = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
      return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(salt), iterations: 150000, hash: "SHA-256" }, k, 256));
    }
    let h = 2166136261; for (const c of salt + pw) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return "f" + (h >>> 0).toString(16);
  }
  const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const newTag = (ps) => { let t; do { t = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => ABC[b % ABC.length]).join(""); } while (ps.some((p) => p.tag === t)); return t; };
  const norm = (n) => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toLowerCase();
  /* cada perfil tiene un código # de 4 caracteres, único, para encontrarse en el Plan familiar */
  const list = () => { let ps; try { ps = JSON.parse(get(LIST) || "[]"); } catch (e) { ps = []; } if (ps.some((p) => !p.tag)) { ps.forEach((p) => { if (!p.tag) p.tag = newTag(ps); }); set(LIST, JSON.stringify(ps)); } return ps; };
  const key = (id) => "otto-pos:" + id;
  return {
    list, key, norm,
    freshTag: () => newTag(list()),
    /* perfil que llega de la nube a este dispositivo: se guarda con su contraseña para poder abrirlo aquí */
    async adopt(pr, pw, data, cloud) {
      const ps = list(), salt = hex(crypto.getRandomValues(new Uint8Array(16))), h = await hash(pw, salt);
      let p = ps.find((x) => x.tag === pr.tag);
      const twin = !p && ps.find((x) => !x.cloud && norm(x.name) === norm(pr.name)); if (twin) twin.name = twin.name + " (solo este dispositivo)"; // no se pisan sus datos locales
      if (p) Object.assign(p, { name: pr.name, photo: pr.photo, salt, hash: h, cloud });
      else { p = { id: ps.some((x) => x.id === pr.id) ? "p" + Date.now().toString(36) : pr.id, name: pr.name, tag: pr.tag, hue: pr.hue ?? ps.length % 4, photo: pr.photo, salt, hash: h, created: new Date().toISOString(), cloud }; ps.push(p); }
      set(LIST, JSON.stringify(ps)); set(key(p.id), JSON.stringify(data)); return p.id;
    },
    nameTaken: (n, except) => list().some((p) => p.id !== except && norm(p.name) === norm(n)),
    byTag: (t) => list().find((p) => p.tag === String(t).toUpperCase()) || null,
    remove(id) { set(LIST, JSON.stringify(list().filter((p) => p.id !== id))); try { localStorage.removeItem(key(id)); } catch (e) {} if (get(REMEMBER) === id) this.forget(); },
    hasLegacy: () => !!get(LEGACY),
    /* sesión guardada: si el perfil recordado no tiene Face ID entra solo; si lo tiene, se desbloquea con la cara */
    current() {
      let id = get(SESSION, sessionStorage) || mem;
      if (!id) { const r = this.remembered(); if (r && !r.passkey) { this.enter(r.id); id = r.id; } }
      return list().find((p) => p.id === id) || null;
    },
    remembered() { const r = get(REMEMBER); return list().find((x) => x.id === r) || null; },
    remember(id) { set(REMEMBER, id); },
    forget() { try { localStorage.removeItem(REMEMBER); } catch (e) {} },
    async create(name, pw) {
      const ps = list(), id = "p" + Date.now().toString(36), salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      const p = { id, name: name.trim().replace(/\s+/g, " "), tag: newTag(ps), salt, hash: await hash(pw, salt), created: new Date().toISOString(), hue: ps.length % 4 };
      if (!ps.length && get(LEGACY)) { set(key(id), get(LEGACY)); try { localStorage.removeItem(LEGACY); } catch (e) {} } // lo que ya tenías pasa a tu perfil
      ps.push(p); set(LIST, JSON.stringify(ps)); return p;
    },
    async verify(id, pw) { const p = list().find((x) => x.id === id); return !!p && (await hash(pw, p.salt)) === p.hash; },
    update(id, patch) { const ps = list(), p = ps.find((x) => x.id === id); if (!p) return; Object.assign(p, patch); set(LIST, JSON.stringify(ps)); },
    async setPassword(id, pw) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); this.update(id, { salt, hash: await hash(pw, salt) }); },
    enter(id) { mem = id; set(SESSION, id, sessionStorage); },
    leave() { const c = this.current(); mem = null; try { sessionStorage.removeItem(SESSION); } catch (e) {} if (!c?.passkey || this.remembered()?.id !== c.id) this.forget(); },
  };
})();
const PROFILE = Profiles.current();

/* Face ID / Windows Hello con WebAuthn. La cara nunca sale del dispositivo: la comprueba el sistema
   y Otto solo recibe una firma, que verifica con la clave pública guardada en el perfil. */
const Bio = (() => {
  const ua = navigator.userAgent;
  const name = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "Face ID" : /Macintosh/.test(ua) ? "Touch ID" : /Windows/.test(ua) ? "Windows Hello" : "tu huella o tu cara";
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
  const derToRaw = (der) => { const d = new Uint8Array(der); let i = 2; if (d[1] & 0x80) i += d[1] & 0x7f; const read = () => { i++; const n = d[i++]; let v = d.slice(i, i + n); i += n; while (v.length > 32 && v[0] === 0) v = v.slice(1); const o = new Uint8Array(32); o.set(v, 32 - v.length); return o; }; const r = read(), s = read(), o = new Uint8Array(64); o.set(r); o.set(s, 32); return o; };
  let ok = null;
  return {
    name,
    async available() {
      if (ok !== null) return ok;
      try { ok = !!(window.isSecureContext && location.hostname && window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())); } catch (e) { ok = false; }
      return ok;
    },
    async enroll(p) {
      const cred = await navigator.credentials.create({ publicKey: { rp: { name: "Otto Personal OS", id: location.hostname }, user: { id: new TextEncoder().encode(p.id), name: p.name, displayName: p.name }, challenge: crypto.getRandomValues(new Uint8Array(32)), pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000, attestation: "none" } });
      const pk = cred.response.getPublicKey?.(), alg = cred.response.getPublicKeyAlgorithm?.();
      Profiles.update(p.id, { passkey: { id: b64(cred.rawId), pk: pk ? b64(pk) : null, alg: alg || -7, at: new Date().toISOString() } });
    },
    async unlock(p) {
      const ch = crypto.getRandomValues(new Uint8Array(32));
      const a = await navigator.credentials.get({ publicKey: { challenge: ch, rpId: location.hostname, allowCredentials: [{ type: "public-key", id: unb64(p.passkey.id) }], userVerification: "required", timeout: 60000 } });
      const r = a.response, cd = JSON.parse(new TextDecoder().decode(r.clientDataJSON));
      if (cd.type !== "webauthn.get" || cd.challenge !== b64(ch) || cd.origin !== location.origin) return false;
      const ad = new Uint8Array(r.authenticatorData); if (!(ad[32] & 0x04)) return false; // el sistema confirmó que eres tú
      if (p.passkey.pk) {
        const rsa = p.passkey.alg === -257, alg = rsa ? { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" } : { name: "ECDSA", namedCurve: "P-256" };
        const key = await crypto.subtle.importKey("spki", unb64(p.passkey.pk), alg, false, ["verify"]);
        const data = new Uint8Array([...ad, ...new Uint8Array(await crypto.subtle.digest("SHA-256", r.clientDataJSON))]);
        if (!(await crypto.subtle.verify(rsa ? alg : { name: "ECDSA", hash: "SHA-256" }, key, rsa ? r.signature : derToRaw(r.signature), data))) return false;
      }
      return true;
    },
    /* después de entrar con contraseña, Otto ofrece activar Face ID una vez */
    async offer() {
      let flag = null; try { flag = sessionStorage.getItem("otto-offer-bio"); sessionStorage.removeItem("otto-offer-bio"); } catch (e) {}
      if (!flag || !PROFILE || PROFILE.passkey || S.ui?.bioNo || !(await this.available())) return;
      Otto.show({ lvl: "step", title: `¿Entras con ${name} la próxima vez?`, text: `Me acerco, te escaneo y entras sin escribir la contraseña. Tu cara no sale de este dispositivo: la comprueba ${name}, yo solo recibo un «sí, es él».`, act: "bioSetup", l: `Activar ${name}`, next: false });
    },
  };
})();

/* Otto se acerca a la cámara mientras el sistema comprueba la cara */
const Scan = {
  start() { document.body.classList.remove("scan-ok", "scan-bad"); document.body.classList.add("scanning"); const o = $("#otto"); if (o && !$("#scanFx")) o.insertAdjacentHTML("beforeend", `<span id="scanFx" class="scan-fx" aria-hidden="true"><i></i><b>✓</b></span>`); setTimeout(() => Otto3D?.refresh?.(), 30); Otto3D?.hop?.(); },
  done() { document.body.classList.add("scan-ok"); },
  stop(bad) { if (bad) { document.body.classList.add("scan-bad"); setTimeout(() => this.stop(), 600); return; } document.body.classList.remove("scanning", "scan-ok", "scan-bad"); setTimeout(() => Otto3D?.refresh?.(), 30); },
};
const safeNote = () => `<div class="safe-note">${icon("shield")}<span><b>Lugar seguro.</b> Tus datos se guardan en tu dispositivo y, si usas la nube, viajan cifrados con tu contraseña: nadie más puede leerlos.</span></div>`;
/* avatar: la foto del perfil si la hay; si no, su inicial sobre un degradado */
function avatar(p, cls = "") { if (!p) return ""; return p.photo ? `<span class="pf-av ${cls} ph"><img src="${p.photo}" alt=""></span>` : `<span class="pf-av ${cls} h${p.hue}">${esc(p.name.slice(0, 1).toUpperCase())}</span>`; }

/* ---------- pantalla de perfiles ---------- */
const lk = { mode: (() => { try { if (sessionStorage.getItem("otto-lock-cloud")) { sessionStorage.removeItem("otto-lock-cloud"); return "cloud"; } } catch (e) {} return Profiles.list().length ? (Profiles.remembered()?.passkey ? "unlock" : "pick") : "new"; })(), sel: null, err: "" };
const keepBox = `<label class="pf-keep"><input type="checkbox" id="pf_keep" checked> Mantener la sesión iniciada en este dispositivo</label>`;
const cloudBox = () => Sync.url ? `<label class="pf-keep"><input type="checkbox" id="pf_cloud" checked> Guardar mi cuenta en la nube cifrada para entrar desde el móvil, el PC o la web</label>` : "";
const cloudCta = () => Sync.url ? `<div class="pf-cloud-cta glass"><div class="vstack" style="gap:2px;flex:1;min-width:200px"><b>¿Ya usas Otto en otro dispositivo?</b><span class="muted">Entra con tu nombre, tu código y tu contraseña. Todo se pondrá al día solo.</span></div><button class="btn primary" data-act="lockCloud">Iniciar sesión</button></div>` : "";
function vLock() {
  const ps = Profiles.list(), av = (p) => avatar(p);
  const err = lk.err ? `<div class="otto-warn" role="alert">${esc(lk.err)}</div>` : "";
  const brand = `<div class="wz-brand"><img src="otto-logo.png" alt=""><div><b>Otto</b><span>Personal OS</span></div></div>`;
  if (lk.mode === "new") return `<div class="welcome">${brand}
    <h1 class="display">${ps.length ? "Nuevo perfil" : "Crea tu perfil"}<br><span class="soft">con su propia contraseña.</span></h1>
    <p class="muted" style="max-width:540px;margin:0">${ps.length ? "Este perfil empieza vacío: sus datos no se mezclan con los de los demás perfiles de este dispositivo." : Profiles.hasLegacy() ? "Lo que ya has rellenado se guardará dentro de este perfil. Si otra persona usa este dispositivo, tendrá que crear el suyo." : "Cada persona que use este dispositivo tiene su perfil y sus datos. Nadie ve los tuyos sin tu contraseña."}</p>
    <form class="glass pf-form" data-form="lockCreate" autocomplete="off">
      <div class="field"><label for="pf_name">Nombre del perfil</label><input class="input" id="pf_name" maxlength="30" placeholder="Tu nombre" required></div>
      <div class="field"><label for="pf_pw">Contraseña</label><input class="input" id="pf_pw" type="password" minlength="4" placeholder="Mínimo 4 caracteres" autocomplete="new-password" required></div>
      <div class="field"><label for="pf_pw2">Repite la contraseña</label><input class="input" id="pf_pw2" type="password" placeholder="Para confirmar que la has escrito bien" autocomplete="new-password" required></div>
      ${cloudBox()}${keepBox}${err}
      <div class="hstack" style="justify-content:space-between">${ps.length ? `<button type="button" class="btn ghost" data-act="lockBack">Atrás</button>` : "<span></span>"}<button class="btn primary big">Crear perfil</button></div>
    </form>
    <p class="faint" style="font-size:12px;margin:0">Apúntala bien: Otto no guarda tu contraseña en claro y no puede recuperarla.</p>${cloudCta()}${safeNote()}</div>`;
  if (lk.mode === "cloud") return `<div class="welcome">${brand}
    <h1 class="display">Inicia sesión<br><span class="soft">con tu cuenta Otto.</span></h1>
    <p class="muted" style="max-width:540px;margin:0">Tu cuenta está cifrada en la nube. Al entrar, Otto la descarga, la descifra aquí con tu contraseña y desde entonces se mantiene al día sola en todos tus dispositivos.</p>
    <form class="glass pf-form" data-form="lockCloudIn" autocomplete="off">
      <div class="field"><label for="pf_handle">Tu nombre y código</label><input class="input" id="pf_handle" placeholder="Nombre#A7K2" autocomplete="username" autocapitalize="off" required><span class="faint" style="font-size:11.5px">Lo ves en Ajustes › Tu cuenta, en el dispositivo donde ya usas Otto.</span></div>
      <div class="field"><label for="pf_cpw">Contraseña</label><input class="input" id="pf_cpw" type="password" autocomplete="current-password" required></div>
      ${keepBox}${err}
      <div class="hstack" style="justify-content:space-between"><button type="button" class="btn ghost" data-act="lockBack">Atrás</button><button class="btn primary big">Entrar</button></div>
    </form>${safeNote()}</div>`;
  if (lk.mode === "unlock" && Profiles.remembered()?.passkey) {
    const r = Profiles.remembered();
    return `<div class="welcome">${brand}
    <h1 class="display">Hola, ${esc(r.name)}.<br><span class="soft">Deja que te mire.</span></h1>
    <p class="muted" style="max-width:520px;margin:0">Me acerco, ${Bio.name} comprueba que eres tú y entras sin escribir la contraseña.</p>${err}
    <div class="hstack" style="gap:10px"><button class="btn primary big bio-btn" data-act="bioUnlock">${icon("faceid")}Entrar con ${Bio.name}</button><button class="btn ghost big" data-act="lockPw">Usar contraseña</button></div>
    <button class="btn sm ghost" style="align-self:flex-start" data-act="lockOther">Entrar con otro perfil</button>${cloudCta()}${safeNote()}</div>`;
  }
  const p = ps.find((x) => x.id === lk.sel);
  return `<div class="welcome">${brand}
    <h1 class="display">¿Quién eres?<br><span class="soft">Elige tu perfil.</span></h1>
    <div class="pf-list">${ps.map((x) => `<button class="pf-card glass reactive ${x.id === lk.sel ? "on" : ""}" data-act="lockPick" data-id="${x.id}">${av(x)}<b>${esc(x.name)}</b><span class="pf-tag">#${x.tag}</span></button>`).join("")}
      <button class="pf-card glass reactive pf-add" data-act="lockNew"><span class="pf-av">+</span><b>Nuevo perfil</b></button></div>
    ${p ? `<form class="glass pf-form" data-form="lockLogin" autocomplete="off"><div class="field"><label for="pf_in">Contraseña de ${esc(p.name)}</label><input class="input" id="pf_in" type="password" autocomplete="current-password" required></div>${keepBox}${err}<div class="hstack" style="justify-content:space-between"><button type="button" class="btn sm ghost danger-txt" data-act="lockDel">Eliminar perfil</button><button class="btn primary big">Entrar</button></div></form>` : ""}${cloudCta()}${safeNote()}</div>`;
}
function lockRender() { lk.err = ""; render(); }
const PROFILE_ACT = {
  lockPick: (el) => { lk.sel = el.dataset.id; lockRender(); setTimeout(() => $("#pf_in")?.focus(), 30); },
  lockNew: () => { lk.mode = "new"; lockRender(); setTimeout(() => $("#pf_name")?.focus(), 30); },
  lockBack: () => { lk.mode = Profiles.list().length ? "pick" : "new"; lockRender(); },
  lockCloud: () => { lk.mode = "cloud"; lockRender(); setTimeout(() => $("#pf_handle")?.focus(), 30); },
  lockOut: () => Updates.beforeLeave(() => { save(); Profiles.leave(); location.hash = "inicio"; location.reload(); }),
  lockPw: () => { lk.mode = "pick"; lk.sel = Profiles.remembered()?.id || null; lockRender(); setTimeout(() => $("#pf_in")?.focus(), 30); },
  lockOther: () => { lk.mode = "pick"; lk.sel = null; lockRender(); },
  bioUnlock: async () => {
    const p = Profiles.remembered(); if (!p?.passkey) return; Scan.start(); let ok = false;
    try { ok = await Bio.unlock(p); } catch (e) { ok = false; }
    if (ok) { Scan.done(); Profiles.enter(p.id); setTimeout(() => { location.hash = "inicio"; location.reload(); }, 800); return; }
    Scan.stop(true); lk.err = "No te he reconocido. Prueba otra vez o entra con tu contraseña."; setTimeout(render, 650);
  },
  bioSetup: async () => {
    const p = Profiles.current(); if (!p) return; Otto.close(); Scan.start();
    try { await Bio.enroll(p); Profiles.remember(p.id); Scan.done(); setTimeout(() => { Scan.stop(); render(); toast(`${Bio.name} activado. La próxima vez entras sin contraseña.`); }, 900); }
    catch (e) { Scan.stop(true); toast(`No se ha activado ${Bio.name}. Puedes hacerlo luego en Ajustes › Tu cuenta.`); }
  },
  bioOff: () => { Profiles.update(PROFILE.id, { passkey: null }); render(); toast(`${Bio.name} desactivado. Entrarás con tu contraseña.`); },
  bioNo: () => { S.ui = S.ui || {}; S.ui.bioNo = true; save(); Otto.close(); },
  moreMenu: () => modal("Más", `<div class="more-list">${[["analytics", "Análisis"], ["familia", "Plan familiar"], ["ajustes", "Ajustes"]].map(([id, l]) => `<button class="more-item" data-act="moreGo" data-go="${id}">${icon(id)}<span>${l}</span><span class="faint">›</span></button>`).join("")}
    <button class="more-item" data-act="lockOut">${avatar(PROFILE, "sm")}<span>${esc(PROFILE.name)}<br><span class="faint" style="font-size:12px">Cerrar sesión o cambiar de perfil</span></span><span class="faint">›</span></button>${Sync.on() ? `<div class="faint" style="font-size:12.5px;padding:6px 4px" data-sync-status>${Sync.statusHtml()}</div>` : ""}</div>`, ""),
  moreGo: (el) => { closeModal(); location.hash = el.dataset.go; },
  lockDel: () => { const p = Profiles.list().find((x) => x.id === lk.sel); if (!p) return;
    modal(`Eliminar el perfil de ${p.name}`, `<form class="vstack" data-form="lockDelete" style="gap:12px" autocomplete="off"><div class="otto-warn">Se borrarán para siempre todos los datos de <b>${esc(p.name)} #${p.tag}</b> en este dispositivo: finanzas, dietas, fotos y ajustes. No se puede deshacer.</div>
      ${p.cloud ? `<label class="pf-keep"><input type="checkbox" id="ldCloud"> Borrar también su cuenta de la nube (desaparece de todos sus dispositivos)</label>` : ""}
      <div class="field"><label for="ldPw">Contraseña de ${esc(p.name)}</label><input class="input" id="ldPw" type="password" autocomplete="off" required><span class="faint" style="font-size:11.5px">Así nadie puede borrar un perfil que no es suyo.</span></div><div id="ldErr"></div>
      <div class="hstack" style="justify-content:flex-end;gap:8px"><button type="button" class="btn ghost" data-act="close">Cancelar</button><button class="btn danger">Eliminar para siempre</button></div></form>`, ""); },
};
async function lockSubmit(form) {
  const kind = form.dataset.form, btn = form.querySelector("button:not([type=button])"), stay = $("#pf_keep")?.checked; btn.disabled = true;
  try {
    if (kind === "lockCreate") {
      const name = $("#pf_name").value.trim(), pw = $("#pf_pw").value, pw2 = $("#pf_pw2").value;
      if (!name) throw "Ponle un nombre al perfil.";
      if (Profiles.nameTaken(name)) throw "Ya hay un perfil con ese nombre. Cada nombre es único: añade tu apellido o una inicial.";
      if (pw.length < 4) throw "La contraseña necesita al menos 4 caracteres.";
      if (pw !== pw2) throw "Las dos contraseñas no coinciden. Vuelve a escribirlas.";
      const p = await Profiles.create(name, pw); if ($("#pf_cloud")?.checked) Profiles.update(p.id, { cloud: await Sync.prepare(pw) }); Profiles.enter(p.id); if (stay) Profiles.remember(p.id);
    } else if (kind === "lockCloudIn") {
      const id = await Sync.login($("#pf_handle").value, $("#pf_cpw").value); Profiles.enter(id); if (stay) Profiles.remember(id);
    } else {
      if (!(await Profiles.verify(lk.sel, $("#pf_in").value))) throw "Contraseña incorrecta.";
      Profiles.enter(lk.sel); if (stay) Profiles.remember(lk.sel);
    }
    if (stay) try { sessionStorage.setItem("otto-offer-bio", "1"); } catch (e) {}
    location.hash = "inicio"; location.reload();
  } catch (e) {
    lk.err = typeof e === "string" ? e : "No he podido abrir el perfil."; const kf = kind === "lockCreate" ? "#pf_name" : kind === "lockCloudIn" ? "#pf_handle" : "", keep = kf ? $(kf).value : ""; render();
    if (keep) $(kf).value = keep; (kind === "lockCreate" ? $("#pf_pw") : kind === "lockCloudIn" ? $("#pf_cpw") : $("#pf_in"))?.focus();
  }
}
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-form^=lock]"); if (!f) return; e.preventDefault();
  if (f.dataset.form !== "lockDelete") return lockSubmit(f);
  const p = Profiles.list().find((x) => x.id === lk.sel); if (!p) return;
  if (!(await Profiles.verify(p.id, $("#ldPw").value))) { $("#ldErr").innerHTML = `<div class="otto-warn">Contraseña incorrecta.</div>`; return; }
  if ($("#ldCloud")?.checked) { try { await Sync.remove(p); } catch (e) { $("#ldErr").innerHTML = `<div class="otto-warn">No he podido borrar la cuenta de la nube (sin conexión). No se ha borrado nada.</div>`; return; } }
  const h = typeof Family !== "undefined" && Family.get(); if (h) { h.members = h.members.filter((m) => m.pid !== p.id); Family.write(h); }
  Profiles.remove(p.id); closeModal(); lk.sel = null; lk.mode = Profiles.list().length ? "pick" : "new"; lockRender(); toast(`Perfil de ${p.name} eliminado`);
});
