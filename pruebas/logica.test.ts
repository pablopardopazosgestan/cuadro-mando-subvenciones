// Radar · Lógica de la aplicación (sitio/logica.js): plazos, filtros, calendario, exportaciones y
// seguimiento. Lo que la página decide se prueba aquí, sin navegador.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../sitio/logica.js';

const RAIZ = new URL('../', import.meta.url).pathname;
const base = {
  codigo: '1', registrada: '2026-12-01', organismo: 'XUNTA', organo: 'INEGA', nivel: 'AUTONOMICA', titulo: 'Ayudas de eficiencia energética',
  resultado: 'ENCAJA', empresas: ['Acttia'], porEmpresa: { Acttia: 'ENCAJA', GSA: 'NO_ENCAJA' }, motivos: '', temas: ['eficiencia energética'],
  plazo: 'ABIERTO', inicio: '2026-12-01', fin: '2026-12-20', dias: 10, presupuesto: 1000000, beneficiarios: 'Pymes', enlace: 'https://x/1',
  vista: '2026-12-02', finalidad: 'Industria', instrumento: '', minimis: false, mrr: false, nDocs: 1,
};
const conv = (o: object) => Object.assign({}, base, o) as typeof base;

test('plazos: días, estado a fecha de visita, urgencia y texto', () => {
  assert.equal(L.diasEntre('2026-12-10', '2026-12-18'), 8);
  assert.equal(L.diasEntre('2026-03-28', '2026-03-30'), 2); // cambio de hora: sin desfase
  const c = L.alDia(conv({}), '2026-12-15');
  assert.equal(c.dias, 5); assert.equal(L.urgencia(c, 10), 'critica'); assert.equal(L.textoPlazo(c, '2026-12-15'), 'Quedan 5 días');
  assert.equal(L.alDia(conv({}), '2026-12-21').plazo, 'CERRADO');
  assert.equal(L.alDia(conv({ inicio: '2027-01-10', fin: '2027-02-10', plazo: 'PENDIENTE' }), '2026-12-15').plazo, 'PENDIENTE');
  assert.equal(L.alDia(conv({ inicio: '2026-12-01', fin: '', plazo: 'PENDIENTE', dias: null }), '2026-12-15').plazo, 'SIN_FECHA');
  assert.equal(L.textoPlazo(L.alDia(conv({}), '2026-12-20'), '2026-12-20'), 'Cierra hoy');
  assert.equal(Math.round((L.progresoPlazo(conv({}), '2026-12-10') as number) * 100), 47);
});

test('formato: euros, miles, fechas y nombres de organismo', () => {
  assert.equal(L.euros(150000000), '150 M€'); assert.equal(L.euros(2365000), '2,4 M€'); assert.equal(L.euros(14674), '15 mil €');
  assert.equal(L.num(18209), '18.209'); assert.equal(L.fecha('2026-12-18'), '18/12/2026'); assert.equal(L.fechaLarga('2026-12-18'), '18 de diciembre de 2026');
  assert.equal(L.bonito('DIPUTACION PROVINCIAL DE CORUÑA, A'), 'Diputacion Provincial de Coruña, A');
  assert.equal(L.bonito('INSTITUTO ENERGÉTICO DE GALICIA (INEGA)'), 'Instituto Energético de Galicia (INEGA)');
  assert.equal(L.bonito('Concello de Arteixo'), 'Concello de Arteixo');
  assert.equal(L.siglas('INSTITUTO ENERGÉTICO DE GALICIA (INEGA)'), 'INEGA');
  assert.equal(L.siglas('CENTRO PARA EL DESARROLLO TECNOLÓGICO Y LA INNOVACIÓN E.P.E'), 'CDTI');
});

test('filtros: resultado, plazo, sociedad, mínimis, seguimiento y texto sin tildes', () => {
  const lista = [conv({}), conv({ codigo: '2', resultado: 'DUDOSA', minimis: true, empresas: ['GSA'], porEmpresa: { GSA: 'DUDOSA' } }),
    conv({ codigo: '3', resultado: 'NO_ENCAJA', titulo: 'Otra cosa' }), conv({ codigo: '4', plazo: 'CERRADO' })];
  const f = L.FILTROS_INICIALES();
  assert.deepEqual(lista.filter((c) => L.cumple(c, f, null)).map((c) => c.codigo), ['1', '2']);
  assert.deepEqual(lista.filter((c) => L.cumple(c, Object.assign({}, f, { empresa: ['GSA'] }), null)).map((c) => c.codigo), ['2']);
  assert.deepEqual(lista.filter((c) => L.cumple(c, Object.assign({}, f, { minimis: 'si' }), null)).map((c) => c.codigo), ['2']);
  assert.deepEqual(lista.filter((c) => L.cumple(c, Object.assign({}, f, { q: 'ENERGETICA' }), null)).map((c) => c.codigo), ['1', '2']);
  const seg = { items: { '2': L.nuevoItem('estudio', '') } };
  assert.deepEqual(lista.filter((c) => L.cumple(c, Object.assign({}, f, { seguimiento: 'si' }), seg)).map((c) => c.codigo), ['2']);
  const fc = L.facetas(lista, f, null, ['Acttia', 'GSA']);
  assert.equal(fc.resultado.NO_ENCAJA, 1); // la faceta cuenta lo que saldría al marcarla
  assert.equal(fc.plazo.CERRADO, 1);
  assert.deepEqual(L.ordenar(lista, 'presupuesto', false).length, 4);
});

