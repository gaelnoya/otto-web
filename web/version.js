/* Versiones de Otto Personal OS y aviso de actualizaciones.
   La app comprueba un manifiesto (latest.json) al abrirse. Si hay una versión más nueva, Otto avisa al entrar
   y, si no la has descargado, otra vez al salir. En la app de escritorio el manifiesto vive en la carpeta
   compartida del Plan familiar o en la dirección que se configure. */
const APP_VERSION = "0.15.1";
const CHANGELOG = [
  { v: "0.15.1", d: "2026-12-15", t: "Reinicio limpio y todo tu historial del banco", c: ["«Reiniciar mis datos» deja Otto vacío de verdad: sin movimientos, comidas ni cuentas de ejemplo", "El Santander sigue conectado tras reiniciar y Otto vuelve a traer todo tu historial solo", "Otto pide al banco todo el historial que permita, no solo los últimos 90 días", "Nuevo botón «Traer todo el historial» y aviso de desde qué fecha tienes movimientos"] },
  { v: "0.15.0", d: "2026-12-15", t: "Otto a tu medida y tu banco cada día", c: ["Ajustes › Visualización (la primera opción): elige entre Súper sencillo, Sencillo, Normal, Avanzado y Complejo", "Súper sencillo: Inicio con tres respuestas en grande (cuánto te queda este mes, qué toca pagar o mover y qué comes hoy), menos apartados y sin gráficos", "Sencillo: lo de cada día con gráficos simples; Avanzado y Complejo añaden Análisis, Cartera, Simulador, el texto original del banco y pantallas más densas", "Conexión automática con el Santander (solo lectura): das permiso en la página del banco y Otto trae tus movimientos cada día al abrirlo", "Los movimientos que llegan del banco se limpian y se clasifican solos, y el saldo de tu cuenta en Otto cuadra con el del banco", "Otto te avisa cuando el permiso del banco caduca (dura unos meses) para que lo renueves con un clic"] },
  { v: "0.14.0", d: "2026-12-15", t: "Tus movimientos del banco", c: ["Finanzas › Movimientos › «Importar del banco»: sube el Excel o CSV que descargas del Santander (u otro banco) y Otto lo lee en tu dispositivo, sin pedirte la contraseña del banco", "Otto limpia cada concepto: «Pago Movil En Kebab Instambul, Tarj. :*1234» pasa a «Kebab Instambul»; los conceptos sin sentido de los Bizum se quitan", "Reconoce el comercio y pone la categoría: restaurantes y kebabs en Comidas fuera, supermercados, gasolina, suscripciones, farmacia…", "Detecta el dinero que mueves a tus cuentas de ahorro o inversión y lo apunta como traspaso, no como gasto; el cajero, como paso a Efectivo", "Antes de importar ves la lista y puedes cambiar el nombre y a dónde fue cada movimiento; lo que corrijas lo recuerda la próxima vez", "Se salta lo que ya tenías, también lo que habías apuntado a mano", "Ajustes › Datos › «Reiniciar mis datos»: borra todo y empiezas de cero, manteniendo tu perfil, tu contraseña y la nube"] },
  { v: "0.13.3", d: "2026-12-01", t: "Tu propia fecha y hora", c: ["En Ajustes › General puedes poner la fecha y la hora a mano; desde ahí Otto cuenta el tiempo solo, como un reloj", "Inicio muestra el día y la hora que usa Otto, para que veas de un vistazo si es la correcta", "«Volver a la del dispositivo» quita tu fecha manual"] },
  { v: "0.13.2", d: "2026-12-01", t: "La fecha de hoy, de verdad", c: ["Otto usa la fecha real de tu dispositivo (antes se quedaba en el 26 de noviembre de los datos de ejemplo)", "Los movimientos nuevos, el mes actual y el mes anterior se calculan con el día de hoy", "Si Otto sigue abierto al pasar la medianoche, se actualiza solo al día nuevo"] },
  { v: "0.13.1", d: "2026-12-01", t: "Iniciar sesión sin fallos por el nombre", c: ["Al iniciar sesión el nombre ya no tiene que llevar los mismos espacios ni mayúsculas: «anagarcia#AB12» vale igual que «Ana García#AB12»"] },
  { v: "0.13.0", d: "2026-11-30", t: "Tu checklist del mes", c: ["Finanzas › Reparto › Mi checklist: tus gastos mensuales y, debajo, lo que mueves a ahorro e inversión, escritos por ti", "Cada línea con cantidad, precio y el día del mes en que toca; las cuentas de origen y destino si quieres", "Marcas cada cosa al hacerla; cada mes empieza sin marcar", "Otto no añade ni cambia nada: solo te avisa si llega el día y no lo has marcado", "Avisos del sistema en este dispositivo mientras Otto está abierto o al abrirlo"] },
  { v: "0.12.1", d: "2026-11-29", t: "Actualizaciones sin mezclas", c: ["Al actualizar, la web ya no mezcla archivos de la versión anterior guardados en la caché del navegador (causaba fallos raros, también al iniciar sesión)"] },
  { v: "0.12.0", d: "2026-11-29", t: "Cartera de inversión", c: ["Nueva sección Finanzas › Cartera: analiza, simula y apunta tus inversiones; Otto nunca compra, vende ni mueve dinero", "Tu perfil inversor: plazo, objetivo, cuánta caída aguantarías, fondo de emergencia y deudas", "Comparador de 7 opciones: cuentas remuneradas, depósitos, fondos monetarios, Letras, deuda a largo plazo, cartera mixta y acciones con un índice", "Cada dato dice su fecha, su fuente y si es real, estimado o una proyección", "Simulador con escenarios desfavorable, central y favorable en euros de hoy, con costes e impuestos", "Propuesta según tu situación, con sus inconvenientes", "Seguimiento manual de tus posiciones", "Actualizar datos de inflación (INE) y tipos (BCE) desde internet"] },
  { v: "0.11.1", d: "2026-11-29", t: "Inicio de sesión y nube más fiables", c: ["«Iniciar sesión» también aparece si este dispositivo ya tenía un perfil guardado o Face ID, y desde Ajustes › Tu cuenta", "Mensajes de error distintos para contraseña, sin internet, dominio, servidor y versión", "Diagnóstico de la sincronización en Ajustes › Tu cuenta", "Sin conexión ya no reintenta sin parar: espera y sube los cambios al volver internet", "Activar la nube espera a que termine otra subida en curso y dice el motivo real si falla", "Aviso si otro dispositivo usa una versión más nueva de Otto", "Al entrar con tu cuenta no se pisa un perfil local con el mismo nombre"] },
  { v: "0.11.0", d: "2026-11-29", t: "Tu cuenta en todos tus dispositivos", c: ["Iniciar sesión desde la primera pantalla con tu Nombre#código y tu contraseña", "Nube cifrada: tus datos se cifran en tu dispositivo antes de salir; el servidor solo guarda un bloque ilegible", "Todo se actualiza solo entre el móvil, el PC y la web", "Si cambias cosas en dos dispositivos a la vez, Otto junta los cambios de los dos", "Los cambios hechos sin conexión se suben al volver", "Activar la nube para un perfil que ya tenías, desde Ajustes › Tu cuenta"] },
  { v: "0.10.0", d: "2026-11-29", t: "Otto en el móvil", c: ["Diseño para móvil: pestañas abajo y pantallas que ya no se cortan", "La sesión se queda guardada en tu dispositivo: no hace falta escribir la contraseña cada vez", "Entrar con Face ID (o Windows Hello): Otto se acerca y te escanea", "Otto en grande en la primera pantalla y sin nombres de ejemplo", "Otto te recuerda en Inicio que tus datos son 100 % locales y no se comparten", "Versión web para iPhone en otto.gaelnoya.com", "Foto del tique o la cuenta: Otto lo apunta como gasto y te pregunta si pagaste todo, un % o solo tus productos", "Nombre único con código # de 4 caracteres para vincularos en el Plan familiar", "Eliminar un perfil desde la pantalla de perfiles"] },
  { v: "0.9.0", d: "2026-11-27", t: "Plan familiar y tema claro", c: ["Tema claro en verde, azul y amarillo, con Otto blanco y gafas verdes con azul claro", "Nueva sección Plan familiar: cuentas vinculadas, aportaciones, gastos, metas y menú compartidos", "Foto de perfil en Tu cuenta, y cambio de nombre y contraseña", "Precios de Mercadona y Consum leídos de sus webs (simulado en el prototipo)", "Registro de versiones y aviso de Otto cuando hay una versión nueva", "Primera versión de escritorio para Windows (.exe)"] },
  { v: "0.8.0", d: "2026-11-27", t: "Arreglos", c: ["El menú lateral ya no deja franjas al hacer scroll", "Desplegables legibles en modo oscuro y más contraste en los textos secundarios", "Puedes quitar una comida marcada como consumida y la despensa vuelve a como estaba"] },
  { v: "0.7.0", d: "2026-11-27", t: "Perfiles y semana con fotos", c: ["Perfiles con contraseña y datos separados", "Plan de 4 semanas con tu plantilla de fotos y selector de semana", "Editor de cada comida", "Compra semanal comparando Mercadona y Consum", "Nota de salud de cada alimento con el porqué", "Analizador de productos por foto", "Otto con gorro y delantal en Dietas, y corbata y billetes en Finanzas"] },
  { v: "0.6.0", d: "2026-11-27", t: "Visita guiada", c: ["Botón grande para empezar de cero", "Visita guiada del ejemplo con Siguiente, Atrás y Omitir", "Otto sale despedido al abrir «+ Nuevo»"] },
  { v: "0.5.0", d: "2026-11-27", t: "Nace Otto", c: ["Nuevo nombre y logo: Otto Personal OS", "Otto en 3D, buscador y consejos sin consumir tokens", "Asistente para empezar desde cero", "Avisos de movimientos fuera de lo normal y referencias como la regla 50/30/20"] },
  { v: "0.4.0", d: "2026-11-27", t: "Foto del plato", c: ["Otto propone ingredientes y gramos a partir de la foto", "Cambiar o quitar fotos con Deshacer"] },
  { v: "0.3.0", d: "2026-11-27", t: "Inicio y Dietas", c: ["Inicio para elegir Finanzas o Dietas", "Plan de comidas con calendario", "«Comí fuera» crea un gasto en Ocio › Comidas fuera de casa"] },
  { v: "0.2.0", d: "2026-11-26", t: "Liquid Glass", c: ["Nuevo estilo de cristal con degradados"] },
  { v: "0.1.0", d: "2026-11-26", t: "Fase 1", c: ["Arquitectura, modelo de datos y primer prototipo navegable"] },
];
const vcmp = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
const Updates = {
  pending: null,
  async check(manual) {
    try {
      const r = await fetch("latest.json", { cache: "no-store" }); if (!r.ok) throw 0; const m = await r.json();
      this.pending = m.version && vcmp(m.version, APP_VERSION) > 0 ? m : null;
    } catch (e) { if (manual) toast("No he podido comprobar si hay versiones nuevas."); return; }
    if (manual && !this.pending) toast(`Tienes la última versión (${APP_VERSION}).`);
    if (this.pending) this.sayEnter();
  },
  done() { return !!this.pending && (S.ui?.updDone || "") === this.pending.version; },
  sayEnter() {
    if (!this.pending || this.done() || !PROFILE) return; const m = this.pending;
    Otto3D?.hop?.(); Otto.show({ lvl: "update", title: `Hay una versión nueva: ${m.version}`, text: (m.notes || []).slice(0, 3).join(" · ") || "Trae cambios nuevos.", act: "updGet", l: "Descargar", next: false });
  },
  /* al salir: si no se descargó, Otto lo recuerda una vez más */
  beforeLeave(go) {
    if (!this.pending || this.done()) { go(); return; } const m = this.pending; Updates._go = go;
    modal("Antes de irte", `<div class="hstack" style="gap:12px;flex-wrap:nowrap"><img src="otto-logo.png" alt="" style="width:44px;height:44px;border-radius:12px"><p style="margin:0">Hay una versión nueva de Otto (<b>${esc(m.version)}</b>) y todavía no la has descargado.${m.notes?.length ? `<br><span class="muted">${m.notes.slice(0, 3).map(esc).join(" · ")}</span>` : ""}</p></div>`,
      `<button class="btn ghost" data-act="updLeave">Salir sin actualizar</button><button class="btn primary" data-act="updGet">Descargar ahora</button>`);
  },
};
const UPDATE_ACT = {
  updGet: () => { const m = Updates.pending; if (!m) return; S.ui = S.ui || {}; S.ui.updDone = m.version; save(); Otto.close(); closeModal(); if (m.url) window.open(m.url, "_blank", "noopener"); toast(`Descargando la versión ${m.version}. Instálala cuando cierres Otto.`); const go = Updates._go; Updates._go = null; if (go) setTimeout(go, 600); },
  updLeave: () => { closeModal(); const go = Updates._go; Updates._go = null; if (go) go(); },
  updCheck: () => Updates.check(true),
  updDemo: () => { Updates.pending = { version: "0.10.0", url: "", notes: ["Ejemplo de aviso: así te avisará Otto", "Lista de cambios de la versión", "Se muestra al entrar y, si no descargas, al salir"] }; S.ui = S.ui || {}; delete S.ui.updDone; Updates.sayEnter(); },
};

