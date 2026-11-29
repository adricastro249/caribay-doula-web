/* Arma las páginas de la web con lo que hay en el Sheet.
     node build.js           usa la copia guardada (js/respaldo.js), sin internet
     node build.js --vivo    pide lo último al Sheet, lo guarda como copia y arma las páginas
   Después se publica con:  firebase deploy --only hosting */
const fs = require("fs");
const R = require("./js/render.js");
const API = fs.readFileSync("js/viaje.js", "utf8").match(/const API_URL = "([^"]+)"/)[1];
const leerRespaldo = () => { try { const s = fs.readFileSync("js/respaldo.js", "utf8"); return JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1)); } catch (e) { return {}; } };

(async () => {
  const resp = leerRespaldo();
  let vivo = {};
  if (process.argv.includes("--vivo")) {
    const r = await fetch(API + "?hojas=" + encodeURIComponent(R.HOJAS.join(",")) + "&_=" + Date.now());
    vivo = await r.json();
    if (!vivo || typeof vivo !== "object" || !Object.keys(vivo).length) throw new Error("El Sheet no respondió");
    const faltan = R.HOJAS.filter((h) => !vivo[h]);
    if (faltan.length) console.warn("Ojo: el Apps Script no entregó estas pestañas (se usa la copia): " + faltan.join(", "));
  }
  const crudo = { ...resp, ...vivo };
  const D = R.unir(R.norm(resp), R.norm(crudo));
  const V = String(Date.now());
  fs.writeFileSync("js/respaldo.js", "/* Copia del Sheet (se actualiza con: node build.js --vivo). La web la usa mientras llega lo último. */\nwindow.RESPALDO = " + JSON.stringify(crudo) + ";\n");
  const scripts = `<script src="js/respaldo.js?v=${V}"></script>\n<script src="js/render.js?v=${V}"></script>\n<script src="js/viaje.js?v=${V}"></script>\n`;
  Object.keys(R.CLAVE_PAG).forEach((f) => fs.writeFileSync(f, R.pagina(f, D, { v: V, scripts })));
  fs.writeFileSync("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + Object.keys(R.CLAVE_PAG).map((f) => `  <url><loc>${R.SITIO}/${f === "index.html" ? "" : f}</loc></url>`).join("\n") + "\n</urlset>\n");
  fs.writeFileSync("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${R.SITIO}/sitemap.xml\n`);
  console.log("Listo: " + Object.keys(R.CLAVE_PAG).length + " páginas armadas" + (process.argv.includes("--vivo") ? " con lo último del Sheet." : " con la copia guardada."));
})().catch((e) => { console.error("No se pudo: " + e.message); process.exit(1); });
