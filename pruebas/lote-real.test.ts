// AM-006 · Lote real: todo lo registrado en la BDNS del 01/11/2026 al 07/12/2026
// (7.680 convocatorias; 541 de organismos del ámbito, con su detalle). Se regenera con
// `npm run fixture` (ver herramientas/fixture.ts) y fija el comportamiento de las reglas:
// si una regla cambia, estas cifras cambian y hay que revisarlas a propósito.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { codigosAPedir } from '../src/ambito.ts';
import { clasificar } from '../src/clasificar.ts';
import { CRITERIOS_BORRADOR, EMPRESAS_BORRADOR } from '../src/perfil-borrador.ts';
import type { Clasificacion, DetalleBDNS, ResumenBDNS } from '../src/tipos.ts';

const DATOS = new URL('./datos/', import.meta.url).pathname;
const listado = JSON.parse(readFileSync(DATOS + 'bdns-listado.json', 'utf8')) as ResumenBDNS[];
const detalle = JSON.parse(readFileSync(DATOS + 'bdns-detalle.json', 'utf8')) as { [k: string]: DetalleBDNS };
const HOY = '2026-12-07';

const todas: { [k: string]: Clasificacion } = {};
for (const k of Object.keys(detalle)) todas[k] = clasificar(detalle[k], EMPRESAS_BORRADOR, CRITERIOS_BORRADOR, HOY);
const cuenta = (r: string) => Object.keys(todas).filter((k) => todas[k].resultado === r).length;

test('preselección: de 7.680 se piden 541, exactamente las del lote de detalle', () => {
  const pedir = codigosAPedir(listado, CRITERIOS_BORRADOR.ambito, []);
  assert.equal(listado.length, 7680);
  assert.equal(pedir.length, 541);
  assert.deepEqual(pedir.slice().sort(), Object.keys(detalle).sort());
});

test('reparto del lote con el perfil revisado', () => {
  assert.equal(cuenta('DESCARTADA'), 513);
  // Perfil revisado el 09/12/2026 (Acttia, Conteco y GSA, con CNAE deducidos). De las 8 dudosas,
  // 6 lo son solo por el tamaño del grupo (convocatorias solo para pymes), 1 por el tamaño y una
  // errata de fechas (943949) y 1 solo por la errata (939312).
  assert.equal(cuenta('NO_ENCAJA'), 16);
  assert.equal(cuenta('DUDOSA'), 8);
  // INEGA industria (946645, Acttia y Conteco), CDTI INNTERCONECTA (941239) e INEGA terciario
  // (946673 y 946706, la matriz por sus oficinas de Sabón)
  assert.equal(cuenta('ENCAJA'), 4);
});

test('las 446 concesiones directas instrumentales se descartan', () => {
  const directas = Object.keys(detalle).filter((k) => detalle[k].tipoConvocatoria === 'Concesión directa - instrumental');
  assert.equal(directas.length, 446);
  assert.ok(directas.every((k) => todas[k].resultado === 'DESCARTADA'));
});

test('casos conocidos', () => {
  // INEGA · eficiencia energética en empresas industriales (sectores B, C, D, E), gran empresa y pyme
  assert.equal(todas['946645'].resultado, 'ENCAJA');
  assert.equal(todas['946645'].plazo.estado, 'PENDIENTE');
  assert.equal(todas['946645'].plazo.fin, '2027-06-30');
  // La misma línea, solo para pymes: depende de si el grupo es pyme
  assert.equal(todas['946613'].resultado, 'DUDOSA');
  // CDTI · INNTERCONECTA-STEP, sector 72 (I+D) no excluye
  assert.equal(todas['941239'].resultado, 'ENCAJA');
  // Diputación · mantenimiento de la contratación en pymes (sector «O» genérico)
  assert.equal(todas['943976'].resultado, 'DUDOSA');
  // Cine, pesca, vino, escaparates, comedores: no encajan
  for (const k of ['945164', '944769', '942095', '943544', '939494']) assert.equal(todas[k].resultado, 'NO_ENCAJA', k);
  // INEGA · proyectos singulares con fin «2025-09-15» registrada en noviembre de 2026: errata, a revisar
  assert.equal(todas['939312'].resultado, 'DUDOSA');
  assert.match(todas['939312'].motivos.join(' '), /errata/);
});
