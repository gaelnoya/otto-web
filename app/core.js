/* PERSONAL OS · prototipo Fase 1
   core.js: datos DEMO, cálculos puros (equivalente a src/core/) y gráficos SVG.
   Dinero en céntimos (enteros) y porcentajes en puntos básicos, como en el ADR 0004. */
"use strict";

/* ---------- utilidades ---------- */
/* Reloj de Otto: la hora del dispositivo, o la que el usuario fije en Ajustes › General (se guarda como diferencia y sigue corriendo) */
const OttoClock = {
  KEY: "otto-clock-offset",
  off() { try { return Number(localStorage.getItem(this.KEY)) || 0; } catch (e) { return 0; } },
  now() { return new Date(Date.now() + this.off()); },
  manual() { return this.off() !== 0; },
  set(d) { try { localStorage.setItem(this.KEY, String(d.getTime() - Date.now())); } catch (e) {} },
  reset() { try { localStorage.removeItem(this.KEY); } catch (e) {} },
  iso(d = this.now()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; },
};
const TODAY = OttoClock.iso();
let _id = 1000;
const uid = (p) => p + (++_id).toString(36);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sum = (a, f = (x) => x) => a.reduce((t, x) => t + f(x), 0);
const ymd = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const monthKey = (s) => s.slice(0, 7);
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DOW = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const monthLabel = (k) => MONTHS[Number(k.slice(5, 7)) - 1] + " " + k.slice(2, 4);
const dateLabel = (s) => Number(s.slice(8, 10)) + " " + MONTHS[Number(s.slice(5, 7)) - 1];

/* ---------- formato (moneda configurable) ---------- */
const Fmt = {
  currency: "EUR", locale: "es-ES",
  money(c, opts = {}) {
    return new Intl.NumberFormat(this.locale, { style: "currency", currency: this.currency, minimumFractionDigits: opts.dec ?? 2, maximumFractionDigits: opts.dec ?? 2 }).format(c / 100);
  },
  money0(c) { return this.money(c, { dec: 0 }); },
  num(v, d = 0) { return new Intl.NumberFormat(this.locale, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v); },
  pct(bp, d = 1) { return this.num(bp / 100, d) + " %"; },
};

/* ---------- datos DEMO ---------- */
/* Alimentos y platos de la plantilla de Gael (fotos suyas en img/) */
const EXTRA_FOODS = [
  { id: "f_salmon_ahu", name: "Salmón ahumado", brand: "", cat: "Pescado", state: "prepared", kcal: 180, p: 22, c: 0, f: 10, sf: 2, fib: 0, sug: 0, na: 1200, priceKg: 2990 },
  { id: "f_aguacate", name: "Aguacate", brand: "", cat: "Fruta", state: "raw", kcal: 160, p: 2, c: 8.5, f: 14.7, sf: 2.1, fib: 6.7, sug: 0.7, na: 7, priceKg: 499 },
  { id: "f_pappardelle", name: "Pappardelle al huevo", brand: "", cat: "Cereales", state: "raw", kcal: 368, p: 14, c: 68, f: 4, sf: 1.2, fib: 3, sug: 2.5, na: 20, priceKg: 450 },
  { id: "f_pesto", name: "Pesto de albahaca", brand: "", cat: "Salsas", state: "prepared", kcal: 450, p: 5, c: 6, f: 45, sf: 6, fib: 2, sug: 3, na: 1000, priceKg: 1290, add: ["E330", "E300"] },
  { id: "f_burrata", name: "Burrata", brand: "", cat: "Lácteos", state: "prepared", kcal: 250, p: 12, c: 2, f: 22, sf: 15, fib: 0, sug: 2, na: 200, priceKg: 1590 },
  { id: "f_entrecot", name: "Entrecot de ternera", brand: "", cat: "Carne", state: "raw", kcal: 190, p: 21, c: 0, f: 11.5, sf: 4.8, fib: 0, sug: 0, na: 60, priceKg: 1990 },
  { id: "f_esparrago", name: "Espárragos verdes", brand: "", cat: "Verdura", state: "raw", kcal: 20, p: 2.2, c: 3.9, f: 0.1, sf: 0, fib: 2.1, sug: 1.9, na: 2, priceKg: 799 },
  { id: "f_pavo", name: "Pechuga de pavo en lonchas", brand: "", cat: "Embutido", state: "prepared", kcal: 105, p: 18, c: 2.5, f: 2.5, sf: 0.8, fib: 0, sug: 1.8, na: 900, priceKg: 990, add: ["E250", "E451", "E407"] },
];
const EXTRA_RECIPES = [
  { id: "r_aguacate", name: "Tostada de aguacate y salmón", servings: 1, items: [["f_pan", 70], ["f_aguacate", 80], ["f_salmon_ahu", 60]] },
  { id: "r_pasta_verde", name: "Pappardelle al pesto con burrata", servings: 2, items: [["f_pappardelle", 180], ["f_pesto", 60], ["f_burrata", 125], ["f_espinaca", 60]] },
  { id: "r_entrecot", name: "Entrecot con patatas y espárragos", servings: 2, items: [["f_entrecot", 350], ["f_patata", 400], ["f_esparrago", 250], ["f_aceite", 20]] },
];
const DEFAULT_PHOTOS = { "recipe:r_aguacate": "img/tostada-salmon.jpg", "recipe:r_pasta_verde": "img/pasta-burrata.jpg", "recipe:r_entrecot": "img/entrecot.jpg" };

/* Supermercados de la zona (Valencia). Precios de EJEMPLO por kg: en la app real se actualizan con tus tiques. */
const STORES = [{ id: "mercadona", name: "Mercadona", c: "#3FBF9B" }, { id: "consum", name: "Consum", c: "#F2953B" }];
const Prices = {
  /* variación fija por alimento y súper (±9 %) para que el ejemplo sea estable */
  kg(food, store) { const s = [...(food.id + store + (typeof S !== "undefined" && S?.priceSeed ? S.priceSeed : ""))].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7); return Math.round(food.priceKg * (0.91 + (s % 19) / 100)); },
  of(food, g) { return Object.fromEntries(STORES.map((st) => [st.id, Math.round((this.kg(food, st.id) * g) / 1000)])); },
};

/* Salud de un alimento, con el método que publica Yuka: 60 % calidad nutricional (Nutri-Score),
   30 % aditivos y 10 % ecológico. Datos por 100 g; en la app real vienen de Open Food Facts. */
