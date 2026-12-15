/* Otto en 3D: cristal negro con reflejos morados, rosas y naranjas; gafas opacas con los colores del logo.
   Ligero a propósito: un solo lienzo, ~30 fps, se detiene cuando la ventana no está visible y queda quieto con
   "reducir movimiento". Si no hay WebGL o three.js, se muestra el logo plano. */
const Otto3D = (() => {
  let R, scene, cam, rig, glasses, head, host, outfits = {}, wearing = null, look = {}, light = false, swapT = 1, fit = 0, canvas, ok = false, still = false, raf = 0, last = 0, t0 = performance.now();
  let tx = 0, ty = 0, rx = 0, ry = 0, hop = 0, blinkAt = 4, size = 0, kickAt = -9;

  /* entorno: un degradado pintado en un lienzo (oscuro con manchas morada, rosa y naranja) que el cristal refleja */
  /* dos aspectos: oscuro (cristal negro, morado/rosa/naranja) y claro (cristal blanco, verde/azul/amarillo) */
  const THEMES = {
    dark: { bg: "#07060a", blobs: [[90, 90, 120, "142,126,248", 0.95], [250, 40, 90, "214,120,190", 0.75], [420, 110, 130, "242,149,59", 0.95], [300, 200, 120, "120,70,160", 0.35]],
      glass: 0x050407, rough: 0.08, metal: 0.15, env: 0.95, rim: ["#8E7EF8", "#F2953B", "#D67ABE", 0.62], top: "#F6C35B", bot: "#E57F33", emis: "#3a1704", lights: [0x8e7ef8, 0xf2953b, 0xd67abe], amb: 0.12 },
    light: { bg: "#e9eeec", blobs: [[90, 90, 120, "31,169,113", 0.7], [250, 40, 90, "232,183,26", 0.55], [420, 110, 130, "47,134,232", 0.7], [300, 200, 120, "150,210,255", 0.4]],
      glass: 0xf4f7f6, rough: 0.12, metal: 0, env: 0.75, rim: ["#1FA971", "#2F86E8", "#E8B71A", 0.28], top: "#5FBFFF", bot: "#07884F", emis: "#022a17", lights: [0x1fa971, 0x2f86e8, 0xe8b71a], amb: 0.22 },
  };
  function envTexture(th) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
    g.fillStyle = th.bg; g.fillRect(0, 0, 512, 256);
    const blob = (x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); };
    for (const b of th.blobs) blob(...b);
    g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(200, 22, 120, 6); // ventana de luz: el brillo blanco
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding; return t;
  }

  /* estrella de 4 puntas con lados cóncavos, como las del logo (algo más ancha que alta) */
  function starShape(w, h, k) {
    const s = new THREE.Shape();
    s.moveTo(0, h); s.quadraticCurveTo(k, k, w, 0); s.quadraticCurveTo(k, -k, 0, -h); s.quadraticCurveTo(-k, -k, -w, 0); s.quadraticCurveTo(-k, k, 0, h);
    return s;
  }
  function paintGlasses(geo, th) {
    const gold = new THREE.Color(th.top).convertSRGBToLinear(), orange = new THREE.Color(th.bot).convertSRGBToLinear(), p = geo.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), y = p.getY(i); const f = THREE.MathUtils.clamp(1 - Math.abs(x - 0.55) / 0.62, 0, 1) * 0.55 + THREE.MathUtils.clamp((0.5 - y) / 1.2, 0, 1) * 0.45; const c = gold.clone().lerp(orange, f); col.push(c.r, c.g, c.b); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  }

  function rimMaterial() {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { a: { value: new THREE.Color("#8E7EF8") }, b: { value: new THREE.Color("#F2953B") }, c: { value: new THREE.Color("#D67ABE") }, k: { value: 0.62 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = normalize(mat3(modelMatrix) * normal); vN = normalize(normalMatrix * normal); vV = normalize(-(viewMatrix * w).xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 a; uniform vec3 b; uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.6); vec3 col = mix(a, b, smoothstep(-0.7, 0.7, vW.x)); col = mix(col, c, smoothstep(0.35, 1.0, vW.y) * 0.6); gl_FragColor = vec4(col * f * k, f * k); }`,
    });
  }

  function build() {
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0.05, 9.2);
    const pm = new THREE.PMREMGenerator(R); look.env = { dark: pm.fromEquirectangular(envTexture(THEMES.dark)).texture, light: pm.fromEquirectangular(envTexture(THEMES.light)).texture }; scene.environment = look.env.dark; pm.dispose();
    const glass = look.glass = new THREE.MeshPhysicalMaterial({ color: 0x050407, roughness: 0.08, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.95, reflectivity: 0.85 });
    rig = new THREE.Group(); scene.add(rig);
    head = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), glass); head.position.y = 0.95; rig.add(head);
    /* cuerpo: cúpula suave, como el círculo inferior del logo */
    const pts = []; for (let i = 0; i <= 32; i++) { const a = (i / 32) * Math.PI; pts.push(new THREE.Vector2(Math.max(0.0001, Math.sin(a) * 1.2), Math.cos(a) * (a > Math.PI / 2 ? 0.62 : 1.1))); }
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), glass); body.position.y = -1.18; rig.add(body);
    const rim = look.rim = rimMaterial();
    const hr = new THREE.Mesh(head.geometry, rim); hr.scale.setScalar(1.015); head.add(hr);
    const br = new THREE.Mesh(body.geometry, rim); br.scale.setScalar(1.015); body.add(br);
    /* gafas: dos estrellas que se tocan en el centro; opacas, sin reflejos del cristal */
    const sh = starShape(0.58, 0.64, 0.12), geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2, curveSegments: 16 });
    geo.translate(0, 0, -0.04);
    const mat = look.gmat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color("#3a1704"), emissiveIntensity: 0.5 });
    glasses = new THREE.Group();
    for (const sx of [-1, 1]) { const g = geo.clone(); g.translate(sx * 0.56, 0, 0); paintGlasses(g, THEMES.dark); const m = new THREE.Mesh(g, mat); glasses.add(m); }
    glasses.position.set(0, 1.0, 0.98); glasses.rotation.x = -0.06; head.add(glasses); glasses.position.y -= 0.95;
    buildOutfits(body);
    look.amb = new THREE.AmbientLight(0xffffff, 0.12); scene.add(look.amb);
    const key = new THREE.DirectionalLight(0xfff1e0, 0.55); key.position.set(1.5, 3, 5); scene.add(key);
    const p1 = new THREE.PointLight(0x8e7ef8, 1.3, 20); p1.position.set(-4, 2, 3); scene.add(p1);
    const p2 = new THREE.PointLight(0xf2953b, 1.5, 20); p2.position.set(4, -0.5, 3); scene.add(p2);
    const p3 = new THREE.PointLight(0xd67abe, 0.9, 20); p3.position.set(0, 4.5, -1); scene.add(p3);
    look.lights = [p1, p2, p3];
  }
  function applyLook(isLight) {
    const th = isLight ? THEMES.light : THEMES.dark; light = isLight;
    scene.environment = look.env[isLight ? "light" : "dark"];
    Object.assign(look.glass, { roughness: th.rough, metalness: th.metal, envMapIntensity: th.env }); look.glass.color.set(th.glass);
    const u = look.rim.uniforms; u.a.value.set(th.rim[0]); u.b.value.set(th.rim[1]); u.c.value.set(th.rim[2]); u.k.value = th.rim[3];
    look.rim.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending; look.rim.needsUpdate = true;
    look.gmat.emissive.set(th.emis); for (const m of glasses.children) paintGlasses(m.geometry, th);
    look.lights.forEach((l, i) => l.color.set(th.lights[i])); look.amb.intensity = th.amb;
  }

  /* vestuario minimalista: gorro y delantal en Dietas; corbata roja y fajo de billetes en Finanzas */
  function buildOutfits(body) {
    const cloth = new THREE.MeshStandardMaterial({ color: 0xd9d2c6, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    const chef = new THREE.Group();
    const hat = new THREE.Group(); hat.position.set(0.04, 0.83, -0.02); hat.rotation.z = -0.14; hat.rotation.x = -0.08;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.66, 0.42, 48, 1, true), cloth); band.position.y = 0.12; hat.add(band);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.035, 10, 48), cloth); rim.rotation.x = Math.PI / 2; rim.position.y = -0.08; hat.add(rim);
    for (const [x, z, r] of [[-0.34, 0.08, 0.4], [0.34, 0.08, 0.4], [0, 0.22, 0.42], [0, -0.22, 0.4], [0, 0.02, 0.5]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), cloth); p.position.set(x, 0.52 + (r === 0.5 ? 0.12 : 0), z); p.scale.y = 0.82; hat.add(p); }
    head.add(hat); chef.userData.parts = [hat];
    const ap = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * (0.3 + (i / 16) * 0.36); ap.push(new THREE.Vector2(Math.sin(a) * 1.228, Math.cos(a) * (a > Math.PI / 2 ? 0.64 : 1.12))); }
    const apron = new THREE.Mesh(new THREE.LatheGeometry(ap, 24, -0.5, 1.0), cloth); body.add(apron);
    const pocket = new THREE.Mesh(new THREE.LatheGeometry(ap.slice(9, 13).map((v) => new THREE.Vector2(v.x + 0.02, v.y)), 12, -0.22, 0.44), cloth); body.add(pocket);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.022, 8, 48, Math.PI), cloth); tie.rotation.set(-Math.PI / 2, 0, 0); tie.position.y = 0.9; body.add(tie);
    chef.userData.parts.push(apron, pocket, tie);
    const red = new THREE.MeshStandardMaterial({ color: 0x8f0f14, roughness: 0.55, metalness: 0 });
    const ts = new THREE.Shape(); ts.moveTo(-0.07, 0); ts.lineTo(0.07, 0); ts.lineTo(0.17, -0.62); ts.lineTo(0, -0.8); ts.lineTo(-0.17, -0.62); ts.closePath();
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(ts, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }), red);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), red); knot.scale.set(1.25, 0.85, 0.7);
    const tieG = new THREE.Group(); tieG.add(blade, knot); blade.position.set(0, -0.04, -0.02); tieG.position.set(0, 0.84, 0.8); tieG.rotation.x = -0.6; body.add(tieG);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.03, 8, 40, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: 0xcfc8bc, roughness: 0.8 })); collar.rotation.set(Math.PI / 2, 0, Math.PI * 0.05); collar.position.y = 0.88; body.add(collar);
    const bills = new THREE.Group(), green = new THREE.MeshStandardMaterial({ color: 0x2f7a46, roughness: 0.75 }), band2 = new THREE.MeshStandardMaterial({ color: 0xf6c35b, roughness: 0.4, metalness: 0.2 });
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.035, 0.4), green); b.position.set((i % 2) * 0.03 - 0.015, i * 0.04, (i % 3) * 0.015); b.rotation.y = (i - 2) * 0.03; bills.add(b); }
    const bnd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.43), band2); bnd.position.y = 0.08; bills.add(bnd);
    bills.position.set(1.18, 0.35, 0.55); bills.rotation.set(0.35, -0.5, 0.55); body.add(bills);
    const money = new THREE.Group(); money.userData.parts = [tieG, collar, bills];
    outfits = { chef, money };
    for (const o of Object.values(outfits)) for (const p of o.userData.parts) { p.visible = false; p.userData.base = p.scale.clone(); }
  }
  function applyOutfit(k) {
    for (const [name, o] of Object.entries(outfits)) for (const p of o.userData.parts) { const on = name === wearing; p.visible = on || (k < 1 && name === applyOutfit.prev); const s = on ? Math.min(1, k * 1.15) : 1 - k; if (p.visible) p.scale.copy(p.userData.base).multiplyScalar(Math.max(0.001, 0.4 + 0.6 * (on ? 1 - Math.pow(1 - s, 3) : s))); }
  }

  function resize() {
    if (!ok || !host) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    if (w + "x" + h === size) return; size = w + "x" + h; // ancho y alto: si no, Otto se aplasta
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame(performance.now(), true);
  }

  function frame(now, force) {
    raf = 0; if (!ok) return;
    if (!force && now - last < 33) { loop(); return; } last = now;
    const t = (now - t0) / 1000, m = still ? 0 : 1;
    rx += (ty - rx) * 0.06; ry += (tx - ry) * 0.06; hop *= 0.92;
    rig.position.y = m * Math.sin(t * 1.15) * 0.09 + hop * 0.35;
    const kp = Math.min(1, (t - kickAt) / 0.85), spin = kp < 1 ? -Math.PI * 2 * (1 - Math.pow(1 - kp, 3)) : 0;
    rig.rotation.y = ry * 0.45 + m * Math.sin(t * 0.5) * 0.08 + hop * 0.9 + spin;
    if (kp < 1 && still) loop0();
    rig.rotation.x = rx * 0.18; rig.rotation.z = m * Math.sin(t * 0.8) * 0.025;
    const fy = wearing === "chef" ? 1 : 0; fit = still ? fy : fit + (fy - fit) * 0.12; rig.position.y -= fit * 0.42; rig.scale.setScalar(1 - fit * 0.1);
    if (swapT < 1) { swapT = Math.min(1, swapT + 0.09); applyOutfit(swapT); if (still) loop0(); }
    if (m && t > blinkAt) { const b = t - blinkAt; glasses.scale.y = b < 0.14 ? 1 - Math.sin((b / 0.14) * Math.PI) * 0.75 : 1; if (b >= 0.14) blinkAt = t + 4 + Math.random() * 5; }
    R.render(scene, cam);
    if (host) host.style.setProperty("--bob", (rig.position.y * 12).toFixed(2) + "px");
    if (!still) loop();
  }
  function loop() { if (!raf && !document.hidden && !still) raf = requestAnimationFrame(frame); }
  function loop0() { if (!raf && !document.hidden) raf = requestAnimationFrame((n) => frame(n, true)); }

  function mount(el) {
    host = el; if (!window.THREE) { fallback(); return; }
    try {
      canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
      R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
      R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.setClearColor(0x000000, 0);
      build(); ok = true; host.prepend(canvas);
    } catch (e) { fallback(); return; }
    new ResizeObserver(resize).observe(host); resize();
    addEventListener("pointermove", (e) => { const b = host.getBoundingClientRect(); tx = THREE.MathUtils.clamp((e.clientX - (b.left + b.width / 2)) / 600, -1, 1); ty = THREE.MathUtils.clamp((e.clientY - (b.top + b.height / 2)) / 600, -1, 1); loop(); });
    document.addEventListener("visibilitychange", loop);
    loop();
  }
  function fallback() { host.classList.add("otto-flat"); const i = document.createElement("img"); i.src = "otto-logo.png"; i.alt = ""; host.prepend(i); }
  return {
    mount,
    setStill(v) { still = !!v; if (still && ok) frame(performance.now(), true); else loop(); },
    hop() { hop = 1; if (ok) { if (still) frame(performance.now(), true); loop(); } },
    refresh() { size = 0; resize(); },
    theme(isLight) { isLight = !!isLight; if (!ok || isLight === light) return; applyLook(isLight); frame(performance.now(), true); },
    outfit(k) { k = k || null; if (k === wearing || !ok) { wearing = k; return; } applyOutfit.prev = wearing; wearing = k; swapT = 0; hop = Math.max(hop, 0.35); if (still) loop0(); else loop(); },
    kick() { kickAt = (performance.now() - t0) / 1000; hop = 0.6; if (ok) { if (still) loop0(); else loop(); } },
    get ok() { return ok; },
  };
})();
