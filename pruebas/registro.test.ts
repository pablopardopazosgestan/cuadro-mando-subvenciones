// AM-006 · Libro y registro: lectura de la configuración desde las hojas, preselección con el
// registro, fusión de los detalles en AM006_Convocatorias y aviso. Sobre el lote real de noviembre.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clasificar } from '../src/clasificar.ts';
import { CRITERIOS_BORRADOR, EMPRESAS_BORRADOR } from '../src/perfil-borrador.ts';
import { COL, COLUMNAS, huellaPerfil, HOJA_CRITERIOS, HOJA_EMPRESAS, HOJAS_A_CREAR, hojasIniciales, leerCriterios, leerEmpresas, N_COLUMNAS_SCRIPT } from '../src/libro.ts';
import type { Valor } from '../src/libro.ts';
import { aPedir, esLunes, fusionar, isoDe, leerDetalles, leerListado, textoAviso } from '../src/registro.ts';
import type { DetalleBDNS, ResumenBDNS } from '../src/tipos.ts';
import { temasEn } from '../src/texto.ts';

const DATOS = new URL('./datos/', import.meta.url).pathname;
const listado = JSON.parse(readFileSync(DATOS + 'bdns-listado.json', 'utf8')) as ResumenBDNS[];
const detalle = JSON.parse(readFileSync(DATOS + 'bdns-detalle.json', 'utf8')) as { [k: string]: DetalleBDNS };
const HOY = '2026-12-07'; // lunes
const iniciales = hojasIniciales();
const { empresas } = leerEmpresas(iniciales[HOJA_EMPRESAS].valores);
const { criterios } = leerCriterios(iniciales[HOJA_CRITERIOS].valores);
const CABECERA: Valor[][] = [COLUMNAS];
const PERFIL = huellaPerfil(empresas, criterios);
/** Lo que devuelve Excel al leer: las columnas del script más Decisión y Nota. */
const comoLibro = (filas: Valor[][], decisiones: { [k: string]: string } = {}): Valor[][] =>
  CABECERA.concat(filas.map((f) => f.concat([decisiones[String(f[0])] || '', ''])));

test('las hojas iniciales del libro reproducen el perfil del código', () => {
  assert.deepEqual(HOJAS_A_CREAR.length, 5);
  assert.equal(empresas.length, EMPRESAS_BORRADOR.length);
  assert.deepEqual(empresas, EMPRESAS_BORRADOR);
  assert.deepEqual(criterios, CRITERIOS_BORRADOR);
  for (const k of Object.keys(detalle)) {
    assert.deepEqual(clasificar(detalle[k], empresas, criterios, HOY), clasificar(detalle[k], EMPRESAS_BORRADOR, CRITERIOS_BORRADOR, HOY));
  }
});

test('la configuración avisa de valores raros sin romperse', () => {
  const e = leerEmpresas([['x'], ['Acttia', 'Acttia', '38', 'E', 'mediana', '', 'sí', '']]);
  assert.equal(e.empresas[0].tamano, 'PENDIENTE');
  assert.equal(e.empresas[0].confirmado, true);
  assert.equal(e.avisos.length, 2);
  const c = leerCriterios([['x'], ['LOCAL', 'Coruña, A', ''], ['RARO', 'algo', ''], ['ESTADO', 'Sí', '']]);
  assert.deepEqual(c.criterios.ambito.locales, ['CORUNA, A']);
  assert.equal(c.criterios.ambito.estado, true);
  assert.equal(c.avisos.length, 1);
});

test('fechas tal como las devuelve Excel', () => {
  assert.equal(isoDe('2026-12-07'), '2026-12-07');
  assert.equal(isoDe('7/12/2026'), '2026-12-07');
  assert.equal(isoDe(46363), '2026-12-07');
  assert.equal(isoDe(''), '');
  assert.equal(esLunes('2026-12-07'), true);
  assert.equal(esLunes('2026-12-08'), false);
});

