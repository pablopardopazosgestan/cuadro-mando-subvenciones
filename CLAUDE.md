# Radar de Subvenciones — instrucciones

Repositorio **público**. Escribe siempre en castellano.

- El núcleo `src/` es copia del módulo AM-006 (`AM_Modulos/AM-006_CONVOCATORIAS_Y_PLIEGOS/codigo/src/`). No se
  cambia aquí: se cambia allí, se prueba allí y se copia (`tipos, texto, plazos, ambito, clasificar,
  perfil-borrador, libro, registro`).
- **Nada interno del grupo en este repositorio**: ni decisiones o notas sobre convocatorias, ni estructura
  societaria no pública, ni nombres de personas, correos o documentos internos. La prueba de privacidad
  (`pruebas/cuadro.test.ts`) lo vigila; si salta, no se publica.
- **El seguimiento (etapas, notas, responsable, documentación) vive solo en el navegador** (`localStorage`,
  clave `radar-subvenciones:v1`). No se añade ningún servidor, formulario ni envío de datos sin que Pablo lo
  decida: cambiaría lo que se publica.
- La lógica de la página va en `sitio/logica.js` (funciones puras, sin DOM) y se prueba en
  `pruebas/logica.test.ts`; `sitio/app.js` solo pinta y atiende eventos. Sin dependencias ni compilación:
  módulos ES que el navegador carga tal cual; Plotly solo en Análisis. Las fuentes van en `sitio/fuentes/`
  (nada se pide a otros servidores). El diseño (diario económico: blanco, tinta, pizarra, rojo solo para lo
  urgente; Source Serif 4 + Inter) está resumido al principio de `sitio/app.css`: se mantiene al añadir vistas.
- Los campos del detalle de la BDNS se guardan en `datos/extra.json` con `v: VERSION_EXTRA`
  (`cuadro/modelo.ts`). Si se añade un campo, se sube la versión y la siguiente ejecución completa las fichas
  antiguas (`--completar`).
- Aviso legal de la BDNS: citar «Origen de los datos: Intervención General de la Administración del Estado»,
  la fecha de actualización, no alterar el sentido y no sugerir que la Intervención General patrocina el
  servicio. Está en el pie de Inicio y Análisis y en Estado y fuente; no quitarlo.
- Antes de dar algo por terminado: `npm test` y `node cuadro/generar.ts`, y mirar la página en claro, oscuro
  y móvil (`python3 -m http.server 8765 --directory sitio`).
- Las ejecuciones automáticas hacen commits: `git pull --rebase` antes de trabajar.
