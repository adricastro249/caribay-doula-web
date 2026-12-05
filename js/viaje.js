/* ============ Doula Caribay · «El viaje» ============ */
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Puente con el Google Sheet (Apps Script). Si cambia la dirección, build.js la lee de aquí. */
const API_URL = "https://script.google.com/macros/s/AKfycbyKI4FA-2TlVp0lRAnKD6BUr2BmH4kKw9TRuihyaVnleFelCcx1jbSdMmXrTT8rVgRj/exec";
const guardar = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
const leer = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
let pag = new AbortController();   // escuchas de la página actual (se renuevan al cambiar de página)

/* ---------- sonido: latido + agua. Sigue encendido al cambiar de página ---------- */
const Sonido = (() => {
  let ctx, vol, agua, reloj, on = false;
  const golpe = (t, f, fuerza) => [[f, 1], [f * 2.1, .55]].forEach(([fr, k]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * .6, t + .14);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(fuerza * k, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o.connect(g).connect(vol); o.start(t); o.stop(t + .28);
  });
  const ciclo = () => { if (ctx.state !== "running") return; const t = ctx.currentTime + .05; golpe(t, 78, 1); golpe(t + .28, 66, .65); };
  function crearAgua() {
    const n = ctx.sampleRate * 4, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    let u = 0; for (let i = 0; i < n; i++) { u = (u + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = u * 3.2; }
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
    const ola = ctx.createGain(); ola.gain.value = .045;
    const lfo = ctx.createOscillator(), p = ctx.createGain(); lfo.frequency.value = .11; p.gain.value = .025; lfo.connect(p).connect(ola.gain);
    agua = ctx.createGain(); agua.gain.value = 0; s.connect(lp).connect(ola).connect(agua).connect(ctx.destination); s.start(); lfo.start();
  }
  // el navegador solo deja sonar después de un toque: si la página se abrió con el sonido encendido, arranca al primer toque
  const alPrimerToque = () => { const ir = () => { ctx && ctx.resume(); ["pointerdown", "keydown", "touchstart"].forEach((t) => removeEventListener(t, ir, true)); }; ["pointerdown", "keydown", "touchstart"].forEach((t) => addEventListener(t, ir, true)); };
  function poner(v) {
    on = v; guardar("caribay-sonido", on ? "1" : "0");
    $$(".sonar").forEach((b) => b.setAttribute("aria-pressed", String(on)));
    if (on) {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (!vol) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420; vol = ctx.createGain(); vol.gain.value = 1.7; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4; vol.connect(comp).connect(lp).connect(ctx.destination); crearAgua(); }
      ctx.resume().then(() => { if (ctx.state !== "running") alPrimerToque(); });
      if (ctx.state !== "running") alPrimerToque();
      clearInterval(reloj); reloj = setInterval(ciclo, 1000); ciclo(); agua.gain.setTargetAtTime(1, ctx.currentTime, .8);
    } else { clearInterval(reloj); agua && agua.gain.setTargetAtTime(0, ctx.currentTime, .4); }
  }
  document.addEventListener("click", (e) => { const b = e.target.closest(".sonar"); if (b) poner(!on); });
  return { poner, get on() { return on; } };
})();

/* ---------- el umbral: entrar a este universo (solo la primera vez) ---------- */
function umbral() {
  const u = $("#umbral");
  if (!u) return;
  if (leer("caribay-umbral") === "1") { u.remove(); return; }
  document.body.classList.add("umbral-abierto");
  const entrar = (conSonido) => {
    guardar("caribay-umbral", "1");
    if (conSonido) Sonido.poner(true);
    document.body.classList.remove("umbral-abierto");
    document.body.classList.add("entrando");
    u.classList.add("entra");
    setTimeout(() => u.remove(), QUIETO ? 0 : 2000);
  };
  $("[data-entrar=sonido]", u).addEventListener("click", () => entrar(true));
  $("[data-entrar=silencio]", u).addEventListener("click", () => entrar(false));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.contains(u)) entrar(false); }, { signal: pag.signal });
  setTimeout(() => { const b = $("[data-entrar=sonido]", u); b && b.focus({ preventScroll: true }); }, 3100);
}