const ADDITIVES = {
  E250: { n: "Nitrito sódico", r: 3 }, E451: { n: "Trifosfatos", r: 2 }, E407: { n: "Carragenano", r: 2 },
  E282: { n: "Propionato cálcico", r: 1 }, E330: { n: "Ácido cítrico", r: 0 }, E300: { n: "Ácido ascórbico (vitamina C)", r: 0 },
};
const RISK = ["Sin riesgo", "Riesgo limitado", "Riesgo moderado", "Riesgo alto"];
const Health = {
  nutri(f) {
    const salt = (f.na * 2.5) / 1000, fv = ["Fruta", "Verdura", "Legumbres", "Frutos secos"].includes(f.cat);
    const pt = (v, step, max) => Math.min(max, Math.floor(v / step));
    const N = pt(f.kcal * 4.184, 335, 10) + pt(f.sug, 4.5, 10) + pt(f.sf, 1, 10) + pt(f.na, 90, 10);
    const fib = pt(f.fib, 0.9, 5), pro = pt(f.p, 1.6, 5), fvp = fv ? 5 : 0;
    let sc = N >= 11 && fvp < 5 ? N - fib - fvp : N - fib - pro - fvp;
    if (f.cat === "Grasas" && /oliva/i.test(f.name)) sc = Math.min(sc, 2); // el aceite de oliva sale B en el Nutri-Score actual
    const grade = sc <= -1 ? "A" : sc <= 2 ? "B" : sc <= 10 ? "C" : sc <= 18 ? "D" : "E";
    return { grade, salt };
  },
  score(f) {
    const { grade, salt } = this.nutri(f), adds = (f.add || []).map((e) => ({ e, ...(ADDITIVES[e] || { n: e, r: 1 }) })), worst = Math.max(-1, ...adds.map((a) => a.r));
    const nPts = { A: 60, B: 45, C: 30, D: 15, E: 0 }[grade], aPts = worst >= 3 ? 0 : worst === 2 ? 15 : worst === 1 ? 25 : 30, bPts = f.bio ? 10 : 0;
    let score = nPts + aPts + bPts; if (worst >= 3) score = Math.min(score, 49); // con un aditivo de riesgo alto no pasa de «mediocre»
    const why = [], lv = (v, lo, hi) => (v <= lo ? "pos" : v >= hi ? "neg" : "mid");
    why.push({ t: `Nutri-Score ${grade}`, d: "Calidad nutricional: pesa el 60 %.", l: "AB".includes(grade) ? "pos" : grade === "C" ? "mid" : "neg" });
    if (f.sug > 0.5 || f.cat === "Fruta") why.push({ t: `Azúcares ${Fmt.num(f.sug, 1)} g`, d: f.sug >= 12.5 ? "Alto. La OMS aconseja menos de 25 g de azúcares añadidos al día." : f.cat === "Fruta" ? "Azúcar propio de la fruta, con su fibra." : "Moderado o bajo.", l: f.cat === "Fruta" ? "pos" : lv(f.sug, 5, 12.5) });
    if (f.sf > 0.3) why.push({ t: `Grasas saturadas ${Fmt.num(f.sf, 1)} g`, d: f.sf >= 5 ? "Altas: conviene no abusar." : f.sf >= 1.5 ? "Moderadas." : "Bajas.", l: lv(f.sf, 1.5, 5) });
    if (salt > 0.1) why.push({ t: `Sal ${Fmt.num(salt, 2)} g`, d: salt >= 1.5 ? "Alta. Máximo recomendado: 5 g al día." : salt >= 0.3 ? "Moderada." : "Baja.", l: lv(salt, 0.3, 1.5) });
    if (f.fib >= 3) why.push({ t: `Fibra ${Fmt.num(f.fib, 1)} g`, d: f.fib >= 6 ? "Muy buena fuente de fibra." : "Buena fuente de fibra.", l: "pos" });
    if (f.p >= 8) why.push({ t: `Proteína ${Fmt.num(f.p, 1)} g`, d: "Buena fuente de proteína.", l: "pos" });
    why.push(adds.length ? { t: `${adds.length} aditivo${adds.length > 1 ? "s" : ""}`, d: adds.map((a) => `${a.e} ${a.n} (${RISK[a.r].toLowerCase()})`).join(" · "), l: worst >= 2 ? "neg" : worst === 1 ? "mid" : "pos" } : { t: "Sin aditivos", d: "Pesa el 30 % de la nota.", l: "pos" });
    if (!f.bio) why.push({ t: "No ecológico", d: "Ser ecológico suma el 10 % restante.", l: "mid" });
    const label = score >= 75 ? "Excelente" : score >= 50 ? "Bueno" : score >= 25 ? "Mediocre" : "Malo", cls = score >= 75 ? "h-ex" : score >= 50 ? "h-ok" : score >= 25 ? "h-mid" : "h-bad";
    return { score, label, cls, grade, why };
  },
};

