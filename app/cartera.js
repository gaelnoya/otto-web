/* ================= Finanzas › Cartera de inversión =================
   Análisis, simulación y seguimiento manual. Otto NUNCA compra, vende ni mueve dinero.
   Datos: incluidos (fecha de consulta 29-11-2026) + "Actualizar datos" (INE y BCE, públicos, sin cuenta). */

const pc = (v, d = 1) => Fmt.num(v, d) + " %";
const INV_SRC = {
  ine: ["INE · IPC, variación anual, serie IPC290750", "https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/IPC290750?nult=13"],
  dfr: ["BCE · Tipo de la facilidad de depósito", "https://data.ecb.europa.eu/data/datasets/FM/FM.B.U2.EUR.4F.KR.DFR.LEV"],
  es10: ["BCE · Rendimiento de la deuda española a 10 años", "https://data.ecb.europa.eu/data/datasets/IRS/IRS.M.ES.L.L40.CI.0000.EUR.N.Z"],
  tesoro: ["Tesoro Público · Resultado de las últimas subastas de Letras", "https://www.tesoro.es/deuda-publica/subastas/resultado-ultimas-subastas/letras-del-tesoro"],
  damo: ["A. Damodaran (NYU Stern) · Historical Returns 1928–2025, actualizado en enero de 2026", "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html"],
  fgd: ["Fondo de Garantía de Depósitos", "https://www.fgd.es/"],
  aeat: ["Agencia Tributaria · Base imponible del ahorro", "https://sede.agenciatributaria.gob.es/"],
};

/* Datos incluidos. Consultados el 29-11-2026. */
const INV_DATA = {
  at: "2026-11-29",
  ipcLast: { y: 2026, m: 11, v: 4.1, prov: true, src: "ine" },
  ipcPrev: { y: 2026, m: 10, v: 4.9 },
  dfr: { d: "2026-09-16", v: 2.5, src: "dfr" },
  es10: { p: "2026-10", v: 4.066, src: "es10" },
  letras: { "3m": [2.652, "10-11-2026"], "6m": [2.822, "03-11-2026"], "9m": [2.936, "10-11-2026"], "12m": [3.045, "03-11-2026"] },
  /* IPC España, variación anual en diciembre (INE) */
  ipcDec: { 1976: 19.8, 1977: 26.4, 1978: 16.5, 1979: 15.6, 1980: 15.2, 1981: 14.4, 1982: 14, 1983: 12.2, 1984: 9, 1985: 8.2, 1986: 8.3, 1987: 4.6, 1988: 5.8, 1989: 6.9, 1990: 6.5, 1991: 5.5, 1992: 5.3, 1993: 4.9, 1994: 4.3, 1995: 4.3, 1996: 3.2, 1997: 2, 1998: 1.4, 1999: 2.9, 2000: 4, 2001: 2.7, 2002: 4, 2003: 2.6, 2004: 3.2, 2005: 3.7, 2006: 2.7, 2007: 4.2, 2008: 1.4, 2009: 0.8, 2010: 3, 2011: 2.4, 2012: 2.9, 2013: 0.3, 2014: -1, 2015: 0, 2016: 1.6, 2017: 1.1, 2018: 1.2, 2019: 0.8, 2020: -0.5, 2021: 6.5, 2022: 5.7, 2023: 3.1, 2024: 2.8, 2025: 2.9 },
  /* Damodaran: año → [S&P 500 con dividendos, Letras EE. UU. 3 meses, Bono EE. UU. 10 años], % nominal en dólares */
  us: "1928:43.81/3.08/0.84 1929:-8.3/3.16/4.2 1930:-25.12/4.55/4.54 1931:-43.84/2.31/-2.56 1932:-8.64/1.07/8.79 1933:49.98/0.96/1.86 1934:-1.19/0.28/7.96 1935:46.74/0.17/4.47 1936:31.94/0.17/5.02 1937:-35.34/0.28/1.38 1938:29.28/0.07/4.21 1939:-1.1/0.05/4.41 1940:-10.67/0.04/5.4 1941:-12.77/0.13/-2.02 1942:19.17/0.34/2.29 1943:25.06/0.38/2.49 1944:19.03/0.38/2.58 1945:35.82/0.38/3.8 1946:-8.43/0.38/3.13 1947:5.2/0.6/0.92 1948:5.7/1.05/1.95 1949:18.3/1.12/4.66 1950:30.81/1.2/0.43 1951:23.68/1.52/-0.3 1952:18.15/1.72/2.27 1953:-1.21/1.89/4.14 1954:52.56/0.94/3.29 1955:32.6/1.72/-1.34 1956:7.44/2.62/-2.26 1957:-10.46/3.22/6.8 1958:43.72/1.77/-2.1 1959:12.06/3.39/-2.65 1960:0.34/2.87/11.64 1961:26.64/2.35/2.06 1962:-8.81/2.77/5.69 1963:22.61/3.16/1.68 1964:16.42/3.55/3.73 1965:12.4/3.95/0.72 1966:-9.97/4.86/2.91 1967:23.8/4.29/-1.58 1968:10.81/5.34/3.27 1969:-8.24/6.67/-5.01 1970:3.56/6.39/16.75 1971:14.22/4.33/9.79 1972:18.76/4.06/2.82 1973:-14.31/7.04/3.66 1974:-25.9/7.85/1.99 1975:37/5.79/3.61 1976:23.83/4.98/15.98 1977:-6.98/5.26/1.29 1978:6.51/7.18/-0.78 1979:18.52/10.05/0.67 1980:31.74/11.39/-2.99 1981:-4.7/14.04/8.2 1982:20.42/11.09/32.81 1983:22.34/8.95/3.2 1984:6.15/9.92/13.73 1985:31.24/7.72/25.71 1986:18.49/6.15/24.28 1987:5.81/5.96/-4.96 1988:16.54/6.89/8.22 1989:31.48/8.39/17.69 1990:-3.06/7.75/6.24 1991:30.23/5.54/15 1992:7.49/3.51/9.36 1993:9.97/3.07/14.21 1994:1.33/4.37/-8.04 1995:37.2/5.66/23.48 1996:22.68/5.15/1.43 1997:33.1/5.2/9.94 1998:28.34/4.91/14.92 1999:20.89/4.78/-8.25 2000:-9.03/6/16.66 2001:-11.85/3.48/5.57 2002:-21.97/1.64/15.12 2003:28.36/1.03/0.38 2004:10.74/1.4/4.49 2005:4.83/3.22/2.87 2006:15.61/4.85/1.96 2007:5.48/4.48/10.21 2008:-36.55/1.4/20.1 2009:25.94/0.15/-11.12 2010:14.82/0.14/8.46 2011:2.1/0.05/16.04 2012:15.89/0.09/2.97 2013:32.15/0.06/-9.1 2014:13.52/0.03/10.75 2015:1.38/0.05/1.28 2016:11.77/0.32/0.69 2017:21.61/0.95/2.8 2018:-4.23/1.97/-0.02 2019:31.21/2.11/9.64 2020:18.02/0.36/11.33 2021:28.47/0.04/-4.42 2022:-18.04/2.09/-17.83 2023:26.06/5.28/3.88 2024:24.88/5.18/-1.64 2025:17.78/4.21/7.8",
};

