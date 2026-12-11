// AM-006 · Registro de convocatorias (hoja AM006_Convocatorias) y aviso. Código puro: recibe las
// filas leídas del libro y los detalles de la BDNS, y devuelve las filas que hay que escribir y el
// aviso. Las filas existentes no cambian de posición (las columnas Decisión y Nota, que el script
// no escribe, quedan alineadas); las nuevas van al final.

import type { Clasificacion, Criterios, DetalleBDNS, Empresa, Resultado, ResumenBDNS } from './tipos.ts';
import type { Valor } from './libro.ts';
import { COL, N_COLUMNAS_SCRIPT } from './libro.ts';
import { clasificar } from './clasificar.ts';
import { codigosAPedir } from './ambito.ts';
import { diasEntre } from './plazos.ts';
import { temasEn, plano } from './texto.ts';

export const FICHA_BDNS = 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/';
/** Ficha de la convocatoria en el Radar de Subvenciones (cuadro público, GitHub Pages). El correo avisa; el
 *  Radar sirve para revisarla y seguirla; la decisión oficial va en la columna Decisión (Pablo, 10/12/2026). */
export const FICHA_RADAR = 'https://pablopardopazosgestan.github.io/cuadro-mando-subvenciones/#/explorar?c=';
/** Días de antelación del recordatorio de las marcadas «Interesa». */
export const DIAS_RECORDATORIO = 10;

function txt(v: Valor | undefined): string {
  return v === undefined || v === null ? '' : String(v).trim();
}

function dosCifras(n: number): string { return (n < 10 ? '0' : '') + n; }

/** Fecha AAAA-MM-DD desde lo que devuelve Excel: texto ISO, texto dd/mm/aaaa o número de serie. */
export function isoDe(v: Valor | undefined): string {
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
    return d.getUTCFullYear() + '-' + dosCifras(d.getUTCMonth() + 1) + '-' + dosCifras(d.getUTCDate());
  }
  const s = txt(v);
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return m[3] + '-' + dosCifras(Number(m[2])) + '-' + dosCifras(Number(m[1]));
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
}

/** Máximo de convocatorias ya registradas que se vuelven a pedir en un día (la API avisa de restringir el abuso). */
export const MAX_REVISAR = 300;
/** Días tras el registro en la BDNS durante los que se sigue esperando la fecha de fin. */
export const DIAS_ESPERA_FECHA = 120;

/**
 * Lee el listado que junta el flujo (todas las páginas, solo los campos que se usan) y comprueba
 * que no falta nada: `esperadas` es el totalElements de la primera página. Sin repetidos.
 */
export function leerListado(json: string, esperadas: number): { lista: ResumenBDNS[]; completo: boolean; unicas: number } {
  const d = JSON.parse(json) as ResumenBDNS[] | { content: ResumenBDNS[] };
  const todas: ResumenBDNS[] = Array.isArray(d) ? d : d.content || [];
  const vistos: { [k: string]: boolean } = {};
  const lista: ResumenBDNS[] = [];
  for (const r of todas) {
    const k = r ? String(r.numeroConvocatoria) : '';
    if (!k || vistos[k]) continue;
    vistos[k] = true;
    lista.push(r);
  }
  return { lista, completo: !(esperadas > 0) || lista.length >= esperadas, unicas: lista.length };
}

/** Lee los detalles que junta el flujo (un array de respuestas). Ignora lo que no es una convocatoria. */
export function leerDetalles(json: string): { detalles: DetalleBDNS[]; invalidos: number } {
  const d = JSON.parse(json) as (DetalleBDNS | null)[];
  const detalles: DetalleBDNS[] = [];
  let invalidos = 0;
  for (const x of Array.isArray(d) ? d : []) {
    if (x && x.codigoBDNS) detalles.push(x);
    else invalidos++;
  }
  return { detalles, invalidos };
}

/**
 * R-01 más la revisión. Nuevos: los del ámbito que no están en el registro. A revisar (sin
 * Decisión «Descartada», ni plazo cerrado, ni descartadas por las reglas):
 * - las clasificadas con otra configuración (cambió AM006_Empresas o AM006_Criterios);
 * - las que encajan o son dudosas, sin Decisión, aún sin fecha de fin o sin abrir, y registradas
 *   hace 120 días o menos (para recoger el anuncio del boletín y los cambios de fechas).
 */
