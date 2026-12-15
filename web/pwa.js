/* Web app para iPhone: modo sin conexión y actualizaciones desde otto.gaelnoya.com */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
/* en el móvil "Descargar" significa recargar con la versión nueva */
UPDATE_ACT.updGet = async () => {
  const m = Updates.pending; if (!m) return; S.ui = S.ui || {}; S.ui.updDone = m.version; save(); Otto.close(); closeModal();
  toast(`Actualizando a la versión ${m.version}…`);
  try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); } catch (e) {}
  setTimeout(() => location.reload(), 900);
};
Object.assign(ACT, { updGet: UPDATE_ACT.updGet });
