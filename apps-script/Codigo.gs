/**
 * Puente entre el Google Sheet y la web de Doula Caribay.
 * La web le pide a este script las pestañas que necesita y el script entrega solo las columnas públicas.
 * Las columnas cuyo título empieza con "Notas", "Costo" o "Interno" NUNCA salen.
 * La pestaña «Cómo usar» y las pestañas «zz …» tampoco se publican.
 */
const HOJAS_PUBLICAS = [
  "Inicio", "Sobre mí", "Formación", "Acompañamiento", "Servicios", "Testimonios", "Recursos",
  "Preguntas", "Otras páginas", "Contacto", "Mensajes", "Fotos", "Vista previa", "Lecturas",
];
const COLUMNAS_PRIVADAS = /^(notas|costo|interno)/i;
const SEGUNDOS_DE_CACHE = 60; // 1 min de memoria; además se renueva cada vez que editas el Sheet

// Cada edición en el Sheet cambia la "versión" y la web recibe los datos nuevos al instante
function onEdit() { PropertiesService.getScriptProperties().setProperty("version", String(Date.now())); }
function version_() { return PropertiesService.getScriptProperties().getProperty("version") || "1"; }

function doGet(e) {
  const pedidas = String(e.parameter.hojas || "").split(",").map((h) => h.trim())
    .filter((h) => HOJAS_PUBLICAS.indexOf(h) !== -1);
  const cache = CacheService.getScriptCache();
  const clave = version_() + "|" + pedidas.join("|");
  let json = cache.get(clave);

  if (!json) {
    const libro = SpreadsheetApp.getActive();
    const salida = {};
    pedidas.forEach((nombre) => {
      const hoja = libro.getSheetByName(nombre);
      if (!hoja) return;
      const datos = hoja.getDataRange().getDisplayValues();
      const titulos = datos.shift() || [];
      const cols = [];
      titulos.forEach((t, i) => { if (t && !COLUMNAS_PRIVADAS.test(t)) cols.push([t, i]); });
      salida[nombre] = {
        cols: cols.map((c) => c[0]),
        filas: datos.filter((f) => f.some((v) => v !== "")).map((f) => cols.map((c) => f[c[1]])),
      };
    });
    json = JSON.stringify(salida);
    try { cache.put(clave, json, SEGUNDOS_DE_CACHE); } catch (err) { /* muy grande para la caché: no pasa nada */ }
  }

  const cb = String(e.parameter.callback || "").replace(/[^\w$.]/g, "");
  return cb
    ? ContentService.createTextOutput(cb + "(" + json + ")").setMimeType(ContentService.MimeType.JAVASCRIPT)
    : ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