/* ---------- el cordón: sale del ombligo (o del orbe) y se dibuja al bajar ---------- */
function cordon() {
  const main = $("main"), inicio = $("[data-cordon-inicio]");
  const paradas = $$("[data-cordon]");
  if (!inicio || !paradas.length) return;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "cordon"); svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = '<defs><clipPath id="revela"><rect x="-50" y="0" width="99999" height="0"/></clipPath></defs><g clip-path="url(#revela)"><path class="base"/><path class="vena"/><path class="giro"/></g><circle class="punta" r="5"/><circle class="nudo-om" r="6"/>';
  main.prepend(svg);
  const caminos = $$("path", svg), rect = $("rect", svg), punta = $(".punta", svg), nudoOm = $(".nudo-om", svg);
  let tabla = [], H = 0;
  function trazar() {
    const m = main.getBoundingClientRect(), W = main.clientWidth;
    H = main.scrollHeight;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.style.height = H + "px";
    const centro = (el) => { const r = el.getBoundingClientRect(); return [r.left - m.left + r.width / 2, r.top - m.top + r.height / 2]; };
    const pts = [centro(inicio), ...paradas.map(centro)];
    nudoOm.setAttribute("cx", pts[0][0]); nudoOm.setAttribute("cy", pts[0][1]); nudoOm.style.display = inicio.classList.contains("ombligo") ? "" : "none";
    let d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    const om = pts[0], u = Math.min(W, 900) / 900;
    // un rulo: sale del ombligo hacia la izquierda, se curva y vuelve a bajar
    d += " C" + (om[0] - 46 * u).toFixed(1) + " " + (om[1] + 4 * u).toFixed(1) + " " + (om[0] - 34 * u).toFixed(1) + " " + (om[1] + 50 * u).toFixed(1) + " " + (om[0] - 18 * u).toFixed(1) + " " + (om[1] + 84 * u).toFixed(1);
    pts[0] = [om[0] - 18 * u, om[1] + 84 * u];
    for (let i = 1; i < pts.length; i++) {
      if (main.dataset.curva === "ola" && i > 1) {
        // curva en S de un lado al otro; pasa por debajo del texto
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], k = (y1 - y0) * .55;
        d += " C" + x0.toFixed(1) + " " + (y0 + k).toFixed(1) + " " + x1.toFixed(1) + " " + (y1 - k).toFixed(1) + " " + x1.toFixed(1) + " " + y1.toFixed(1);
        continue;
      }
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dy = (y1 - y0) * (i === 1 ? .6 : .5), lado = (i % 2 ? 1 : -1) * (main.dataset.curva && i > 1 ? +main.dataset.curva : Math.min(W * .16, 200));
      d += " C" + (x0 + (i === 1 ? dy * .353 : lado)).toFixed(1) + " " + (y0 + dy).toFixed(1) + " " + (x1 - lado).toFixed(1) + " " + (y1 - dy).toFixed(1) + " " + x1.toFixed(1) + " " + y1.toFixed(1);
    }
    caminos.forEach((p) => p.setAttribute("d", d));
    const L = caminos[0].getTotalLength(); tabla = [];
    for (let s = 0; s <= L; s += 8) { const p = caminos[0].getPointAtLength(s); tabla.push([p.x, p.y]); }
    mover();
  }
  function mover() {
    const m = main.getBoundingClientRect();
    const hasta = QUIETO || document.documentElement.dataset.cordonTodo ? H : innerHeight * .78 - m.top;
    rect.setAttribute("height", Math.max(0, hasta));
    let ult = null;
    for (const p of tabla) { if (p[1] <= hasta) ult = p; else break; }
    if (ult && ult !== tabla[tabla.length - 1]) { punta.setAttribute("cx", ult[0]); punta.setAttribute("cy", ult[1]); punta.style.opacity = 1; }
    else punta.style.opacity = 0;
  }
  const o = { signal: pag.signal };
  addEventListener("resize", trazar, o); addEventListener("scroll", mover, { ...o, passive: true });
  addEventListener("load", trazar, o);
  document.fonts && document.fonts.ready.then(() => !pag.signal.aborted && trazar());
  addEventListener("animationend", (e) => { if (e.target.closest && e.target.closest(".bolsa, .vientre")) trazar(); }, o);
  $$("img", main).forEach((im) => !im.complete && im.addEventListener("load", trazar, { once: true, ...o }));
  [300, 1200, 2300, 3500].forEach((t) => setTimeout(() => !pag.signal.aborted && trazar(), t));
  const ro = new ResizeObserver(trazar); ro.observe(main); pag.signal.addEventListener("abort", () => ro.disconnect());
  trazar();
}

