// AM-006 · Pruebas de las reglas con casos sueltos (texto, plazos, ámbito, sector).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plano, palabrasEn } from '../src/texto.ts';
import { fechaDeTexto, plazoDe, cotaDiasNaturales } from '../src/plazos.ts';
import { enAmbito, codigosAPedir } from '../src/ambito.ts';
import { sectorCubre, clasificar } from '../src/clasificar.ts';
import { CRITERIOS_BORRADOR, EMPRESAS_BORRADOR } from '../src/perfil-borrador.ts';
import type { DetalleBDNS, Empresa, ResumenBDNS } from '../src/tipos.ts';

const HOY = '2026-12-07';

function conv(p: Partial<DetalleBDNS>): DetalleBDNS {
  return {
    codigoBDNS: '1', organo: { nivel1: 'AUTONOMICA', nivel2: 'GALICIA', nivel3: 'INEGA' }, fechaRecepcion: '2026-12-01',
    tipoConvocatoria: 'Concurrencia competitiva - canónica', descripcion: 'Ayudas de prueba',
    tiposBeneficiarios: [{ descripcion: 'GRAN EMPRESA' }, { descripcion: 'PYME Y PERSONAS FÍSICAS QUE DESARROLLAN ACTIVIDAD ECONÓMICA' }],
    sectores: [], regiones: [{ descripcion: 'ES11 - GALICIA' }],
    fechaInicioSolicitud: '2026-12-10', fechaFinSolicitud: '2027-01-31', textInicio: null, textFin: null, ...p,
  };
}

const RESIDUOS: Empresa = { clave: 'R', nombre: 'Residuos SL', cnae: ['38.11'], secciones: ['E'], tamano: 'PYME', nuts: ['ES111'], confirmado: true };

test('texto: sin tildes ni mayúsculas, también en gallego', () => {
  assert.equal(plano('  Eficiencia  ENERXÉTICA en Coruña '), 'eficiencia enerxetica en coruna');
  assert.deepEqual(palabrasEn('Ayudas a la Economía Circular y RESIDUOS', ['circular', 'residu', 'pesca']), ['circular', 'residu']);
});

test('plazos: fechas escritas de varias formas', () => {
  assert.equal(fechaDeTexto('18/12/2026 14:00'), '2026-12-18');
  assert.equal(fechaDeTexto('16 de abril de 2027 a las 14:00 horas'), '2027-04-16');
  assert.equal(fechaDeTexto('El día 4 de diciembre de 2026, a las 12.00'), '2026-12-04');
  assert.equal(fechaDeTexto('4 de decembro do 2026'), '2026-12-04');
  assert.equal(fechaDeTexto('15 días hábiles a partir de la publicación del extracto'), null);
  assert.equal(fechaDeTexto(null), null);
});

test('plazos: abierto, pendiente, cerrado y sin fecha', () => {
  assert.equal(plazoDe(conv({ fechaInicioSolicitud: '2026-12-01' }), HOY).estado, 'ABIERTO');
  assert.equal(plazoDe(conv({ fechaInicioSolicitud: '2026-12-01' }), HOY).diasRestantes, 55);
  assert.equal(plazoDe(conv({}), HOY).estado, 'PENDIENTE');
  assert.equal(plazoDe(conv({ fechaInicioSolicitud: '2026-11-01', fechaFinSolicitud: '2026-12-06' }), HOY).estado, 'CERRADO');
  const rel = plazoDe(conv({ fechaInicioSolicitud: null, fechaFinSolicitud: null, textFin: '15 días hábiles desde la publicación del extracto' }), HOY);
  assert.equal(rel.estado, 'SIN_FECHA');
  assert.match(rel.texto, /15 días hábiles/);
  // Sin fecha, pero con la fecha escrita en el texto
  assert.equal(plazoDe(conv({ fechaInicioSolicitud: null, fechaFinSolicitud: null, textInicio: '20/11/2026 08:00', textFin: '18/12/2026 14:00' }), HOY).fin, '2026-12-18');
});

