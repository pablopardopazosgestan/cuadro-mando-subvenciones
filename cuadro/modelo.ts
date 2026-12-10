// Cuadro de mando · Modelo de datos del panel (sitio/datos/panel.json). Código puro y probado:
// recibe el registro y el histórico de ejecuciones y devuelve lo que pinta la página.

import type { Clasificacion, Criterios, DetalleBDNS, Empresa, Resultado } from '../src/tipos.ts';
import type { Valor } from '../src/libro.ts';
import { COL } from '../src/libro.ts';
import { diasEntre, sumarDias } from '../src/plazos.ts';

/** Versión del contenido de Extra: si cambia, la actualización vuelve a pedir el detalle de lo registrado. */
export const VERSION_EXTRA = 2;

export interface Documento { id: number; nombre: string; descripcion: string; bytes: number | null; fecha: string; url: string }
export interface Anuncio { diario: string; url: string; cve: string; fecha: string }

/** Lo que el registro no guarda y el cuadro necesita (sale del detalle de la BDNS). */
export interface Extra {
  v?: number;
  nivel: string; porEmpresa: { [empresa: string]: Resultado }; finalidad: string;
  motivosEmpresa?: { [empresa: string]: string[] };
  tipo?: string; instrumentos?: string[]; mrr?: boolean; fondos?: string[];
  reglamento?: string; minimis?: boolean; ayudaEstado?: string; urlAyudaEstado?: string;
  sede?: string; bases?: string; urlBases?: string; objetivos?: string[];
  tiposBeneficiario?: string[]; sectores?: string[]; regiones?: string[];
  documentos?: Documento[]; anuncios?: Anuncio[];
}

/** Campos del detalle de la BDNS que el núcleo de AM-006 no usa (no están en src/tipos.ts). */
export interface DetalleCompleto extends DetalleBDNS {
  sedeElectronica?: string | null; descripcionBasesReguladoras?: string | null; urlBasesReguladoras?: string | null;
  ayudaEstado?: string | null; urlAyudaEstado?: string | null; fondos?: { descripcion: string }[] | null;
  reglamento?: { descripcion: string } | null; objetivos?: { descripcion: string }[] | null;
  documentos?: { id: number; descripcion: string | null; nombreFic: string; long?: number | null; datPublicacion?: string | null; datMod?: string | null }[] | null;
}

export const URL_DOCUMENTO = 'https://www.infosubvenciones.es/bdnstrans/api/convocatorias/documentos?idDocumento=';
const urlValida = (u: string | null | undefined): string => (u && /^https?:\/\/[^/\s]+\.[^/\s]+/.test(u.trim()) ? u.trim() : '');
const descs = (l: { descripcion: string | null }[] | null | undefined): string[] => (l || []).map((x) => (x.descripcion || '').trim()).filter((x) => x !== '');

/** Reglamentos de mínimis (UE 1407/2013, 2023/2831; agrario 1408/2013; pesca 717/2014). */
export function esMinimis(reglamento: string): boolean {
  return /m[ií]nimis|1407\/2013|2023\/2831|1408\/2013|717\/2014/i.test(reglamento);
}

/** Extra a partir del detalle y de su clasificación. */
export function extraDe(d: DetalleCompleto, c: Clasificacion, nivelListado: string): Extra {
  const porEmpresa: Extra['porEmpresa'] = {};
  const motivosEmpresa: { [e: string]: string[] } = {};
  for (const e of c.porEmpresa) { porEmpresa[e.empresa] = e.resultado; motivosEmpresa[e.empresa] = e.motivos; }
  const reglamento = (d.reglamento && d.reglamento.descripcion) || '';
  return {
    v: VERSION_EXTRA,
    nivel: (d.organo && d.organo.nivel1) || nivelListado || '',
    porEmpresa, motivosEmpresa,
    finalidad: d.descripcionFinalidad || '',
    tipo: d.tipoConvocatoria || '',
    instrumentos: descs(d.instrumentos),
    mrr: d.mrr === true,
    fondos: descs(d.fondos),
    reglamento, minimis: esMinimis(reglamento),
    ayudaEstado: d.ayudaEstado || '', urlAyudaEstado: urlValida(d.urlAyudaEstado),
    sede: urlValida(d.sedeElectronica),
    bases: (d.descripcionBasesReguladoras || '').trim(), urlBases: urlValida(d.urlBasesReguladoras),
    objetivos: descs(d.objetivos),
    tiposBeneficiario: descs(d.tiposBeneficiarios),
    sectores: (d.sectores || []).map((s) => (s.codigo ? s.codigo + ' · ' : '') + (s.descripcion || '').trim()),
    regiones: descs(d.regiones),
    documentos: (d.documentos || []).map((x) => ({ id: x.id, nombre: x.nombreFic, descripcion: x.descripcion || '', bytes: typeof x.long === 'number' ? x.long : null,
      fecha: x.datPublicacion || x.datMod || '', url: URL_DOCUMENTO + x.id })),
    anuncios: (d.anuncios || []).map((a) => ({ diario: a.desDiarioOficial || '', url: urlValida(a.url), cve: a.cve || '', fecha: a.datPublicacion || '' })),
  };
}