/* ---------- menú: claro cuando ya estamos "afuera", en la luz; menú móvil ---------- */
function menu() {
  const b = $("#barra");
  const ver = () => { const luz = $("[data-claro]"); const claro = luz && luz.getBoundingClientRect().top < 64; b.classList.toggle("claro", !!claro); b.classList.toggle("oscuro", !claro); };
  addEventListener("scroll", ver, { passive: true }); ver();
  const boton = $(".menu", b);
  boton.addEventListener("click", () => { const a = !b.classList.contains("abierta"); b.classList.toggle("abierta", a); boton.setAttribute("aria-expanded", String(a)); });
  b.addEventListener("click", (e) => { if (e.target.closest("nav a")) { b.classList.remove("abierta"); boton.setAttribute("aria-expanded", "false"); } });
  const arriba = $(".arriba");
  arriba.addEventListener("click", () => scrollTo({ top: 0, behavior: QUIETO ? "auto" : "smooth" }));
  addEventListener("scroll", () => { arriba.classList.toggle("ver", scrollY > innerHeight * .8); document.body.classList.toggle("bajo", scrollY > innerHeight * .6); }, { passive: true });
  return ver;
}

/* ---------- partículas que flotan como en el líquido amniótico ---------- */
function motas() {
  const c = $("#motas"), x = c.getContext("2d");
  let W, H, lista = [];
  const crear = () => { const r = devicePixelRatio || 1; W = c.width = innerWidth * r; H = c.height = innerHeight * r;
    lista = Array.from({ length: Math.round(innerWidth / 22) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 2.4 + .6) * r, v: Math.random() * .25 + .05, f: Math.random() * 6.28 })); };
  function dibujar(t) {
    const luz = $("[data-claro]");
    const fin = luz ? luz.getBoundingClientRect().top + scrollY : document.body.scrollHeight;
    const brillo = Math.max(0, 1 - scrollY / Math.max(1, fin - innerHeight * .5));
    x.clearRect(0, 0, W, H);
    if (brillo > 0) lista.forEach((m) => {
      if (!QUIETO) { m.y -= m.v * (devicePixelRatio || 1); m.x += Math.sin(t / 2400 + m.f) * .25; if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; } }
      const g = x.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4);
      g.addColorStop(0, "rgba(255,214,189," + (.55 * brillo) + ")"); g.addColorStop(1, "rgba(255,214,189,0)");
      x.fillStyle = g; x.beginPath(); x.arc(m.x, m.y, m.r * 4, 0, 6.29); x.fill();
    });
    if (!QUIETO) requestAnimationFrame(dibujar);
  }
  addEventListener("resize", crear); crear(); requestAnimationFrame(dibujar);
}

