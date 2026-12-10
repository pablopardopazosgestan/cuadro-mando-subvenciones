# Cuadro de mando de subvenciones — instrucciones

Repositorio **público**. Escribe siempre en castellano.

- El núcleo `src/` es copia del módulo AM-006 (`AM_Modulos/AM-006_CONVOCATORIAS_Y_PLIEGOS/codigo/src/`). No se
  cambia aquí: se cambia allí, se prueba allí y se copia (`tipos, texto, plazos, ambito, clasificar,
  perfil-borrador, libro, registro`).
- **Nada interno del grupo en este repositorio**: ni decisiones o notas sobre convocatorias, ni estructura
  societaria no pública, ni nombres de personas, correos o documentos internos. La prueba de privacidad
  (`pruebas/cuadro.test.ts`) lo vigila; si salta, no se publica.
- Antes de dar algo por terminado: `npm test` y `node cuadro/generar.ts`, y mirar la página.
- Las ejecuciones automáticas hacen commits: `git pull --rebase` antes de trabajar.