const Inv = (() => {
  const US = Object.fromEntries(INV_DATA.us.split(" ").map((s) => { const [y, r] = s.split(":"); return [+y, r.split("/").map(Number)]; }));
  /* estadísticas de una serie anual de rentabilidades en % */
  function stats(rs) {
    let v = 1, peak = 1, mdd = 0, uw = 0, maxUw = 0;
    for (const r of rs) { v *= 1 + r / 100; if (v >= peak) { peak = v; uw = 0; } else { uw++; maxUw = Math.max(maxUw, uw); } mdd = Math.min(mdd, v / peak - 1); }
    const n = rs.length, mean = rs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(rs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
    return { cagr: (Math.pow(v, 1 / n) - 1) * 100, sd, worst: Math.min(...rs), best: Math.max(...rs), neg: rs.filter((r) => r < 0).length, n, mdd: mdd * 100, maxUw };
  }
  const yrs = (a, b) => Object.keys(US).map(Number).filter((y) => y >= a && y <= b);
  const col = (i, a, b) => yrs(a, b).map((y) => US[y][i]);
  const mix = (a, b, w = 0.6) => yrs(a, b).map((y) => w * US[y][0] + (1 - w) * US[y][2]);
  const ipc = (a, b) => Object.entries(INV_DATA.ipcDec).filter(([y]) => +y >= a && +y <= b).map(([, v]) => v);
  const H = {
    sp: [stats(col(0, 1928, 2025)), stats(col(0, 2000, 2025))],
    bill: [stats(col(1, 1928, 2025)), stats(col(1, 2000, 2025))],
    bond: [stats(col(2, 1928, 2025)), stats(col(2, 2000, 2025))],
    mix: [stats(mix(1928, 2025)), stats(mix(2000, 2025))],
    ipc: [stats(ipc(1976, 2025)), stats(ipc(2000, 2025))],
  };
  return { US, stats, H };
})();

/* Siete opciones. sc = hipótesis de rentabilidad nominal anual BRUTA [desfavorable, central, favorable];
   shock = rentabilidad del primer año en el escenario desfavorable; fee = coste anual típico en %. */
const INV_OPTS = [
  { id: "cuenta", name: "Cuenta remunerada", short: "Cuenta", color: "var(--g1)", risk: 1, sc: [1, 2, 3], shock: null, fee: 0, yearlyTax: true, liqDays: 0,
    what: "Una cuenta corriente o de ahorro que paga intereses. El dinero sigue siendo tuyo y está disponible siempre.",
    loss: "Muy bajo en euros: el Fondo de Garantía de Depósitos cubre hasta 100.000 € por titular y entidad. Sí pierde poder de compra si la inflación supera al interés.",
    vol: "Ninguna: el saldo no oscila. El banco puede bajar el tipo cuando quiera.",
    dd: "0 % en euros. En 2021 y 2022, con la inflación al 6,5 % y al 5,7 %, perdió poder de compra.",
    horizon: "Desde hoy. Es el sitio del fondo de emergencia.", liq: "Inmediata.", div: "Una sola entidad. Euros.",
    cost: "Normalmente ninguna comisión. Revisa condiciones: nómina, saldo máximo, tipo promocional temporal.",
    tax: "Los intereses tributan cada año en la base del ahorro (19 % a 30 %), con retención del 19 % al cobrarlos.",
    ref: () => [`≈ ${pc(invLive().dfr.v, 2)} o menos`, "Estimado", "Suelen pagar cerca o por debajo del tipo de depósito del BCE.", "dfr"], srcs: ["dfr", "fgd"] },
  { id: "deposito", name: "Depósito a plazo", short: "Depósito", color: "var(--g2)", risk: 1, sc: [1, 2, 3], shock: null, fee: 0, yearlyTax: true, liqDays: 365,
    what: "Dejas una cantidad fija a un plazo (3, 6, 12 meses…) y el banco te paga un interés fijo al final.",
    loss: "Muy bajo en euros, con la misma garantía de 100.000 €. Pierde poder de compra si la inflación supera al tipo.",
    vol: "Ninguna. Sabes de antemano cuánto cobrarás.",
    dd: "0 % en euros. Si sacas el dinero antes puede haber penalización.",
    horizon: "El plazo del depósito, normalmente de 3 meses a 2 años.", liq: "Baja hasta el vencimiento; cancelar antes suele costar parte de los intereses.", div: "Una sola entidad. Euros.",
    cost: "Sin comisiones habituales; la penalización por cancelar es el coste real.",
    tax: "Intereses en la base del ahorro (19 % a 30 %), con retención del 19 %.",
    ref: () => [`≈ ${pc(invLive().dfr.v - 0.5, 2)} a ${pc(invLive().dfr.v + 0.25, 2)}`, "Estimado", "Rango orientativo alrededor del tipo del BCE; cada banco fija el suyo.", "dfr"], srcs: ["dfr", "fgd"] },
  { id: "monetario", name: "Fondo monetario", short: "Monetario", color: "var(--info)", risk: 2, sc: [1, 2.25, 3.25], shock: null, fee: 0.2, yearlyTax: false, liqDays: 3,
    what: "Un fondo que invierte en deuda a muy corto plazo (días o meses) de gobiernos y empresas solventes. Su rentabilidad sigue al tipo del BCE.",
    loss: "Bajo, pero no cero: no tiene garantía del FGD. En momentos extremos puede bajar ligeramente.",
    vol: "Muy baja.",
    dd: "Muy pequeñas; en 2022, con tipos negativos que subían, algunos tuvieron rentabilidades ligeramente negativas.",
    horizon: "Desde unos meses.", liq: "Alta: reembolso en 1 a 3 días hábiles.", div: "Muchos emisores, normalmente de la zona euro.",
    cost: "Gastos anuales típicos de 0,1 % a 0,4 %; algunos bancos cobran custodia.",
    tax: "Las ganancias tributan solo al vender. Si es un fondo (no un ETF), puedes traspasarlo a otro fondo sin pagar impuestos.",
    ref: () => [`≈ ${pc(invLive().dfr.v - 0.2, 2)}`, "Estimado", "Tipo del BCE menos costes típicos.", "dfr"], srcs: ["dfr"] },
  { id: "letras", name: "Letras del Tesoro", short: "Letras", color: "var(--g3)", risk: 1, sc: [1, 2.25, 3.25], shock: null, fee: 0, yearlyTax: true, liqDays: 365,
    what: "Deuda del Estado español a 3, 6, 9 o 12 meses. Compras por debajo de 1.000 € y cobras 1.000 € al vencer.",
    loss: "Muy bajo si llegas al vencimiento: depende de que el Estado pague. Si vendes antes, el precio puede ser algo menor.",
    vol: "Baja si se mantienen hasta el vencimiento.",
    dd: "Prácticamente nulas al vencimiento. El riesgo es de reinversión: al renovar, el tipo puede ser menor.",
    horizon: "De 3 a 12 meses, renovando.", liq: "Media: se pueden vender antes en el mercado secundario, con un coste.", div: "Un solo emisor: el Reino de España.",
    cost: "Sin comisiones comprando directamente en el Tesoro o el Banco de España; los bancos pueden cobrar.",
    tax: "La diferencia entre lo pagado y lo cobrado tributa en la base del ahorro (19 % a 30 %), sin retención.",
    ref: () => [`${pc(INV_DATA.letras["12m"][0], 3)} a 12 meses`, "Real", `Tipo medio de la subasta del ${INV_DATA.letras["12m"][1]}. 3 meses: ${pc(INV_DATA.letras["3m"][0], 3)}.`, "tesoro"], srcs: ["tesoro"] },
  { id: "bonos", name: "Deuda pública a largo plazo", short: "Bonos largos", color: "var(--nutrition)", risk: 3, sc: [0, 3, 4.5], shock: -15, fee: 0.2, yearlyTax: false, liqDays: 3, hist: "bond",
    what: "Bonos y obligaciones del Estado a 5, 10 o más años, directamente o a través de un fondo de renta fija.",
    loss: "Medio si vendes antes del vencimiento: cuando suben los tipos, baja el precio de los bonos que ya tienes.",
    vol: "Media. Cuanto más largo el plazo, más se mueve el precio.",
    dd: "En 2022, el bono de EE. UU. a 10 años perdió un 17,8 % en un año (dato real, Damodaran).",
    horizon: "Al menos tantos años como la duración del bono o del fondo.", liq: "Alta en fondos (1 a 3 días); en bonos sueltos, vendiendo en mercado.", div: "Un emisor (un bono) o muchos (un fondo). Eurozona o global.",
    cost: "Fondos indexados de renta fija: 0,1 % a 0,3 % al año.",
    tax: "Cupones cada año y ganancia al vender, en la base del ahorro. Los fondos se pueden traspasar sin impuestos.",
    ref: () => [`${pc(invLive().es10.v, 2)} a 10 años`, "Real", `Rendimiento de la deuda española a 10 años, ${invLive().es10.p}.`, "es10"], srcs: ["es10", "damo"] },
  { id: "mixta", name: "Cartera mixta global 60/40", short: "Mixta 60/40", color: "var(--physical)", risk: 4, sc: [1.5, 4.5, 6.5], shock: -30, fee: 0.3, yearlyTax: false, liqDays: 3, hist: "mix",
    what: "60 % en acciones de todo el mundo y 40 % en bonos, con fondos indexados o un fondo mixto. Se reequilibra una vez al año.",
    loss: "Medio-alto: puedes perder dinero, sobre todo a menos de 5 años.",
    vol: "Media. Los bonos amortiguan parte de las caídas de las acciones, pero no siempre (en 2022 cayeron los dos).",
    dd: `Peor año de una 60/40 de EE. UU. desde 1928: ${pc(Inv.H.mix[0].worst, 1)} (cálculo con datos anuales de Damodaran).`,
    horizon: "5 años o más.", liq: "Alta: reembolso en 1 a 3 días.", div: "Miles de empresas y emisores de muchos países, según los fondos.",
    cost: "Con fondos indexados, 0,15 % a 0,4 % al año; un fondo mixto de banco puede costar 1 % a 2 %, y eso pesa mucho a largo plazo.",
    tax: "Solo al vender. Los fondos se traspasan sin impuestos; los ETF no.",
    ref: () => [`${pc(Inv.H.mix[0].cagr, 1)} al año, 1928–2025`, "Real", "Histórico de una 60/40 de EE. UU., en dólares y antes de costes. El pasado no garantiza el futuro.", "damo"], srcs: ["damo"] },
  { id: "acciones", name: "Acciones con un índice (S&P 500 o mundial)", short: "Acciones", color: "var(--neg)", risk: 5, sc: [2, 6, 9], shock: -45, fee: 0.2, yearlyTax: false, liqDays: 3, hist: "sp",
    what: "El S&P 500 es un índice: una lista de unas 500 grandes empresas de EE. UU. No se compra directamente; se compra un fondo indexado o un ETF que lo copia. Un índice mundial (MSCI World o ACWI) reparte más entre países.",
    loss: "Alto. No es una inversión segura ni garantizada: puede perder una parte grande durante años.",
    vol: `Alta: la oscilación típica anual del S&P 500 desde 1928 es de ±${Fmt.num(Inv.H.sp[0].sd, 0)} puntos.`,
    dd: `Peor año desde 1928: ${pc(Inv.H.sp[0].worst, 1)} (1931); en 2008, ${pc(-36.55, 1)}. Dentro de un año las caídas fueron aún mayores. Datos reales en dólares, Damodaran.`,
    horizon: "10 años o más, y aun así sin garantía.", liq: "Alta: 1 a 3 días, pero vender en una caída fija la pérdida.", div: "S&P 500: solo EE. UU. y en dólares, muy concentrado en tecnológicas. Un índice mundial diversifica más.",
    cost: "Fondos indexados y ETF: 0,05 % a 0,3 % al año. Para un inversor en euros, el tipo de cambio euro-dólar también suma o resta.",
    tax: "Solo al vender. Los fondos indexados se traspasan sin impuestos; los ETF no.",
    ref: () => [`${pc(Inv.H.sp[0].cagr, 1)} al año, 1928–2025`, "Real", `Histórico del S&P 500 con dividendos, en dólares y antes de costes. Desde 2000: ${pc(Inv.H.sp[1].cagr, 1)}. El pasado no garantiza el futuro.`, "damo"], srcs: ["damo"] },
];
const INV_INFL = [4, 2.5, 2]; /* inflación por escenario: desfavorable, central, favorable */
const INV_GOALS = { colchon: "Tener un colchón para imprevistos", proteger: "Proteger mis ahorros de la inflación", casa: "Ahorrar para algo concreto (casa, coche, estudios)", jubilacion: "Jubilación o largo plazo", otro: "Otro" };

const invOpt = (id) => INV_OPTS.find((o) => o.id === id);
function invState() {
  if (!S.invest) S.invest = { profile: null, positions: [], live: null };
  S.invest.positions = S.invest.positions || [];
  return S.invest;
}
/* datos vigentes: los de "Actualizar datos" si existen; si no, los incluidos */
function invLive() {
  const L = S.invest?.live || {};
  return { ipc: L.ipc || INV_DATA.ipcLast, dfr: L.dfr || INV_DATA.dfr, es10: L.es10 || INV_DATA.es10, at: L.at || null, err: L.err || null };
}
function invAvgExpense() {
  const ms = Econ.months(S).slice(-7, -1);
  return ms.length ? sum(ms, (k) => Econ.monthTotals(S, k).expense) / ms.length : 0;
}
function invDefaults() {
  const k = Econ.byKind(S, TODAY);
  return { amount: Math.round((k.savings + k.investment) / 100) || 5000, monthly: 200, horizon: 10, goal: "proteger", tol: 20, emTarget: 6, debt: false, saved: false };
}

/* Impuesto del ahorro (tramos estatales + autonómicos generales vigentes en 2026) sobre una ganancia en céntimos */
function invTax(g) {
  if (g <= 0) return 0;
  const T = [[600000, 0.19], [5000000, 0.21], [20000000, 0.23], [30000000, 0.27], [Infinity, 0.3]];
  let t = 0, prev = 0;
  for (const [lim, r] of T) { if (g > prev) t += (Math.min(g, lim) - prev) * r; prev = lim; }
  return Math.round(t);
}

/* Simulación anual. weights: {optId: 0..1}. Devuelve los tres escenarios. Importes en céntimos. */
function invSimulate(weights, { amount, monthly, horizon }) {
  const ids = Object.keys(weights).filter((k) => weights[k] > 0);
  return [0, 1, 2].map((s) => {
    let v = amount * 100, paid = v, defl = 1, minReal = Infinity, yearTax = 0;
    const pts = [{ y: 0, value: v, real: v, paid }];
    for (let y = 1; y <= horizon; y++) {
      let r = 0;
      for (const id of ids) {
        const o = invOpt(id), w = weights[id];
        let ry = (s === 0 && y === 1 && o.shock != null ? o.shock : o.sc[s]) - o.fee;
        if (o.yearlyTax && ry > 0) ry *= 0.81; /* aproximación: 19 % cada año sobre los intereses */
        r += w * ry;
      }
      const add = monthly * 1200;
      const gain = v * (r / 100) + add * (r / 200);
      v = v + gain + add; paid += add; defl *= 1 + INV_INFL[s] / 100;
      pts.push({ y, value: Math.round(v), real: Math.round(v / defl), paid, r });
      minReal = Math.min(minReal, v / defl);
    }
    const deferred = sum(ids, (id) => (invOpt(id).yearlyTax ? 0 : weights[id]));
    const tax = invTax(Math.round((v - paid) * deferred));
    const last = pts.at(-1);
    return { s, pts, value: last.value, real: last.real, paid, tax, netReal: Math.round((v - tax) / defl), firstYear: pts[1]?.r ?? 0, worstDrop: Math.round(amount * 100 * Math.min(0, pts[1]?.r ?? 0) / 100) };
  });
}

/* Propuesta por reglas. Nunca nombra productos concretos. */
function invPropose(p) {
  const k = Econ.byKind(S, TODAY), exp = invAvgExpense(), cash = k.liquid + k.savings;
  const months = exp ? cash / exp : 0, steps = [], cons = [];
  if (p.debt) steps.push(["Antes de invertir, paga deudas caras", "Una tarjeta revolving o un préstamo personal suelen costar más del 7 % al año. Amortizarlos es una «rentabilidad» segura que ninguna inversión garantiza."]);
  const emNeed = Math.max(0, Math.round(exp * p.emTarget - cash));
  if (months < p.emTarget) steps.push([`Completa tu fondo de emergencia (${p.emTarget} meses)`, `Con tus movimientos, tus gastos medios son ${Fmt.money0(exp)} al mes y tienes ${Fmt.money0(cash)} en cuentas y ahorro: ${Fmt.num(months, 1)} meses. Te faltan unos ${Fmt.money0(emNeed)}, mejor en una cuenta remunerada o un depósito corto.`]);
  else steps.push(["Tu fondo de emergencia está cubierto", `Tienes ${Fmt.num(months, 1)} meses de gastos en cuentas y ahorro (objetivo ${p.emTarget}). Lo que propongo abajo es para el dinero que no vas a necesitar en ${p.horizon} ${p.horizon === 1 ? "año" : "años"}.`]);
  /* parte en acciones según plazo y caída tolerada */
  const byTol = { 10: 20, 20: 40, 35: 60, 50: 80 }[p.tol] ?? 40;
  let eq = p.horizon < 2 ? 0 : p.horizon < 7 ? Math.min(30, byTol) : byTol;
  if (p.goal === "colchon") eq = 0;
  if (p.goal === "casa" && p.horizon < 7) eq = Math.min(eq, 20);
  const w = {};
  if (eq === 0) { w.cuenta = 0.3; w.letras = 0.4; w.monetario = 0.3; }
  else {
    const rest = 1 - eq / 100;
    w.acciones = eq / 100;
    if (p.horizon >= 7) { w.bonos = rest * 0.6; w.monetario = rest * 0.4; } else { w.letras = rest * 0.5; w.monetario = rest * 0.3; w.bonos = rest * 0.2; }
  }
  const shock = sum(Object.keys(w), (id) => w[id] * (invOpt(id).shock ?? 0));
  const why = eq === 0
    ? `Con ${p.horizon < 2 ? "menos de 2 años de plazo" : "el objetivo de colchón"}, una caída de las acciones podría pillarte justo cuando necesites el dinero. Por eso todo va a productos sin apenas oscilación.`
    : `Con ${p.horizon} años de plazo y una caída tolerada del ${p.tol} %, propongo un ${eq} % en acciones de un índice mundial (más diversificado que solo el S&P 500) y el resto en renta fija para amortiguar.`;
  cons.push(`En un año muy malo, esta mezcla podría caer en torno a un ${Fmt.num(Math.abs(shock), 0)} % (hipótesis del escenario desfavorable), es decir, unos ${Fmt.money0(Math.round(p.amount * Math.abs(shock)))} sobre ${Fmt.money0(p.amount * 100)}.`);
  if (eq > 0) cons.push("Las acciones pueden pasar años por debajo de lo invertido. Desde 1928 el S&P 500 tuvo " + Inv.H.sp[0].neg + " años negativos de " + Inv.H.sp[0].n + ".");
  if (eq === 0) cons.push("Sin acciones, a largo plazo es probable que ganes poco más que la inflación, o incluso menos si sube como en 2021 y 2022.");
  cons.push("Si eliges fondos de banco con comisiones del 1 % al 2 %, gran parte de la rentabilidad se va en costes. Compara siempre el gasto anual total.");
  if (w.bonos) cons.push("Los bonos largos también caen cuando suben los tipos, como en 2022.");
  return { steps, w, eq, why, cons, months, exp, cash, shock };
}

/* ---------- vista ---------- */
let cvTab = null;
function ecoCartera() {
  const I = invState(), p = I.profile || invDefaults();
  if (!cvTab) cvTab = I.profile?.saved ? "propuesta" : "perfil";
  const tabs = [["perfil", "Tu perfil"], ["comparar", "Comparar opciones"], ["simular", "Simular"], ["propuesta", "Lo que encaja contigo"], ["posiciones", "Mis posiciones"], ["datos", "Datos y fuentes"]];
  const L = invLive();
  const top = P("c12", `<div class="hstack" style="justify-content:space-between;gap:12px"><div class="seg" style="flex-wrap:wrap">${tabs.map(([k, l]) => `<button class="${cvTab === k ? "on" : ""}" data-act="invTab" data-v="${k}">${l}</button>`).join("")}</div>
    <div class="hstack" style="gap:8px"><span class="faint" style="font-size:12px">${L.at ? "Datos actualizados " + invWhen(L.at) : "Datos incluidos del " + INV_DATA.at.split("-").reverse().join("-")}</span><button class="btn sm" data-act="invRefresh">Actualizar datos</button></div></div>
    <div class="note warn" style="font-size:12.5px">Otto analiza y simula; no es asesoramiento financiero regulado, no compra, no vende y no mueve dinero. Ninguna inversión con acciones es segura ni está garantizada, y las rentabilidades pasadas no garantizan las futuras.</div>`);
  const body = { perfil: () => invProfileView(p), comparar: invCompareView, simular: () => invSimView(p), propuesta: () => invProposalView(p), posiciones: invPositionsView, datos: invDataView }[cvTab]();
  return `<div class="bento">${top}${body}</div>`;
}
function invWhen(iso) { const d = new Date(iso); return isNaN(d) ? iso : d.toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
const invBadge = (t) => `<span class="pill ${t === "Real" ? "pos" : t === "Estimado" ? "warn" : "proj"}" style="font-size:11px">${t}</span>`;
const invSrcLink = (k) => `<a href="${INV_SRC[k][1]}" target="_blank" rel="noopener" class="faint" style="font-size:11.5px">${esc(INV_SRC[k][0])}</a>`;
const invRisk = (n) => `<span aria-label="Riesgo ${n} de 5" title="Riesgo ${n} de 5" style="letter-spacing:2px;white-space:nowrap">${[1, 2, 3, 4, 5].map((i) => `<span style="color:${i <= n ? (n >= 4 ? "var(--neg)" : n === 3 ? "var(--warn)" : "var(--pos)") : "var(--line-2)"}">●</span>`).join("")}</span>`;

function invProfileView(p) {
  const k = Econ.byKind(S, TODAY), exp = invAvgExpense();
  const num = (id, label, v, step, unit, hint) => `<div class="field"><label for="inv_${id}">${label}</label><div class="hstack" style="flex-wrap:nowrap;gap:6px"><input class="input num" type="number" min="0" step="${step}" id="inv_${id}" data-inv="${id}" value="${v}"><span class="faint">${unit}</span></div>${hint ? `<span class="faint" style="font-size:11.5px">${hint}</span>` : ""}</div>`;
  const sel = (id, label, v, opts) => `<div class="field"><label for="inv_${id}">${label}</label><select class="input" id="inv_${id}" data-inv="${id}">${opts.map(([k2, l]) => `<option value="${k2}" ${String(v) === String(k2) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`;
  return `${P("c8", `${PH("Antes de recomendarte nada", "", "wallet")}
    <p class="muted" style="margin:0">Estas respuestas cambian lo que Otto te propone. Se guardan solo en tu perfil (y en tu nube cifrada si la tienes activa).</p>
    <div class="bento" style="gap:12px">
      <div class="c6">${sel("goal", "¿Para qué es este dinero?", p.goal, Object.entries(INV_GOALS))}</div>
      <div class="c6">${num("horizon", "¿Cuándo podrías necesitarlo?", p.horizon, 1, "años", "Si no lo sabes, pon el plazo más corto posible.")}</div>
      <div class="c6">${num("amount", "Cantidad que quieres invertir", p.amount, 100, "€", `Ahorro e inversión que ya tienes en Otto: ${Fmt.money0(k.savings + k.investment)}`)}</div>
      <div class="c6">${num("monthly", "Aportación mensual", p.monthly, 10, "€/mes", "Lo que podrías añadir cada mes sin tocar tu colchón.")}</div>
      <div class="c6">${sel("tol", "Si tu inversión cayera, ¿hasta dónde aguantarías sin vender?", p.tol, [[10, "Hasta un 10 % (por ejemplo 1.000 € de 10.000 €)"], [20, "Hasta un 20 %"], [35, "Hasta un 35 %"], [50, "Hasta un 50 % sin vender"]])}</div>
      <div class="c6">${sel("emTarget", "Fondo de emergencia que quieres tener", p.emTarget, [[3, "3 meses de gastos"], [6, "6 meses de gastos"], [9, "9 meses de gastos"], [12, "12 meses de gastos"]])}</div>
      <div class="c12"><label class="hstack" style="gap:8px"><input type="checkbox" data-inv="debt" ${p.debt ? "checked" : ""}> Tengo deudas caras (tarjeta revolving, préstamo personal por encima del 7 %)</label></div>
    </div>
    <div class="hstack"><button class="btn primary" data-act="invSaveProfile">Guardar y ver lo que encaja</button></div>`)}
  ${P("c4", `${PH("Lo que Otto ya sabe")}
    ${stat("Gastos medios al mes", Fmt.money0(exp), "últimos 6 meses cerrados, de tus movimientos")}
    ${stat("En cuentas y ahorro", Fmt.money0(k.liquid + k.savings), exp ? Fmt.num((k.liquid + k.savings) / exp, 1) + " meses de gastos" : "")}
    ${stat("Ya invertido", Fmt.money0(k.investment), "según Patrimonio")}
    <div class="faint" style="font-size:12px">Nada de esto sale de Otto.</div>`)}`;
}

function invCompareView() {
  const rows = INV_OPTS.map((o) => { const [v, t] = o.ref(); return `<tr><td><b style="font-weight:600">${esc(o.name)}</b></td><td>${invRisk(o.risk)}</td><td class="muted">${esc(o.horizon.split(".")[0])}</td><td class="muted">${esc(o.liq.split(":")[0].split(";")[0].replace(/\.$/, ""))}</td><td class="r num">${o.fee ? "≈ " + pc(o.fee, 1) : "≈ 0 %"}</td><td class="num">${esc(v)} ${invBadge(t)}</td></tr>`; }).join("");
  const cards = INV_OPTS.map((o) => { const [v, t, note, src] = o.ref(); const F = (l, x) => `<div><div class="faint" style="font-size:11.5px;text-transform:uppercase;letter-spacing:.04em">${l}</div><div style="font-size:13px">${esc(x)}</div></div>`;
    return P("c6", `${PH(esc(o.name), invRisk(o.risk))}<div class="muted" style="font-size:13px">${esc(o.what)}</div>
      <div class="hstack" style="gap:8px;align-items:baseline"><b class="num" style="font-size:20px">${esc(v)}</b>${invBadge(t)}</div><div class="faint" style="font-size:12px">${esc(note)} ${invSrcLink(src)}</div>
      <details><summary class="muted" style="cursor:pointer;font-size:13px">Riesgo, caídas, plazo, costes e impuestos</summary><div class="vstack" style="gap:8px;margin-top:8px">
      ${F("Riesgo de pérdida", o.loss)}${F("Volatilidad", o.vol)}${F("Caídas", o.dd)}${F("Horizonte", o.horizon)}${F("Liquidez", o.liq)}${F("Diversificación y zona", o.div)}${F("Comisiones y costes", o.cost)}${F("Impuestos (España)", o.tax)}
      ${F("Hipótesis de Otto (nominal al año, antes de costes)", `Desfavorable ${pc(o.sc[0])}${o.shock != null ? ` con ${pc(o.shock, 0)} el primer año` : ""} · central ${pc(o.sc[1], 2)} · favorable ${pc(o.sc[2], 2)}`)}
      <div class="hstack" style="gap:10px">${o.srcs.map(invSrcLink).join("")}</div></div></details>`); }).join("");
  return `${P("c12", `${PH("Las siete opciones de un vistazo", `<span class="pill">Riesgo de 1 a 5</span>`)}
    <div class="table-wrap"><table><thead><tr><th>Opción</th><th>Riesgo</th><th>Horizonte</th><th>Liquidez</th><th class="r">Coste/año</th><th>Referencia</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="faint" style="font-size:12px"><b>Real</b>: dato publicado por la fuente. <b>Estimado</b>: aproximación de Otto a partir de un dato real. <b>Proyección</b>: hipótesis sobre el futuro. Un índice (S&P 500, MSCI World) no se compra: se compra un fondo o ETF que lo replica, con sus propios costes.</div>`)}${cards}`;
}

let invSimSel = "propuesta";
function invSimView(p) {
  const pr = invPropose(p);
  const weights = invSimSel === "propuesta" ? pr.w : { [invSimSel]: 1 };
  const R = invSimulate(weights, p), names = ["Desfavorable", "Central", "Favorable"], cols = ["var(--neg)", "var(--g3)", "var(--pos)"];
  const opts = [["propuesta", "La mezcla que encaja contigo"], ...INV_OPTS.map((o) => [o.id, o.name])];
  const hyp = invSimSel === "propuesta" ? "Mezcla: " + Object.entries(pr.w).map(([id, w]) => `${invOpt(id).short} ${Fmt.num(w * 100, 0)} %`).join(", ") : (() => { const o = invOpt(invSimSel); return `${o.name}: ${pc(o.sc[0])}${o.shock != null ? ` (primer año ${pc(o.shock, 0)})` : ""} / ${pc(o.sc[1], 2)} / ${pc(o.sc[2], 2)} nominal, menos ${pc(o.fee, 1)} de costes`; })();
  const first = R[0].pts[1];
  return `${P("c8 r2", `${PH(`Qué podría pasar en ${p.horizon} ${p.horizon === 1 ? "año" : "años"}, en euros de hoy`, `<span class="pill proj">Proyección, no garantía</span>`)}
    <div class="field" style="max-width:420px"><label for="invSimSel">Qué simular</label><select class="input" id="invSimSel">${opts.map(([k, l]) => `<option value="${k}" ${invSimSel === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>
    ${Viz.line(R[1].pts.map((x) => "Año " + x.y), [...R.map((r, i) => ({ name: names[i], color: cols[i], values: r.pts.map((x) => x.real), style: i === 1 ? "dot" : "dash", width: i === 1 ? 2.5 : 1.5 })), { name: "Aportado", color: "var(--faint)", values: R[1].pts.map((x) => x.paid), area: true }], { fy: (v) => Fmt.money0(v), zero: true, maxLabels: 6 })}
    <div class="legend">${names.map((n, i) => `<span><i class="${i === 1 ? "dot" : "dash"}" style="--c:${cols[i]}"></i>${n}</span>`).join("")}<span><i class="box" style="--c:var(--faint)"></i>Lo que aportas</span></div>
    <div class="table-wrap"><table><thead><tr><th>Escenario</th><th class="r">Valor final</th><th class="r">En € de hoy</th><th class="r">Impuestos</th><th class="r">Neto, € de hoy</th></tr></thead><tbody>
    ${R.map((r, i) => `<tr><td style="white-space:nowrap"><span class="swatch" style="background:${cols[i]}"></span> ${names[i]}</td><td class="r num">${Fmt.money0(r.value)}</td><td class="r num">${Fmt.money0(r.real)}</td><td class="r num muted">${r.tax ? "−" + Fmt.money0(r.tax) : "—"}</td><td class="r num" style="font-weight:600">${Fmt.money0(r.netReal)}</td></tr>`).join("")}</tbody></table></div><div class="faint num" style="font-size:12px">Aportas en total ${Fmt.money0(R[1].paid)} (${Fmt.money0(p.amount * 100)} al empezar y ${Fmt.money0(p.monthly * 100)} al mes).</div>
    ${first && first.r < 0 ? `<div class="note warn">En el escenario desfavorable, el primer año la cartera bajaría un ${Fmt.num(Math.abs(first.r), 0)} %: unos ${Fmt.money0(Math.abs(R[0].worstDrop))} sobre ${Fmt.money0(p.amount * 100)}. Mantenerse sin vender es lo que más cuesta.</div>` : ""}`)}
  ${P("c4", `${PH("Hipótesis de esta simulación")}
    <div class="muted" style="font-size:13px">${esc(hyp)}.</div>
    <div class="vstack" style="gap:6px;font-size:13px">
      <div><b>Desfavorable</b>: inflación del ${pc(INV_INFL[0], 0)} al año, rentabilidades bajas y, si hay acciones o bonos largos, una caída fuerte el primer año.</div>
      <div><b>Central</b>: inflación del ${pc(INV_INFL[1], 1)} y rentabilidades moderadas, por debajo de la media histórica de las acciones.</div>
      <div><b>Favorable</b>: inflación del ${pc(INV_INFL[2], 0)} y rentabilidades algo mejores.</div></div>
    <div class="faint" style="font-size:12px">Cantidad inicial ${Fmt.money0(p.amount * 100)}, ${Fmt.money0(p.monthly * 100)} al mes (cámbialo en Tu perfil). Cuentas, depósitos y Letras: 19 % de impuestos cada año sobre los intereses (aproximación). Fondos: tramos del ahorro (19 % a 30 %) sobre la ganancia al vender todo al final. Simplificado: no incluye el efecto del tipo de cambio ni la crisis concreta que llegue.</div>`)}
  ${P("c4", `${PH("Cómo leerlo")}<div class="muted" style="font-size:13px">«En euros de hoy» descuenta la inflación: es lo que podrías comprar con ese dinero a precios actuales. Si la línea queda por debajo de «Lo que aportas», habrías perdido poder de compra.</div>`)}`;
}

function invProposalView(p) {
  if (!invState().profile?.saved) return P("c12", `${PH("Primero, cuéntame tu situación")}<div class="muted">Para proponerte algo necesito tu plazo, tu objetivo y cuánta caída aguantarías. Son seis preguntas.</div><div class="hstack"><button class="btn primary" data-act="invTab" data-v="perfil">Responder</button></div>`);
  const pr = invPropose(p), seg = Object.entries(pr.w);
  const R = invSimulate(pr.w, p);
  return `${P("c7", `${PH("Lo que encaja contigo", `<span class="pill">${esc(INV_GOALS[p.goal])}</span>`, "wallet")}
    <ol class="vstack" style="gap:10px;margin:0;padding-left:20px">${pr.steps.map(([t, d]) => `<li><b>${esc(t)}</b><div class="muted" style="font-size:13px">${esc(d)}</div></li>`).join("")}
    <li><b>Para el dinero a ${p.horizon} ${p.horizon === 1 ? "año" : "años"}: ${pr.eq ? pr.eq + " % acciones y " + (100 - pr.eq) + " % renta fija y liquidez" : "solo liquidez y renta fija corta"}</b><div class="muted" style="font-size:13px">${esc(pr.why)}</div></li></ol>
    <div style="display:flex;height:16px;border-radius:99px;overflow:hidden;gap:3px">${seg.map(([id, w]) => `<span style="flex:${w};background:${invOpt(id).color}" data-tip="${esc(`<b>${invOpt(id).name}</b><div class="num">${Fmt.num(w * 100, 0)} %</div>`)}"></span>`).join("")}</div>
    <div class="legend">${seg.map(([id, w]) => `<span><i class="box" style="--c:${invOpt(id).color}"></i>${esc(invOpt(id).short)} ${Fmt.num(w * 100, 0)} %</span>`).join("")}</div>
    <div class="hstack"><button class="btn sm" data-act="invSimProp">Simular esta mezcla</button><button class="btn sm ghost" data-act="invTab" data-v="perfil">Cambiar mis respuestas</button></div>`)}
  ${P("c5", `${PH("Inconvenientes que debes conocer")}<ul class="vstack" style="gap:8px;margin:0;padding-left:18px;font-size:13px">${pr.cons.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
    <div class="bento" style="gap:10px">${["Desfavorable", "Central", "Favorable"].map((n, i) => `<div class="c4">${stat(n, Fmt.money0(R[i].netReal), "neto, euros de hoy")}</div>`).join("")}</div>
    <div class="faint" style="font-size:12px">Proyecciones con las hipótesis de «Simular». No es una recomendación de ningún producto concreto ni asesoramiento regulado. Antes de contratar, lee el documento de datos fundamentales (DFI) del fondo y compara su gasto anual.</div>`)}`;
}

function invPositionsView() {
  const I = invState(), ps = I.positions;
  const inv = sum(ps, (x) => x.invested), val = sum(ps, (x) => x.value), g = val - inv;
  const byKind = {}; ps.forEach((x) => (byKind[x.kind] = (byKind[x.kind] || 0) + x.value));
  const pr = I.profile?.saved ? invPropose(I.profile) : null;
  return `${P("c8", `${PH("Mis posiciones", `<button class="btn sm primary" data-act="invPosNew">+ Posición</button>`)}
    <div class="muted" style="font-size:13px">Seguimiento manual: apuntas lo que tienes y lo actualizas cuando quieras. Otto no se conecta a tu banco ni a tu bróker y no guarda contraseñas.</div>
    ${ps.length ? `<div class="table-wrap"><table><thead><tr><th>Nombre</th><th>Tipo</th><th class="r">Invertido</th><th class="r">Valor</th><th class="r">Resultado</th><th>Actualizado</th><th></th></tr></thead><tbody>
    ${ps.map((x) => { const d = x.value - x.invested; return `<tr><td>${esc(x.name)}${x.note ? `<div class="faint" style="font-size:11.5px">${esc(x.note)}</div>` : ""}</td><td><span class="pill">${esc(invOpt(x.kind)?.short || "Otro")}</span></td><td class="r num">${Fmt.money0(x.invested)}</td><td class="r num">${Fmt.money0(x.value)}</td><td class="r num ${d >= 0 ? "pos" : "neg"}">${d >= 0 ? "+" : "−"}${Fmt.money0(Math.abs(d))}${x.invested ? ` <span class="faint">(${Fmt.num((d / x.invested) * 100, 1)} %)</span>` : ""}</td><td class="num muted">${dateLabel(x.date)} ${x.date.slice(2, 4)}</td><td><div class="row-actions"><button class="icon-btn" data-act="invPosEdit" data-id="${x.id}">Editar</button><button class="icon-btn" data-act="invPosDel" data-id="${x.id}">Eliminar</button></div></td></tr>`; }).join("")}
    </tbody></table></div>` : `<div class="empty">Aún no has apuntado ninguna posición</div>`}`)}
  ${P("c4", `${PH("Resumen")}${stat("Valor actual", Fmt.money0(val), "según tus últimas actualizaciones")}${stat("Invertido", Fmt.money0(inv))}${stat("Resultado", (g >= 0 ? "+" : "−") + Fmt.money0(Math.abs(g)), inv ? Fmt.num((g / inv) * 100, 1) + " % sin contar inflación ni impuestos" : "", g >= 0 ? "pos" : "neg")}
    ${pr && val ? `<h3 style="margin:6px 0 0">Tu reparto frente a la propuesta</h3>${INV_OPTS.filter((o) => byKind[o.id] || pr.w[o.id]).map((o) => `<div class="hstack" style="justify-content:space-between;font-size:13px"><span><span class="swatch" style="background:${o.color}"></span> ${esc(o.short)}</span><span class="num">${Fmt.num(((byKind[o.id] || 0) / val) * 100, 0)} % <span class="faint">/ ${Fmt.num((pr.w[o.id] || 0) * 100, 0)} %</span></span></div>`).join("")}<div class="faint" style="font-size:12px">Tienes / propuesta. Reequilibrar es decisión tuya.</div>` : ""}`)}`;
}

function invDataView() {
  const L = invLive(), H = Inv.H;
  const hrow = (l, a, b) => `<tr><td>${l}</td><td class="r num">${pc(a.cagr, 1)}</td><td class="r num">${pc(b.cagr, 1)}</td><td class="r num">±${Fmt.num(a.sd, 1)}</td><td class="r num neg-txt">${pc(a.worst, 1)}</td><td class="r num neg-txt">${pc(a.mdd, 0)}</td><td class="r num">${a.neg} de ${a.n}</td></tr>`;
  return `${P("c6", `${PH("Datos de hoy")}
    <div class="vstack" style="gap:10px">
    ${[["Inflación en España (IPC anual)", `${pc(L.ipc.v, 1)} · ${MONTHS[L.ipc.m - 1]} ${L.ipc.y}${L.ipc.prov ? " (adelantado)" : ""}`, "Real", "ine"], ["Tipo de depósito del BCE", `${pc(L.dfr.v, 2)} desde el ${L.dfr.d.split("-").reverse().join("-")}`, "Real", "dfr"], ["Deuda española a 10 años", `${pc(L.es10.v, 3)} · ${L.es10.p}`, "Real", "es10"], ["Letras del Tesoro a 12 meses", `${pc(INV_DATA.letras["12m"][0], 3)} · subasta del ${INV_DATA.letras["12m"][1]}`, "Real", "tesoro"]].map(([l, v, t, s]) => `<div class="vstack" style="gap:2px"><div class="hstack" style="justify-content:space-between"><span>${l}</span><span class="hstack" style="gap:6px"><b class="num">${v}</b>${invBadge(t)}</span></div>${invSrcLink(s)}</div>`).join("")}
    </div>
    <div class="faint" style="font-size:12px">${L.at ? "Inflación, BCE y deuda a 10 años actualizados " + invWhen(L.at) + "." : "Datos incluidos en esta versión, consultados el 29-11-2026."} Letras: incluidas en la versión, consultadas el 29-11-2026 (el Tesoro no permite leerlas directamente desde la app).${L.err ? ` <span class="neg-txt">Última actualización fallida: ${esc(L.err)}</span>` : ""}</div>
    <div class="note" style="font-size:12.5px"><b>Qué sale de Otto al pulsar «Actualizar datos»:</b> solo tres peticiones públicas al INE y al BCE que dicen qué serie quieres leer. Ellos ven tu dirección IP, como al abrir cualquier web. No se envía nada de tu perfil, tus cantidades ni tus posiciones.</div>`)}
  ${P("c6", `${PH("Inflación en España", `<span class="pill pos">Real</span>`)}
    ${Viz.line(Object.keys(INV_DATA.ipcDec).filter((y) => y >= 1990), [{ name: "IPC diciembre", color: "var(--warn)", values: Object.entries(INV_DATA.ipcDec).filter(([y]) => y >= 1990).map(([, v]) => v * 100), area: true }], { fy: (v) => Fmt.num(v / 100, 1) + " %", h: 170, maxLabels: 6 })}
    <div class="muted" style="font-size:13px">Media anual 1976–2025: ${pc(H.ipc[0].cagr, 1)}. Desde 2000: ${pc(H.ipc[1].cagr, 1)}. Con un ${pc(H.ipc[1].cagr, 1)} al año, el dinero parado pierde aproximadamente la mitad de su poder de compra en ${Math.round(Math.log(2) / Math.log(1 + H.ipc[1].cagr / 100))} años.</div>${invSrcLink("ine")}`)}
  ${P("c12", `${PH("Lo que pasó en EE. UU. desde 1928", `<span class="pill pos">Real</span>`)}
    <div class="table-wrap"><table><thead><tr><th>Activo (en dólares, antes de costes)</th><th class="r">Media anual 1928–2025</th><th class="r">Desde 2000</th><th class="r">Oscilación típica</th><th class="r">Peor año</th><th class="r">Peor caída acumulada*</th><th class="r">Años negativos</th></tr></thead><tbody>
    ${hrow("S&P 500 con dividendos", H.sp[0], H.sp[1])}${hrow("Mixta 60/40 (S&P 500 y bono a 10 años)", H.mix[0], H.mix[1])}${hrow("Bono del Tesoro a 10 años", H.bond[0], H.bond[1])}${hrow("Letras del Tesoro a 3 meses", H.bill[0], H.bill[1])}
    </tbody></table></div>
    <div class="faint" style="font-size:12px">*Con datos de fin de año; dentro del año las caídas fueron mayores. Rentabilidades nominales en dólares: para un inversor en euros hay que sumar o restar el tipo de cambio y comparar con la inflación española de arriba. El pasado no garantiza el futuro. ${invSrcLink("damo")}</div>`)}`;
}

function invPosModal(x) {
  const e = x || { name: "", kind: "acciones", invested: 0, value: 0, date: TODAY, note: "" };
  modal(x ? "Editar posición" : "Nueva posición", `<div class="vstack" style="gap:12px">
    <div class="field"><label for="ipName">Nombre</label><input class="input" id="ipName" value="${esc(e.name)}" placeholder="Por ejemplo, Fondo indexado mundial"></div>
    <div class="field"><label for="ipKind">Tipo</label><select class="input" id="ipKind">${INV_OPTS.map((o) => `<option value="${o.id}" ${o.id === e.kind ? "selected" : ""}>${esc(o.name)}</option>`).join("")}<option value="otro" ${e.kind === "otro" ? "selected" : ""}>Otro</option></select></div>
    <div class="hstack" style="gap:12px;flex-wrap:nowrap"><div class="field" style="flex:1"><label for="ipInv">Invertido (€)</label><input class="input num" type="number" step="0.01" min="0" id="ipInv" value="${(e.invested / 100).toFixed(2)}"></div><div class="field" style="flex:1"><label for="ipVal">Valor actual (€)</label><input class="input num" type="number" step="0.01" min="0" id="ipVal" value="${(e.value / 100).toFixed(2)}"></div></div>
    <div class="field"><label for="ipDate">Fecha del valor</label><input class="input" type="date" id="ipDate" value="${e.date}"></div>
    <div class="field"><label for="ipNote">Nota (opcional)</label><input class="input" id="ipNote" value="${esc(e.note)}" placeholder="Entidad, ISIN, lo que te ayude"></div>
    <div class="faint" style="font-size:12px">No pongas aquí contraseñas ni claves de acceso.</div><div id="ipErr"></div></div>`,
    `<button class="btn ghost" data-act="close">Cancelar</button><button class="btn primary" data-act="invPosSave" data-id="${x ? x.id : ""}">Guardar</button>`);
}

async function invRefresh() {
  const I = invState(), live = { ...(I.live || {}) }, errs = [];
  const csvLast = (t) => { const L = t.trim().split("\n"), h = L[0].split(","), r = L.at(-1).split(","); return { p: r[h.indexOf("TIME_PERIOD")], v: +r[h.indexOf("OBS_VALUE")] }; };
  const get = (u) => fetch(u, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r; });
  await Promise.all([
    get("https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/IPC290750?nult=1").then((r) => r.json()).then((j) => { const d = j.Data.at(-1); if (!isFinite(d.Valor)) throw 0; live.ipc = { y: d.Anyo, m: d.FK_Periodo, v: d.Valor, prov: d.FK_TipoDato === 3 }; }).catch(() => errs.push("INE")),
    get("https://data-api.ecb.europa.eu/service/data/FM/B.U2.EUR.4F.KR.DFR.LEV?lastNObservations=1&format=csvdata").then((r) => r.text()).then((t) => { const x = csvLast(t); if (!isFinite(x.v)) throw 0; live.dfr = { d: x.p, v: x.v }; }).catch(() => errs.push("BCE tipo de depósito")),
    get("https://data-api.ecb.europa.eu/service/data/IRS/M.ES.L.L40.CI.0000.EUR.N.Z?lastNObservations=1&format=csvdata").then((r) => r.text()).then((t) => { const x = csvLast(t); if (!isFinite(x.v)) throw 0; live.es10 = { p: x.p, v: x.v }; }).catch(() => errs.push("BCE deuda a 10 años")),
  ]);
  live.err = errs.length ? (navigator.onLine === false ? "sin conexión" : "no respondió " + errs.join(", ")) : null;
  if (errs.length < 3) live.at = new Date().toISOString();
  I.live = live; save(); render();
  toast(errs.length === 3 ? (navigator.onLine === false ? "Sin conexión: sigues con los datos guardados" : "No se pudieron leer los datos: sigues con los guardados") : errs.length ? "Datos actualizados en parte; " + live.err : "Datos actualizados con el INE y el BCE");
}

function invReadProfile() {
  const I = invState(), p = { ...(I.profile || invDefaults()) };
  document.querySelectorAll("[data-inv]").forEach((el) => { const k = el.dataset.inv; p[k] = el.type === "checkbox" ? el.checked : ["goal"].includes(k) ? el.value : Math.max(0, +el.value || 0); });
  p.horizon = Math.max(1, Math.min(50, Math.round(p.horizon)));
  return p;
}
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "invSimSel") { invSimSel = t.value; const y = window.scrollY; render(); window.scrollTo(0, y); }
});

const INV_ACT = {
  invTab: (el) => { cvTab = el.dataset.v; render(); },
  invSaveProfile: () => { const I = invState(); I.profile = { ...invReadProfile(), saved: true }; cvTab = "propuesta"; commit("Perfil inversor guardado"); window.scrollTo(0, 0); },
  invSimProp: () => { invSimSel = "propuesta"; cvTab = "simular"; render(); },
  invRefresh: (el) => { el.disabled = true; el.textContent = "Actualizando…"; invRefresh(); },
  invPosNew: () => invPosModal(null),
  invPosEdit: (el) => invPosModal(invState().positions.find((x) => x.id === el.dataset.id)),
  invPosDel: (el) => { const I = invState(), x = I.positions.find((p) => p.id === el.dataset.id); if (!x) return; I.positions = I.positions.filter((p) => p !== x); commit("Posición eliminada"); },
  invPosSave: (el) => {
    const I = invState(), name = $("#ipName").value.trim();
    if (!name) { $("#ipErr").innerHTML = `<div class="note warn">Ponle un nombre.</div>`; return; }
    const d = { name, kind: $("#ipKind").value, invested: Math.round((+$("#ipInv").value || 0) * 100), value: Math.round((+$("#ipVal").value || 0) * 100), date: $("#ipDate").value || TODAY, note: $("#ipNote").value.trim() };
    const x = el.dataset.id && I.positions.find((p) => p.id === el.dataset.id);
    if (x) Object.assign(x, d); else I.positions.push({ id: "ip" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...d });
    closeModal(); commit(x ? "Posición actualizada" : "Posición añadida");
  },
};