function buildDemo() {
  const r = rng(20261126);
  const between = (a, b) => Math.round(a + r() * (b - a));
  const accounts = [
    { id: "acc_cc", name: "Cuenta corriente", kind: "liquid", opening: 240000 },
    { id: "acc_cash", name: "Efectivo", kind: "liquid", opening: 12000 },
    { id: "acc_sav", name: "Cuenta ahorro", kind: "savings", opening: 600000 },
    { id: "acc_fund", name: "Fondo indexado MSCI World", kind: "investment", opening: 800000 },
    { id: "acc_car", name: "Coche", kind: "other", opening: 0 },
    { id: "acc_loan", name: "Préstamo coche", kind: "liability", opening: -720000 },
  ];
  const categories = [
    { id: "c_viv", name: "Vivienda", domain: "expense", parent: null }, { id: "c_alq", name: "Alquiler", domain: "expense", parent: "c_viv" }, { id: "c_sum", name: "Suministros", domain: "expense", parent: "c_viv" },
    { id: "c_ali", name: "Alimentación", domain: "expense", parent: null }, { id: "c_sup", name: "Supermercado", domain: "expense", parent: "c_ali" }, { id: "c_fuera", name: "Comidas fuera de casa", domain: "expense", parent: "c_oci" },
    { id: "c_tra", name: "Transporte", domain: "expense", parent: null }, { id: "c_oci", name: "Ocio", domain: "expense", parent: null },
    { id: "c_sus", name: "Suscripciones", domain: "expense", parent: null }, { id: "c_sal", name: "Salud", domain: "expense", parent: null },
    { id: "c_nom", name: "Nómina", domain: "income", parent: null }, { id: "c_ext", name: "Ingresos extra", domain: "income", parent: null },
  ];
  const tx = [];
  const T = (date, kind, amount, account, cat, desc, extra = {}) => tx.push({ id: uid("tx_"), date, kind, amount, account, cat, desc, tags: [], ...extra });
  let y = 2025, m = 6;
  while (y < 2026 || (y === 2026 && m <= 11)) {
    const k = `${y}-${String(m).padStart(2, "0")}`;
    const d = (n) => `${k}-${String(n).padStart(2, "0")}`;
    const last = y === 2026 && m === 11 ? 26 : 28;
    T(d(1), "income", 215000, "acc_cc", "c_nom", "Nómina");
    T(d(2), "expense", 65000, "acc_cc", "c_alq", "Alquiler piso");
    T(d(5), "expense", between(7800, 12400), "acc_cc", "c_sum", "Luz, agua e internet");
    T(d(3), "saving", 25000, "acc_cc", null, "Ahorro mensual", { to: "acc_sav" });
    T(d(3), "investment", 20000, "acc_cc", null, "Aportación fondo", { to: "acc_fund" });
    T(d(6), "debt", 21000, "acc_cc", null, "Cuota préstamo coche", { to: "acc_loan" });
    T(d(8), "expense", 1299, "acc_cc", "c_sus", "Streaming y música", { tags: ["recurrente"] });
    T(d(9), "expense", 1199, "acc_cc", "c_sus", "Almacenamiento en la nube", { tags: ["recurrente"] });
    const shops = between(4, 6);
    for (let i = 0; i < shops; i++) { const day = Math.min(last, 2 + Math.floor((i + r() * 0.8) * (last - 2) / shops)); T(d(day), "expense", between(3200, 8900), "acc_cc", "c_sup", ["Mercadona", "Lidl", "Frutería del barrio", "Carrefour"][between(0, 3)], { tags: ["compra"] }); }
    for (let i = 0, n = between(2, 4); i < n; i++) T(d(between(4, last)), "expense", between(1400, 4600), "acc_cc", "c_fuera", ["Comida con amigos", "Menú del día", "Cena fuera"][between(0, 2)]);
    T(d(between(10, last)), "expense", between(3800, 7200), "acc_cc", "c_tra", "Gasolina");
    for (let i = 0, n = between(1, 3); i < n; i++) T(d(between(6, last)), "expense", between(1800, 6000), "acc_cc", "c_oci", ["Cine", "Concierto", "Libros", "Escapada"][between(0, 3)]);
    if (r() < 0.3) T(d(between(5, last)), "expense", between(2500, 6500), "acc_cc", "c_sal", "Farmacia");
    if (r() < 0.25) T(d(between(10, last)), "income", between(15000, 40000), "acc_cc", "c_ext", "Trabajo freelance");
    if (r() < 0.3) T(d(between(5, last)), "transfer", 6000, "acc_cc", null, "Retirada de efectivo", { to: "acc_cash" });
    m++; if (m > 12) { m = 1; y++; }
  }
  T("2026-07-15", "extraordinary", 42000, "acc_cc", "c_tra", "Reparación coche (ITV)", { sign: -1 });
  tx.sort((a, b) => b.date.localeCompare(a.date));

  const valuations = [];
  let fundV = 800000, carV = 1050000;
  y = 2025; m = 6; let i = 0;
  while (y < 2026 || (y === 2026 && m <= 11)) {
    const k = `${y}-${String(m).padStart(2, "0")}`;
    fundV = Math.round((fundV + 20000) * (1 + (r() - 0.35) * 0.03));
    carV = Math.round(carV * 0.988);
    valuations.push({ account: "acc_fund", date: k + "-28", value: fundV }, { account: "acc_car", date: k + "-28", value: carV });
    m++; if (m > 12) { m = 1; y++; } i++;
  }
  const budgets = [
    { cat: "c_viv", amount: 75000, alert: 90 }, { cat: "c_ali", amount: 38000, alert: 85 }, { cat: "c_tra", amount: 8000, alert: 90 },
    { cat: "c_oci", amount: 12000, alert: 80 }, { cat: "c_sus", amount: 3000, alert: 100 }, { cat: "c_sal", amount: 4000, alert: 90 },
  ];
  const buckets = [
    { id: "b_fix", name: "Gastos fijos", color: "var(--accent)", map: ["c_viv", "c_sus"] },
    { id: "b_ali", name: "Alimentación", color: "var(--nutrition)", map: ["c_ali"] },
    { id: "b_sav", name: "Ahorro", color: "var(--pos)", map: ["saving"] },
    { id: "b_inv", name: "Inversión", color: "var(--info)", map: ["investment"] },
    { id: "b_oci", name: "Ocio", color: "var(--physical)", map: ["c_oci"] },
    { id: "b_otr", name: "Otros", color: "var(--faint)", map: ["c_tra", "c_sal", "debt"] },
  ];
  const strategies = [
    { id: "st_base", name: "Base 2026", scope: "income", targets: { b_fix: 3500, b_ali: 1500, b_sav: 1500, b_inv: 1000, b_oci: 800, b_otr: 1700 } },
    { id: "st_agr", name: "Ahorro agresivo", scope: "income", targets: { b_fix: 3400, b_ali: 1400, b_sav: 2200, b_inv: 1600, b_oci: 400, b_otr: 1000 } },
  ];
  const wealthStrategy = { id: "ws_1", name: "Patrimonio equilibrado", targets: { liquid: 1500, savings: 3000, investment: 4500, other: 1000 } };

  /* nutrición: valores por 100 g (o 100 ml), precio por kg */
  const foods = [
    { id: "f_pollo", name: "Pechuga de pollo", brand: "", cat: "Carne", state: "raw", kcal: 110, p: 23, c: 0, f: 1.6, sf: 0.4, fib: 0, sug: 0, na: 60, priceKg: 799 },
    { id: "f_arroz", name: "Arroz blanco", brand: "SOS", cat: "Cereales", state: "raw", kcal: 354, p: 7, c: 78, f: 0.9, sf: 0.2, fib: 1.3, sug: 0.1, na: 5, priceKg: 189 },
    { id: "f_broc", name: "Brócoli", brand: "", cat: "Verdura", state: "raw", kcal: 34, p: 2.8, c: 4, f: 0.4, sf: 0.1, fib: 2.6, sug: 1.7, na: 33, priceKg: 299 },
    { id: "f_avena", name: "Copos de avena", brand: "Hacendado", cat: "Cereales", state: "raw", kcal: 372, p: 13.5, c: 58.7, f: 7, sf: 1.3, fib: 10, sug: 1, na: 5, priceKg: 165 },
    { id: "f_platano", name: "Plátano", brand: "", cat: "Fruta", state: "raw", kcal: 89, p: 1.1, c: 20, f: 0.3, sf: 0.1, fib: 2.6, sug: 12, na: 1, priceKg: 199 },
    { id: "f_yogur", name: "Yogur griego natural", brand: "Danone", cat: "Lácteos", state: "prepared", kcal: 97, p: 9, c: 4, f: 5, sf: 3.3, fib: 0, sug: 4, na: 40, priceKg: 459 },
    { id: "f_huevo", name: "Huevo", brand: "", cat: "Huevos", state: "raw", kcal: 143, p: 12.6, c: 0.7, f: 9.5, sf: 3.1, fib: 0, sug: 0.4, na: 140, priceKg: 360 },
    { id: "f_patata", name: "Patata", brand: "", cat: "Verdura", state: "raw", kcal: 77, p: 2, c: 17, f: 0.1, sf: 0, fib: 2.2, sug: 0.8, na: 6, priceKg: 129 },
    { id: "f_aceite", name: "Aceite de oliva virgen extra", brand: "", cat: "Grasas", state: "raw", kcal: 884, p: 0, c: 0, f: 100, sf: 14, fib: 0, sug: 0, na: 2, priceKg: 899 },
    { id: "f_lentejas", name: "Lentejas pardinas", brand: "", cat: "Legumbres", state: "raw", kcal: 336, p: 24, c: 48, f: 1.5, sf: 0.2, fib: 11, sug: 2, na: 10, priceKg: 279 },
    { id: "f_cebolla", name: "Cebolla", brand: "", cat: "Verdura", state: "raw", kcal: 40, p: 1.1, c: 9.3, f: 0.1, sf: 0, fib: 1.7, sug: 4.2, na: 4, priceKg: 149 },
    { id: "f_zanahoria", name: "Zanahoria", brand: "", cat: "Verdura", state: "raw", kcal: 41, p: 0.9, c: 9.6, f: 0.2, sf: 0, fib: 2.8, sug: 4.7, na: 69, priceKg: 119 },
    { id: "f_nueces", name: "Nueces", brand: "", cat: "Frutos secos", state: "raw", kcal: 654, p: 15, c: 14, f: 65, sf: 6, fib: 6.7, sug: 2.6, na: 2, priceKg: 1190 },
    { id: "f_salmon", name: "Salmón", brand: "", cat: "Pescado", state: "raw", kcal: 208, p: 20, c: 0, f: 13, sf: 3.1, fib: 0, sug: 0, na: 59, priceKg: 1490 },
    { id: "f_garbanzo", name: "Garbanzos cocidos", brand: "", cat: "Legumbres", state: "cooked", kcal: 139, p: 7.2, c: 17, f: 2.4, sf: 0.3, fib: 6, sug: 0.5, na: 240, priceKg: 250 },
    { id: "f_merluza", name: "Merluza", brand: "", cat: "Pescado", state: "raw", kcal: 86, p: 17, c: 0, f: 1.9, sf: 0.4, fib: 0, sug: 0, na: 100, priceKg: 1090 },
    { id: "f_pasta", name: "Pasta integral", brand: "", cat: "Cereales", state: "raw", kcal: 350, p: 13, c: 64, f: 2.5, sf: 0.5, fib: 8, sug: 3, na: 5, priceKg: 220 },
    { id: "f_atun", name: "Atún al natural", brand: "", cat: "Pescado", state: "prepared", kcal: 110, p: 25, c: 0, f: 1, sf: 0.3, fib: 0, sug: 0, na: 320, priceKg: 1290 },
    { id: "f_tomate", name: "Tomate", brand: "", cat: "Verdura", state: "raw", kcal: 18, p: 0.9, c: 3.9, f: 0.2, sf: 0, fib: 1.2, sug: 2.6, na: 5, priceKg: 249 },
    { id: "f_calabacin", name: "Calabacín", brand: "", cat: "Verdura", state: "raw", kcal: 17, p: 1.2, c: 3.1, f: 0.3, sf: 0.1, fib: 1, sug: 2.5, na: 8, priceKg: 179 },
    { id: "f_queso", name: "Queso fresco batido 0 %", brand: "", cat: "Lácteos", state: "prepared", kcal: 46, p: 8, c: 4, f: 0.2, sf: 0.1, fib: 0, sug: 4, na: 40, priceKg: 399 },
    { id: "f_manzana", name: "Manzana", brand: "", cat: "Fruta", state: "raw", kcal: 52, p: 0.3, c: 14, f: 0.2, sf: 0, fib: 2.4, sug: 10, na: 1, priceKg: 219 },
    { id: "f_espinaca", name: "Espinacas", brand: "", cat: "Verdura", state: "raw", kcal: 23, p: 2.9, c: 3.6, f: 0.4, sf: 0.1, fib: 2.2, sug: 0.4, na: 79, priceKg: 399 },
    { id: "f_pan", name: "Pan integral", brand: "", cat: "Cereales", state: "prepared", kcal: 247, p: 13, c: 41, f: 3.4, sf: 0.7, fib: 7, sug: 6, na: 450, priceKg: 340, add: ["E282"] },
    ...EXTRA_FOODS,
  ];
  const recipes = [
    { id: "r_pollo", name: "Pollo con arroz y brócoli", servings: 2, items: [["f_pollo", 300], ["f_arroz", 160], ["f_broc", 300], ["f_aceite", 15]] },
    { id: "r_avena", name: "Avena con plátano y yogur", servings: 1, items: [["f_avena", 60], ["f_platano", 120], ["f_yogur", 125], ["f_nueces", 15]] },
    { id: "r_lentejas", name: "Lentejas estofadas", servings: 4, items: [["f_lentejas", 320], ["f_patata", 300], ["f_zanahoria", 150], ["f_cebolla", 120], ["f_aceite", 20]] },
    { id: "r_tortilla", name: "Tortilla de patata", servings: 3, items: [["f_huevo", 300], ["f_patata", 500], ["f_cebolla", 100], ["f_aceite", 40]] },
    { id: "r_salmon", name: "Salmón con patata asada", servings: 2, items: [["f_salmon", 300], ["f_patata", 400], ["f_aceite", 15]] },
    { id: "r_tostada", name: "Tostadas con huevo y tomate", servings: 1, items: [["f_pan", 80], ["f_huevo", 120], ["f_tomate", 100], ["f_aceite", 8]] },
    { id: "r_queso", name: "Queso batido con manzana y avena", servings: 1, items: [["f_queso", 200], ["f_manzana", 150], ["f_avena", 40]] },
    { id: "r_garbanzo", name: "Ensalada de garbanzos y atún", servings: 2, items: [["f_garbanzo", 400], ["f_tomate", 200], ["f_cebolla", 60], ["f_atun", 120], ["f_aceite", 15]] },
    { id: "r_pasta", name: "Pasta integral con atún y tomate", servings: 2, items: [["f_pasta", 180], ["f_atun", 160], ["f_tomate", 300], ["f_aceite", 10]] },
    { id: "r_merluza", name: "Merluza con verduras", servings: 2, items: [["f_merluza", 350], ["f_calabacin", 300], ["f_zanahoria", 150], ["f_aceite", 15]] },
    { id: "r_crema", name: "Crema de calabacín", servings: 3, items: [["f_calabacin", 800], ["f_patata", 200], ["f_cebolla", 100], ["f_aceite", 20], ["f_queso", 150]] },
    { id: "r_revuelto", name: "Revuelto de espinacas", servings: 1, items: [["f_huevo", 180], ["f_espinaca", 150], ["f_aceite", 8], ["f_pan", 40]] },
    ...EXTRA_RECIPES,
  ];
  /* plan por defecto: 5 semanas de desayuno, comida y cena desde el lunes de esta semana */
  const planStart = "2026-11-23", plan = Nutri.defaultPlan(planStart, 4);
  /* días ya pasados del plan: confirmados; uno de ellos, cena fuera con su gasto en Ocio › Comidas fuera de casa */
  const meals = [];
  for (let k = 0; addDays(planStart, k) <= TODAY; k++) {
    const date = addDays(planStart, k);
    for (const s of Nutri.SLOTS) {
      if (date === "2026-11-24" && s === "Cena") continue;
      const rid = (plan[date + "|" + s] || [])[0]; if (!rid) continue;
      meals.push({ id: "m" + k + s[0], date, slot: s, items: [{ recipe: rid, qty: 1 }], consumed: date < TODAY || s === "Desayuno" });
    }
  }
  const outTx = { id: "tx_out1", kind: "expense", amount: 3240, date: "2026-11-24", account: "acc_cc", cat: "c_fuera", desc: "Cena fuera · La Tagliatella", tags: ["comida-fuera", "cena"], meta: { place: "La Tagliatella", people: 2 } };
  tx.unshift(outTx);
  meals.push({ id: "m_out1", date: "2026-11-24", slot: "Cena", items: [], consumed: true, out: { place: "La Tagliatella", amount: 3240, people: 2, kcal: 950, txId: outTx.id, note: "Pasta y postre" } });
  const inventory = [
    { id: "l1", food: "f_pollo", qty: 450, unit: "g", cost: 799, bought: "2026-11-22", expires: "2026-11-28", loc: "Nevera" },
    { id: "l2", food: "f_arroz", qty: 820, unit: "g", cost: 189, bought: "2026-11-02", expires: "2027-10-01", loc: "Despensa" },
    { id: "l3", food: "f_avena", qty: 610, unit: "g", cost: 165, bought: "2026-11-10", expires: "2027-03-01", loc: "Despensa" },
    { id: "l4", food: "f_yogur", qty: 250, unit: "g", cost: 459, bought: "2026-11-22", expires: "2026-11-27", loc: "Nevera" },
    { id: "l5", food: "f_huevo", qty: 360, unit: "g", cost: 360, bought: "2026-11-20", expires: "2026-12-10", loc: "Nevera" },
    { id: "l6", food: "f_aceite", qty: 640, unit: "ml", cost: 899, bought: "2026-10-15", expires: "2027-09-01", loc: "Despensa" },
    { id: "l7", food: "f_lentejas", qty: 500, unit: "g", cost: 279, bought: "2026-11-02", expires: "2027-11-01", loc: "Despensa" },
    { id: "l8", food: "f_patata", qty: 1200, unit: "g", cost: 129, bought: "2026-11-18", expires: "2026-12-15", loc: "Despensa" },
    { id: "l9", food: "f_platano", qty: 360, unit: "g", cost: 199, bought: "2026-11-22", expires: "2026-11-29", loc: "Frutero" },
  ];
  const measurements = [];
  let w = 82.6;
  for (let k = 0; k < 22; k++) {
    const date = addDays("2026-06-25", k * 7);
    w = w - 0.16 + (r() - 0.5) * 0.5;
    measurements.push({ metric: "weight", date, value: Math.round(w * 10) / 10, unit: "kg", method: "Báscula", estimated: false });
    if (k % 4 === 0) measurements.push({ metric: "waist", date, value: Math.round((91 - k * 0.22 + (r() - 0.5)) * 10) / 10, unit: "cm", method: "Cinta métrica", estimated: false });
    if (k % 4 === 2) measurements.push({ metric: "body_fat", date, value: Math.round((21.5 - k * 0.09 + (r() - 0.5) * 0.6) * 10) / 10, unit: "%", method: "Fórmula US Navy", estimated: true });
  }
  const profile = { name: (typeof PROFILE !== "undefined" && PROFILE?.name) || "Alex", birth: "1995-04-12", height: 178, weight: measurements.filter((x) => x.metric === "weight").at(-1).value, target: 76, sex: "Hombre", activity: "Moderada (3–4 días/semana)", goal: "Pérdida de grasa manteniendo músculo", prefs: "Mediterránea, alta en proteína", allergies: "Ninguna", notes: "" };
  const nutritionTargets = { kcal: 2300, p: 150, c: 240, f: 75, fib: 30 };
  return { accounts, categories, tx, valuations, budgets, buckets, strategies, activeStrategy: "st_base", wealthStrategy, foods, recipes, meals, planStart, planWeeks: 4, plan, photos: { ...DEFAULT_PHOTOS }, _v: 6, inventory, measurements, profile, nutritionTargets, ai: { endpoint: "http://localhost:11434", model: "llama3.1:8b", temperature: 0.2, status: "unknown", readOnly: true }, settings: { currency: "EUR", lang: "es-ES", tz: "Europe/Madrid" }, demo: true };
}