test('novedades: solo vivas que interesan vistas después de la visita anterior', () => {
  const lista = [conv({ vista: '2026-12-09', registrada: '2026-12-01' }), conv({ codigo: '2', vista: '2026-12-01' }), conv({ codigo: '3', vista: '2026-12-09', plazo: 'CERRADO' })];
  assert.deepEqual(L.novedades(lista, '2026-12-05T10:00:00Z').map((c) => c.codigo), ['1']);
  assert.deepEqual(L.novedades(lista, ''), []);
});

test('calendario: eventos, rejilla del mes y archivo .ics válido', () => {
  const seg = { items: { '1': Object.assign(L.nuevoItem('preparando', ''), { limite: '2026-12-15' }) } };
  const evs = L.eventos([conv({}), conv({ codigo: '2', plazo: 'PENDIENTE', inicio: '2027-01-05', fin: '2027-02-01' })], seg);
  assert.deepEqual(evs.map((e) => e.tipo + ' ' + e.fecha), ['interno 2026-12-15', 'cierre 2026-12-20', 'apertura 2027-01-05', 'cierre 2027-02-01']);
  const mes = L.rejillaMes(2026, 11, evs);
  assert.equal(mes[0][0].fecha, '2026-11-30'); // diciembre de 2026 empieza en martes
  assert.ok(mes.flat().some((d) => d.fecha === '2026-12-20' && d.eventos.length === 1));
  const ics = L.ics(evs, '2026-12-10T08:00:00.000Z', 'Radar');
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 4);
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261220') && ics.includes('DTEND;VALUE=DATE:20261221') && ics.includes('TRIGGER:-P3D'));
  for (const linea of ics.split('\r\n')) assert.ok(new TextEncoder().encode(linea).length <= 75, 'línea larga: ' + linea);
  const largo = L.ics([{ fecha: '2026-12-20', tipo: 'cierre', codigo: '9', titulo: 'Á'.repeat(80) + ', con; comas', c: null }], '2026-12-10T08:00:00Z', 'R');
  assert.ok(largo.includes('\r\n ') && largo.includes('\\,') && largo.includes('\\;'));
});

test('exportaciones: CSV para Excel, resumen y correo', () => {
  const seg = { items: { '1': Object.assign(L.nuevoItem('presentada', ''), { notas: 'Pedir "3 ofertas"; ojo', responsable: 'Ana' }) } };
  const filas = L.filasCsv([conv({})], seg, [{ id: 'presentada', nombre: 'Presentada' }]);
  const csv = L.csv(filas);
  assert.ok(csv.startsWith('﻿Código BDNS;'));
  assert.ok(csv.includes('Presentada') && csv.includes('"Pedir ""3 ofertas""; ojo"'));
  const r = L.resumenTexto(conv({ minimis: true }), '2026-12-10');
  assert.ok(r.includes('Quedan 10 días') && r.includes('mínimis') && r.includes('https://x/1'));
  assert.ok(L.mailto('Asunto á', 'línea\notra').startsWith('mailto:?subject=Asunto%20%C3%A1&body=l%C3%ADnea%0Aotra'));
});

test('seguimiento: importar une por fecha de actualización y el avance de la documentación', () => {
  const a = { v: 1, items: { '1': Object.assign(L.nuevoItem('estudio', '2026-12-01'), { notas: 'vieja' }), '2': L.nuevoItem('estudio', '2026-12-05') }, ultimaVisita: 'x', visitaAnterior: '' };
  const b = { items: { '1': Object.assign(L.nuevoItem('presentada', '2026-12-08'), { notas: 'nueva' }), '2': L.nuevoItem('denegada', '2026-12-01'), '3': L.nuevoItem('estudio', '2026-12-02') } };
  const r = L.fusionarEstado(a, b);
  assert.equal(r.items['1'].notas, 'nueva'); assert.equal(r.items['2'].etapa, 'estudio'); assert.ok(r.items['3']); assert.equal(r.ultimaVisita, 'x');
  const it = Object.assign(L.nuevoItem('estudio', ''), { hecho: { 0: true, 2: true }, propios: [{ t: 'x', ok: true }, { t: 'y', ok: false }] });
  assert.deepEqual(L.progresoChecklist(it, ['a', 'b', 'c']), { hechos: 3, total: 5 });
});