export interface Ejecucion {
  fecha: string; // ISO, UTC
  hoy: string; // AAAA-MM-DD, Madrid
  desde: string; hasta: string; // dd/mm/aaaa (ventana del listado)
  leidas: number; // convocatorias del listado de la BDNS (toda España)
  nuevasAmbito: number; // nuevas de los organismos vigilados (se pide su detalle)
  revisadas: number; // ya registradas que se vuelven a pedir
  errores: number; // detalles que la BDNS no devolvió
  porResultado: { [r: string]: number }; // de las pedidas hoy
  avisos: number; // encajan o dudosas nuevas o con cambios (lo que iría en el correo)
  resultado: 'ok' | 'error';
  mensaje: string;
}

export interface Convocatoria {
  codigo: string; registrada: string; organismo: string; organo: string; nivel: string; titulo: string;
  resultado: Resultado; empresas: string[]; porEmpresa: { [e: string]: Resultado }; motivos: string; temas: string[];
  plazo: string; inicio: string; fin: string; dias: number | null; presupuesto: number | null; beneficiarios: string;
  enlace: string; vista: string; finalidad: string;
  instrumento: string; minimis: boolean; mrr: boolean; nDocs: number;
}

/** Ficha completa de una convocatoria (sitio/datos/fichas/<código>.json), se carga al abrirla. */
export type Ficha = Convocatoria & Extra;

export interface Modelo {
  version: string;
  generado: string;
  hoy: string;
  convocatorias: Convocatoria[];
  resumen: {
    encajanAbiertas: number; dudosasAbiertas: number; cierranPronto: number; porAbrir: number;
    presupuestoEnJuego: number; nuevasSemana: number; registradas: number; desde: string;
  };
  claves: string[];
  empresas: { clave: string; nombre: string; cnae: string; tamano: string; validado: boolean }[];
  organismos: { estado: boolean; comunidades: string[]; locales: string[]; otros: string[] };
  temas: string[];
  ejecuciones: Ejecucion[];
  /** Convocatorias publicadas en toda España (BDNS) desde la primera registrada. */
  publicadas: number;
}

export const DIAS_PRONTO = 10;
const VIVOS = ['ABIERTO', 'PENDIENTE', 'SIN_FECHA'];