export function aPedir(lista: ResumenBDNS[], cr: Criterios, filas: Valor[][], perfil: string, hoy: string): { nuevos: string[]; revisar: string[]; pospuestas: number } {
  const vistos: string[] = [];
  const revisar: string[] = [];
  let pospuestas = 0;
  for (let i = 1; i < filas.length; i++) {
    const f = filas[i];
    const k = txt(f[COL.codigo]);
    if (!k) continue;
    vistos.push(k);
    const r = txt(f[COL.resultado]);
    const p = txt(f[COL.plazo]);
    const dec = txt(f[COL.decision]);
    if (dec === 'Descartada' || p === 'CERRADO' || r === 'DESCARTADA') continue;
    const reg = isoDe(f[COL.registrada]);
    const reciente = reg !== '' && diasEntre(reg, hoy) <= DIAS_ESPERA_FECHA;
    const otroPerfil = txt(f[COL.perfil]) !== perfil;
    const esperaFecha = (r === 'ENCAJA' || r === 'DUDOSA') && (p === 'SIN_FECHA' || p === 'PENDIENTE') && dec === '' && reciente;
    if (otroPerfil || esperaFecha) {
      if (revisar.length < MAX_REVISAR) revisar.push(k);
      else pospuestas++;
    }
  }
  return { nuevos: codigosAPedir(lista, cr.ambito, vistos), revisar, pospuestas };
}

function huellaDe(c: Clasificacion): string {
  return c.resultado + '|' + (c.plazo.inicio || '') + '|' + (c.plazo.fin || '');
}

function filaDe(d: DetalleBDNS, c: Clasificacion, cr: Criterios, perfil: string, hoy: string, anterior: Valor[] | null): Valor[] {
  const mejores = c.porEmpresa.filter((e) => e.resultado === c.resultado && (c.resultado === 'ENCAJA' || c.resultado === 'DUDOSA'));
  const motivos: string[] = c.motivos.slice();
  const listadas = mejores.length > 0 ? mejores : c.porEmpresa;
  for (const e of listadas) if (e.motivos.length) motivos.push(e.empresa + ': ' + e.motivos.join(', '));
  const f: Valor[] = [];
  for (let i = 0; i < N_COLUMNAS_SCRIPT; i++) f.push('');
  f[COL.codigo] = c.codigo;
  f[COL.registrada] = d.fechaRecepcion || '';
  f[COL.organismo] = (d.organo.nivel2 || d.organo.nivel1 || '').trim();
  f[COL.organo] = (d.organo.nivel3 || '').trim();
  f[COL.titulo] = (d.descripcion || '').trim().slice(0, 500);
  f[COL.resultado] = c.resultado;
  f[COL.empresas] = mejores.map((e) => e.empresa).join(', ');
  f[COL.motivos] = motivos.join('; ').slice(0, 1000);
  f[COL.temas] = temasEn((d.descripcion || '') + ' ' + (d.descripcionLeng || ''), cr.interes).join(', ');
  f[COL.plazo] = c.plazo.estado;
  f[COL.inicio] = c.plazo.inicio || '';
  f[COL.fin] = c.plazo.fin || '';
  f[COL.dias] = c.plazo.estado === 'CERRADO' || c.plazo.diasRestantes === null ? '' : c.plazo.diasRestantes;
  f[COL.presupuesto] = d.presupuestoTotal ? Math.round(d.presupuestoTotal) : '';
  f[COL.beneficiarios] = (d.tiposBeneficiarios || []).map((b) => (b.descripcion || '').trim().toLowerCase()).join('; ');
  f[COL.enlace] = FICHA_BDNS + c.codigo;
  f[COL.vista] = anterior ? isoDe(anterior[COL.vista]) || hoy : hoy;
  f[COL.revisada] = hoy;
  f[COL.huella] = huellaDe(c);
  f[COL.perfil] = perfil;
  f[COL.avisada] = anterior ? isoDe(anterior[COL.avisada]) : '';
  return f;
}