test('plazos: plazo relativo al extracto ya publicado', () => {
  assert.equal(cotaDiasNaturales('Diez días (10) naturales a contar desde el día siguiente al de la publicación del extracto en BOE'), 10);
  assert.equal(cotaDiasNaturales('15 días hábiles desde la publicación'), 35);
  assert.equal(cotaDiasNaturales('Un mes desde la publicación del extracto'), 31);
  assert.equal(cotaDiasNaturales('El plazo de presentación de las candidaturas será de tres meses.'), 93);
  assert.equal(cotaDiasNaturales('18/12/2026 14:00'), null);
  const extracto = (fecha: string) => [{ numAnuncio: 1, titulo: null, url: null, cve: null, desDiarioOficial: 'BOE', datPublicacion: fecha }];
  const rel = { fechaInicioSolicitud: null, fechaFinSolicitud: null, textInicio: 'Día siguiente a la publicación del extracto', textFin: 'Diez días (10) naturales' };
  // Extracto del 18/09: cerró el 28/09
  const p = plazoDe(conv({ ...rel, anuncios: extracto('2026-09-18') }), HOY);
  assert.equal(p.estado, 'CERRADO');
  assert.match(p.texto, /como tarde el 2026-09-28/);
  assert.equal(clasificar(conv({ ...rel, anuncios: extracto('2026-09-18') }), [RESIDUOS], CRITERIOS_BORRADOR, HOY).motivos[0], 'plazo cerrado como tarde el 2026-09-28');
  // Extracto del 01/12: aún puede estar abierto
  assert.equal(plazoDe(conv({ ...rel, anuncios: extracto('2026-12-01') }), HOY).estado, 'SIN_FECHA');
  // Sin extracto publicado todavía: sin fecha
  assert.equal(plazoDe(conv(rel), HOY).estado, 'SIN_FECHA');
});

test('plazos: fin anterior al registro en la BDNS es una errata y no cierra la convocatoria', () => {
  const p = plazoDe(conv({ fechaRecepcion: '2026-11-02', fechaInicioSolicitud: '2025-05-15', fechaFinSolicitud: '2025-09-15' }), HOY);
  assert.equal(p.estado, 'SIN_FECHA');
  assert.match(p.texto, /anterior al registro/);
});

test('ámbito: Estado, Xunta, Diputación, A Coruña y Arteixo; no otras comunidades ni concellos', () => {
  const r = (nivel1: string, nivel2: string, nivel3 = ''): ResumenBDNS => ({ id: 1, numeroConvocatoria: '1', descripcion: '', fechaRecepcion: HOY, nivel1, nivel2, nivel3 });
  const a = CRITERIOS_BORRADOR.ambito;
  assert.equal(enAmbito(r('ESTADO', 'MINISTERIO DE CIENCIA'), a), true);
  assert.equal(enAmbito(r('AUTONOMICA', 'GALICIA'), a), true);
  assert.equal(enAmbito(r('AUTONOMICA', 'CATALUÑA'), a), false);
  assert.equal(enAmbito(r('LOCAL', 'DIPUTACIÓN PROV. DE A CORUÑA'), a), true);
  assert.equal(enAmbito(r('LOCAL', 'CORUÑA, A'), a), true);
  assert.equal(enAmbito(r('LOCAL', 'ARTEIXO'), a), true);
  assert.equal(enAmbito(r('LOCAL', 'BARBADÁS'), a), false);
  assert.equal(enAmbito(r('OTROS', 'CÁMARA DE COMERCIO DE LA CORUÑA'), a), true);
  assert.equal(enAmbito(r('LOCAL', null as unknown as string), a), false);
  assert.deepEqual(codigosAPedir([r('ESTADO', 'X'), { ...r('AUTONOMICA', 'GALICIA'), numeroConvocatoria: '2' }], a, ['1']), ['2']);
});

test('sector: sección, división y grupo cubren la actividad; otro código no', () => {
  assert.equal(sectorCubre('E', RESIDUOS), true);
  assert.equal(sectorCubre('38', RESIDUOS), true);
  assert.equal(sectorCubre('38.1', RESIDUOS), true);
  assert.equal(sectorCubre('38.11', RESIDUOS), true);
  assert.equal(sectorCubre('3', RESIDUOS), false);
  assert.equal(sectorCubre('39', RESIDUOS), false);
  assert.equal(sectorCubre('C', RESIDUOS), false);
});