/* ---------- ¿en qué parte del viaje estás? ---------- */
function donde() {
  const caja = $("#donde"), datos = $("#datos-viaje");
  if (!caja || !datos) return;
  const { servicios: S, recursos: R, t: Tx, m: M, wa } = JSON.parse(datos.textContent), res = $("#resultado");
  const link = (txt) => "https://api.whatsapp.com/send?phone=" + wa + "&text=" + encodeURIComponent(txt);
  const llenar = (m, v) => Object.keys(v).reduce((a, k) => a.split("{" + k + "}").join(v[k]), m || M.mensaje_general || "");
  const fijo = {
    embarazo: { sup: Tx.etapa_embarazo_sup, tit: Tx.etapa_embarazo_titulo, msg: M.mensaje_etapa_embarazo },
    parto: { sup: Tx.etapa_parto_sup, tit: Tx.etapa_parto_titulo, msg: M.mensaje_etapa_parto },
    posparto: { sup: Tx.etapa_posparto_sup, tit: Tx.etapa_posparto_titulo, msg: M.mensaje_etapa_posparto },
  };
  const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function mostrar(et, info) {
    $$(".op", caja).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.etapa === et)));
    const s = S[et] || {};
    const recs = R.filter((r) => !r.etapa || r.etapa === et);
    res.innerHTML = '<div class="tarjeta"><span class="sup">' + esc(info.sup) + "</span><h3>" + esc(info.tit) + '</h3><div class="grid"><div><p>' + esc(s.texto) + '</p><ul class="puntos">' +
      (s.incluye || []).slice(0, 5).map((i) => "<li>" + esc(i) + "</li>").join("") + "</ul></div>" +
      (recs.length ? '<div class="recs"><h4>' + esc(Tx.etapa_recursos) + "</h4>" + recs.map((r) => '<a href="' + esc(r.enlace) + '" target="_blank" rel="noopener">' + esc(r.titulo) + "</a>").join("") + "</div>" : "<div></div>") +
      '</div><div class="acc"><a class="btn" target="_blank" rel="noopener" href="' + esc(link(info.msg || M.mensaje_general || "")) + '">' + esc(Tx.etapa_boton_wa) + '</a><a class="btn-o" href="#' + et + '">' + esc(Tx.etapa_boton_ver) + "</a></div></div>";
    res.hidden = false;
    if (!QUIETO) res.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  $$(".op", caja).forEach((b) => b.addEventListener("click", () => mostrar(b.dataset.etapa, fijo[b.dataset.etapa])));
  const fpp = $("#fpp", caja);
  const lleno = () => fpp.parentNode.classList.toggle("lleno", !!fpp.value);
  fpp.addEventListener("input", lleno); fpp.addEventListener("change", lleno); lleno();
  fpp.addEventListener("change", () => {
    if (!fpp.value) return;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dias = Math.round((new Date(fpp.value + "T00:00:00") - hoy) / 864e5);
    if (dias > 300) return;
    if (dias > 28) { const sem = Math.max(1, Math.round(40 - dias / 7)); mostrar("embarazo", { ...fijo.embarazo, sup: "Semana " + sem + " de tu embarazo", msg: llenar(M.mensaje_semana, { semana: sem }) }); }
    else if (dias >= 0) { const sem = Math.round(40 - dias / 7); mostrar("parto", { ...fijo.parto, sup: "Semana " + sem + ": tu parto está cerca", msg: llenar(M.mensaje_parto_cerca, { semana: sem }) }); }
    else { const n = Math.max(1, Math.round(-dias / 7)), t = n + (n === 1 ? " semana" : " semanas"); mostrar("posparto", { ...fijo.posparto, sup: "Tu bebé tiene " + t, msg: llenar(M.mensaje_bebe, { tiempo: t }) }); }
  });
}

/* ---------- el linaje: tocar a cada mujer para escuchar su voz ---------- */
function linaje() {
  const caja = $("#linaje");
  if (!caja) return;
  const voz = $("#voz");
  $$(".nodo", caja).forEach((n) => n.addEventListener("click", () => {
    $$(".nodo", caja).forEach((o) => o.setAttribute("aria-pressed", String(o === n)));
    const d = n.dataset;
    voz.innerHTML = "<blockquote>«" + d.frase + "»</blockquote>" + (d.nacimiento ? "<small>" + d.nombre + " · " + d.nacimiento + "</small>" : "<small>" + d.nombre + "</small>") +
      (d.enlace ? '<a class="btn-o" href="' + d.enlace + '" target="_blank" rel="noopener">Leer capítulo</a>' : "");
  }));
}

/* ---------- historias: tarjetas que abren el relato completo en un lector ---------- */
function historias() {
  const lector = $("#lector");
  if (!lector) return;
  const ids = $$("template[data-historia]").map((t) => t.dataset.historia);
  let actual = 0;
  function abrir(id) {
    actual = Math.max(0, ids.indexOf(id));
    const t = $('template[data-historia="' + ids[actual] + '"]');
    $(".lector-cuerpo", lector).innerHTML = t.innerHTML;
    $(".lector-sig", lector).hidden = ids.length < 2;
    $(".lector-sig span", lector).textContent = $('template[data-historia="' + ids[(actual + 1) % ids.length] + '"]').dataset.titulo;
    if (!lector.open) lector.showModal();
    lector.scrollTop = 0;
    history.replaceState(history.state, "", "#" + ids[actual]);
  }
  const cerrar = () => { lector.close(); history.replaceState(history.state, "", location.pathname); };
  $$("[data-abrir]").forEach((b) => b.addEventListener("click", () => abrir(b.dataset.abrir)));
  $(".lector-x", lector).addEventListener("click", cerrar);
  $(".lector-sig", lector).addEventListener("click", () => abrir(ids[(actual + 1) % ids.length]));
  lector.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  lector.addEventListener("click", (e) => { if (e.target === lector) cerrar(); });
  const h = location.hash.slice(1);
  if (ids.includes(h)) abrir(h);
}