/** Recalcula estado y días del plazo de una fila que hoy no se ha vuelto a pedir. */
function refrescar(f: Valor[], hoy: string): Valor[] {
  const g = f.slice(0, N_COLUMNAS_SCRIPT);
  while (g.length < N_COLUMNAS_SCRIPT) g.push('');
  g[COL.codigo] = txt(g[COL.codigo]);
  if (g[COL.codigo] === '') return g; // fila sin código: se deja como está, en su sitio
  for (const c of [COL.registrada, COL.inicio, COL.fin, COL.vista, COL.revisada, COL.avisada]) g[c] = isoDe(g[c]);
  const estado = txt(g[COL.plazo]);
  const inicio = txt(g[COL.inicio]);
  const fin = txt(g[COL.fin]);
  if (estado === 'CERRADO' || estado === '') return g;
  if (fin && fin < hoy) { g[COL.plazo] = 'CERRADO'; g[COL.dias] = ''; return g; }
  if (inicio && inicio > hoy) g[COL.plazo] = 'PENDIENTE';
  else if (fin) g[COL.plazo] = 'ABIERTO';
  else if (estado === 'PENDIENTE') g[COL.plazo] = 'SIN_FECHA'; // ya abrió y no se sabe cuándo cierra
  g[COL.dias] = fin ? diasEntre(hoy, fin) : '';
  return g;
}

export interface Aviso {
  codigo: string; resultado: Resultado; nueva: boolean; organismo: string; titulo: string; empresas: string;
  motivos: string; temas: string; plazo: string; fin: string; dias: Valor; enlace: string;
  presupuesto: Valor; beneficiarios: string;
  /** Códigos de otras convocatorias del aviso con el mismo organismo y título. */
  mismoTitulo: string[];
}

export interface Fusion {
  /**
   * Todas las filas (sin cabecera), columnas de Código a Avisada, en la misma posición que en el
   * libro, también las vacías (así Decisión y Nota siguen en su fila), y las nuevas al final.
   */
  filas: Valor[][];
  /** Posición (sin cabecera) de la primera fila nueva. */
  primeraNueva: number;
  nuevas: number;
  actualizadas: number;
  porResultado: { [r: string]: number };
  avisos: Aviso[];
  recordatorios: Aviso[];
}

function avisoDe(f: Valor[], nueva: boolean): Aviso {
  return {
    codigo: txt(f[COL.codigo]), resultado: txt(f[COL.resultado]) as Resultado, nueva,
    organismo: [txt(f[COL.organismo]), txt(f[COL.organo])].filter((x: string) => x !== '').join(' · '),
    titulo: txt(f[COL.titulo]), empresas: txt(f[COL.empresas]), motivos: txt(f[COL.motivos]), temas: txt(f[COL.temas]),
    plazo: txt(f[COL.plazo]), fin: txt(f[COL.fin]), dias: f[COL.dias], enlace: txt(f[COL.enlace]),
    presupuesto: f[COL.presupuesto], beneficiarios: txt(f[COL.beneficiarios]), mismoTitulo: [],
  };
}

/** Los lunes se recuerdan las «Interesa» que cierran pronto (si el lunes falla, esa semana no hay recordatorio). */
export function esLunes(hoy: string): boolean {
  const a = hoy.split('-').map((x: string) => Number(x));
  return new Date(Date.UTC(a[0], a[1] - 1, a[2])).getUTCDay() === 1;
}

/**
 * Clasifica los detalles recibidos y los funde con el registro (`filas` con cabecera, tal como se
 * leen del libro, incluidas Decisión y Nota). Avisa de las que encajan o son dudosas, con el plazo
 * no cerrado y sin descartar, si no se habían avisado o si cambió su resultado o sus fechas.
 */
