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

test('preselección: de 7.680 se piden 544, exactamente las del lote de detalle', () => {
  const pedir = codigosAPedir(listado, CRITERIOS_BORRADOR.ambito, []);
  assert.equal(listado.length, 7680);
  assert.equal(pedir.length, 544);
  assert.deepEqual(pedir.slice().sort(), Object.keys(detalle).sort());
});

test('reparto del lote con el perfil confirmado', () => {
  // 513 de antes y 3 concesiones directas del Concello de Carballo (vigilado desde el 11/12/2026)
  assert.equal(cuenta('DESCARTADA'), 516);
  // Perfil confirmado por Subvenciones el 11/12/2026 (cinco sociedades, todas pyme, con su CNAE).
  // Las 6 dudosas solo por el tamaño pasan a encajar; las dos del PEL que exigen domicilio en un
  // concello pequeño (943949, 943965) y la de autónomos (943983) no encajan; queda dudosa la de
  // la errata de fechas (939312).
  assert.equal(cuenta('NO_ENCAJA'), 19);
  assert.equal(cuenta('DUDOSA'), 1);
  assert.equal(cuenta('ENCAJA'), 8);
});

test('las 449 concesiones directas instrumentales se descartan', () => {
  const directas = Object.keys(detalle).filter((k) => detalle[k].tipoConvocatoria === 'Concesión directa - instrumental');
  assert.equal(directas.length, 449);
  assert.ok(directas.every((k) => todas[k].resultado === 'DESCARTADA'));
});

test('casos conocidos', () => {
  // INEGA · eficiencia energética en empresas industriales (sectores B, C, D, E), gran empresa y pyme
  assert.equal(todas['946645'].resultado, 'ENCAJA');
  assert.equal(todas['946645'].plazo.estado, 'PENDIENTE');
  assert.equal(todas['946645'].plazo.fin, '2027-06-30');
  // La misma línea, solo para pymes: el grupo es pyme
  assert.equal(todas['946613'].resultado, 'ENCAJA');
  // CDTI · INNTERCONECTA-STEP, sector 72 (I+D) no excluye
  assert.equal(todas['941239'].resultado, 'ENCAJA');
  // Diputación · mantenimiento de la contratación en pymes (sector «O» genérico)
  assert.equal(todas['943976'].resultado, 'ENCAJA');
  // Diputación · PEL que exigen domicilio en concello pequeño, y la de autónomos: no encajan
  for (const k of ['943949', '943965', '943983']) assert.equal(todas[k].resultado, 'NO_ENCAJA', k);
  // Cine, pesca, vino, escaparates, comedores: no encajan
  for (const k of ['945164', '944769', '942095', '943544', '939494']) assert.equal(todas[k].resultado, 'NO_ENCAJA', k);
  // INEGA · proyectos singulares con fin «2025-09-15» registrada en noviembre de 2026: errata, a revisar
  assert.equal(todas['939312'].resultado, 'DUDOSA');
  assert.match(todas['939312'].motivos.join(' '), /errata/);
});