/* ---------- recursos que se leen en una ventana (pestaña Lecturas) ---------- */
function lecturas() {
  const v = $("#lectura");
  if (!v) return;
  const caja = $(".lectura-in", v), ids = $$("template[data-lectura]").map((t) => t.dataset.lectura);
  const abrir = (id) => {
    const t = $('template[data-lectura="' + id + '"]'); if (!t) return;
    caja.innerHTML = t.innerHTML;
    if (!v.open) v.showModal();
    if (window.IntersectionObserver) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("ver"); io.unobserve(e.target); } }), { root: v, threshold: .35 });
      $$(".l-barras, .l-principio, .l-circulos, .l-mundo", caja).forEach((b) => io.observe(b));
    } else $$(".l-barras, .l-principio, .l-circulos, .l-mundo", caja).forEach((b) => b.classList.add("ver"));
    // el mapa se enciende con cada lugar
    const encender = (k, si) => $$('[data-punto="' + k + '"]', caja).forEach((e) => e.classList.toggle("on", si));
    $$(".l-lugar[data-punto], .l-punto", caja).forEach((el) => {
      const k = el.dataset.punto;
      ["mouseenter", "focus"].forEach((t) => el.addEventListener(t, () => encender(k, true)));
      ["mouseleave", "blur"].forEach((t) => el.addEventListener(t, () => encender(k, false)));
      el.addEventListener("click", () => { const on = !el.classList.contains("on"); $$(".on[data-punto]", caja).forEach((e) => e.classList.remove("on")); encender(k, on); });
    });
    cordonLectura(); $$("img", caja).forEach((im) => !im.complete && im.addEventListener("load", cordonLectura, { once: true }));
    v.scrollTop = 0;
    history.replaceState(history.state, "", "#" + id);
  };
  function cordonLectura() {
    if (!v.open) return;
    let svg = $(".l-cordon", caja);
    if (!svg) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "cordon l-cordon"); svg.setAttribute("aria-hidden", "true"); svg.innerHTML = '<defs><clipPath id="revelaL"><rect x="-50" y="0" width="99999" height="0"/></clipPath></defs><g clip-path="url(#revelaL)"><path class="base"/><path class="vena"/><path class="giro"/></g><circle class="punta" r="5"/>'; caja.prepend(svg); }
    const c = caja.getBoundingClientRect(), W = caja.clientWidth, H = caja.scrollHeight, chico = W < 700;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.style.height = H + "px";
    const centro = (el) => { const r = el.getBoundingClientRect(); return [r.left - c.left + r.width / 2, r.top - c.top + r.height / 2]; };
    const orbes = $$(".l-portada .l-orbe, .l-principio .l-orbe, .l-mundo figure, .l-circulos li:nth-child(2) .l-orbe", caja);
    let pts = [[chico ? 14 : W * .04, 0]];
    orbes.forEach((o, i) => { const p = centro(o); pts.push(chico ? [i % 2 ? W - 14 : 14, p[1]] : p); });
    pts.push([chico ? 14 : W * .5, H]);
    let d = "M" + pts[0][0] + " " + pts[0][1];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], k = (y1 - y0) * .55; d += " C" + x0.toFixed(1) + " " + (y0 + k).toFixed(1) + " " + x1.toFixed(1) + " " + (y1 - k).toFixed(1) + " " + x1.toFixed(1) + " " + y1.toFixed(1); }
    $$("path", svg).forEach((p) => p.setAttribute("d", d));
    const camino = $("path", svg), L = camino.getTotalLength(); tablaL = [];
    for (let s = 0; s <= L; s += 8) { const q = camino.getPointAtLength(s); tablaL.push([q.x, q.y]); }
    moverL();
  }
  let tablaL = [];
  function moverL() {
    const svg = $(".l-cordon", caja); if (!svg) return;
    const hasta = QUIETO ? 1e6 : v.clientHeight * .8 - caja.getBoundingClientRect().top;
    $("rect", svg).setAttribute("height", Math.max(0, hasta));
    let ult = null; for (const q of tablaL) { if (q[1] <= hasta) ult = q; else break; }
    const pu = $(".punta", svg);
    if (ult && ult !== tablaL[tablaL.length - 1]) { pu.setAttribute("cx", ult[0]); pu.setAttribute("cy", ult[1]); pu.style.opacity = 1; } else pu.style.opacity = 0;
  }
  v.addEventListener("scroll", moverL, { passive: true, signal: pag.signal });
  addEventListener("resize", cordonLectura, { signal: pag.signal });
  // los botones flotantes (latido, WhatsApp y subir) también dentro de la ventana
  if (!$(".arriba", v)) {
    [".latido", ".flota-wa", ".arriba"].forEach((q) => { const b = $("body > " + q); b && v.appendChild(b.cloneNode(true)); });
    const sube = $(".arriba", v);
    if (sube) {
      sube.addEventListener("click", () => v.scrollTo({ top: 0, behavior: QUIETO ? "auto" : "smooth" }));
      v.addEventListener("scroll", () => sube.classList.toggle("ver", v.scrollTop > innerHeight * .8), { passive: true });
    }
    const wa = $(".flota-wa", v), wa0 = $("body > .flota-wa"); if (wa && wa0) wa.href = wa0.href;
  }
  $$(".sonar", v).forEach((b) => b.setAttribute("aria-pressed", String(Sonido.on)));
  const cerrar = () => { v.close(); history.replaceState(history.state, "", location.pathname); };
  $$("[data-lectura]").forEach((b) => b.tagName !== "TEMPLATE" && b.addEventListener("click", (e) => { e.preventDefault(); abrir(b.dataset.lectura); }, { signal: pag.signal }));
  $(".lector-x", v).addEventListener("click", cerrar);
  v.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  v.addEventListener("click", (e) => { if (e.target === v) cerrar(); });
  const h = decodeURIComponent(location.hash.slice(1));
  if (ids.includes(h)) abrir(h);
}