export function fusionar(filas: Valor[][], detalles: DetalleBDNS[], empresas: Empresa[], cr: Criterios, perfil: string, hoy: string): Fusion {
  const salida: Valor[][] = [];
  const decision: string[] = [];
  const indice: { [k: string]: number } = {};
  for (let i = 1; i < filas.length; i++) {
    const k = txt(filas[i][COL.codigo]);
    if (k && indice[k] === undefined) indice[k] = salida.length;
    salida.push(refrescar(filas[i], hoy));
    decision.push(txt(filas[i][COL.decision]));
  }
  const primeraNueva = salida.length;
  let nuevas = 0;
  let actualizadas = 0;
  const avisos: Aviso[] = [];
  const porResultado: { [r: string]: number } = { ENCAJA: 0, DUDOSA: 0, NO_ENCAJA: 0, DESCARTADA: 0 };
  const hechos: { [k: string]: boolean } = {};
  for (const d of detalles) {
    const c = clasificar(d, empresas, cr, hoy);
    if (hechos[c.codigo]) continue;
    hechos[c.codigo] = true;
    porResultado[c.resultado]++;
    const pos = indice[c.codigo];
    const anterior = pos === undefined ? null : salida[pos];
    const f = filaDe(d, c, cr, perfil, hoy, anterior);
    const cambio = anterior !== null && txt(anterior[COL.huella]) !== txt(f[COL.huella]);
    const descartada = pos !== undefined && decision[pos] === 'Descartada';
    const avisable = (c.resultado === 'ENCAJA' || c.resultado === 'DUDOSA') && c.plazo.estado !== 'CERRADO' && !descartada;
    if (avisable && (txt(f[COL.avisada]) === '' || cambio)) {
      f[COL.avisada] = hoy;
      avisos.push(avisoDe(f, anterior === null));
    }
    if (pos === undefined) { indice[c.codigo] = salida.length; salida.push(f); decision.push(''); nuevas++; }
    else { salida[pos] = f; actualizadas++; }
  }
  const recordatorios: Aviso[] = [];
  if (esLunes(hoy)) {
    for (let i = 0; i < salida.length; i++) {
      const dias = salida[i][COL.dias];
      if (decision[i] === 'Interesa' && txt(salida[i][COL.plazo]) === 'ABIERTO' && typeof dias === 'number' && dias <= DIAS_RECORDATORIO) {
        recordatorios.push(avisoDe(salida[i], false));
      }
    }
  }
  avisos.sort((a: Aviso, b: Aviso) => ordenAviso(a, b));
  recordatorios.sort((a: Aviso, b: Aviso) => ordenAviso(a, b));
  marcarMismoTitulo(avisos);
  marcarMismoTitulo(recordatorios);
  for (const f of salida) proteger(f);
  return { filas: salida, primeraNueva, nuevas, actualizadas, porResultado, avisos, recordatorios };
}

/** Un texto que empieza por = + - @ Excel lo tomaría por fórmula: se escribe con apóstrofo. */
function proteger(f: Valor[]): void {
  for (const c of [COL.organismo, COL.organo, COL.titulo, COL.empresas, COL.motivos, COL.temas, COL.beneficiarios]) {
    const v = f[c];
    if (typeof v === 'string' && /^[=+\-@]/.test(v)) f[c] = "'" + v;
  }
}

function ordenAviso(a: Aviso, b: Aviso): number {
  if (a.resultado !== b.resultado) return a.resultado === 'ENCAJA' ? -1 : 1;
  const ta = a.temas ? 0 : 1;
  const tb = b.temas ? 0 : 1;
  if (ta !== tb) return ta - tb;
  const fa = a.fin || '9999';
  const fb = b.fin || '9999';
  return fa < fb ? -1 : fa > fb ? 1 : 0;
}

/**
 * La BDNS registra a veces varias convocatorias con el mismo título (el INEGA, en diciembre de
 * 2026: la misma ayuda para gran empresa y solo para pymes, con presupuestos distintos). No son
 * duplicados: se avisa de todas y se señala que se distinguen por beneficiarios y presupuesto.
 */
function marcarMismoTitulo(lista: Aviso[]): void {
  for (const a of lista) {
    const clave = plano(a.organismo + ' ' + a.titulo);
    a.mismoTitulo = lista.filter((b: Aviso) => b.codigo !== a.codigo && plano(b.organismo + ' ' + b.titulo) === clave).map((b: Aviso) => b.codigo);
  }
}