/* Otto vacío: sin movimientos, comidas, mediciones ni cuentas de ejemplo. Se quedan el catálogo de alimentos, recetas y categorías */
function buildEmpty() {
  const b = buildDemo();
  return { ...b, accounts: [], tx: [], valuations: [], budgets: [], meals: [], inventory: [], measurements: [], goals: [], demo: false };
}

/* ---------- economía ---------- */
const Econ = {
  effects(t) { // devuelve [[cuenta, delta]]
    switch (t.kind) {
      case "income": return [[t.account, t.amount]];
      case "expense": return [[t.account, -t.amount]];
      case "extraordinary": return [[t.account, (t.sign || -1) * t.amount]];
      default: return [[t.account, -t.amount], [t.to, t.amount]]; // transfer, saving, investment, debt
    }
  },
  isIncome: (t) => t.kind === "income" || (t.kind === "extraordinary" && t.sign > 0),
  isExpense: (t) => t.kind === "expense" || (t.kind === "extraordinary" && t.sign < 0),
  balance(S, accId, upTo = "9999") {
    const a = S.accounts.find((x) => x.id === accId);
    let b = a.opening;
    for (const t of S.tx) if (t.date <= upTo) for (const [acc, d] of this.effects(t)) if (acc === accId) b += d;
    return b;
  },
  latestValuation(S, accId, upTo = "9999") {
    const v = S.valuations.filter((x) => x.account === accId && x.date <= upTo).sort((a, b) => b.date.localeCompare(a.date))[0];
    return v ? v.value : null;
  },
  value(S, acc, upTo) { // valor de mercado si hay valoración; si no, saldo contable
    const bal = this.balance(S, acc.id, upTo);
    if (acc.kind === "investment" || acc.kind === "other") { const v = this.latestValuation(S, acc.id, upTo); if (v != null) return v; }
    return bal;
  },
  netWorth(S, upTo) { return sum(S.accounts, (a) => this.value(S, a, upTo)); },
  byKind(S, upTo) { const o = { liquid: 0, savings: 0, investment: 0, other: 0, liability: 0 }; for (const a of S.accounts) o[a.kind] += this.value(S, a, upTo); return o; },
  monthTotals(S, k) {
    const t = S.tx.filter((x) => monthKey(x.date) === k);
    const income = sum(t.filter(this.isIncome), (x) => x.amount), expense = sum(t.filter(this.isExpense), (x) => x.amount);
    const saved = sum(t.filter((x) => x.kind === "saving"), (x) => x.amount), invested = sum(t.filter((x) => x.kind === "investment"), (x) => x.amount);
    return { income, expense, net: income - expense, saved, invested };
  },
  months(S) { return [...new Set(S.tx.map((t) => monthKey(t.date)))].sort(); },
  rootCat(S, id) { let c = S.categories.find((x) => x.id === id); while (c && c.parent) c = S.categories.find((x) => x.id === c.parent); return c; },
  catName(S, id) { const c = S.categories.find((x) => x.id === id); return c ? c.name : "—"; },
  spentByRoot(S, k) { const o = {}; for (const t of S.tx) if (monthKey(t.date) === k && this.isExpense(t)) { const r = this.rootCat(S, t.cat); if (r) o[r.id] = (o[r.id] || 0) + t.amount; } return o; },
  bucketActuals(S, k) { // reparto real de los ingresos del mes en las partidas de la estrategia
    const out = {}; for (const b of S.buckets) out[b.id] = 0;
    for (const t of S.tx) {
      if (monthKey(t.date) !== k) continue;
      let key = null;
      if (["saving", "investment", "debt"].includes(t.kind)) key = t.kind;
      else if (this.isExpense(t)) key = this.rootCat(S, t.cat)?.id;
      if (!key) continue;
      const b = S.buckets.find((x) => x.map.includes(key)); if (b) out[b.id] += t.amount;
    }
    return out;
  },
  netWorthSeries(S, step = "month") {
    const months = this.months(S);
    if (step === "month") return months.map((k) => ({ x: monthLabel(k), date: k + "-28", y: this.netWorth(S, k === monthKey(TODAY) ? TODAY : k + "-31") }));
    if (step === "quarter") return months.filter((k) => [3, 6, 9, 12].includes(+k.slice(5)) || k === monthKey(TODAY)).map((k) => ({ x: "T" + Math.ceil(+k.slice(5) / 3) + " " + k.slice(2, 4), y: this.netWorth(S, k + "-31") }));
    if (step === "year") return ["2025", "2026"].map((yy) => ({ x: yy, y: this.netWorth(S, yy === "2026" ? TODAY : yy + "-12-31") }));
    const days = step === "week" ? 7 : 1, n = step === "week" ? 16 : 30, out = [];
    for (let i = n - 1; i >= 0; i--) { const d = addDays(TODAY, -i * days); out.push({ x: dateLabel(d), y: this.netWorth(S, d) }); }
    return out;
  },
};
/* distribución: normalizar a 10000 pb conservando proporciones y cuadrando el redondeo */
function normalizeBp(targets) {
  const keys = Object.keys(targets), total = sum(keys, (k) => targets[k]);
  if (!total) return Object.fromEntries(keys.map((k, i) => [k, i === 0 ? 10000 : 0]));
  const raw = keys.map((k) => (targets[k] * 10000) / total), fl = raw.map(Math.floor);
  let rest = 10000 - sum(fl);
  raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { fl[i]++; rest--; } });
  return Object.fromEntries(keys.map((k, i) => [k, fl[i]]));
}
/* simulador: aportación mensual con rentabilidad y crecimiento de aportación; inflación aparte */
function simulate({ initial, monthly, annualReturn, inflation, growth, years }) {
  const pts = []; let cap = initial, contributed = initial, m = monthly;
  pts.push({ year: 0, contributed, value: cap, real: cap });
  for (let yv = 1; yv <= years; yv++) {
    for (let k = 0; k < 12; k++) { cap = cap * (1 + annualReturn / 12) + m; contributed += m; }
    m = m * (1 + growth);
    pts.push({ year: yv, contributed: Math.round(contributed), value: Math.round(cap), real: Math.round(cap / Math.pow(1 + inflation, yv)) });
  }
  return pts;
}