/* ---------- Ajustes › Versiones ---------- */
function setVersions() {
  const p = Updates.pending;
  return `<div class="bento">${P("c12", `${PH("Versión instalada: " + APP_VERSION, `<button class="btn sm" data-act="updCheck">Buscar actualizaciones</button><button class="btn sm ghost" data-act="updDemo">Ver cómo avisa Otto</button>`, "ai")}
    ${p ? `<div class="shop-otto"><img src="otto-logo.png" alt=""><div><b>Hay una versión nueva: ${esc(p.version)}</b><span class="muted"> ${Updates.done() ? "Ya la has descargado." : "Otto te lo recordará al salir."}</span></div><span class="spacer"></span>${Updates.done() ? "" : `<button class="btn sm primary" data-act="updGet">Descargar</button>`}</div>` : ""}
    <div class="vlist">${CHANGELOG.map((x) => `<div class="vrow ${x.v === APP_VERSION ? "on" : ""}"><div class="vtag"><b class="num">${x.v}</b><span class="faint">${dateLabel(x.d)}</span></div><div><b>${esc(x.t)}</b><ul>${x.c.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div></div>`).join("")}</div>`)}</div>`;
}

/* ---------- Ajustes › Tu cuenta ---------- */
function setAccount() {
  const me = Profiles.current(); afterRender.push(fillBio);
  return `<div class="bento">${P("c6", `${PH("Tu cuenta")}<div class="hstack" style="gap:18px;flex-wrap:nowrap">${avatar(me, "xl")}<div class="vstack" style="gap:8px"><b style="font-size:18px">${esc(me.name)} <span class="pf-tag">#${me.tag}</span></b>
      <div class="hstack" style="gap:6px"><button class="btn sm primary" data-act="accPhoto">${me.photo ? "Cambiar foto" : "Poner foto"}</button>${me.photo ? `<button class="btn sm ghost" data-act="accPhotoDel">Quitar foto</button>` : ""}</div></div></div>
    <form class="vstack" data-form="accName" style="gap:10px"><div class="field"><label for="accName">Nombre del perfil</label><input class="input" id="accName" maxlength="30" value="${esc(me.name)}"></div><div><button class="btn sm">Guardar nombre</button></div></form>
    <span class="faint" style="font-size:12px">Tu código <b>#${me.tag}</b> es único: dáselo a quien quieras añadir a tu Plan familiar. Tu foto se guarda solo en este dispositivo.</span>`)}
  ${P("c6", `${PH("Cambiar contraseña")}<form class="vstack" data-form="accPw" style="gap:10px" autocomplete="off">
    <div class="field"><label for="accOld">Contraseña actual</label><input class="input" id="accOld" type="password" autocomplete="current-password"></div>
    <div class="field"><label for="accNew">Nueva contraseña</label><input class="input" id="accNew" type="password" minlength="4" autocomplete="new-password"></div>
    <div class="field"><label for="accNew2">Repite la nueva contraseña</label><input class="input" id="accNew2" type="password" autocomplete="new-password"></div>
    <div id="accErr"></div><div><button class="btn sm primary">Cambiar contraseña</button></div></form>`)}
  ${cloudPanel(me)}
  ${P("c12", `${PH("Entrar sin escribir la contraseña", "", "shield")}
    <label class="pf-keep"><input type="checkbox" data-keep ${Profiles.remembered()?.id === me.id ? "checked" : ""}> Mantener la sesión iniciada en este dispositivo</label>
    <div class="hstack" id="bioRow" style="gap:10px"><span class="faint">Comprobando si este dispositivo tiene ${Bio.name}…</span></div>
    <span class="faint" style="font-size:12px">Con ${Bio.name}, tu cara o tu huella nunca salen del dispositivo: las comprueba el sistema y Otto solo recibe la confirmación firmada.</span>`)}</div>`;
}
/* Ajustes › Tu cuenta: la nube, con un diagnóstico que dice qué falla y dónde */
function cloudPanel(me) {
  const i = Sync.info, d = (l, v, cls = "") => `<div class="diag-r"><span class="faint">${l}</span><b class="${cls}">${v}</b></div>`;
  const sv = i.server.checked ? (i.server.ok ? `<span class="pos-txt">Responde · API v${esc(i.server.v)}</span>` : `<span class="neg-txt">${esc(Sync.explain(i.server.code))}</span>`) : `<span class="faint">Sin comprobar</span>`;
  return P("c12", `${PH("Cuenta Otto en la nube", `<span class="pill" data-sync-status>${Sync.statusHtml()}</span>`, "shield")}
    ${me.cloud ? `<p class="muted" style="margin:0">Para entrar desde otro dispositivo: abre Otto, pulsa <b>Iniciar sesión</b> y escribe <b class="num">${esc(me.name)}#${me.tag}</b> y tu contraseña. Todo se pone al día solo en unos segundos.</p>
      ${me.cloud.pending ? `<div class="otto-warn">La cuenta aún no se ha creado en la nube: ${esc(i.err || "lo estoy intentando")}. Hasta que se cree, «Iniciar sesión» en otro dispositivo no la encontrará.</div>` : ""}
      ${i.state === "error" && !me.cloud.pending ? `<div class="otto-warn">${esc(i.err)}</div>` : ""}
      <div class="hstack" style="gap:8px"><button class="btn sm" data-act="cloudNow">Sincronizar ahora</button><button class="btn sm ghost" data-act="cloudCheck">Comprobar conexión</button></div>`
    : `<p class="muted" style="margin:0">Este perfil ahora solo está en este dispositivo. Tienes dos caminos:</p>
      <div class="hstack" style="gap:8px;flex-wrap:wrap"><button class="btn sm primary" data-act="cloudEnable" ${Sync.url ? "" : "disabled"}>Subir este perfil a la nube</button><button class="btn sm" data-act="cloudJoin">Entrar con una cuenta que ya tengo en otro dispositivo</button></div>
      <span class="faint" style="font-size:12px">Usa el primero en el dispositivo con tus datos buenos (por ejemplo el móvil). Usa el segundo en los demás: este perfil local se conserva con el nombre «(solo este dispositivo)».</span>`}
    <span class="faint" style="font-size:12px">Tus datos se cifran en este dispositivo con una clave que sale de tu contraseña. Al servidor solo llegan tu código, tu nombre en minúsculas, un bloque cifrado ilegible y una huella de la clave. Si olvidas la contraseña, la copia de la nube no se puede recuperar.</span>
    <details class="diag" ${i.state === "error" ? "open" : ""}><summary>Diagnóstico de la sincronización</summary><div class="diag-g">
      ${d("Versión de esta app", APP_VERSION)}${d("Servidor", esc(i.host))}${d("Estado del servidor", sv)}
      ${d("Cuenta", me.cloud ? `${esc(me.name)}#${me.tag}${me.cloud.pending ? " · sin crear" : ` · versión de datos ${me.cloud.rev}`}` : "Nube no activada")}
      ${d("Última sincronización", i.at ? new Date(i.at).toLocaleString("es-ES") : "—")}${d("Cambios sin subir", i.dirty || me.cloud?.dirty ? "Sí" : "No")}
      ${i.newer ? d("Aviso", `Otro dispositivo usa la versión ${esc(i.newer)}`, "neg-txt") : ""}
      ${i.log.length ? d("Últimos intentos", i.log.slice(0, 4).map((x) => `${new Date(x.t).toLocaleTimeString("es-ES")} ${x.state}${x.code ? " (" + x.code + ")" : ""}`).join("<br>")) : ""}
      </div><form class="hstack" data-form="accSyncUrl" style="gap:8px;margin-top:8px"><input class="input" id="accSyncUrl" value="${esc(Sync.url)}" aria-label="Dirección del servidor" style="flex:1;min-width:200px"><button class="btn sm">Guardar servidor</button></form></details>`);
}
function fillBio() {
  const me = Profiles.current(), row = $("#bioRow"); if (!row || !me) return;
  if (Sync.url && !Sync.info.server.checked) Sync.ping().then(() => { if ($("#bioRow")) render(); });
  Bio.available().then((ok) => { if (!$("#bioRow")) return; $("#bioRow").innerHTML = me.passkey ? `<span class="pill pos">${icon("faceid")}${Bio.name} activado</span><button class="btn sm ghost" data-act="bioOff">Desactivar</button>`
    : ok ? `<button class="btn sm primary" data-act="bioSetup">${icon("faceid")}Activar ${Bio.name}</button>` : `<span class="faint">Este navegador no permite ${Bio.name}. Funciona en la web app instalada desde otto.gaelnoya.com y en navegadores con huella o cara.</span>`; });
}
document.addEventListener("change", (e) => { const k = e.target.closest?.("[data-keep]"); if (!k) return; if (k.checked) Profiles.remember(PROFILE.id); else Profiles.forget(); toast(k.checked ? "Sesión guardada en este dispositivo" : "Te pediré la contraseña cada vez que abras Otto"); });
const ACCOUNT_ACT = {
  cloudNow: async () => { await Sync.now(); render(); },
  cloudCheck: async () => { const s = await Sync.ping(); toast(s.ok ? "El servidor de la nube responde bien." : Sync.explain(s.code)); render(); },
  cloudJoin: () => { try { sessionStorage.setItem("otto-lock-cloud", "1"); } catch (e) {} save(); Profiles.forget(); Profiles.leave(); location.hash = "inicio"; location.reload(); },
  cloudEnable: () => modal("Activar la nube cifrada", `<form class="vstack" data-form="accCloudOn" style="gap:12px" autocomplete="off"><p class="muted" style="margin:0">Escribe tu contraseña: con ella se crea la clave que cifra tus datos aquí antes de subirlos.</p><div class="field"><label for="acOnPw">Contraseña</label><input class="input" id="acOnPw" type="password" required></div><div id="acOnErr"></div><button class="btn primary">Activar</button></form>`, ""),
  accPhoto: () => pickImage((src) => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"), k = 160, s = Math.min(img.width, img.height); c.width = c.height = k; c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, k, k); Profiles.update(PROFILE.id, { photo: c.toDataURL("image/jpeg", 0.85) }); Family.touch("cambió su foto"); render(); toast("Foto de perfil actualizada"); }; img.src = src; }),
  accPhotoDel: () => { Profiles.update(PROFILE.id, { photo: null }); render(); toast("Foto quitada"); },
};
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-form^=acc]"); if (!f) return; e.preventDefault();
  if (f.dataset.form === "accSyncUrl") { Sync.setUrl($("#accSyncUrl").value); toast("Servidor guardado"); render(); return; }
  if (f.dataset.form === "accCloudOn") { try { await Sync.enable($("#acOnPw").value); closeModal(); render(); toast("Nube activada. Ya puedes entrar desde otros dispositivos."); } catch (er) { $("#acOnErr").innerHTML = `<div class="otto-warn">${esc(String(er))}</div>`; } return; }
  if (f.dataset.form === "accName") { const n = $("#accName").value.trim(); if (!n) return; if (Profiles.nameTaken(n, PROFILE.id)) { toast("Ya hay un perfil con ese nombre. Cada nombre es único."); return; } Profiles.update(PROFILE.id, { name: n }); render(); toast("Nombre guardado"); return; }
  const err = (t) => ($("#accErr").innerHTML = `<div class="otto-warn">${esc(t)}</div>`);
  if (!(await Profiles.verify(PROFILE.id, $("#accOld").value))) return err("La contraseña actual no es correcta.");
  const a = $("#accNew").value, b = $("#accNew2").value; if (a.length < 4) return err("La nueva necesita al menos 4 caracteres."); if (a !== b) return err("Las dos contraseñas nuevas no coinciden.");
  await Profiles.setPassword(PROFILE.id, a); try { await Sync.rekey(a); } catch (e) { toast("Contraseña cambiada aquí, pero no en la nube: hazlo con conexión."); f.reset(); return; } f.reset(); $("#accErr").innerHTML = ""; toast("Contraseña cambiada");
});
