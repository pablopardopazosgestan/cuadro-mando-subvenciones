# Radar de Subvenciones

Herramienta de trabajo para quien gestiona las subvenciones de una empresa o grupo. Lee cada día laborable la
**Base de Datos Nacional de Subvenciones (BDNS)** y compara cada convocatoria de los organismos vigilados con
el perfil de cada sociedad del grupo (cinco en esta instalación, todas pyme). Usa **reglas fijas, sin IA**, y cada
resultado dice su motivo.

**Enlace:** https://pablopardopazosgestan.github.io/cuadro-mando-subvenciones/

## Qué hace por la persona a cargo

- **Inicio:** titular con lo que pide atención hoy, seis cifras y el **radar**: cada convocatoria viva es un
  punto (cuanto más cerca del centro, antes cierra; sector según la administración; tamaño según el
  presupuesto; aro rojo si cierra pronto). Al pasar por encima se ve su resumen y al pulsarlo se abre su ficha.
  Debajo, próximos plazos, su seguimiento, el embudo de lo que filtra el radar, destacadas y claves de la semana.
- **Oportunidades:** búsquedas rápidas de un clic con su recuento (encajan, dudosas, por abrir, mínimis, Plan de
  Recuperación, mayor presupuesto, mi seguimiento, todo el archivo), buscador sin tildes, filtros con recuento (resultado, plazo, sociedad, organismo, tema,
  régimen de mínimis, fondos europeos, seguimiento), orden y vista en tarjetas o tabla. Los filtros quedan
  en el enlace, para compartir una búsqueda. Exporta a Excel (CSV) y al calendario (.ics).
- **Ficha de cada convocatoria:** cuenta atrás y barra del plazo, datos clave, encaje por sociedad con su
  motivo, **documentos oficiales descargables** (bases, extractos), anuncios en boletines, sede electrónica,
  ayuda de Estado y mínimis. Botones para seguirla, llevarla al calendario, copiar un resumen, enviarlo por
  correo e imprimir la ficha. Con **← →** (o las flechas de la cabecera) se pasa a la anterior o la siguiente
  de la lista que se está viendo, sin cerrarla. Las nuevas desde la última visita llevan la marca «Nueva».
- **Seguimiento:** tablero que se arrastra (bandeja → en estudio → preparando → presentada → concedida,
  denegada o descartada), con prioridad, responsable, fecha límite interna, notas y lista de documentación
  para cada convocatoria. Exporta a Excel y al calendario; copia de seguridad e importación en JSON.
- **Calendario:** mes con cierres, aperturas y fechas internas, agenda de 60 días y archivo .ics con aviso
  tres días antes.
- **Análisis:** lo publicado por semana y resultado, organismos, administraciones, temas y presupuesto.
- **Perfil y reglas, estado y fuente:** con qué datos decide, cada actualización y el aviso legal.
- Buscador rápido (Ctrl/⌘ K), campana de novedades desde la última visita, modo claro y oscuro, impresión y
  móvil con barra de navegación inferior.
- **Diseño:** el de la página de gráficos de un diario económico: blanco y tinta, pizarra para lo que encaja,
  rojo solo para lo urgente. Letras Source Serif 4 (titulares y cifras) e Inter (texto), servidas desde el propio
  sitio (`sitio/fuentes/`, licencia SIL Open Font License): la página no pide nada a otros servidores.

**El seguimiento se guarda solo en el navegador** de quien lo usa (localStorage): no se publica ni se envía a
ningún sitio. Para llevarlo a otro equipo, *Copia de seguridad* e *Importar copia*.

## Cómo funciona

`.github/workflows/actualizar.yml`, de lunes a viernes a las 05:17, 11:17 y 17:17 UTC (GitHub las retrasa a veces): pruebas → `node cuadro/actualizar.ts`
(lee la BDNS de los últimos 7 días, pide el detalle de lo nuevo de los organismos vigilados, lo clasifica y
completa las fichas antiguas) → `node cuadro/generar.ts` → prueba de privacidad → commit de `datos/` y
`sitio/datos/` → GitHub Pages. A mano: pestaña *Actions* → *Actualizar y publicar* → *Run workflow*.

| Carpeta | Contenido |
|---|---|
| `src/` | núcleo de reglas, **copia exacta** del módulo AM-006 (el mismo código que el flujo que avisa por correo) |
| `cuadro/` | `actualizar.ts` (BDNS), `modelo.ts` (cálculos del panel y de las fichas), `generar.ts` |
| `config/cliente.json` | nombre del producto y del cliente, etapas del seguimiento, lista de documentación, días de «cierra pronto» |
| `sitio/` | página estática: `index.html`, `app.css`, `logica.js` (lógica pura, probada: también la posición de cada punto del radar), `app.js` (vistas), Plotly y `fuentes/` |
| `datos/` | registro acumulado, detalle de cada convocatoria, publicadas por día y ejecuciones |
| `sitio/datos/` | `panel.json` (lista y resumen) y `fichas/<código>.json` (detalle, se carga al abrir la ficha) |

```bash
npm test                                  # 46 pruebas: reglas, modelo, lógica de la página y privacidad
node cuadro/actualizar.ts --dias 7        # --completar N: fichas antiguas a completar por ejecución
node cuadro/generar.ts
python3 -m http.server 8765 --directory sitio   # y abrir http://127.0.0.1:8765
```

## Adaptarlo a otra empresa

Perfil de las sociedades y organismos vigilados en `src/perfil-borrador.ts` (en el módulo de origen);
nombre, etapas y documentación en `config/cliente.json`. El resto no cambia.

## Qué no se publica

Solo hay datos públicos: las convocatorias de la BDNS y un perfil de las sociedades deducido de fuentes
públicas. **Las decisiones sobre cada convocatoria y el seguimiento no se publican.** `pruebas/cuadro.test.ts`
comprueba en cada actualización que el código y la documentación no llevan datos internos y que los datos
publicados no tienen campos de decisión, notas ni seguimiento.

**Origen de los datos:** Intervención General de la Administración del Estado (BDNS, Sistema Nacional de
Publicidad de Subvenciones y Ayudas Públicas), reutilizados conforme a su aviso legal; la Intervención General
no participa ni patrocina este servicio. La clasificación es orientativa: la referencia son las bases de cada
convocatoria.