test('clasificar: cada regla con su motivo', () => {
  const cr = CRITERIOS_BORRADOR;
  const una = (p: Partial<DetalleBDNS>, e: Empresa = RESIDUOS) => clasificar(conv(p), [e], cr, HOY);
  assert.equal(una({}).resultado, 'ENCAJA');
  assert.equal(una({ tipoConvocatoria: 'Concesión directa - instrumental' }).resultado, 'DESCARTADA');
  assert.equal(una({ tiposBeneficiarios: [{ descripcion: 'PERSONAS FÍSICAS QUE NO DESARROLLAN ACTIVIDAD ECONÓMICA' }] }).resultado, 'DESCARTADA');
  assert.equal(una({ fechaInicioSolicitud: '2026-11-01', fechaFinSolicitud: '2026-12-01' }).resultado, 'DESCARTADA');
  assert.equal(una({ regiones: [{ descripcion: 'ES21 - PAÍS VASCO' }] }).resultado, 'NO_ENCAJA');
  assert.equal(una({ regiones: [{ descripcion: 'ES - ESPAÑA ' }] }).resultado, 'ENCAJA');
  assert.equal(una({ regiones: [{ descripcion: 'XXXX - TODO EL MUNDO' }] }).resultado, 'ENCAJA');
  assert.equal(una({ sectores: [{ descripcion: 'Pesca', codigo: '03' }] }).resultado, 'NO_ENCAJA');
  assert.equal(una({ sectores: [{ descripcion: 'Residuos', codigo: '38' }, { descripcion: 'Pesca', codigo: '03' }] }).resultado, 'ENCAJA');
  assert.equal(una({ sectores: [{ descripcion: 'Administrativas', codigo: 'O' }] }).resultado, 'ENCAJA');
  assert.equal(una({ sectores: [{ descripcion: 'I+D', codigo: '72' }] }).resultado, 'ENCAJA');
  assert.equal(una({ descripcion: 'Ayudas a la producción audiovisual' }).resultado, 'NO_ENCAJA');
  const soloPyme = { tiposBeneficiarios: [{ descripcion: 'PYME Y PERSONAS FÍSICAS QUE DESARROLLAN ACTIVIDAD ECONÓMICA' }] };
  assert.equal(una(soloPyme).resultado, 'ENCAJA');
  assert.equal(una(soloPyme, { ...RESIDUOS, tamano: 'GRANDE' }).resultado, 'NO_ENCAJA');
  const pendiente = una(soloPyme, { ...RESIDUOS, tamano: 'PENDIENTE' });
  assert.equal(pendiente.resultado, 'DUDOSA');
  assert.match(pendiente.porEmpresa[0].motivos.join(' '), /falta confirmar si el grupo es pyme/);
  assert.equal(una({ tiposBeneficiarios: [{ descripcion: 'SIN INFORMACION ESPECIFICA' }] }).resultado, 'DUDOSA');
  assert.equal(una({ tipoConvocatoria: 'Concesión directa - canónica' }).resultado, 'DUDOSA');
  assert.equal(una({ sectores: [{ descripcion: 'Pesca', codigo: '03' }] }, { ...RESIDUOS, cnae: [], secciones: [] }).resultado, 'DUDOSA');
  assert.deepEqual(una({ descripcion: 'Ayudas a la economía circular y gestión de residuos' }).interes, ['residu', 'circular']);
});

test('clasificar: con varias empresas manda la que mejor encaja', () => {
  const pesca: Empresa = { ...RESIDUOS, clave: 'P', cnae: ['03.11'], secciones: ['A'] };
  const r = clasificar(conv({ sectores: [{ descripcion: 'Pesca', codigo: '03' }] }), [RESIDUOS, pesca], CRITERIOS_BORRADOR, HOY);
  assert.equal(r.resultado, 'ENCAJA');
  assert.deepEqual(r.porEmpresa.map((x) => x.resultado), ['NO_ENCAJA', 'ENCAJA']);
});

test('el perfil está confirmado por Subvenciones: todas pyme y con CNAE', () => {
  assert.ok(EMPRESAS_BORRADOR.every((e) => e.confirmado && e.tamano === 'PYME' && e.cnae.length > 0 && e.nuts.length > 0));
  const r = clasificar(conv({}), EMPRESAS_BORRADOR, CRITERIOS_BORRADOR, HOY);
  assert.doesNotMatch(r.porEmpresa[0].motivos.join(' '), /sin validar/);
});

test('descartes y antecedentes: requisito conocido de las bases y notas de ediciones anteriores', () => {
  const cr = { ...CRITERIOS_BORRADOR, antecedentes: [{ texto: 'economia circular', nota: 'pedida en una edición anterior' }] };
  const pel = clasificar(conv({ descripcion: 'Programa ... en el año 2028. (PEL-EMPRENDE INVEST/2028)' }), EMPRESAS_BORRADOR, cr, HOY);
  assert.equal(pel.resultado, 'NO_ENCAJA');
  assert.match(pel.porEmpresa[0].motivos.join(' '), /menos de 10.000 habitantes/);
  // Un descarte solo para una empresa deja a las demás
  const solo = { ...cr, descartes: [{ texto: 'economia circular', motivo: 'antigüedad', empresas: [EMPRESAS_BORRADOR[0].clave] }] };
  const r = clasificar(conv({ descripcion: 'Ayudas a la economía circular' }), EMPRESAS_BORRADOR, solo, HOY);
  assert.equal(r.porEmpresa[0].resultado, 'NO_ENCAJA');
  assert.equal(r.porEmpresa[1].resultado, 'ENCAJA');
  // El antecedente se enseña y no cambia el resultado
  assert.equal(r.resultado, 'ENCAJA');
  assert.deepEqual(r.motivos, ['antecedente: pedida en una edición anterior']);
});