test('la configuración del cliente tiene etapas y documentación', () => {
  const cfg = JSON.parse(readFileSync(RAIZ + 'config/cliente.json', 'utf8'));
  assert.ok(cfg.producto && cfg.etapas.length >= 3 && cfg.checklist.length >= 3);
  assert.equal(new Set(cfg.etapas.map((e: { id: string }) => e.id)).size, cfg.etapas.length);
});

test('el informe agrupa el seguimiento vigente, conserva fichas ausentes y cuenta una vez cada plazo', () => {
  const lista = [
    conv({ codigo: '1', fin: '2026-12-10', presupuesto: 500000 }),
    conv({ codigo: '2', fin: '2026-12-19' }),
    conv({ codigo: '3', fin: '2026-12-09' }),
    conv({ codigo: '4', fin: '2026-12-10' }),
    conv({ codigo: '5', fin: '2026-12-10' }),
  ];
  const items = {
    '1': { ...L.nuevoItem('preparando', ''), sociedad: 'A', limite: '2026-12-09', importeSolicitado: '100.53' },
    '2': { etapa: 'estudio', prioridad: 'alta', limite: '2026-12-12', hecho: { 0: true } },
    '3': { ...L.nuevoItem('presentada', ''), sociedad: 'B', importeSolicitado: '0' },
    '4': L.nuevoItem('concedida', ''),
    '6': { ...L.nuevoItem('estudio', ''), sociedad: 'A', limite: '2026-12-20', importeSolicitado: '200.14' },
  };
  const opciones = { hoy: '2026-12-10', diasPronto: 10, etapa: '', sociedad: null, checklist: ['Leer bases', 'Preparar memoria'] };
  const informe = L.informeDireccion(lista, items, opciones);
  assert.deepEqual(informe.grupos.map((g) => [g.id, g.filas.map((fila) => fila.codigo)]),
    [['estudio', ['2', '6']], ['preparando', ['1']], ['presentada', ['3']]]);
  assert.deepEqual(
    [informe.total, informe.vencePronto, informe.vencidas, informe.importe, informe.conImporte, informe.sinFicha],
    [4, 2, 1, 300.67, 3, 1],
  );
  assert.deepEqual(informe.grupos[0].filas[0].documentos, { hechos: 1, total: 2 });
  assert.equal(L.informeDireccion(lista, items, { ...opciones, sociedad: 'A', etapa: 'estudio' }).total, 1);
  assert.equal(L.informeDireccion(lista, items, { ...opciones, sociedad: '' }).total, 1);
  assert.equal(L.informeDireccion(lista, {}, opciones).total, 0);
});

test('radar de Inicio: radio por días al cierre, sector por nivel, banda exterior y puntos sin solaparse', () => {
  const pts = L.radar([
    conv({ codigo: '3', nivel: 'LOCAL', dias: 8 }), conv({ codigo: '2', nivel: 'LOCAL', dias: 8 }),
    conv({ codigo: '5', nivel: 'ESTADO', dias: 60, presupuesto: 150000000 }),
    conv({ codigo: '7', nivel: 'AUTONOMICA', plazo: 'PENDIENTE', dias: 200 }), conv({ codigo: '9', nivel: 'RARO', plazo: 'SIN_FECHA', dias: null, presupuesto: null }),
  ]);
  const p = Object.fromEntries(pts.map((x) => [x.codigo, x]));
  assert.ok(p['3'].a !== p['2'].a && p['3'].r > p['2'].r && p['3'].r - p['2'].r < 0.1, 'mismo plazo: distinto ángulo y algo separadas');
  assert.ok(p['2'].a < p['3'].a, 'orden de código dentro del sector');
  assert.ok(p['3'].r < p['5'].r && p['5'].r < p['7'].r);
  assert.equal(p['7'].exterior, true); assert.equal(p['7'].hueco, true); assert.equal(p['9'].sector, 'OTROS'); assert.equal(p['9'].exterior, true);
  assert.ok(p['5'].a >= -Math.PI / 2 && p['5'].a <= 0, 'Estado en el primer cuadrante');
  assert.ok(p['5'].tam > p['2'].tam && p['9'].tam === 0.25);
  assert.ok(L.radioRadar(0) < L.radioRadar(7) && L.radioRadar(90) === L.radioRadar(400));
});

test('fichas: anterior y siguiente en la lista visible', () => {
  const lista = [conv({ codigo: 'a' }), conv({ codigo: 'b' }), conv({ codigo: 'c' })];
  assert.deepEqual(L.vecinos(lista, 'b'), { pos: 2, total: 3, anterior: 'a', siguiente: 'c' });
  assert.deepEqual(L.vecinos(lista, 'a'), { pos: 1, total: 3, anterior: '', siguiente: 'b' });
  assert.equal(L.vecinos(lista, 'z'), null);
});
