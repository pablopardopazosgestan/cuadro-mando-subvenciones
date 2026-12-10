// AM-006 · Plazo de solicitud. La BDNS da fechas (fechaInicioSolicitud, fechaFinSolicitud) o
// solo un texto (textInicio, textFin). Muchas veces el plazo cuenta desde que el extracto sale en
// el boletín, y la BDNS lo recibe ANTES que el boletín: entonces no hay fecha que calcular todavía.
// Aquí no se calculan días hábiles: hace falta el calendario de cada boletín y no se adivina.

import type { DetalleBDNS, Plazo } from './tipos.ts';
import { plano } from './texto.ts';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_GL = ['xaneiro', 'febreiro', 'marzo', 'abril', 'maio', 'xuno', 'xullo', 'agosto', 'setembro', 'outubro', 'novembro', 'decembro'];

function dos(n: number): string { return (n < 10 ? '0' : '') + n; }

function iso(a: number, m: number, d: number): string | null {
  if (a < 2000 || a > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return a + '-' + dos(m) + '-' + dos(d);
}

/** Primera fecha explícita de un texto: «18/12/2026 14:00», «16 de abril de 2027», «4 de decembro de 2026». */
export function fechaDeTexto(texto: string | null): string | null {
  const t = plano(texto);
  if (!t) return null;
  const num = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/.exec(t);
  if (num) return iso(Number(num[3]), Number(num[2]), Number(num[1]));
  const larga = /(\d{1,2}) de ([a-z]+) (?:de|do) (\d{4})/.exec(t);
  if (larga) {
    let mes = MESES.indexOf(larga[2]);
    if (mes < 0) mes = MESES_GL.indexOf(larga[2]);
    if (mes >= 0) return iso(Number(larga[3]), mes + 1, Number(larga[1]));
  }
  return null;
}

export function diasEntre(desde: string, hasta: string): number {
  const a = desde.split('-').map((x) => Number(x));
  const b = hasta.split('-').map((x) => Number(x));
  return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000);
}

const NUMEROS: { [k: string]: number } = {
  un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cuarenta_y_cinco: 45, sesenta: 60, noventa: 90,
};

/**
 * Plazo relativo del texto: «Diez días (10) naturales», «15 días hábiles», «un mes», «tres meses».
 * Devuelve el número de días naturales como cota superior: los naturales tal cual, los meses a 31
 * días y los hábiles con margen (×7/5 y 14 días más por festivos). Sirve solo para saber si YA
 * cerró seguro, nunca para dar una fecha de fin.
 */
export function cotaDiasNaturales(texto: string | null): number | null {
  const t = plano(texto).replace(/cuarenta y cinco/g, 'cuarenta_y_cinco');
  const m = /(\d{1,3}|[a-z_]+)\s*(?:\(\d{1,3}\)\s*)?(dias|meses|mes)\b(\s*\(\d{1,3}\))?\s*(habiles|naturales)?/.exec(t);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMEROS[m[1]];
  if (!n) return null;
  if (m[2] !== 'dias') return n * 31;
  if (m[4] === 'naturales') return n;
  return Math.ceil((n * 7) / 5) + 14;
}

export function sumarDias(iso: string, n: number): string {
  const a = iso.split('-').map((x) => Number(x));
  const d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n));
  return d.getUTCFullYear() + '-' + dos(d.getUTCMonth() + 1) + '-' + dos(d.getUTCDate());
}

/** Estado del plazo a fecha `hoy` (AAAA-MM-DD). */
export function plazoDe(c: DetalleBDNS, hoy: string): Plazo {
  const inicio = (c.fechaInicioSolicitud || fechaDeTexto(c.textInicio) || null);
  let fin = (c.fechaFinSolicitud || fechaDeTexto(c.textFin) || null);
  const partes: string[] = [];
  if (c.textInicio) partes.push('desde ' + c.textInicio.trim());
  if (c.textFin) partes.push('hasta ' + c.textFin.trim());
  const anuncio = (c.anuncios || []).filter((a) => !!a.datPublicacion)[0];
  if (anuncio) partes.push('extracto publicado el ' + anuncio.datPublicacion + (anuncio.desDiarioOficial ? ' (' + anuncio.desDiarioOficial + ')' : ''));
  let texto = partes.join('; ');
  // Una fecha de fin anterior al registro en la BDNS es una errata de la convocatoria (visto: «22025»).
  if (fin && fin < c.fechaRecepcion) {
    texto = 'fecha de fin ' + fin + ' anterior al registro: revisar en las bases' + (texto ? '; ' + texto : '');
    fin = null;
  }
  if (fin && fin < hoy) return { estado: 'CERRADO', inicio, fin, diasRestantes: diasEntre(hoy, fin), texto };
  if (inicio && inicio > hoy) return { estado: 'PENDIENTE', inicio, fin, diasRestantes: fin ? diasEntre(hoy, fin) : null, texto };
  if (fin) return { estado: 'ABIERTO', inicio, fin, diasRestantes: diasEntre(hoy, fin), texto };
  // Plazo que cuenta desde la publicación del extracto, y el extracto ya salió: si ni con la cota
  // más larga llega a hoy, está cerrado. Si no, sigue sin fecha (no se calculan días hábiles).
  const cota = cotaDiasNaturales(c.textFin);
  const relativo = plano((c.textInicio || '') + ' ' + (c.textFin || '')).indexOf('publicaci') >= 0;
  if (anuncio && anuncio.datPublicacion && cota !== null && relativo && sumarDias(anuncio.datPublicacion, cota) < hoy) {
    return { estado: 'CERRADO', inicio, fin: null, diasRestantes: null, texto: 'cerró como tarde el ' + sumarDias(anuncio.datPublicacion, cota) + '; ' + texto };
  }
  return { estado: 'SIN_FECHA', inicio, fin: null, diasRestantes: null, texto };
}