/* ---------- nutrición ---------- */
const Nutri = {
  KEYS: ["kcal", "p", "c", "f", "sf", "fib", "sug", "na"],
  food(S, id) { return S.foods.find((f) => f.id === id); },
  ofFood(S, id, grams) { const f = this.food(S, id), k = grams / 100, o = {}; for (const n of this.KEYS) o[n] = f[n] * k; o.cost = Math.round((f.priceKg * grams) / 1000); o.grams = grams; return o; },
  add(a, b) { const o = { ...a }; for (const k of [...this.KEYS, "cost", "grams"]) o[k] = (a[k] || 0) + (b[k] || 0); return o; },
  zero() { const o = { cost: 0, grams: 0 }; for (const k of this.KEYS) o[k] = 0; return o; },
  recipe(S, id) {
    const r = S.recipes.find((x) => x.id === id); let t = this.zero();
    for (const [fid, g] of r.items) t = this.add(t, this.ofFood(S, fid, g));
    const per = {}; for (const k of [...this.KEYS, "cost", "grams"]) per[k] = t[k] / r.servings;
    return { total: t, per, r };
  },
  item(S, it) { if (it.recipe) { const { per } = this.recipe(S, it.recipe); const o = {}; for (const k in per) o[k] = per[k] * it.qty; return o; } return this.ofFood(S, it.food, it.qty); },
  meal(S, m) { const t = m.items.reduce((t, it) => this.add(t, this.item(S, it)), this.zero()); if (m.out) { t.kcal += m.out.kcal || 0; t.cost += m.out.amount || 0; } return t; },
  day(S, date) { return S.meals.filter((m) => m.date === date).reduce((t, m) => this.add(t, this.meal(S, m)), this.zero()); },
  stock(S, fid) { return sum(S.inventory.filter((l) => l.food === fid), (l) => l.qty); },
  SLOTS: ["Desayuno", "Comida", "Cena"],
  /* plantilla de 4 semanas: rota desayunos, comidas y cenas; cada semana desplaza la rotación para variar */
  defaultPlan(start, weeks = 4) {
    const B = ["r_aguacate", "r_avena", "r_tostada", "r_queso"], L = ["r_pasta_verde", "r_lentejas", "r_pollo", "r_garbanzo", "r_pasta", "r_salmon", "r_lentejas"], D = ["r_entrecot", "r_tortilla", "r_merluza", "r_crema", "r_revuelto", "r_salmon", "r_merluza"], plan = {};
    for (let k = 0; k < weeks * 7; k++) { const d = addDays(start, k), w = Math.floor(k / 7), i = k % 7; plan[d + "|Desayuno"] = [B[(i + w) % B.length]]; plan[d + "|Comida"] = [L[(i + w * 2) % L.length]]; plan[d + "|Cena"] = [D[(i + w * 3) % D.length]]; }
    return plan;
  },
  planned(S, date, slot) { return (S.plan[date + "|" + slot] || [])[0] || null; },
  mealAt(S, date, slot) { return S.meals.find((m) => m.date === date && m.slot === slot) || null; },
  /* lo registrado o, si no hay registro, lo planificado */
  dayPlanned(S, date) { let t = this.zero(); for (const s of this.SLOTS) { const m = this.mealAt(S, date, s); if (m) t = this.add(t, this.meal(S, m)); else { const rid = this.planned(S, date, s); if (rid) t = this.add(t, this.recipe(S, rid).per); } } return t; },
  /* gramos por alimento que pide el plan en los próximos días, sin las comidas ya consumidas o hechas fuera */
  planNeeds(S, from = TODAY, days = 7) {
    const need = {};
    for (const key in S.plan) {
      const [d, s] = key.split("|"), m = this.mealAt(S, d, s); if (d < from || d >= addDays(from, days) || (m && (m.consumed || m.out))) continue;
      for (const rid of S.plan[key]) { const r = S.recipes.find((x) => x.id === rid); if (r) for (const [fid, g] of r.items) need[fid] = (need[fid] || 0) + g / r.servings; }
    }
    return need;
  },
  planCost(S, from, days) { let c = 0; for (const key in S.plan) { const d = key.split("|")[0]; if (d >= from && d < addDays(from, days)) for (const rid of S.plan[key]) c += this.recipe(S, rid).per.cost; } return c; },
};

