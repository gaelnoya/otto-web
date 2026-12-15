/* PERSONAL OS · viz.js — visualizaciones "graphic first" del prototipo.
   Todas usan tokens de tema, se animan solo al entrar o al cambiar de valor y
   exponen la cifra exacta en un tooltip (data-tip). */
"use strict";

const Viz = {
  n: 0,
  uid() { return "v" + ++this.n; },
  W: 640,

  /* curva suave (Catmull-Rom → Bézier) */
  smooth(pts) {
    if (pts.length < 2) return "";
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = 0.18;
      const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t], c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  },
  axis(ticks, Y, L, R, fy) { return ticks.map((t) => `<line x1="${L}" x2="${this.W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" stroke-dasharray="3 5"/><text x="${L - 10}" y="${Y(t) + 4}" text-anchor="end" font-size="11" fill="var(--faint)">${esc(fy(t))}</text>`).join(""); },
  xlabels(labels, X, H, max = 8) { const every = Math.ceil(labels.length / max); return labels.map((l, i) => (i % every === 0 || i === labels.length - 1) ? `<text x="${X(i)}" y="${H - 4}" text-anchor="middle" font-size="11" fill="var(--faint)">${esc(l)}</text>` : "").join(""); },

  /* líneas/áreas suaves. series: {name, color, values, style:'solid'|'dash'|'dot', area, grad} */
  line(labels, series, o = {}) {
    const W = this.W, H = o.h || 240, L = o.left ?? 58, R = o.right ?? 14, T = 16, B = 28, id = this.uid();
    const all = series.flatMap((s) => s.values).filter((v) => v != null);
    let mn = Math.min(...all), mx = Math.max(...all); if (o.zero) mn = Math.min(0, mn);
    const pad = (mx - mn) * 0.1 || 1; if (!o.zero) mn -= pad; mx += pad;
    const ticks = Chart.niceTicks(mn, mx, 4), y0 = ticks[0], y1 = ticks.at(-1);
    const X = (i) => L + (labels.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (labels.length - 1));
    const Y = (v) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
    const fy = o.fy || ((v) => v), ft = o.ft || fy;
    let defs = "", g = o.noAxis ? "" : this.axis(ticks, Y, L, R, fy);
    g += this.xlabels(labels, X, H, o.maxLabels || 8);
    series.forEach((s, si) => {
      const pts = s.values.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
      if (!pts.length) return;
      const d = this.smooth(pts);
      if (s.area) {
        defs += `<linearGradient id="${id}a${si}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${s.color};stop-opacity:.38"/><stop offset="1" style="stop-color:${s.color};stop-opacity:0"/></linearGradient>`;
        g += `<path d="${d}L${pts.at(-1)[0]} ${H - B}L${pts[0][0]} ${H - B}Z" fill="url(#${id}a${si})"/>`;
      }
      const stroke = s.grad ? `url(#${id}s${si})` : s.color;
      if (s.grad) defs += `<linearGradient id="${id}s${si}" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox"><stop offset="0" style="stop-color:var(--g1)"/><stop offset=".55" style="stop-color:var(--g2)"/><stop offset="1" style="stop-color:var(--g3)"/></linearGradient>`;
      g += `<path class="${s.style ? "" : "draw"}" pathLength="1" d="${d}" fill="none" stroke="${stroke}" stroke-width="${s.width || 2.25}" stroke-linecap="round" ${s.style === "dash" ? 'stroke-dasharray="6 6"' : s.style === "dot" ? 'stroke-dasharray="1.5 5"' : ""}/>`;
      if (!o.noEnd) { const p = pts.at(-1); g += `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--bg-2)" stroke="${s.grad ? "var(--g3)" : s.color}" stroke-width="2.5"/>`; }
    });
    if (o.watermark) g += `<text x="${W - R}" y="${T + 6}" text-anchor="end" font-size="10.5" font-weight="600" letter-spacing="2" fill="var(--demo-fg)" opacity=".6">DEMO</text>`;
    const cols = labels.map((l, i) => { const x0 = i === 0 ? L : (X(i - 1) + X(i)) / 2, x1 = i === labels.length - 1 ? W - R : (X(i) + X(i + 1)) / 2; const tip = `<b>${esc(l)}</b>` + series.filter((s) => s.values[i] != null).map((s) => `<div><span class="sw" style="background:${s.grad ? "var(--g3)" : s.color}"></span>${esc(s.name)}: <b class="num">${esc(ft(s.values[i]))}</b></div>`).join(""); return `<rect x="${x0}" y="${T}" width="${Math.max(1, x1 - x0)}" height="${H - T - B}" fill="transparent" data-tip="${esc(tip)}" data-guide="${X(i)}"/>`; }).join("");
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "Gráfico de evolución")}"><defs>${defs}</defs>${g}<line class="guide" x1="0" x2="0" y1="${T}" y2="${H - B}" stroke="var(--line-2)" visibility="hidden"/>${cols}</svg></div>`;
  },

  /* barras-píldora: activas con degradado, resto rayadas (referencia 1). */
  pills(labels, values, o = {}) {
    const W = this.W, H = o.h || 240, L = o.left ?? 58, R = 14, T = 18, B = 28, id = this.uid();
    const ticks = Chart.niceTicks(0, Math.max(...values, o.ref || 0), 4), y1 = ticks.at(-1), Y = (v) => T + (H - T - B) * (1 - v / y1);
    const bw = (W - L - R) / labels.length, pw = Math.min(46, bw * 0.62), fy = o.fy || ((v) => v);
    const hi = o.highlight ?? values.indexOf(Math.max(...values));
    let g = this.axis(ticks, Y, L, R, fy) + this.xlabels(labels, (i) => L + i * bw + bw / 2, H, 12);
    values.forEach((v, i) => {
      const x = L + i * bw + (bw - pw) / 2, y = Y(v), h = Math.max(pw * 0.6, H - B - y), on = i === hi, over = o.ref && v > o.ref;
      g += `<rect class="grow-bar" x="${x}" y="${H - B - h}" width="${pw}" height="${h}" rx="${pw / 2}" fill="${on ? `url(#${id}g)` : `url(#hatch)`}" ${on ? "" : `stroke="var(--line-2)"`} data-tip="${esc(`<b>${esc(labels[i])}</b><div>${esc(o.name || "Valor")}: <b class="num">${esc((o.ft || fy)(v))}</b></div>${o.ref ? `<div class="${over ? "neg" : "muted"}">${over ? "Por encima" : "Dentro"} de ${esc(fy(o.ref))}</div>` : ""}`)}" />`;
      if (on) g += `<circle cx="${x + pw / 2}" cy="${H - B - h}" r="6" fill="var(--bg-2)" stroke="var(--text)" stroke-width="2.5"/>`;
      if (over && !on) g += `<rect x="${x + pw / 2 - 2}" y="${H - B - h + 8}" width="4" height="4" rx="2" fill="var(--neg)"/>`;
    });
    if (o.ref) g += `<line x1="${L}" x2="${W - R}" y1="${Y(o.ref)}" y2="${Y(o.ref)}" stroke="var(--text)" stroke-opacity=".5" stroke-dasharray="2 4"/><text x="${W - R}" y="${Y(o.ref) - 6}" text-anchor="end" font-size="10.5" fill="var(--muted)">${esc(o.refLabel || "Referencia")}</text>`;
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "Gráfico de barras")}"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--g1)"/><stop offset=".55" style="stop-color:var(--g2)"/><stop offset="1" style="stop-color:var(--g3)"/></linearGradient></defs>${g}</svg></div>`;
  },

  /* donut animable: segmentos <circle> con dasharray, actualizable en sitio */
  donut(parts, o = {}) {
    const s = o.size || 220, r = s / 2 - 16, c = s / 2, C = 2 * Math.PI * r, tot = sum(parts, (p) => Math.max(0, p.value)) || 1, gap = parts.length > 1 ? 3 : 0;
    let acc = 0;
    const segs = parts.map((p, i) => { const len = Math.max(0, (Math.max(0, p.value) / tot) * C - gap); const off = -acc; acc += (Math.max(0, p.value) / tot) * C; return `<circle class="seg-arc" data-seg="${esc(p.key || i)}" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${p.color}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${Math.max(0.01, len)} ${C}" stroke-dashoffset="${off}" transform="rotate(-90 ${c} ${c})" data-tip="${esc(`<b>${esc(p.name)}</b><div class="num">${esc(p.label || "")}</div>`)}"/>`; }).join("");
    return `<svg class="donut" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" style="max-width:100%" role="img" aria-label="${esc(o.aria || "Distribución")}" data-c="${C}" data-gap="${gap}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="16"/>${segs}<text class="d-center" x="${c}" y="${c + 2}" text-anchor="middle" font-family="var(--display)" font-size="${o.cs || 28}" font-weight="600" letter-spacing="-1" fill="var(--text)">${esc(o.center || "")}</text><text class="d-sub" x="${c}" y="${c + 22}" text-anchor="middle" font-size="11.5" fill="var(--muted)">${esc(o.sub || "")}</text></svg>`;
  },
  updateDonut(svg, parts, center, sub) {
    if (!svg) return; const C = +svg.dataset.c, gap = +svg.dataset.gap, tot = sum(parts, (p) => Math.max(0, p.value)) || 1; let acc = 0;
    parts.forEach((p, i) => { const el = svg.querySelector(`[data-seg="${p.key || i}"]`); if (!el) return; const len = Math.max(0.01, (Math.max(0, p.value) / tot) * C - gap); el.setAttribute("stroke-dasharray", `${len} ${C}`); el.setAttribute("stroke-dashoffset", -acc); el.dataset.tip = `<b>${esc(p.name)}</b><div class="num">${esc(p.label || "")}</div>`; acc += (Math.max(0, p.value) / tot) * C; });
    if (center != null) svg.querySelector(".d-center").textContent = center; if (sub != null) svg.querySelector(".d-sub").textContent = sub;
  },

  /* treemap squarificado */
  treemap(items, o = {}) {
    const W = this.W, H = o.h || 300, list = items.filter((x) => x.value > 0).sort((a, b) => b.value - a.value), tot = sum(list, (x) => x.value);
    const rects = []; let box = { x: 0, y: 0, w: W, h: H }, rest = list.map((x) => ({ ...x, area: (x.value / tot) * W * H }));
    const worst = (row, side) => { const s = sum(row, (r) => r.area), mx = Math.max(...row.map((r) => r.area)), mn = Math.min(...row.map((r) => r.area)); return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn)); };
    while (rest.length) {
      const side = Math.min(box.w, box.h); let row = [rest[0]], i = 1;
      while (i < rest.length && worst([...row, rest[i]], side) <= worst(row, side)) { row.push(rest[i]); i++; }
      const s = sum(row, (r) => r.area), horiz = box.w >= box.h, thick = s / side; let off = 0;
      for (const r of row) { const len = r.area / thick; rects.push(horiz ? { ...r, x: box.x, y: box.y + off, w: thick, h: len } : { ...r, x: box.x + off, y: box.y, w: len, h: thick }); off += len; }
      box = horiz ? { x: box.x + thick, y: box.y, w: box.w - thick, h: box.h } : { x: box.x, y: box.y + thick, w: box.w, h: box.h - thick };
      rest = rest.slice(row.length);
    }
    const g = rects.map((r) => { const p = 3, big = r.w > 90 && r.h > 46; return `<g class="tm-cell" data-tip="${esc(`<b>${esc(r.name)}</b><div class="num">${esc(o.ft(r.value))} · ${Fmt.num((r.value / tot) * 100, 1)} %</div>`)}"><rect x="${r.x + p}" y="${r.y + p}" width="${Math.max(0, r.w - 2 * p)}" height="${Math.max(0, r.h - 2 * p)}" rx="16" fill="${r.color}" fill-opacity=".22" stroke="${r.color}" stroke-opacity=".55"/>${big ? `<text x="${r.x + 16}" y="${r.y + 28}" font-size="13" font-weight="600" fill="var(--text)">${esc(r.name)}</text><text x="${r.x + 16}" y="${r.y + 48}" font-size="12" fill="var(--muted)" class="num">${esc(o.ft(r.value))}</text>` : r.w > 50 && r.h > 26 ? `<text x="${r.x + 10}" y="${r.y + 21}" font-size="11" fill="var(--text)">${esc(r.name.slice(0, Math.floor(r.w / 7)))}</text>` : ""}</g>`; }).join("");
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "Treemap")}">${g}</svg></div>`;
  },

  /* flujo de ingresos → partidas (sankey de un nivel) */
  sankey(source, targets, o = {}) {
    const W = this.W, H = o.h || 280, nodeW = 14, gap = 8, x0 = 150, x1 = W - 170, tot = Math.max(source.value, sum(targets, (t) => t.value));
    const scale = (H - gap * (targets.length - 1) - 20) / tot;
    let ys = 10 + (H - 20 - source.value * scale) / 2, yt = 10, g = "";
    const srcTop = ys;
    g += `<rect x="${x0 - nodeW}" y="${srcTop}" width="${nodeW}" height="${source.value * scale}" rx="6" fill="url(#gradV)"/>`;
    g += `<text x="${x0 - nodeW - 12}" y="${srcTop + (source.value * scale) / 2 - 4}" text-anchor="end" font-size="12" fill="var(--muted)">${esc(source.name)}</text><text x="${x0 - nodeW - 12}" y="${srcTop + (source.value * scale) / 2 + 16}" text-anchor="end" font-family="var(--display)" font-size="19" font-weight="600" fill="var(--text)" class="num">${esc(o.ft(source.value))}</text>`;
    let sy = srcTop;
    for (const t of targets) {
      const h = Math.max(1.5, t.value * scale);
      const p = `M${x0} ${sy}C${(x0 + x1) / 2} ${sy} ${(x0 + x1) / 2} ${yt} ${x1} ${yt}L${x1} ${yt + h}C${(x0 + x1) / 2} ${yt + h} ${(x0 + x1) / 2} ${sy + h} ${x0} ${sy + h}Z`;
      g += `<path class="tm-cell" d="${p}" fill="${t.color}" fill-opacity=".26" data-tip="${esc(`<b>${esc(t.name)}</b><div class="num">${esc(o.ft(t.value))} · ${Fmt.num((t.value / source.value) * 100, 1)} % de ${esc(source.name.toLowerCase())}</div>`)}"/>`;
      g += `<rect x="${x1}" y="${yt}" width="${nodeW}" height="${h}" rx="5" fill="${t.color}"/>`;
      if (h > 9) g += `<text x="${x1 + nodeW + 10}" y="${yt + h / 2 + 4}" font-size="12" fill="var(--text)">${esc(t.name)} <tspan fill="var(--muted)" class="num">${esc(o.ft(t.value))}</tspan></text>`;
      sy += h; yt += h + gap;
    }
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "Flujo de ingresos")}">${g}</svg></div>`;
  },

  /* mapa de calor tipo calendario: values {date: number} */
  heatmap(endDate, weeks, values, o = {}) {
    const cell = 15, gapc = 4, L = 30, T = 20, start = addDays(endDate, -(weeks * 7 - 1) - ((new Date(endDate + "T12:00:00Z").getUTCDay() + 6) % 7) + 6);
    const mx = Math.max(...Object.values(values), 1); let g = "", lastM = "";
    for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d); if (date > endDate) continue;
      const v = values[date] || 0, x = L + w * (cell + gapc), y = T + d * (cell + gapc);
      if (d === 0 && date.slice(5, 7) !== lastM) { lastM = date.slice(5, 7); g += `<text x="${x}" y="${T - 7}" font-size="10.5" fill="var(--faint)">${MONTHS[+lastM - 1]}</text>`; }
      g += `<rect class="hm-cell" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4.5" fill="${v ? (o.color || "var(--g3)") : "var(--line)"}" fill-opacity="${v ? 0.18 + 0.82 * Math.sqrt(v / mx) : 1}" data-tip="${esc(`<b>${dateLabel(date)} ${date.slice(0, 4)}</b><div class="num">${v ? esc(o.ft(v)) : "Sin gasto"}</div>`)}"/>`;
    }
    ["L", "", "X", "", "V", "", "D"].forEach((l, d) => { if (l) g += `<text x="${L - 10}" y="${T + d * (cell + gapc) + 11}" text-anchor="end" font-size="10" fill="var(--faint)">${l}</text>`; });
    const W = L + weeks * (cell + gapc), H = T + 7 * (cell + gapc);
    return `<div class="chart" style="overflow-x:auto"><svg viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W, 520)}px" role="img" aria-label="${esc(o.aria || "Mapa de calor")}">${g}</svg></div>`;
  },

  /* diagrama de relaciones: nodes [{id,name,color}], edges [{a,b,r}] */
  relations(nodes, edges, o = {}) {
    const W = o.w || this.W, H = o.h || 330, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 56, sx = o.w ? 1.05 : 1.45;
    const pos = {}; nodes.forEach((n, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / nodes.length; pos[n.id] = [cx + R * sx * Math.cos(a), cy + R * Math.sin(a)]; });
    let g = "";
    for (const e of edges) { const [x1, y1] = pos[e.a], [x2, y2] = pos[e.b], s = Math.abs(e.r); if (s < 0.15) continue; g += `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="${e.r > 0 ? "var(--g1)" : "var(--g3)"}" stroke-width="${1 + s * 7}" stroke-opacity="${0.25 + s * 0.6}" ${s < 0.4 ? 'stroke-dasharray="4 5"' : ""} stroke-linecap="round" data-tip="${esc(`<b>${esc(nodes.find((n) => n.id === e.a).name)} ↔ ${esc(nodes.find((n) => n.id === e.b).name)}</b><div>r = <b class="num">${Fmt.num(e.r, 2)}</b> · ${s >= 0.7 ? "relación fuerte" : s >= 0.4 ? "relación moderada" : "relación débil"} ${e.r > 0 ? "positiva" : "negativa"}</div>`)}"/>`; }
    for (const n of nodes) { const [x, y] = pos[n.id]; g += `<g data-tip="${esc(`<b>${esc(n.name)}</b><div class="muted">${esc(n.desc || "")}</div>`)}"><circle cx="${x}" cy="${y}" r="30" fill="var(--g-solid)" stroke="${n.color}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="9" fill="${n.color}"/><text x="${x}" y="${y + 48}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">${esc(n.name)}</text></g>`; }
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Relaciones entre indicadores">${g}</svg></div>`;
  },

  /* anillo con degradado */
  ring(value, target, label, unit, color, size = 104) {
    const r = size / 2 - 9, c = size / 2, C = 2 * Math.PI * r, f = clamp(value / target, 0, 1), id = this.uid();
    const fill = color ? color : `url(#${id})`;
    return `<div class="ring" data-tip="${esc(`<b>${esc(label)}</b><div class="num">${Fmt.num(value)} de ${Fmt.num(target)} ${unit}</div>`)}"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--g1)"/><stop offset="1" style="stop-color:var(--g3)"/></linearGradient></defs><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="10"/><circle class="draw" pathLength="1" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${fill}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${f} 1" transform="rotate(-90 ${c} ${c})" style="stroke-dasharray:${f} 1"/><text x="${c}" y="${c + 6}" text-anchor="middle" font-family="var(--display)" font-size="${size / 5.2}" font-weight="600" fill="var(--text)">${Math.round((value / target) * 100)}%</text></svg><b>${esc(label)}</b><span class="num">${Fmt.num(value)} / ${Fmt.num(target)} ${unit}</span></div>`;
  },

  /* barra apilada de macronutrientes (% de energía) */
  macroBar(p, c, f) {
    const kp = p * 4, kc = c * 4, kf = f * 9, t = kp + kc + kf || 1;
    const parts = [["Proteína", kp, "var(--physical)", p], ["Carbohidratos", kc, "var(--info)", c], ["Grasas", kf, "var(--nutrition)", f]];
    return `<div class="vstack" style="gap:8px"><div style="display:flex;height:14px;border-radius:99px;overflow:hidden;gap:3px">${parts.map(([n, k, col, g]) => `<span class="grow-bar" style="width:${(k / t) * 100}%;background:${col};border-radius:99px;transition:width var(--d-3) var(--ease-out)" data-tip="${esc(`<b>${n}</b><div class="num">${Fmt.num(g, 1)} g · ${Fmt.num((k / t) * 100, 0)} % de la energía</div>`)}"></span>`).join("")}</div><div class="legend">${parts.map(([n, k, col]) => `<span><i class="box" style="--c:${col}"></i>${n} <b class="num" style="color:var(--text)">${Fmt.num((k / t) * 100, 0)} %</b></span>`).join("")}</div></div>`;
  },

  /* ilustración de plato (sustituye a la fotografía en el prototipo) */
  FOOD_COLOR: { f_salmon_ahu: "#F08A6A", f_aguacate: "#7DA34A", f_pappardelle: "#E8C67A", f_pesto: "#4F8A3A", f_burrata: "#F4F0E6", f_entrecot: "#8E3B2E", f_esparrago: "#5E8C3A", f_pavo: "#E9C4B0", f_garbanzo: "#D9B06A", f_merluza: "#E9E4DA", f_pasta: "#C9A26B", f_atun: "#C98B7A", f_tomate: "#E2483A", f_calabacin: "#7FA65A", f_queso: "#F1ECE2", f_manzana: "#C9443A", f_espinaca: "#3F7A34", f_pollo: "#E8C49A", f_arroz: "#F5F0E6", f_broc: "#4F9A3C", f_avena: "#D7B784", f_platano: "#F2D45C", f_yogur: "#FAF6F0", f_huevo: "#F4C23E", f_patata: "#E6BD72", f_aceite: "#C7B23A", f_lentejas: "#8A5636", f_cebolla: "#E9D6E6", f_zanahoria: "#EE7A28", f_nueces: "#8B5E3C", f_salmon: "#F28A68", f_pan: "#B57E48" },
  plate(items, seed = 1, o = {}) {
    const r = rng(seed * 7919), W = 400, H = o.h || 300, cx = W / 2, cy = H / 2 + 4, pr = Math.min(W, H) * 0.4, tot = sum(items, (x) => x[1]) || 1, id = this.uid();
    const hue = ["#3B2A22", "#2C2A35", "#2F3A2C", "#3A2B2E", "#2B3238"][seed % 5];
    let blobs = "";
    let a = r() * Math.PI * 2;
    items.forEach(([fid, g], i) => {
      const share = g / tot, col = this.FOOD_COLOR[fid] || "#ccc", n = fid === "f_aceite" ? 0 : Math.max(2, Math.round(share * 26));
      for (let k = 0; k < n; k++) {
        const ang = a + (share * Math.PI * 2 * k) / n + (r() - 0.5) * 0.4, dist = pr * (0.18 + r() * 0.55), s = pr * (0.07 + share * 0.16) * (0.7 + r() * 0.6);
        blobs += `<ellipse cx="${cx + Math.cos(ang) * dist}" cy="${cy + Math.sin(ang) * dist * 0.92}" rx="${s}" ry="${s * (0.7 + r() * 0.4)}" transform="rotate(${r() * 180} ${cx + Math.cos(ang) * dist} ${cy + Math.sin(ang) * dist * 0.92})" fill="${col}" stroke="rgba(0,0,0,.12)" stroke-width="1"/>`;
      }
      a += share * Math.PI * 2;
      if (fid === "f_aceite") blobs += `<path d="M${cx - pr * 0.5} ${cy - pr * 0.1}q${pr * 0.3} ${-pr * 0.2} ${pr * 0.6} 0t${pr * 0.5} ${pr * 0.1}" fill="none" stroke="#D9C24A" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(o.aria || "Ilustración del plato")}"><defs><radialGradient id="${id}bg" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="${hue}" stop-opacity=".55"/><stop offset="1" stop-color="#120E0C"/></radialGradient><radialGradient id="${id}pl" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".75" stop-color="#ECE7E1"/><stop offset="1" stop-color="#CFC7BE"/></radialGradient><radialGradient id="${id}lt" cx=".25" cy=".1" r=".6"><stop offset="0" stop-color="#FFB46B" stop-opacity=".45"/><stop offset="1" stop-color="#FFB46B" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#${id}bg)"/><rect width="${W}" height="${H}" fill="url(#${id}lt)"/>
      <ellipse cx="${cx + 10}" cy="${cy + 16}" rx="${pr * 1.12}" ry="${pr * 1.02}" fill="#000" opacity=".35" filter="blur(8px)"/>
      <circle cx="${cx}" cy="${cy}" r="${pr * 1.1}" fill="url(#${id}pl)"/><circle cx="${cx}" cy="${cy}" r="${pr * 0.86}" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="2"/>${blobs}
      <ellipse cx="${cx - pr * 0.45}" cy="${cy - pr * 0.75}" rx="${pr * 0.35}" ry="${pr * 0.08}" fill="#fff" opacity=".5" transform="rotate(-24 ${cx - pr * 0.45} ${cy - pr * 0.75})"/></svg>`;
  },
};

/* Los gráficos se dibujan en un lienzo fijo (viewBox) y se escalan al panel. Para que el texto y los trazos
   mantengan un tamaño legible en paneles anchos o estrechos, se compensa la escala (acotada) tras cada render. */
Viz.fit = (root = document) => {
  root.querySelectorAll(".chart svg[viewBox]").forEach((svg) => {
    const vb = svg.viewBox.baseVal, w = svg.getBoundingClientRect().width; if (!vb || !vb.width || !w) return;
    const k = clamp(vb.width / w, 0.55, 1.7);
    svg.querySelectorAll("text").forEach((t) => { if (!t.dataset.fs) t.dataset.fs = parseFloat(getComputedStyle(t).fontSize) || 11; t.style.fontSize = t.dataset.fs * k + "px"; });
    svg.querySelectorAll('path[fill="none"]:not([data-keep])').forEach((p) => { if (!p.dataset.sw) p.dataset.sw = p.getAttribute("stroke-width") || 2; p.style.strokeWidth = p.dataset.sw * Math.sqrt(k) + "px"; });
  });
};
let fitT; addEventListener("resize", () => { clearTimeout(fitT); fitT = setTimeout(() => Viz.fit(), 120); });

/* tooltip global: cualquier elemento con data-tip */
(() => {
  const tip = document.createElement("div"); tip.className = "tip"; tip.style.position = "fixed"; document.body.appendChild(tip);
  let cur = null;
  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest?.("[data-tip]"); if (!el) return; cur = el; tip.innerHTML = el.dataset.tip; tip.classList.add("on");
    const g = el.dataset.guide, svg = el.ownerSVGElement; if (g != null && svg) { const gl = svg.querySelector(".guide"); if (gl) { gl.setAttribute("x1", g); gl.setAttribute("x2", g); gl.setAttribute("visibility", "visible"); } }
  });
  document.addEventListener("pointermove", (e) => { if (!cur) return; tip.style.left = clamp(e.clientX, 90, innerWidth - 90) + "px"; tip.style.top = e.clientY + "px"; });
  document.addEventListener("pointerout", (e) => { const el = e.target.closest?.("[data-tip]"); if (el && el === cur && !el.contains(e.relatedTarget)) { cur = null; tip.classList.remove("on"); const gl = el.ownerSVGElement?.querySelector(".guide"); if (gl) gl.setAttribute("visibility", "hidden"); } });
  /* reflejo especular que sigue al cursor en superficies reactivas (solo transform/opacity + 2 variables) */
  document.addEventListener("pointermove", (e) => { const p = e.target.closest?.(".reactive"); if (!p) return; const b = p.getBoundingClientRect(); p.style.setProperty("--mx", e.clientX - b.left + "px"); p.style.setProperty("--my", e.clientY - b.top + "px"); }, { passive: true });
  /* defs compartidos: rayado y degradado vertical */
  const d = document.createElementNS("http://www.w3.org/2000/svg", "svg"); d.setAttribute("width", "0"); d.setAttribute("height", "0"); d.style.position = "absolute";
  d.innerHTML = `<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="var(--field)"/><line x1="0" y1="0" x2="0" y2="8" stroke="var(--hatch)" stroke-width="3"/></pattern><linearGradient id="gradV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--g1)"/><stop offset=".55" style="stop-color:var(--g2)"/><stop offset="1" style="stop-color:var(--g3)"/></linearGradient></defs>`;
  document.body.appendChild(d);
})();
