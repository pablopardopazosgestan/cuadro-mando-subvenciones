# Cuadro de mando de subvenciones

Convocatorias de subvenciones publicadas en la **Base de Datos Nacional de Subvenciones (BDNS)** que pueden
encajar con las sociedades del grupo (Acttia, Conteco y GSA), clasificadas con **reglas fijas, sin IA**, y
actualizadas de lunes a viernes.

**Enlace:** https://pablopardopazosgestan.github.io/cuadro-mando-subvenciones/

## Qué muestra

- **Resumen:** las que encajan y siguen vivas, las dudosas, las que cierran en 10 días o menos, las que aún
  no han abierto, las nuevas de la semana y el presupuesto total en juego. Cada tarjeta filtra la tabla.
- **Calendario de plazos:** de inicio a cierre, con la línea de hoy.
- **Convocatorias:** tabla filtrable (resultado, plazo, sociedad, organismo, tema, texto) y ordenable; al
  pulsar una fila se ve el motivo, el resultado por sociedad y la finalidad. Los filtros quedan en el enlace.
  Descarga en CSV e impresión.
- **Análisis:** convocatorias por semana y resultado, qué filtra el sistema, organismos y temas.
- **Perfil y reglas, y estado** de cada actualización.

## Cómo funciona

`.github/workflows/actualizar.yml`: pruebas → `node cuadro/actualizar.ts` (lee la BDNS de los últimos 7
días, pide el detalle de lo nuevo de los organismos vigilados y lo clasifica) → `node cuadro/generar.ts`
(`sitio/datos/panel.json`) → commit de `datos/` → GitHub Pages. A mano: pestaña *Actions* → *Actualizar y
publicar* → *Run workflow* (se puede indicar cuántos días leer).

- `src/`: núcleo de reglas, **copia exacta** del módulo AM-006 (el mismo código que el flujo de Power
  Automate que avisa por correo). Si cambia una regla, se cambia allí y se copia aquí.
- `cuadro/`: actualización, modelo del panel y generador. `sitio/`: página estática (Plotly).
- `datos/`: registro acumulado (`registro.json`), resultado por sociedad (`extra.json`) y ejecuciones.

```bash
npm test                          # 35 pruebas, incluida la de privacidad
node cuadro/actualizar.ts --dias 7
node cuadro/generar.ts
```

## Qué no se publica

Solo hay datos públicos: las convocatorias de la BDNS y un perfil de las sociedades deducido de fuentes
públicas. **Las decisiones del grupo sobre cada convocatoria (si interesa, si se presenta) no se publican**:
viven en el libro interno de SharePoint. `pruebas/cuadro.test.ts` comprueba en cada actualización que ningún
fichero del repositorio lleva datos internos.

Fuente: BDNS, Ministerio de Hacienda. La clasificación puede equivocarse: la referencia son las bases de cada
convocatoria.
