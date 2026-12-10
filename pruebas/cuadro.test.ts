// Cuadro de mando · Modelo del panel con el lote real (01/11 a 07/12/2026) y comprobaciones de
// privacidad: el repositorio es público y no debe llevar nada interno del grupo.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { COLUMNAS, N_COLUMNAS_SCRIPT, huellaPerfil } from '../src/libro.ts';
import type { Valor } from '../src/libro.ts';
import { fusionar } from '../src/registro.ts';
import { clasificar } from '../src/clasificar.ts';
import { CRITERIOS_BORRADOR as CR, EMPRESAS_BORRADOR as EMP } from '../src/perfil-borrador.ts';
import type { DetalleBDNS } from '../src/tipos.ts';
import { construirModelo, esViva } from '../cuadro/modelo.ts';
import type { Extra } from '../cuadro/modelo.ts';

const RAIZ = new URL('../', import.meta.url).pathname;
const detalle = JSON.parse(readFileSync(RAIZ + 'pruebas/datos/bdns-detalle.json', 'utf8')) as { [k: string]: DetalleBDNS };
const HOY = '2026-12-07';
const cab: Valor[][] = [COLUMNAS.slice(0, N_COLUMNAS_SCRIPT) as Valor[]];
const f = fusionar(cab, Object.values(detalle), EMP, CR, huellaPerfil(EMP, CR), HOY);
const extra: { [k: string]: Extra } = {};
for (const d of Object.values(detalle)) {
  const c = clasificar(d, EMP, CR, HOY);
  const pe: Extra['porEmpresa'] = {};
  for (const e of c.porEmpresa) pe[e.empresa] = e.resultado;
  extra[c.codigo] = { nivel: d.organo.nivel1 || '', porEmpresa: pe, finalidad: d.descripcionFinalidad || '' };
}
const m = construirModelo({ filas: f.filas, extra, ejecuciones: [], empresas: EMP, criterios: CR, hoy: HOY, version: 't', generado: '' });

test('el modelo recoge las 541 convocatorias del lote con el mismo reparto que el flujo', () => {
  assert.equal(m.convocatorias.length, 541);
  const n = (r: string) => m.convocatorias.filter((c) => c.resultado === r).length;
  assert.deepEqual([n('ENCAJA'), n('DUDOSA'), n('NO_ENCAJA'), n('DESCARTADA')], [4, 8, 16, 513]);
});

test('resumen coherente con las convocatorias', () => {
  const vivas = m.convocatorias.filter(esViva);
  assert.equal(m.resumen.encajanAbiertas + m.resumen.dudosasAbiertas, vivas.length);
  assert.ok(m.resumen.cierranPronto <= vivas.length);
  assert.ok(vivas.every((c) => c.plazo !== 'CERRADO'));
  assert.ok(m.claves.length >= 1);
  // resultado por sociedad disponible para todas las que encajan
  for (const c of m.convocatorias.filter((x) => x.resultado === 'ENCAJA')) assert.ok(Object.values(c.porEmpresa).includes('ENCAJA'), c.codigo);
});

test('los días y el estado se recalculan a la fecha del panel', () => {
  const tarde = construirModelo({ filas: f.filas, extra, ejecuciones: [], empresas: EMP, criterios: CR, hoy: '2027-06-30', version: 't', generado: '' });
  for (const c of tarde.convocatorias) if (c.fin && c.fin < '2027-06-30') assert.equal(c.plazo === 'CERRADO' || c.plazo === '', true, c.codigo);
});

test('el modelo no lleva las columnas internas (Decisión, Nota)', () => {
  const filas = f.filas.map((r) => r.concat(['Presentada', 'nota interna de prueba']));
  const j = JSON.stringify(construirModelo({ filas, extra, ejecuciones: [], empresas: EMP, criterios: CR, hoy: HOY, version: 't', generado: '' }));
  assert.ok(!j.includes('Presentada') && !j.includes('nota interna de prueba'));
});

// Lo que no puede aparecer en el código ni en la documentación del repositorio público. Los datos
// (datos/, sitio/datos/) son texto de la BDNS, que puede contener cualquier nombre: se comprueban por
// estructura en las pruebas siguientes.
const PROHIBIDO = [
  /(socio|propiedad|participaci[oó]n|capital|accionista)[^.\n]{0,40}\b(30|70) ?%/i, /\b(30|70) ?% (de|del) (la )?(propiedad|capital|participaci)/i,
  /organigrama/i, /@gestan/i, /@gmail/i, /\bElena\b/, /\bTom[aá]s\b/, /\bVicky\b/, /\bFinanciero\b/, /socio privado/i,
  /\bplantilla de \d+/i, /\b117 (personas|trabajadores)/i,
];

function ficheros(dir: string): string[] {
  const r: string[] = [];
  for (const n of readdirSync(dir)) {
    if (n === '.git' || n === 'node_modules' || n === 'plotly.min.js') continue;
    const p = dir + '/' + n;
    if (statSync(p).isDirectory()) r.push(...ficheros(p)); else r.push(p);
  }
  return r;
}

test('privacidad: ni el código ni la documentación llevan datos internos del grupo', () => {
  const malos: string[] = [];
  for (const p of ficheros(RAIZ.replace(/\/$/, ''))) {
    const rel = p.slice(RAIZ.length);
    if (rel === 'pruebas/cuadro.test.ts' || rel.startsWith('datos/') || rel.startsWith('sitio/datos/') || rel.startsWith('pruebas/datos/')) continue;
    const t = readFileSync(p, 'utf8');
    for (const re of PROHIBIDO) if (re.test(t)) malos.push(rel + ' → ' + re);
  }
  assert.deepEqual(malos, []);
});

test('privacidad: los datos publicados no llevan decisiones, notas ni seguimiento', () => {
  const prohibidas = ['Decisión', 'decision', 'Nota', 'notas', 'seguimiento', 'etapa', 'responsable'];
  const revisar = (j: unknown, ruta: string) => {
    if (Array.isArray(j)) { j.forEach((x, i) => revisar(x, ruta + '[' + i + ']')); return; }
    if (j && typeof j === 'object') for (const k of Object.keys(j)) {
      assert.ok(prohibidas.indexOf(k) < 0 || ruta.startsWith('cliente'), 'campo interno «' + k + '» en ' + ruta);
      revisar((j as { [k: string]: unknown })[k], ruta ? ruta + '.' + k : k);
    }
  };
  if (existsSync(RAIZ + 'sitio/datos/panel.json')) revisar(JSON.parse(readFileSync(RAIZ + 'sitio/datos/panel.json', 'utf8')), '');
  const dir = RAIZ + 'sitio/datos/fichas/';
  if (existsSync(dir)) for (const n of readdirSync(dir).slice(0, 2000)) revisar(JSON.parse(readFileSync(dir + n, 'utf8')), n);
});

test('privacidad: el registro publicado solo tiene las columnas que escribe el sistema', () => {
  if (!existsSync(RAIZ + 'datos/registro.json')) return;
  const r = JSON.parse(readFileSync(RAIZ + 'datos/registro.json', 'utf8')) as { columnas: string[]; filas: Valor[][] };
  assert.ok(!r.columnas.includes('Decisión') && !r.columnas.includes('Nota'));
  assert.ok(r.filas.every((x) => x.length <= N_COLUMNAS_SCRIPT));
});