function euros(v: Valor): string {
  if (typeof v !== 'number' || !v) return '';
  const s = String(Math.round(v));
  let r = '';
  for (let i = 0; i < s.length; i++) r += (i > 0 && (s.length - i) % 3 === 0 ? '.' : '') + s.charAt(i);
  return r + ' €';
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fechaEs(iso: string): string {
  return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
}

function plazoAviso(a: Aviso): string {
  if (a.plazo === 'ABIERTO') return 'Abierta hasta el ' + fechaEs(a.fin) + ' (' + a.dias + ' días)';
  if (a.plazo === 'PENDIENTE') return 'Aún no abierta' + (a.fin ? '; cierra el ' + fechaEs(a.fin) : '');
  return 'Sin fecha de fin en la BDNS: ver bases';
}

function bloque(a: Aviso): string {
  const l = [
    '<p style="margin:14px 0 4px"><b>' + (a.resultado === 'ENCAJA' ? 'Encaja' : 'Dudosa') + (a.nueva ? '' : ' (actualizada)') + '</b> · ' +
      '<a href="' + esc(a.enlace) + '">' + esc(a.codigo) + '</a> · ' + esc(a.titulo) + '</p>',
    '<ul style="margin:0">',
    '<li>' + esc(a.organismo) + ' · <a href="' + esc(FICHA_RADAR + a.codigo) + '">Ficha en el Radar</a> (documentos, plazo y seguimiento)</li>',
    '<li>' + esc(plazoAviso(a)) + '</li>',
  ];
  if (a.empresas) l.push('<li>Empresas: ' + esc(a.empresas) + '</li>');
  const ben = [a.beneficiarios ? 'para ' + a.beneficiarios : '', euros(a.presupuesto) ? 'presupuesto ' + euros(a.presupuesto) : ''].filter((x: string) => x !== '');
  if (ben.length) l.push('<li>' + esc(ben.join(' · ')) + '</li>');
  if (a.mismoTitulo.length) l.push('<li><b>Mismo título que ' + esc(a.mismoTitulo.join(', ')) + '</b>: son convocatorias distintas; se diferencian por beneficiarios y presupuesto</li>');
  if (a.temas) l.push('<li>Temas del grupo: ' + esc(a.temas) + '</li>');
  if (a.resultado === 'DUDOSA' && a.motivos) l.push('<li>Por qué es dudosa: ' + esc(a.motivos) + '</li>');
  else {
    const notas = a.motivos.split('; ').filter((m: string) => m.indexOf('antecedente: ') === 0).map((m: string) => m.slice(13));
    if (notas.length) l.push('<li>Antecedentes: ' + esc(notas.join('; ')) + '</li>');
  }
  l.push('</ul>');
  return l.join('');
}

/** Asunto y cuerpo HTML del aviso. Vacío si no hay nada que avisar. */
export function textoAviso(f: Fusion, hoy: string): { asunto: string; html: string } {
  if (f.avisos.length === 0 && f.recordatorios.length === 0) return { asunto: '', html: '' };
  const enc = f.avisos.filter((a: Aviso) => a.resultado === 'ENCAJA').length;
  const dud = f.avisos.length - enc;
  const partes: string[] = [];
  if (enc) partes.push(enc + (enc === 1 ? ' encaja' : ' encajan'));
  if (dud) partes.push(dud + (dud === 1 ? ' dudosa' : ' dudosas'));
  if (f.recordatorios.length) partes.push(f.recordatorios.length + ' «Interesa» cierran pronto');
  const html = [
    '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px">',
    '<p>Convocatorias registradas en la BDNS que pueden interesar al grupo (' + fechaEs(hoy) + '). «Encaja» quiere decir que, ' +
      'con los datos que registró la administración, alguna empresa del grupo puede optar; las bases no se han leído.</p>',
  ];
  for (const a of f.avisos) html.push(bloque(a));
  if (f.recordatorios.length) {
    html.push('<h3 style="margin-top:20px">Marcadas «Interesa» que cierran en ' + DIAS_RECORDATORIO + ' días o menos</h3>');
    for (const a of f.recordatorios) html.push(bloque(a));
  }
  html.push('<p style="margin-top:20px;color:#666">Para marcar la decisión (Interesa, Descartada, Presentada…), columna Decisión de la hoja AM006_Convocatorias. ' +
    'El <a href="' + esc(FICHA_RADAR.slice(0, FICHA_RADAR.indexOf('#'))) + '">Radar de Subvenciones</a> sirve para revisarlas (bases, documentos, plazos) y llevar la preparación; ' +
    'lo que se apunta allí se queda en su navegador.</p></div>');
  return { asunto: 'AM-006 · Subvenciones: ' + partes.join(', '), html: html.join('\n') };
}