function txt(v: Valor | undefined): string { return v === undefined || v === null ? '' : String(v).trim(); }
function lista(v: Valor | undefined): string[] { return txt(v).split(',').map((x) => x.trim()).filter((x) => x !== ''); }
function sinApostrofo(s: string): string { return s.charAt(0) === "'" && /^'[=+\-@]/.test(s) ? s.slice(1) : s; }

export function esViva(c: Convocatoria): boolean {
  return (c.resultado === 'ENCAJA' || c.resultado === 'DUDOSA') && VIVOS.indexOf(c.plazo) >= 0;
}

/** Recalcula estado y días a fecha de hoy (el registro se refrescó el día de la última ejecución). */
function alDia(plazo: string, inicio: string, fin: string, hoy: string): { plazo: string; dias: number | null } {
  if (plazo === 'CERRADO' || plazo === '') return { plazo, dias: null };
  if (fin && fin < hoy) return { plazo: 'CERRADO', dias: null };
  if (inicio && inicio > hoy) return { plazo: 'PENDIENTE', dias: fin ? diasEntre(hoy, fin) : null };
  if (fin) return { plazo: 'ABIERTO', dias: diasEntre(hoy, fin) };
  return { plazo: plazo === 'PENDIENTE' ? 'SIN_FECHA' : plazo, dias: null };
}

function euros(n: number): string {
  if (n >= 1e6) return (Math.round(n / 1e5) / 10).toString().replace('.', ',') + ' M€';
  if (n >= 1e3) return Math.round(n / 1e3) + ' mil €';
  return Math.round(n) + ' €';
}

export function construirModelo(e: {
  filas: Valor[][]; extra: { [codigo: string]: Extra }; ejecuciones: Ejecucion[]; porDia?: { [fecha: string]: number };
  empresas: Empresa[]; criterios: Criterios; hoy: string; version: string; generado: string;
}): Modelo {
  const convocatorias: Convocatoria[] = [];
  for (const f of e.filas) {
    const codigo = txt(f[COL.codigo]);
    if (!codigo) continue;
    const x = e.extra[codigo] || { nivel: '', porEmpresa: {}, finalidad: '' };
    const inicio = txt(f[COL.inicio]);
    const fin = txt(f[COL.fin]);
    const p = alDia(txt(f[COL.plazo]), inicio, fin, e.hoy);
    const pres = f[COL.presupuesto];
    convocatorias.push({
      codigo, registrada: txt(f[COL.registrada]), organismo: sinApostrofo(txt(f[COL.organismo])), organo: sinApostrofo(txt(f[COL.organo])),
      nivel: x.nivel, titulo: sinApostrofo(txt(f[COL.titulo])), resultado: txt(f[COL.resultado]) as Resultado,
      empresas: lista(f[COL.empresas]), porEmpresa: x.porEmpresa, motivos: sinApostrofo(txt(f[COL.motivos])),
      temas: lista(f[COL.temas]), plazo: p.plazo, inicio, fin, dias: p.dias,
      presupuesto: typeof pres === 'number' && pres > 0 ? pres : null, beneficiarios: sinApostrofo(txt(f[COL.beneficiarios])),
      enlace: txt(f[COL.enlace]), vista: txt(f[COL.vista]), finalidad: x.finalidad,
      instrumento: (x.instrumentos || [])[0] || '', minimis: x.minimis === true, mrr: x.mrr === true, nDocs: (x.documentos || []).length,
    });
  }
  convocatorias.sort((a, b) => (a.registrada < b.registrada ? 1 : a.registrada > b.registrada ? -1 : a.codigo < b.codigo ? 1 : -1));

  const vivas = convocatorias.filter(esViva);
  const hace7 = sumarDias(e.hoy, -7);
  const pronto = vivas.filter((c) => c.plazo === 'ABIERTO' && c.dias !== null && c.dias <= DIAS_PRONTO);
  const nuevas = vivas.filter((c) => c.registrada > hace7); // por fecha de registro en la BDNS (la de «vista» es la de la carga inicial)
  const resumen = {
    encajanAbiertas: vivas.filter((c) => c.resultado === 'ENCAJA').length,
    dudosasAbiertas: vivas.filter((c) => c.resultado === 'DUDOSA').length,
    cierranPronto: pronto.length,
    porAbrir: vivas.filter((c) => c.plazo === 'PENDIENTE').length,
    presupuestoEnJuego: vivas.reduce((s, c) => s + (c.presupuesto || 0), 0),
    nuevasSemana: nuevas.length,
    registradas: convocatorias.length,
    desde: convocatorias.reduce((m, c) => (c.registrada && (!m || c.registrada < m) ? c.registrada : m), ''),
  };

  // «Claves»: frases generadas solo a partir de los números, como en el cuadro de la energía.
  const claves: string[] = [];
  if (nuevas.length) {
    const enc = nuevas.filter((c) => c.resultado === 'ENCAJA').length;
    claves.push('Esta semana han aparecido ' + nuevas.length + ' convocatorias vivas que pueden interesar al grupo (' + enc + ' encajan y ' + (nuevas.length - enc) + ' son dudosas).');
  } else claves.push('Esta semana no ha aparecido ninguna convocatoria nueva que encaje o sea dudosa.');
  if (pronto.length) {
    const p = pronto.slice().sort((a, b) => (a.dias || 0) - (b.dias || 0))[0];
    claves.push(pronto.length + (pronto.length === 1 ? ' cierra' : ' cierran') + ' en ' + DIAS_PRONTO + ' días o menos; la primera, «' + recortar(p.titulo, 90) + '», el ' + fechaEs(p.fin) + '.');
  }
  const porAbrir = vivas.filter((c) => c.plazo === 'PENDIENTE' && c.inicio).sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
  if (porAbrir.length) claves.push(porAbrir.length + ' aún no han abierto plazo; la próxima abre el ' + fechaEs(porAbrir[0].inicio) + ' (' + recortar(porAbrir[0].organo || porAbrir[0].organismo, 60) + ').');
  if (resumen.presupuestoEnJuego > 0) claves.push('Presupuesto total de las convocatorias vivas que encajan o son dudosas: ' + euros(resumen.presupuestoEnJuego) + ' (no es lo que le correspondería al grupo, sino el total de cada convocatoria).');
  const porEmp: string[] = [];
  for (const em of e.empresas) {
    const n = vivas.filter((c) => c.porEmpresa[em.clave] === 'ENCAJA').length;
    if (n) porEmp.push(em.clave + ' ' + n);
  }
  if (porEmp.length) claves.push('Vivas que encajan por sociedad: ' + porEmp.join(', ') + '.');
  const dudasTamano = vivas.filter((c) => c.resultado === 'DUDOSA' && /pyme|tamañ/i.test(c.motivos)).length;
  if (dudasTamano) claves.push(dudasTamano + ' de las dudosas lo son solo o en parte porque falta confirmar el tamaño del grupo (pyme o gran empresa).');

  const cr = e.criterios;
  return {
    version: e.version, generado: e.generado, hoy: e.hoy, convocatorias, resumen, claves,
    empresas: e.empresas.map((m) => ({ clave: m.clave, nombre: m.nombre, cnae: m.cnae.join(', '), tamano: m.tamano, validado: m.confirmado })),
    organismos: { estado: cr.ambito.estado, comunidades: cr.ambito.comunidades, locales: cr.ambito.locales, otros: cr.ambito.otrosContiene },
    temas: cr.interes,
    ejecuciones: e.ejecuciones.slice(-120),
    publicadas: Object.keys(e.porDia || {}).filter((d) => d >= resumen.desde).reduce((s, d) => s + (e.porDia || {})[d], 0),
  };
}

function recortar(s: string, n: number): string { return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }
function fechaEs(iso: string): string { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }

export function fichaDe(c: Convocatoria, x: Extra | undefined): Ficha {
  return Object.assign({}, x || { nivel: '', porEmpresa: {}, finalidad: '' }, c);
}
