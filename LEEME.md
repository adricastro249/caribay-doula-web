# Web de Doula Caribay

El contenido vive en el Google Sheet «Caribay Doula – Contenido web». La web lo lee en vivo.

## Cuando cambies código (o quieras refrescar la copia del Sheet)
1. `node build.js --vivo`   → pide lo último al Sheet, guarda la copia (js/respaldo.js) y arma las 6 páginas.
2. `git add -A && git commit -m "..." && git push`
3. `firebase deploy --only hosting`

`node build.js` (sin --vivo) arma las páginas con la copia guardada, sin internet.

## Archivos importantes
- js/render.js   → arma cada página a partir de los datos (lo usan el navegador y build.js)
- js/viaje.js    → animaciones, sonido y lectura en vivo del Sheet (API_URL arriba del todo)
- apps-script/Codigo.gs → el puente con el Sheet (se pega en Extensiones → Apps Script del Sheet)
- img/compartir.jpg → imagen que sale al compartir el enlace por WhatsApp
