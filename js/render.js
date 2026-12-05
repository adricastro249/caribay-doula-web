/* ============ Doula Caribay · armado de las páginas a partir del Google Sheet ============
   Este mismo archivo lo usa el navegador (para mostrar al instante lo último del Sheet)
   y build.js (para dejar las páginas ya armadas con la copia de respaldo). */
(function (root) {
  const SITIO = "https://caribay-doula.web.app";
  const HOJAS = ["Inicio", "Sobre mí", "Formación", "Acompañamiento", "Servicios", "Testimonios", "Recursos", "Preguntas", "Otras páginas", "Contacto", "Mensajes", "Fotos", "Vista previa", "Lecturas"];
  const HOJAS_TEXTO = ["Inicio", "Sobre mí", "Acompañamiento", "Otras páginas", "Contacto", "Mensajes", "Vista previa"];
  const NAV = [["index.html", "Inicio"], ["sobre-mi.html", "Sobre mí"], ["acompanamiento.html", "Acompañamiento"], ["historias.html", "Historias"], ["recursos.html", "Recursos"], ["preguntas.html", "Preguntas"]];
  const CLAVE_PAG = { "index.html": "inicio", "sobre-mi.html": "sobre_mi", "acompanamiento.html": "acompanamiento", "historias.html": "historias", "recursos.html": "recursos", "preguntas.html": "preguntas" };

  /* ---------- utilidades ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const quitaTildes = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const slug = (s) => quitaTildes(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const clave = (h) => quitaTildes(String(h).trim().split(/[\s(]/)[0]).toLowerCase();
  const SI = (x) => !/^no$/i.test(String(x.mostrar == null ? "" : x.mostrar).trim());
  const ps = (lista) => lista.map((x) => "<p>" + esc(x) + "</p>").join("");
  const parrafos = (txt) => String(txt || "").split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
  const idDrive = (u) => { const m = String(u || "").match(/(?:\/d\/|[?&]id=)([\w-]{20,})/); return m ? m[1] : ""; };
  const fotoURL = (u, ancho) => { const id = idDrive(u); return id ? "https://drive.google.com/thumbnail?id=" + id + "&sz=w" + (ancho || 1400) : String(u || ""); };
  const descarga = (u) => { const id = idDrive(u); return id ? "https://drive.google.com/file/d/" + id + "/view" : String(u || ""); };
  const ENCUADRE = { centro: "50% 50%", arriba: "50% 20%", abajo: "50% 85%", izquierda: "20% 50%", derecha: "80% 50%" };

  /* ---------- datos: del Sheet (cols + filas) a objetos, y unión con el respaldo ---------- */
  function norm(raw) {
    const o = {};
    Object.keys(raw || {}).forEach((h) => {
      const v = raw[h];
      if (!v || !v.cols) return;
      o[h] = (v.filas || []).map((f) => Object.fromEntries(v.cols.map((c, i) => [clave(c), String(f[i] == null ? "" : f[i]).trim()])));
    });
    return o;
  }
  function unir(resp, vivo) {
    const D = {};
    new Set(Object.keys(resp || {}).concat(Object.keys(vivo || {}))).forEach((h) => {
      if (HOJAS_TEXTO.indexOf(h) !== -1) {
        const m = new Map(((resp && resp[h]) || []).map((r) => [r.clave, r]));
        ((vivo && vivo[h]) || []).forEach((r) => { if (r.clave) m.set(r.clave, r); });
        D[h] = Array.from(m.values());
      } else D[h] = vivo && vivo[h] ? vivo[h] : (resp && resp[h]) || [];
    });
    return D;
  }
  const huella = (D) => { const s = JSON.stringify(D); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };

  /* ---------- todo lo que las páginas necesitan, ya masticado ---------- */
  function armar(D) {
    const T = {};
    HOJAS_TEXTO.forEach((h) => (D[h] || []).forEach((r) => { if (r.clave && r.texto !== "") T[r.clave] = r.texto; }));
    const num = String(T.whatsapp || "").replace(/\D/g, "");
    const wa = (t) => "https://api.whatsapp.com/send?phone=" + num + "&text=" + encodeURIComponent(t);
    const msg = (k, vars) => { let m = T["mensaje_" + k] || T.mensaje_general || ""; Object.keys(vars || {}).forEach((v) => (m = m.split("{" + v + "}").join(vars[v]))); return m; };
    const F = D["Fotos"] || [];
    const serv = (D["Servicios"] || []).filter(SI).map((s) => ({ ...s, id: slug(s.nombre), lista: String(s.incluye || "").split(/\n|\|/).map((i) => i.trim()).filter(Boolean), afuera: /despu/i.test(quitaTildes(s.aparece)) }));
    const recs = (D["Recursos"] || []).filter(SI).map((r) => {
      const e = slug(r.etapa); return { ...r, etapa: /^(embarazo|parto|posparto)$/.test(e) ? e : "" };
    });
    const lect = {};
    (D["Lecturas"] || []).filter(SI).filter((x) => x.guia && x.tipo).forEach((x) => { const k = slug(x.guia); (lect[k] = lect[k] || []).push(x); });
    Object.values(lect).forEach((l) => l.sort((a, b) => (parseFloat(a.orden) || 0) - (parseFloat(b.orden) || 0)));
    recs.forEach((r) => { r.lectura = lect[slug(r.titulo)] ? slug(r.titulo) : ""; });
    const usados = {};
    const tests = (D["Testimonios"] || []).filter(SI).map((t) => {
      let id = slug(String(t.bebe || t.nombre).split(/\s+/)[0]) || "historia"; if (usados[id]) id += "-" + (usados[id] + 1); usados[id] = (usados[id] || 0) + 1;
      return { ...t, id, tiene: !!(t.titulo && t.historia) };
    });
    /* una foto del Sheet (o la que ya viene con la web si la celda está vacía) */
    const foto = (lugar, local, pos, alt, extra) => {
      const f = F.find((x) => x.lugar === lugar) || {};
      const src = f.foto ? fotoURL(f.foto) : local;
      if (!src) return "";
      const enc = ENCUADRE[slug(f.encuadre)] || (/%/.test(f.encuadre || "") ? f.encuadre : pos);
      const respaldo = f.foto && local ? ' onerror="this.onerror=null;this.src=\'' + local + '\'"' : "";
      return '<img src="' + esc(src) + '" alt="' + esc(f.descripcion || alt || "") + '"' + (enc ? ' style="object-position:' + enc + '"' : "") + (extra ? " " + extra : "") + respaldo + ">";
    };
    const cuando = (n) => T.recursos_etiqueta && n;
    const conTitulo = (txt, atributos) => esc(txt).replace("Voces de mi linaje", "<em" + (atributos || "") + ">Voces de mi linaje</em>");
    return { D, T, num, wa, msg, F, serv, recs, lect, tests, foto, conTitulo, libro: T.enlace_libro || wa(msg("libro")), ig: String(T.instagram || "").replace(/^@/, "") };
  }

  /* ---------- piezas ---------- */
  const BEBE = '<div class="bebe-foto"><img src="img/bebe.webp" alt="" width="900" height="900"><span class="ombligo" id="ombligo"></span></div>';
  const bolsa = (clase) => '<div class="' + (clase || "bolsa") + '" aria-hidden="true"><div class="halo"></div><div class="membrana"></div><div class="reflejo"></div>' + BEBE + "</div>";
  const bolsaInicio = (clase) => bolsa(clase || "bolsa").replace('id="ombligo"', 'id="ombligo" data-cordon-inicio');
  const portal = (titulo, intro, visual, cuando) => '<header class="portal">\n  <div>\n    ' + (cuando ? '<span class="cuando">' + esc(cuando) + "</span>" : "") + "\n    <h1>" + titulo + '</h1>\n    <div class="intro">' + intro + "</div>\n  </div>\n  " + visual + "\n</header>";
  const paso = (c) => '<div class="paso"><span class="nudo" data-cordon aria-hidden="true"></span><div>' + c + "</div></div>";
  const placenta = (inner, clase) => '<div class="placenta ' + (clase || "") + '"><span class="reflejo" aria-hidden="true"></span>' + inner + "</div>";
  const nace = (h, p, extra) => '<div class="nace" data-claro>\n    <div class="sol" data-cordon aria-hidden="true"></div>\n    <h2>' + h + "</h2>\n    <p>" + p + "</p>" + (extra || "") + "\n  </div>";
  const btnWA = (C, pag, texto) => '<a class="btn" href="' + esc(C.wa(C.msg(pag))) + '" target="_blank" rel="noopener">' + esc(texto) + "</a>";

  function etapa(C, s, completo) {
    const T = C.T, lista = completo ? s.lista : s.lista.slice(0, 4), msgS = C.wa(C.msg("servicio_" + s.id));
    const clase = "etapa" + (s.afuera ? " afuera" : "");
    const boton = completo
      ? '<a class="btn" href="' + esc(msgS) + '" target="_blank" rel="noopener">' + esc(T.serv_boton_largo) + "</a>"
      : '<div class="acc-etapa"><a class="btn" href="' + esc(msgS) + '" target="_blank" rel="noopener">' + esc(T.serv_boton_corto) + '</a><a class="mas" href="acompanamiento.html#' + s.id + '">' + esc((T.serv_ver || "").replace("{nombre}", s.nombre.toLowerCase())) + "</a></div>";
    const LOC = { embarazo: ["embarazo2", "50% 50%"], parto: ["sesion-prenatal", "50% 60%"], posparto: ["posparto", "50% 25%"] }[s.id] || ["", "50% 50%"];
    return '<article class="' + clase + '" id="' + s.id + '">\n    <div class="celula"' + (s.afuera ? "" : " data-cordon") + '><div class="foto">' + C.foto("servicio_" + s.id, LOC[0] ? "img/" + LOC[0] + ".webp" : "", LOC[1], "", 'loading="lazy"') + '</div></div>\n    <div>\n      <span class="cuando">' + esc(s.momento) + "</span>\n      <h2>" + esc(s.nombre) + '</h2>\n      <p class="res">' + esc(s.resumen) + "</p>" + (completo && s.texto ? '<p class="largo">' + esc(s.texto) + "</p>" : "") +
      '\n      <ul class="puntos' + (completo ? " dos-col" : "") + '">' + lista.map((i) => "<li>" + esc(i) + "</li>").join("") + "</ul>\n      " + boton + "\n    </div>\n  </article>";
  }
  const NACE = (C) => nace(esc(C.T.nace_titulo), esc(C.T.nace_texto)).replace('<div class="nace" data-claro>', '<div class="nace" data-claro>');
  const voces = (C) => '<section class="bloque voces" id="voces">\n    <h2>' + esc(C.T.voces_titulo) + '</h2>\n    <div class="dos">' + C.tests.filter((t) => t.frase).map((t) =>
    "<figure><blockquote>«" + esc(t.frase) + "»</blockquote><figcaption>" + esc(t.nombre) + (t.bebe ? ", mamá de " + esc(t.bebe) : "") + (t.tiene ? ' · <a href="historias.html#' + t.id + '">' + esc(C.T.voces_leer) + "</a>" : "") + "</figcaption></figure>").join("") + "</div>\n  </section>";



  /* ---------- lecturas: guías que se leen en una ventana (pestaña Lecturas) ---------- */
  const tipoL = (x) => slug(x.tipo).replace(/s$/, "");
  const imgL = (x, clase) => x.foto ? '<span class="' + clase + '"><img src="' + esc(fotoURL(x.foto, 700)) + '" alt="' + esc(x.descripcion || "") + '" loading="lazy"></span>' : "";
  function lectura(filas, C) {
    const grupos = [];
    filas.forEach((x) => { const t = tipoL(x), g = grupos[grupos.length - 1]; if (g && g.t === t && /^(lugar|tarjeta|barra|circulo)$/.test(t)) g.l.push(x); else grupos.push({ t, l: [x] }); });
    const lineas = (txt) => String(txt || "").split(/\n/).map((v) => v.trim()).filter(Boolean);
    let h = "";
    const PUNTOS = { china: [90, 28], corea: [95.5, 24.5], japon: [98, 22], india: [85, 34], malasia: [93, 43], nigeria: [73, 38], mesoamerica: [51, 33], amazonia: [58.5, 43], "region-andina": [55.5, 46.5], guajira: [56.5, 38], patagonia: [57, 58] };
    const punto = (t) => Object.keys(PUNTOS).find((k) => slug(t).indexOf(k) === 0) || "";
    const lugares = (g) => {
      const cols = []; g.l.forEach((y) => { let c = cols.find((k) => k.e === y.etiqueta); if (!c) cols.push((c = { e: y.etiqueta, l: [] })); c.l.push(y); });
      return '<div class="l-lugares">' + cols.map((c) => "<div>" + (c.e ? '<span class="l-eti">' + esc(c.e) + "</span>" : "") + "<dl>" + c.l.map((y) => { const k = punto(y.titulo); return '<div class="l-lugar"' + (k ? ' data-punto="' + k + '" tabindex="0"' : "") + "><dt>" + esc(y.titulo).replace(/\s*(\([^)]*\))/, ' <small>$1</small>') + "</dt><dd>" + (y.subtitulo ? "<em>" + esc(y.subtitulo) + "</em>" : "") + (y.texto ? "<span>" + esc(y.texto) + "</span>" : "") + "</dd></div>"; }).join("") + "</dl></div>").join("") + "</div>";
    };
    const puntos = (g) => g.l.map((y) => punto(y.titulo)).filter(Boolean).map((k) => '<span class="l-punto" data-punto="' + k + '" style="left:' + PUNTOS[k][0] + "%;top:" + PUNTOS[k][1] + '%"></span>').join("");
    let np = 0;
    grupos.forEach((g, gi) => {
      const x = g.l[0];
      if (g.usado) return;
      const sig = grupos[gi + 1];
      if (g.t === "encabezado" && x.foto && sig && sig.t === "lugar") {
        sig.usado = true;
        h += '<section class="l-mundo"><h3>' + esc(x.titulo) + '</h3><div class="l-mundo-in"><figure><div class="l-mapa"><img src="' + esc(fotoURL(x.foto, 1200)) + '" alt="' + esc(x.descripcion || "") + '" loading="lazy">' + puntos(sig) + "</div>" + (x.texto ? "<figcaption>" + esc(x.texto) + "</figcaption>" : "") + "</figure>" + lugares(sig) + "</div></section>";
        return;
      }
      if (g.t === "portada") h += '<header class="l-portada">' + imgL(x, "l-orbe") + '<div>' + (x.etiqueta ? '<span class="l-eti">' + esc(x.etiqueta) + "</span>" : "") + "<h2>" + esc(x.titulo) + "</h2>" + (x.subtitulo ? '<p class="l-sub">' + esc(x.subtitulo) + "</p>" : "") + "</div></header>";
      else if (g.t === "encabezado") h += '<div class="l-enc">' + (x.etiqueta ? '<span class="l-eti">' + esc(x.etiqueta) + "</span>" : "") + "<h3>" + esc(x.titulo) + "</h3>" + (x.subtitulo ? '<p class="l-sub">' + esc(x.subtitulo) + "</p>" : "") + (x.texto ? "<p>" + esc(x.texto) + "</p>" : "") + "</div>";
      else if (g.t === "principio") h += '<section class="l-principio' + (np++ % 2 ? " l-der" : "") + (["", " ef-fuego", "", " ef-vapor"][np] || "") + '">' + imgL(x, "l-orbe") + '<div>' + (x.etiqueta ? '<span class="l-eti">' + esc(x.etiqueta) + "</span>" : "") + "<h3>" + esc(x.titulo) + "</h3>" + (x.subtitulo ? '<p class="l-sub">' + esc(x.subtitulo) + "</p>" : "") + (x.texto ? '<ul class="l-pildoras">' + lineas(x.texto).map((v) => "<li>" + esc(v) + "</li>").join("") + "</ul>" : "") + "</div></section>";
      else if (g.t === "lugar") { h += lugares(g); } else if (g.t === "tarjeta") h += '<div class="l-tarjetas">' + g.l.map((y) => '<article class="l-tarjeta"><div class="l-cab">' + imgL(y, "l-mini") + "<div><h4>" + esc(y.titulo) + "</h4>" + (y.subtitulo ? "<em>" + esc(y.subtitulo) + "</em>" : "") + "</div></div>" + (y.texto ? "<p>" + esc(y.texto) + "</p>" : "") + "</article>").join("") + "</div>";
      else if (g.t === "barra") {
        const max = Math.max(1, ...g.l.map((y) => parseFloat(String(y.valor).replace(",", ".")) || 0));
        h += '<ul class="l-barras">' + g.l.map((y) => { const v = parseFloat(String(y.valor).replace(",", ".")) || 0; return '<li><div class="l-quien"><b>' + esc(y.titulo) + "</b>" + (y.subtitulo ? "<em>" + esc(y.subtitulo) + "</em>" : "") + '</div><div class="l-barra"><i style="--w:' + Math.max(18, Math.round((v / max) * 100)) + '%"><span>' + esc(y.dato) + "</span></i></div>" + (y.texto ? "<p>" + esc(y.texto) + "</p>" : "") + "</li>"; }).join("") + "</ul>";
      } else if (g.t === "circulo") h += '<ul class="l-circulos">' + g.l.map((y) => "<li>" + imgL(y, "l-orbe") + "<span>" + esc(y.titulo) + "</span></li>").join("") + "</ul>";
      else if (x.texto || x.titulo) h += '<div class="l-enc">' + (x.titulo ? "<h3>" + esc(x.titulo) + "</h3>" : "") + (x.texto ? "<p>" + esc(x.texto) + "</p>" : "") + "</div>";
    });
    return h;
  }

  /* ---------- datos estructurados para Google (JSON-LD) ---------- */
  function datosGoogle(archivo, C, url, titulo, desc) {
    const T = C.T, zonas = String(T.zona || "").split(/[+,·]/).map((z) => z.trim()).filter(Boolean);
    const negocio = { "@type": "ProfessionalService", "@id": SITIO + "/#doula", name: "Doula Caribay", url: SITIO + "/",
      description: T.seo_inicio_descripcion || "", image: SITIO + "/img/compartir.jpg", logo: SITIO + "/img/icono-192.png",
      telephone: C.num ? "+" + C.num : undefined, priceRange: "$$",
      areaServed: zonas.length ? zonas.map((z) => ({ "@type": "Place", name: z + ", Buenos Aires, Argentina" })) : "Buenos Aires, Argentina",
      address: { "@type": "PostalAddress", addressRegion: "Buenos Aires", addressCountry: "AR" },
      knowsLanguage: "es", sameAs: C.ig ? ["https://www.instagram.com/" + C.ig + "/"] : undefined,
      founder: { "@id": SITIO + "/#caribay" },
      hasOfferCatalog: { "@type": "OfferCatalog", name: "Acompañamiento de doula", itemListElement: C.serv.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: "Acompañamiento de doula en " + String(s.nombre).toLowerCase(), description: s.resumen || "" } })) } };
    const persona = { "@type": "Person", "@id": SITIO + "/#caribay", name: "Alexandra Caribay Caraballo Moreno", alternateName: "Caribay", jobTitle: "Doula profesional certificada",
      url: SITIO + "/sobre-mi.html", worksFor: { "@id": SITIO + "/#doula" }, sameAs: C.ig ? ["https://www.instagram.com/" + C.ig + "/"] : undefined,
      hasCredential: (C.D["Formación"] || []).filter(SI).map((f) => ({ "@type": "EducationalOccupationalCredential", name: f.titulo, recognizedBy: { "@type": "Organization", name: f.institucion } })) };
    const pagina = { "@type": "WebPage", "@id": url + "#pagina", url, name: titulo, description: desc, inLanguage: "es-AR", isPartOf: { "@type": "WebSite", "@id": SITIO + "/#sitio", url: SITIO + "/", name: "Doula Caribay", inLanguage: "es-AR" }, about: { "@id": SITIO + "/#doula" } };
    const g = [pagina, negocio, persona];
    if (archivo !== "index.html") g.push({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Inicio", item: SITIO + "/" }, { "@type": "ListItem", position: 2, name: (NAV.find((n) => n[0] === archivo) || [])[1], item: url }] });
    if (archivo === "preguntas.html") g.push({ "@type": "FAQPage", "@id": url + "#faq", mainEntity: (C.D["Preguntas"] || []).filter(SI).map((p) => ({ "@type": "Question", name: p.pregunta, acceptedAnswer: { "@type": "Answer", text: p.respuesta } })) });
    return '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@graph": g }).replace(/</g, "\\u003c") + "</script>";
  }

  /* ---------- cascarón común (cabecera, cierre, botones flotantes) ---------- */
  function pagina(archivo, D, opc) {
    const C = armar(D), T = C.T, V = (opc && opc.v) || "", k = CLAVE_PAG[archivo];
    const titulo = T["seo_" + k + "_titulo"] || "Doula Caribay", desc = T["seo_" + k + "_descripcion"] || "";
    const cuerpo = PAGINAS[archivo](C);
    const nav = NAV.map((n) => '<a href="' + n[0] + '"' + (n[0] === archivo ? ' aria-current="page"' : "") + ">" + n[1] + "</a>").join("");
    const wp = esc(C.wa(C.msg(k)));
    const url = SITIO + "/" + (archivo === "index.html" ? "" : archivo);
    const curva = /sobre-mi|historias|recursos|preguntas/.test(archivo) ? "ola" : 0;
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="es_AR"><meta property="og:site_name" content="Doula Caribay">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${SITIO}/img/compartir.jpg"><meta property="og:image:width" content="630"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Doula Caribay · Acompañamiento en embarazo, parto y posparto">
<meta name="twitter:card" content="summary"><meta name="twitter:image" content="${SITIO}/img/compartir.jpg">
<meta name="theme-color" content="#2B0F10">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Figtree:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="icon" type="image/png" sizes="48x48" href="img/icono-48.png">
<link rel="icon" type="image/png" sizes="192x192" href="img/icono-192.png">
<link rel="apple-touch-icon" href="img/icono-180.png">
<link rel="stylesheet" href="css/viaje.css?v=${V}">
${datosGoogle(archivo, C, url, titulo, desc)}
</head>
<body>
<canvas id="motas" aria-hidden="true"></canvas>
<header class="barra oscuro" id="barra">
  <a class="logo" href="index.html" aria-label="Doula Caribay, inicio"><img src="img/firma.webp" alt="Doula Caribay"></a>
  <nav id="nav" aria-label="Principal">${nav}</nav>
  <a class="cta" href="${wp}" target="_blank" rel="noopener">${esc(T.cabecera_boton)}</a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Abrir menú"><i></i><i></i></button>
</header>
<main tabindex="-1"${curva ? ' data-curva="' + curva + '"' : ""}>
${cuerpo}
<section class="cierre" id="contacto">
  <h2>${esc(T.cierre_titulo)}</h2>
  <p>${esc(T.cierre_texto)}</p>
  <a class="btn" href="${wp}" target="_blank" rel="noopener">${esc(T.cierre_boton)}</a>
  <div class="datos"><span>${esc(T.zona)}</span><span>${esc(T.modalidad)}</span>${C.ig ? `<a class="ig" href="https://www.instagram.com/${esc(C.ig)}" target="_blank" rel="noopener" aria-label="Instagram de Caribay: @${esc(C.ig)}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" class="p"/></svg><span>${esc(C.ig)}</span></a>` : ""}</div>
  <p class="pie">${esc(T.pie)}</p>
</section>
</main>
<a class="flota-wa" href="${wp}" target="_blank" rel="noopener" aria-label="Escríbeme por WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 1 3.4 6.5L4 20l1.2-3.6A8 8 0 0 1 4 12z"/><path d="M9 11h6M9 14h4"/></svg><span>${esc(T.flota_texto)}</span></a>
<button class="latido sonar" type="button" aria-pressed="false" aria-label="Escuchar el latido"><i aria-hidden="true"></i><span>Latido</span></button>
<button class="arriba" type="button" aria-label="Volver arriba"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 12l6-6 6 6"/></svg></button>
${(opc && opc.scripts) || ""}</body>
</html>
`;
  }

  /* ---------- las seis páginas ---------- */
  const PAGINAS = {
    "index.html": (C) => {
      const T = C.T, antes = C.serv.filter((s) => !s.afuera), despues = C.serv.filter((s) => s.afuera);
      const datos = { wa: C.num, servicios: Object.fromEntries(C.serv.map((s) => [s.id, { texto: s.texto, incluye: s.lista }])),
        recursos: C.recs.filter((r) => r.enlace || r.lectura).map((r) => ({ titulo: r.titulo, enlace: r.lectura ? "recursos.html#" + r.lectura : descarga(r.enlace), etapa: r.etapa })),
        t: Object.fromEntries(Object.keys(T).filter((k) => /^etapa_/.test(k)).map((k) => [k, T[k]])),
        m: Object.fromEntries(Object.keys(T).filter((k) => /^mensaje_/.test(k)).map((k) => [k, T[k]])) };
      return `<script type="application/json" id="datos-viaje">${JSON.stringify(datos).replace(/</g, "\\u003c")}</script>
<div id="umbral" role="dialog" aria-modal="true" aria-label="Bienvenida">
  <div class="punto" aria-hidden="true"></div>
  <div class="txt">
    <p>${esc(T.bienvenida_1)}</p>
    <p>${esc(T.bienvenida_2)}</p>
    <div class="acc"><button class="btn" type="button" data-entrar="sonido">${esc(T.bienvenida_boton_sonido)}</button><button class="btn-o" type="button" data-entrar="silencio">${esc(T.bienvenida_boton_silencio)}</button></div>
  </div>
</div>

<section class="vientre" aria-labelledby="titulo">
  <div class="txt">
    <span class="cuando">${esc(T.portada_etiqueta)}</span>
    <h1 id="titulo"><span class="uno">${esc(T.portada_titulo_1)}</span> <span class="dos">${esc(T.portada_titulo_2)}</span></h1>
    <p class="baja">${esc(T.portada_subtitulo)}</p>
    <div class="acc">
      <a class="btn" href="#viaje">${esc(T.portada_boton)}</a>
      <button class="escucha sonar" type="button" aria-pressed="false"><i aria-hidden="true"></i><span>${esc(T.portada_sonido)}</span></button>
    </div>
  </div>
  ${bolsaInicio()}
</section>

<section class="viaje" id="viaje" aria-label="Mi acompañamiento">
  <p class="frase serif">${esc(T.frase_viaje)}</p>

  <div class="donde" id="donde">
    <h2>${esc(T.etapa_titulo)}</h2>
    <p>${esc(T.etapa_texto)}</p>
    <div class="opciones" role="group" aria-label="Elige tu etapa">
      <button class="op" type="button" data-etapa="embarazo" aria-pressed="false">${esc(T.etapa_embarazo)}</button>
      <button class="op" type="button" data-etapa="parto" aria-pressed="false">${esc(T.etapa_parto)}</button>
      <button class="op" type="button" data-etapa="posparto" aria-pressed="false">${esc(T.etapa_posparto)}</button>
    </div>
    <label class="fecha">${esc(T.etapa_fecha)} <span class="campo"><input type="date" id="fpp"><span class="ph" aria-hidden="true">dd/mm/aaaa</span></span></label>
    <div class="resultado" id="resultado" hidden aria-live="polite"></div>
  </div>

  ${antes.map((s) => etapa(C, s, false)).join("\n  ")}
  <div class="pedir"><p>${esc(T.pedir_texto)}</p>${btnWA(C, "inicio", T.pedir_boton)}</div>
  ${NACE(C)}
  ${despues.map((s) => etapa(C, s, false)).join("\n  ")}
</section>

<div class="luz">
  <section class="bloque cary" id="cary">
    <div class="foto">${C.foto("cary_inicio", "img/mi.webp", "", "Caribay, doula, sonriendo frente a un muro de plantas", 'loading="lazy"')}</div>
    <div>
      <h2>${esc(T.cary_titulo)}</h2>
      <p>${esc(T.cary_texto)}</p>
      <a class="mas" href="sobre-mi.html">${esc(T.cary_boton)}</a>
      <p class="libro">${C.conTitulo(T.cary_libro_texto)} <a href="${esc(C.libro)}" target="_blank" rel="noopener">${esc(T.cary_libro_boton)}</a></p>
    </div>
  </section>
  ${voces(C)}
</div>`;
    },

    "acompanamiento.html": (C) => {
      const T = C.T, antes = C.serv.filter((s) => !s.afuera), despues = C.serv.filter((s) => s.afuera);
      const lista = (pref) => Object.keys(T).filter((k) => k.indexOf(pref) === 0 && /\d+$/.test(k)).sort((a, b) => parseInt(a.split("_").pop()) - parseInt(b.split("_").pop())).map((k) => T[k]);
      const puede = ["escuchar", "informar", "confort", "decisiones"].filter((k) => T["doula_" + k + "_titulo"]);
      return portal(esc(T.acomp_titulo), ps(lista("acomp_intro_")), bolsaInicio("bolsa mini"), T.acomp_etiqueta) + `
<section class="viaje" id="servicios" aria-label="Mis servicios">
  ${antes.map((s) => etapa(C, s, true)).join("\n  ")}
  ${NACE(C)}
  ${despues.map((s) => etapa(C, s, true)).join("\n  ")}
</section>
<div class="luz">
  <section class="bloque" id="doula">
    <h2>${esc(T.doula_titulo)}</h2>
    <div class="texto">${ps(lista("doula_texto_"))}</div>
    <h3 class="serif" style="font-size:clamp(28px,2.6vw,42px);margin:clamp(30px,4vw,60px) 0 20px">${esc(T.doula_puede_titulo)}</h3>
    <div class="rejilla">${puede.map((k) => '<div class="tarjeta clara"><h3>' + esc(T["doula_" + k + "_titulo"]) + "</h3><p>" + esc(T["doula_" + k + "_texto"]) + "</p></div>").join("")}</div>
  </section>
  ${voces(C)}
</div>`;
    },

    "sobre-mi.html": (C) => {
      const T = C.T, forma = (C.D["Formación"] || []).filter(SI);
      const tx = Object.keys(T).filter((k) => /^sobre_texto_\d+$/.test(k)).sort((a, b) => parseInt(a.split("_").pop()) - parseInt(b.split("_").pop())).map((k) => T[k]);
      let h = portal(esc(T.sobre_titulo), "<p>" + esc(T.sobre_intro) + "</p>",
        '<div class="orbe arco foto"><div>' + C.foto("cary_sobre_mi", "img/mi.webp", "50% 18%", "Caribay, doula") + '</div><span class="ancla" data-cordon-inicio aria-hidden="true"></span></div>', T.sobre_etiqueta);
      h += '<section class="viaje recorrido" aria-label="' + esc(T.camino_titulo) + '">';
      h += paso("<h2>" + esc(T.camino_titulo) + '</h2><p class="grande">' + esc(T.camino_grande) + "</p>" + (tx[0] ? "<p>" + esc(tx[0]) + "</p>" : ""));
      tx.slice(1).forEach((t) => (h += paso("<p>" + esc(t) + "</p>")));
      if (forma.length) h += paso("<h2>" + esc(T.formacion_titulo) + '</h2><div class="placentas">' + forma.map((f) => placenta("<h3>" + esc(f.titulo) + "</h3><p>" + esc(f.institucion) + "</p>", "chica")).join("") + "</div>");
      const lb = esc(C.libro);
      h += nace(esc(T.libro_titulo), C.conTitulo(T.libro_texto, ' class="serif" style="font-size:1.25em"'),
        '<a class="libro-portada" href="' + lb + '" target="_blank" rel="noopener" aria-label="' + esc(T.libro_boton) + '">' + C.foto("libro_portada", "img/portada.webp", "", "Portada del libro Voces de mi linaje", 'loading="lazy"') + '</a><a class="btn" href="' + lb + '" target="_blank" rel="noopener">' + esc(T.libro_boton) + "</a>");
      return h + "</section>";
    },

    "historias.html": (C) => {
      const T = C.T, hs = C.tests.filter((t) => t.tiene);
      let caps = "", tpls = "";
      hs.forEach((t, n) => {
        const et = esc(T.historia_etiqueta) + " " + (n + 1);
        caps += '<button class="burbuja-h" type="button" data-abrir="' + t.id + '"><span class="reflejo" aria-hidden="true"></span><span class="cuando">' + et + '</span><span class="t">' + esc(t.titulo) + '</span><span class="m">' + esc(String(t.subtitulo).split(" · ")[0]) + '</span><span class="leer">' + esc(T.historia_leer) + "</span></button>";
        tpls += '<template data-historia="' + t.id + '" data-titulo="' + esc(t.titulo) + '"><span class="cuando">' + et + "</span><h2>" + esc(t.titulo) + "</h2><small>" + esc(t.subtitulo) + "</small>" + ps(parrafos(t.historia)) + "</template>";
      });
      return portal(esc(T.historias_titulo), "<p>" + esc(T.historias_intro) + "</p>", bolsaInicio("bolsa mini"), T.historias_etiqueta) +
        '<section class="viaje recorrido" aria-label="Historias">' + paso("<h2>" + esc(T.historias_bloque) + '</h2><div class="burbujas">' + caps + "</div>") +
        nace(esc(T.historias_cierre_titulo), esc(T.historias_cierre_texto), btnWA(C, "historias", T.historias_cierre_boton)) + "</section>" + tpls +
        '<dialog id="lector" aria-label="Historia completa"><button class="lector-x" type="button" aria-label="Cerrar">✕</button><div class="lector-in"><div class="lector-cuerpo"></div><div class="lector-pie"><button class="lector-sig" type="button">' + esc(T.historia_siguiente) + "<span></span></button></div></div></dialog>";
    },

    "recursos.html": (C) => {
      const T = C.T, G = [["embarazo", T.recursos_embarazo], ["parto", T.recursos_parto], ["posparto", T.recursos_posparto], ["", T.recursos_cualquiera]];
      const tarjeta = (r) => placenta("<small>" + esc(r.tipo) + "</small><h3>" + esc(r.titulo) + "</h3>" + (r.descripcion ? '<p class="desc">' + esc(r.descripcion) + "</p>" : "") +
        (r.lectura ? '<a class="btn" href="#' + r.lectura + '" data-lectura="' + r.lectura + '">' + esc(r.boton || "Ver guía") + "</a>" :
        r.enlace ? '<a class="btn" href="' + esc(descarga(r.enlace)) + '" target="_blank" rel="noopener">' + esc(r.boton || "Ver guía") + "</a>" : '<span class="pronto">' + esc(T.recursos_pronto) + "</span>"));
      let h = portal(esc(T.recursos_titulo), T.recursos_texto ? ps([T.recursos_texto]) : "", bolsaInicio("bolsa mini"), T.recursos_etiqueta) + '<section class="viaje recorrido" aria-label="Recursos">';
      G.forEach((g) => { const rs = C.recs.filter((r) => r.etapa === g[0]); if (rs.length) h += paso("<h2>" + esc(g[1]) + '</h2><div class="placentas">' + rs.map(tarjeta).join("") + "</div>"); });
      const tpl = C.recs.filter((r) => r.lectura).map((r) => '<template data-lectura="' + r.lectura + '">' + lectura(C.lect[r.lectura], C) + '<div class="l-fin">' + btnWA(C, "recursos", T.recursos_cierre_boton) + "</div></template>").join("");
      return h + nace(esc(T.recursos_cierre_titulo), esc(T.recursos_cierre_texto), btnWA(C, "recursos", T.recursos_cierre_boton)) + "</section>" + tpl +
        (tpl ? '<dialog id="lectura" aria-label="Guía"><button class="lector-x" type="button" aria-label="Cerrar">✕</button><div class="lectura-in"></div></dialog>' : "");
    },

    "preguntas.html": (C) => {
      const T = C.T, P = (C.D["Preguntas"] || []).filter(SI), grupos = [];
      P.forEach((p) => { let g = grupos.find((x) => x.t === p.bloque); if (!g) grupos.push((g = { t: p.bloque, l: [] })); g.l.push(p); });
      const burb = (l) => '<div class="burbujas">' + l.map((p) => '<details class="burbuja"><summary>' + esc(p.pregunta) + "</summary><p>" + esc(p.respuesta) + "</p></details>").join("") + "</div>";
      let h = portal(esc(T.preguntas_titulo), "<p>" + esc(T.preguntas_intro) + "</p>", bolsaInicio("bolsa mini")) + '<section class="viaje recorrido" aria-label="Preguntas">';
      grupos.forEach((g) => (h += paso((g.t ? "<h2>" + esc(g.t) + "</h2>" : "") + burb(g.l))));
      return h + nace(esc(T.preguntas_cierre_titulo), esc(T.preguntas_cierre_texto), btnWA(C, "preguntas", T.preguntas_cierre_boton)) + "</section>";
    },
  };

  const API = { SITIO, HOJAS, HOJAS_TEXTO, NAV, CLAVE_PAG, norm, unir, huella, pagina, armar, clave, slug, descarga, fotoURL, idDrive };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Render = API;
})(typeof window !== "undefined" ? window : globalThis);