/* ---------- pasar de página: se cierra hacia el vientre y se vuelve a entrar ---------- */
const cortina = (() => {
  const c = document.createElement("div");
  c.id = "cortina"; c.setAttribute("aria-hidden", "true"); c.innerHTML = '<span class="punto"></span>';
  document.addEventListener("DOMContentLoaded", () => document.body.appendChild(c));
  const espera = (ms) => new Promise((r) => setTimeout(r, QUIETO ? 0 : ms));
  return {
    async cerrar() { c.className = "cerrando"; await espera(520); },
    async abrir() { c.className = "abriendo"; await espera(900); c.className = ""; },
  };
})();

function iniciarPagina() {
  pag.abort(); pag = new AbortController();
  umbral(); cordon(); donde(); linaje(); historias(); lecturas();
}

/* ---------- lo último del Sheet: se pide a Google y, si cambió algo, se vuelve a armar la página ---------- */
const MEMO = "caribay-datos";
async function pedirLote() {
  const url = API_URL + "?hojas=" + encodeURIComponent(Render.HOJAS.join(","));
  try {
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 25000);   // Apps Script a veces tarda en despertar
    const r = await fetch(url, { credentials: "omit", cache: "no-store", signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } catch (e) { console.warn("Sheet: lectura directa falló (" + e.message + "), pruebo plan B"); return pedirJSONP(url); }
}
function pedirJSONP(url) {
  return new Promise((ok, mal) => {
    const cb = "cb" + Date.now() + Math.floor(Math.random() * 1e4), s = document.createElement("script");
    const fin = () => { delete window[cb]; s.remove(); };
    const t = setTimeout(() => { fin(); mal(new Error("tiempo")); }, 25000);
    window[cb] = (d) => { clearTimeout(t); fin(); ok(d); };
    s.onerror = () => { clearTimeout(t); fin(); mal(new Error("red")); };
    s.src = url + "&callback=" + cb;
    document.head.appendChild(s);
  });
}
const Datos = (() => {
  const base = window.Render && window.RESPALDO ? Render.norm(window.RESPALDO) : null;
  let actual = base, pintada = base ? Render.huella(base) : "";
  const archivo = (url) => { const n = new URL(url || location.href, location.href).pathname.split("/").pop(); return Render.CLAVE_PAG[n] ? n : /^[\w-]+$/.test(n) && Render.CLAVE_PAG[n + ".html"] ? n + ".html" : "index.html"; };
  const doc = (nombre) => new DOMParser().parseFromString(Render.pagina(nombre, actual), "text/html");
  function aplicar(D) {
    actual = D;
    const h = Render.huella(D);
    if (h === pintada) return;
    pintada = h;
    cambiar(doc(archivo()));
    iniciarPagina(); verMenu();
  }
  async function refrescar() {
    if (!base || !API_URL) return;
    try { const m = JSON.parse(localStorage.getItem(MEMO) || "null"); if (m) aplicar(Render.unir(base, Render.norm(m))); } catch (e) {}
    try {
      const vivo = await pedirLote();
      if (!vivo || typeof vivo !== "object") throw new Error("respuesta vacía");
      try { localStorage.setItem(MEMO, JSON.stringify(vivo)); } catch (e) {}
      aplicar(Render.unir(base, Render.norm(vivo)));
      console.info("Sheet: datos al día");
    } catch (e) { console.warn("Sheet: no respondió (" + e.message + "), se queda lo que ya se ve"); }
  }
  return { base: () => !!base, archivo, doc, refrescar };
})();

/* cambia el contenido de la página sin recargar (así el sonido no se corta) */
function cambiar(doc) {
  document.title = doc.title;
  const dm = $('meta[name="description"]', doc); if (dm) $('meta[name="description"]').setAttribute("content", dm.content);
  $("main").replaceWith(document.adoptNode($("main", doc)));
  $("#nav").innerHTML = $("#nav", doc).innerHTML;
  const cta = $(".cta"), cta2 = $(".cta", doc); cta.href = cta2.href; cta.textContent = cta2.textContent;
  const fl = $(".flota-wa"), fl2 = $(".flota-wa", doc); fl.href = fl2.href; $("span", fl).textContent = $("span", fl2).textContent;
}

/* navegación suave (en la web publicada) */
const SUAVE = /^https?:$/.test(location.protocol) && "fetch" in window;
let verMenu = () => {};
async function irA(url, empujar = true) {
  await cortina.cerrar();
  try {
    let doc;
    if (Datos.base()) doc = Datos.doc(Datos.archivo(url));
    else {
      const r = await fetch(url, { credentials: "same-origin" });
      if (!r.ok) throw 0;
      doc = new DOMParser().parseFromString(await r.text(), "text/html");
    }
    cambiar(doc);
    if (empujar) history.pushState({ suave: 1 }, "", url);
    const destino = location.hash && document.getElementById(location.hash.slice(1));
    scrollTo(0, 0);
    iniciarPagina(); verMenu();
    $$(".sonar").forEach((b) => b.setAttribute("aria-pressed", String(Sonido.on)));
    if (destino && !destino.matches("template")) destino.scrollIntoView();
    $("main").focus({ preventScroll: true });
  } catch (e) { location.href = url; return; }
  cortina.abrir();
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || !/\.html$/.test(u.pathname) || (u.pathname === location.pathname && u.hash)) return;
  e.preventDefault();
  if (SUAVE) irA(u.href);
  else { guardar("caribay-pasa", "1"); cortina.cerrar().then(() => (location.href = u.href)); }
});
addEventListener("popstate", () => { if (SUAVE) irA(location.href, false); });

document.addEventListener("DOMContentLoaded", () => {
  verMenu = menu(); motas(); iniciarPagina();
  if (leer("caribay-sonido") === "1" && !$("#umbral")) Sonido.poner(true);
  if (leer("caribay-pasa") === "1") { guardar("caribay-pasa", "0"); $("#cortina").className = "cerrado"; requestAnimationFrame(() => cortina.abrir()); }
  Datos.refrescar();
});