test('entrada del flujo: respuesta entera de la BDNS o array, y detalles con huecos', () => {
  assert.equal(leerListado(JSON.stringify({ content: listado.slice(0, 3) }), 3).completo, true);
  // Páginas que se solapan: repetidas no cuentan, así que se nota que falta una
  const solapado = listado.slice(0, 3).concat(listado.slice(2, 4));
  assert.deepEqual([leerListado(JSON.stringify(solapado), 4).unicas, leerListado(JSON.stringify(solapado), 4).completo], [4, true]);
  assert.equal(leerListado(JSON.stringify(listado.slice(0, 3).concat(listado.slice(2, 3))), 4).completo, false);
  const d = leerDetalles(JSON.stringify([detalle[Object.keys(detalle)[0]], null, { error: 'x' }]));
  assert.equal(d.detalles.length, 1);
  assert.equal(d.invalidos, 2);
});

test('primera ejecución: registra las 544 y avisa de las que encajan o son dudosas', () => {
  const p = aPedir(listado, criterios, CABECERA, PERFIL, HOY);
  assert.equal(p.nuevos.length, 544);
  assert.equal(p.revisar.length, 0);
  const f = fusionar(CABECERA, p.nuevos.map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  assert.equal(f.nuevas, 544);
  assert.equal(f.filas.length, 544);
  assert.ok(f.filas.every((r) => r.length === N_COLUMNAS_SCRIPT));
  // Perfil confirmado por Subvenciones el 11/12/2026: todas pyme, con su CNAE
  assert.deepEqual(f.porResultado, { ENCAJA: 8, DUDOSA: 1, NO_ENCAJA: 19, DESCARTADA: 516 });
  assert.equal(f.avisos.length, 9);
  assert.ok(f.avisos.slice(0, 8).every((a) => a.resultado === 'ENCAJA'));
  assert.equal(f.recordatorios.length, 0);
  const t = textoAviso(f, HOY);
  assert.equal(t.asunto, 'AM-006 · Subvenciones: 8 encajan, 1 dudosa');
  assert.ok(t.html.indexOf('946645') > 0);
  assert.ok(t.html.indexOf('cuadro-mando-subvenciones/#/explorar?c=946645') > 0, 'enlace a la ficha del Radar');
});

test('segunda ejecución con lo mismo: no repite avisos y respeta Decisión', () => {
  const p1 = aPedir(listado, criterios, CABECERA, PERFIL, HOY);
  const f1 = fusionar(CABECERA, p1.nuevos.map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  const libro = comoLibro(f1.filas, { '946645': 'Interesa', '941239': 'Descartada' });
  const p2 = aPedir(listado, criterios, libro, PERFIL, HOY);
  assert.equal(p2.nuevos.length, 0);
  // Encajan o dudosas sin fecha de fin, sin descartar
  assert.ok(p2.revisar.length > 0 && p2.revisar.indexOf('941239') < 0);
  const f2 = fusionar(libro, Object.keys(detalle).map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  assert.equal(f2.nuevas, 0);
  assert.equal(f2.actualizadas, 544);
  assert.equal(f2.avisos.length, 0);
  assert.equal(textoAviso(f2, HOY).html, '');
  // Mismo orden: Decisión sigue en su fila
  assert.deepEqual(f2.filas.map((r) => r[COL.codigo]), f1.filas.map((r) => r[COL.codigo]));
});

test('si cambian las fechas se vuelve a avisar, salvo si está descartada', () => {
  const p1 = aPedir(listado, criterios, CABECERA, PERFIL, HOY);
  const f1 = fusionar(CABECERA, p1.nuevos.map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  const enc = f1.avisos.filter((a) => a.resultado === 'ENCAJA').map((a) => a.codigo);
  const libro = comoLibro(f1.filas, { [enc[1]]: 'Descartada' });
  const cambiar = (k: string): DetalleBDNS => ({ ...detalle[k], fechaFinSolicitud: '2027-01-31', textFin: null });
  const f2 = fusionar(libro, [cambiar(enc[0]), cambiar(enc[1])], empresas, criterios, PERFIL, HOY);
  assert.deepEqual(f2.avisos.map((a) => a.codigo), [enc[0]]);
  assert.equal(f2.avisos[0].nueva, false);
});

test('al día siguiente se recalculan plazo y días de las filas no pedidas', () => {
  const p1 = aPedir(listado, criterios, CABECERA, PERFIL, HOY);
  const f1 = fusionar(CABECERA, p1.nuevos.map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  const abierta = f1.filas.find((r) => r[COL.plazo] === 'ABIERTO' && typeof r[COL.dias] === 'number')!;
  const despues = fusionar(comoLibro(f1.filas), [], empresas, criterios, PERFIL, '2099-01-01');
  const misma = despues.filas.find((r) => r[COL.codigo] === abierta[COL.codigo])!;
  assert.equal(misma[COL.plazo], 'CERRADO');
  assert.equal(misma[COL.dias], '');
});

test('recordatorio del lunes de las «Interesa» que cierran en 10 días o menos', () => {
  const p1 = aPedir(listado, criterios, CABECERA, PERFIL, HOY);
  const f1 = fusionar(CABECERA, p1.nuevos.map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  const pronto = f1.filas.find((r) => r[COL.plazo] === 'ABIERTO' && typeof r[COL.dias] === 'number' && (r[COL.dias] as number) <= 10)!;
  const f2 = fusionar(comoLibro(f1.filas, { [String(pronto[COL.codigo])]: 'Interesa' }), [], empresas, criterios, PERFIL, HOY);
  assert.deepEqual(f2.recordatorios.map((a) => a.codigo), [pronto[COL.codigo]]);
  assert.ok(textoAviso(f2, HOY).asunto.indexOf('«Interesa» cierran pronto') > 0);
  const martes = fusionar(comoLibro(f1.filas, { [String(pronto[COL.codigo])]: 'Interesa' }), [], empresas, criterios, PERFIL, '2026-12-08');
  assert.equal(martes.recordatorios.length, 0);
});

test('los temas del aviso salen con la palabra completa y sus tildes', () => {
  assert.deepEqual(temasEn('Ayudas para  eficiencia   energética en la Industria', criterios.interes), ['eficiencia energética', 'industria']);
  const f = fusionar(CABECERA, [detalle['946645']], empresas, criterios, PERFIL, HOY);
  assert.equal(f.filas[0][COL.temas], 'eficiencia energética');
  assert.equal(f.filas[0][COL.beneficiarios], 'gran empresa; pyme y personas físicas que desarrollan actividad económica');
});

test('convocatorias distintas con el mismo título: se avisa de todas y se señala', () => {
  const f = fusionar(CABECERA, ['946645', '946613', '946673', '946706'].map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  const terciario = f.avisos.find((a) => a.codigo === '946706')!;
  assert.deepEqual(terciario.mismoTitulo, []); // «do» y «del sector»: títulos distintos
  const industria = f.avisos.find((a) => a.codigo === '946645')!;
  assert.deepEqual(industria.mismoTitulo, ['946613']);
  const html = textoAviso(f, HOY).html;
  assert.ok(html.indexOf('Mismo título que 946613') > 0);
  assert.ok(html.indexOf('presupuesto 14.674.050 €') > 0);
});

test('una fila vacía en medio no desalinea Decisión ni Nota', () => {
  const p1 = aPedir(listado, criterios, CABECERA, PERFIL, HOY);
  const f1 = fusionar(CABECERA, p1.nuevos.map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  const libro = comoLibro(f1.filas, { '946645': 'Interesa', '941239': 'Descartada' });
  const pos = libro.findIndex((r) => r[COL.codigo] === '946645');
  const vacia: Valor[] = libro[pos + 1].map(() => '');
  libro[pos + 1] = vacia; // alguien borra el contenido de la fila de debajo
  const nueva = { ...detalle['946645'], codigoBDNS: '999999' };
  const f2 = fusionar(libro, [detalle['941239'], nueva], empresas, criterios, PERFIL, HOY);
  assert.equal(f2.filas.length, libro.length); // misma longitud + 1 nueva - cabecera
  for (let i = 1; i < libro.length; i++) {
    if (libro[i][COL.codigo] !== '') assert.equal(f2.filas[i - 1][COL.codigo], libro[i][COL.codigo]);
  }
  assert.equal(f2.filas[pos][COL.codigo], '');
  assert.equal(f2.filas[f2.primeraNueva][COL.codigo], '999999');
  // La descartada no se vuelve a avisar aunque se haya pedido
  assert.ok(f2.avisos.every((a) => a.codigo !== '941239'));
});

test('si cambia la configuración, se reclasifican las abiertas y avisa de las que pasan a encajar', () => {
  // Antes de la respuesta de Subvenciones el tamaño estaba pendiente; al confirmarlo cambia la huella
  const pendientes = empresas.map((e) => ({ ...e, tamano: 'PENDIENTE' as const }));
  const perfil1 = huellaPerfil(pendientes, criterios);
  assert.notEqual(perfil1, PERFIL);
  const p1 = aPedir(listado, criterios, CABECERA, perfil1, HOY);
  const f1 = fusionar(CABECERA, p1.nuevos.map((k) => detalle[k]), pendientes, criterios, perfil1, HOY);
  const libro = comoLibro(f1.filas);
  const p2 = aPedir(listado, criterios, libro, PERFIL, HOY);
  const abiertas = f1.filas.filter((r) => r[COL.plazo] !== 'CERRADO' && r[COL.resultado] !== 'DESCARTADA').length;
  assert.equal(p2.revisar.length, abiertas);
  const f2 = fusionar(libro, p2.revisar.map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  const nuevasEncajan = f2.avisos.filter((a) => a.resultado === 'ENCAJA').length;
  assert.equal(nuevasEncajan, 4); // de las 6 dudosas solo por el tamaño, 4 pasan a encajar (las otras 2 chocan con un descarte)
  assert.equal(aPedir(listado, criterios, comoLibro(f2.filas), PERFIL, HOY).revisar.length < p2.revisar.length, true);
});

test('no se revisan para siempre: con Decisión o registradas hace más de 120 días, no', () => {
  const p1 = aPedir(listado, criterios, CABECERA, PERFIL, HOY);
  const f1 = fusionar(CABECERA, p1.nuevos.map((k) => detalle[k]), empresas, criterios, PERFIL, HOY);
  const revisar = aPedir(listado, criterios, comoLibro(f1.filas), PERFIL, HOY).revisar;
  assert.ok(revisar.length > 0);
  const conDecision: { [k: string]: string } = {};
  for (const k of revisar) conDecision[k] = 'Presentada';
  assert.equal(aPedir(listado, criterios, comoLibro(f1.filas, conDecision), PERFIL, HOY).revisar.length, 0);
  assert.equal(aPedir(listado, criterios, comoLibro(f1.filas), PERFIL, '2027-06-01').revisar.length, 0);
});

test('una pendiente sin fecha de fin pasa a sin fecha cuando abre; fórmulas protegidas', () => {
  const fila: Valor[] = COLUMNAS.map(() => '');
  fila[COL.codigo] = '1'; fila[COL.resultado] = 'NO_ENCAJA'; fila[COL.plazo] = 'PENDIENTE'; fila[COL.inicio] = '2026-12-10';
  fila[COL.titulo] = '=Ayudas raras';
  const f = fusionar(CABECERA.concat([fila]), [], empresas, criterios, PERFIL, '2026-12-11');
  assert.equal(f.filas[0][COL.plazo], 'SIN_FECHA');
  assert.equal(f.filas[0][COL.titulo], "'=Ayudas raras");
});