/* ---------- gráficos SVG ---------- */
const Chart = {
  _n: 0,
  niceTicks(min, max, n = 4) {
    if (min === max) { max = min + 1; }
    const span = max - min, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), err = step0 / mag;
    const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, t = [];
    for (let v = lo; v <= hi + step / 2; v += step) t.push(v);
    return t;
  },
  /* series: [{name, color, values:[number|null], style:'solid'|'dash'|'dot', area:bool}] ; labels: [x] */
  line(labels, series, o = {}) {
    const W = 640, H = o.h || 220, L = o.left ?? 56, R = 12, T = 12, B = 26, id = "ch" + ++this._n;
    const all = series.flatMap((s) => s.values).filter((v) => v != null);
    let mn = o.min ?? Math.min(...all), mx = Math.max(...all);
    if (o.zero) mn = Math.min(0, mn);
    const pad = (mx - mn) * 0.08 || 1; if (!o.zero && o.min == null) mn -= pad; mx += pad;
    const ticks = this.niceTicks(mn, mx, 4), y0 = ticks[0], y1 = ticks.at(-1);
    const X = (i) => L + (labels.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (labels.length - 1));
    const Y = (v) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
    const fy = o.fy || ((v) => v);
    let g = `<g>${ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--border)" stroke-width="1"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end" font-size="11" fill="var(--faint)">${esc(fy(t))}</text>`).join("")}</g>`;
    const every = Math.ceil(labels.length / (o.maxLabels || 8));
    g += labels.map((l, i) => (i % every === 0 || i === labels.length - 1) ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--faint)">${esc(l)}</text>` : "").join("");
    for (const s of series) {
      const pts = s.values.map((v, i) => v == null ? null : [X(i), Y(v)]);
      const segs = []; let cur = [];
      pts.forEach((p) => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } }); if (cur.length) segs.push(cur);
      for (const seg of segs) {
        const d = seg.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
        if (s.area) g += `<path d="${d}L${seg.at(-1)[0]} ${Y(Math.max(y0, 0))}L${seg[0][0]} ${Y(Math.max(y0, 0))}Z" fill="${s.color}" opacity="${s.style === "dot" ? 0.07 : 0.1}"/>`;
        g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2}" stroke-linejoin="round" stroke-linecap="round" ${s.style === "dash" ? 'stroke-dasharray="6 5"' : s.style === "dot" ? 'stroke-dasharray="1.5 4"' : ""}/>`;
      }
      const lastI = s.values.map((v, i) => v == null ? -1 : i).filter((i) => i >= 0).at(-1);
      if (lastI != null && !o.noEnd) g += `<circle cx="${X(lastI)}" cy="${Y(s.values[lastI])}" r="3.5" fill="${s.color}" stroke="var(--surface)" stroke-width="2"/>`;
    }
    if (o.watermark) g += `<text x="${W - R - 4}" y="${T + 14}" text-anchor="end" font-size="11" font-weight="600" letter-spacing="1.5" fill="var(--demo-fg)" opacity=".55">DEMO</text>`;
    g += `<line class="hov" x1="0" x2="0" y1="${T}" y2="${H - B}" stroke="var(--border-strong)" stroke-dasharray="3 3" visibility="hidden"/>`;
    const cols = labels.map((_, i) => { const x0 = i === 0 ? L : (X(i - 1) + X(i)) / 2, x1 = i === labels.length - 1 ? W - R : (X(i) + X(i + 1)) / 2; return `<rect data-i="${i}" data-x="${X(i)}" x="${x0}" y="${T}" width="${Math.max(1, x1 - x0)}" height="${H - T - B}" fill="transparent"/>`; }).join("");
    this._reg[id] = { labels, series, fmt: o.ft || fy, H, W };
    return `<div class="chart" data-chart="${id}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "Gráfico")}">${g}<g class="cols">${cols}</g></svg><div class="tip"></div></div>`;
  },
  /* barras agrupadas: groups [{label, values:[...]}], series meta [{name,color}] */
  bars(labels, series, o = {}) {
    const W = 640, H = o.h || 220, L = o.left ?? 56, R = 12, T = 12, B = 26, id = "ch" + ++this._n;
    const all = series.flatMap((s) => s.values);
    const ticks = this.niceTicks(Math.min(0, ...all), Math.max(...all), 4), y0 = ticks[0], y1 = ticks.at(-1);
    const Y = (v) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
    const bw = (W - L - R) / labels.length, gw = bw * 0.7, sw = gw / series.length;
    const fy = o.fy || ((v) => v);
    let g = ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--border)"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end" font-size="11" fill="var(--faint)">${esc(fy(t))}</text>`).join("");
    const every = Math.ceil(labels.length / (o.maxLabels || 12));
    labels.forEach((l, i) => {
      series.forEach((s, j) => { const v = s.values[i], x = L + i * bw + (bw - gw) / 2 + j * sw; g += `<rect x="${x + 1}" y="${Math.min(Y(v), Y(0))}" width="${Math.max(1, sw - 2)}" height="${Math.abs(Y(v) - Y(0))}" rx="2" fill="${s.color}" ${s.opacity ? `opacity="${s.opacity}"` : ""}/>`; });
      if (i % every === 0) g += `<text x="${L + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--faint)">${esc(l)}</text>`;
    });
    if (o.watermark) g += `<text x="${W - R - 4}" y="${T + 14}" text-anchor="end" font-size="11" font-weight="600" letter-spacing="1.5" fill="var(--demo-fg)" opacity=".55">DEMO</text>`;
    g += `<line class="hov" x1="0" x2="0" y1="${T}" y2="${H - B}" stroke="var(--border-strong)" stroke-dasharray="3 3" visibility="hidden"/>`;
    const cols = labels.map((_, i) => `<rect data-i="${i}" data-x="${L + i * bw + bw / 2}" x="${L + i * bw}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"/>`).join("");
    this._reg[id] = { labels, series, fmt: o.ft || fy, H, W };
    return `<div class="chart" data-chart="${id}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "Gráfico de barras")}">${g}<g class="cols">${cols}</g></svg><div class="tip"></div></div>`;
  },
  donut(parts, o = {}) {
    const size = o.size || 150, r = size / 2 - 10, c = size / 2, tot = sum(parts, (p) => p.value) || 1;
    let a = -Math.PI / 2, g = "";
    for (const p of parts) {
      const da = (p.value / tot) * Math.PI * 2; if (da <= 0) continue;
      const x1 = c + r * Math.cos(a), y1 = c + r * Math.sin(a), x2 = c + r * Math.cos(a + da - 0.001), y2 = c + r * Math.sin(a + da - 0.001);
      g += `<path d="M${x1} ${y1}A${r} ${r} 0 ${da > Math.PI ? 1 : 0} 1 ${x2} ${y2}" stroke="${p.color}" stroke-width="16" fill="none"><title>${esc(p.name)}: ${esc(p.label || "")}</title></path>`;
      a += da;
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(o.aria || "Distribución")}">${g}<text x="${c}" y="${c - 2}" text-anchor="middle" font-size="15" font-weight="650" fill="var(--text)">${esc(o.center || "")}</text><text x="${c}" y="${c + 15}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${esc(o.sub || "")}</text></svg>`;
  },
  ring(value, target, color, label, unit) {
    const s = 76, r = 30, c = s / 2, f = clamp(value / target, 0, 1), C = 2 * Math.PI * r;
    return `<div class="ring"><svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" role="img" aria-label="${esc(label)}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="7"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C * f} ${C}" transform="rotate(-90 ${c} ${c})"/><text x="${c}" y="${c + 4}" text-anchor="middle" font-size="12" font-weight="650" fill="var(--text)">${Math.round((value / target) * 100)}%</text></svg><b class="num">${Fmt.num(value)} / ${Fmt.num(target)} ${unit}</b>${esc(label)}</div>`;
  },
  _reg: {},
  bind(root) {
    root.querySelectorAll(".chart").forEach((el) => {
      const meta = this._reg[el.dataset.chart]; if (!meta) return;
      const svg = el.querySelector("svg"), tip = el.querySelector(".tip"), hov = svg.querySelector(".hov");
      svg.querySelectorAll(".cols rect").forEach((rc) => {
        rc.addEventListener("mouseenter", () => {
          const i = +rc.dataset.i, x = +rc.dataset.x, box = svg.getBoundingClientRect(), k = box.width / meta.W;
          hov.setAttribute("x1", x); hov.setAttribute("x2", x); hov.setAttribute("visibility", "visible");
          tip.innerHTML = `<b>${esc(meta.labels[i])}</b>` + meta.series.filter((s) => s.values[i] != null).map((s) => `<div><span class="sw" style="background:${s.color}"></span>${esc(s.name)}: <b class="num">${esc(meta.fmt(s.values[i]))}</b></div>`).join("");
          tip.style.left = clamp(x * k, 80, box.width - 80) + "px"; tip.style.top = "20px"; tip.classList.add("on");
        });
      });
      svg.addEventListener("mouseleave", () => { tip.classList.remove("on"); hov.setAttribute("visibility", "hidden"); });
    });
  },
};
