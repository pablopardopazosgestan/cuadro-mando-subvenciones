// Radar de Subvenciones · Lógica pura de la aplicación (sin DOM). La usan app.js en el navegador y
// pruebas/logica.test.ts en Node: todo lo que decide algo está aquí y probado.

export const RESULTADOS = {
  ENCAJA: { nombre: 'Encaja', orden: 0 },
  DUDOSA: { nombre: 'Dudosa', orden: 1 },
  NO_ENCAJA: { nombre: 'No encaja', orden: 2 },
  DESCARTADA: { nombre: 'Descartada', orden: 3 },
};
export const PLAZOS = { ABIERTO: 'Abierta', PENDIENTE: 'Por abrir', SIN_FECHA: 'Sin fecha de cierre', CERRADO: 'Cerrada' };
export const NIVELES = { ESTADO: 'Estado', AUTONOMICA: 'Autonómico', LOCAL: 'Local', OTROS: 'Otros' };
export const PRIORIDADES = { alta: 'Alta', media: 'Media', baja: 'Baja' };

// ---------- formato
export const normalizar = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const num = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export function euros(n) {
  if (n == null || isNaN(n)) return '';
  if (n >= 1e6) return (Math.round(n / 1e5) / 10).toString().replace('.', ',') + ' M€';
  if (n >= 1e3) return num(n / 1e3) + ' mil €';
  return num(n) + ' €';
}
export const fecha = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '');
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const nombreMes = (m) => MESES[m];
export const fechaCorta = (iso) => (iso ? Number(iso.slice(8, 10)) + ' ' + MESES_C[Number(iso.slice(5, 7)) - 1] : '');
export const fechaLarga = (iso) => (iso ? Number(iso.slice(8, 10)) + ' de ' + MESES[Number(iso.slice(5, 7)) - 1] + ' de ' + iso.slice(0, 4) : '');
export function bytes(n) {
  if (n == null) return '';
  if (n >= 1048576) return (Math.round(n / 104857.6) / 10).toString().replace('.', ',') + ' MB';
  return Math.max(1, Math.round(n / 1024)) + ' KB';
}

/** Días naturales de `desde` a `hasta` (AAAA-MM-DD), sin husos horarios. */
export function diasEntre(desde, hasta) {
  return Math.round((Date.UTC(+hasta.slice(0, 4), +hasta.slice(5, 7) - 1, +hasta.slice(8, 10)) - Date.UTC(+desde.slice(0, 4), +desde.slice(5, 7) - 1, +desde.slice(8, 10))) / 86400000);
}
export function sumarDias(iso, n) {
  const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n));
  return d.toISOString().slice(0, 10);
}

/** Nombres de organismo en mayúsculas («DIPUTACION PROVINCIAL DE CORUÑA, A») en tipo título, con las
 *  siglas intactas (INEGA, CDTI, E.P.E.). Si el texto ya viene en minúsculas, no se toca. */
export function bonito(s) {
  const t = String(s || '').trim();
  const letras = t.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
  if (!letras || letras.replace(/[^a-záéíóúüñ]/g, '').length > letras.length * 0.2) return t;
  const menores = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'a', 'para', 'por', 'en', 'o', 'u', 'al', 'da', 'do', 'das', 'dos']);
  const siglas = new Set(['CDTI', 'IDAE', 'INEGA', 'IGAPE', 'SEPE', 'ENISA', 'ICEX', 'CSIC', 'FEDER', 'FSE', 'UE', 'EPE', 'SA', 'SL', 'SAU', 'SME', 'S.A.', 'E.P.E.', 'S.M.E.', 'I+D', 'I+D+I', 'TIC', 'II', 'III', 'IV']);
  let dentroParen = false;
  return t.split(/(\s+)/).map((w, i) => {
    if (/^\s+$/.test(w)) return w;
    if (w.indexOf('(') >= 0) dentroParen = true;
    const limpio = w.replace(/[(),.;:]/g, '');
    const r = dentroParen || siglas.has(limpio) || siglas.has(w.replace(/[(),;:]/g, '')) || /\d/.test(w) ? w
      : i > 0 && menores.has(limpio.toLowerCase()) ? w.toLowerCase()
      : w.charAt(0) + w.slice(1).toLowerCase();
    if (w.indexOf(')') >= 0) dentroParen = false;
    return r;
  }).join('').replace(/, (a|o|as|os|la|las|el|los)$/, (m, art) => ', ' + art.charAt(0).toUpperCase() + art.slice(1));
}

/** Siglas para el distintivo del organismo: las del paréntesis (INEGA, IGAPE) o las iniciales. */
const SIGLAS_CONOCIDAS = [[/desarrollo tecnol/i, 'CDTI'], [/servicio p[uú]blico de empleo estatal/i, 'SEPE'], [/diversificaci[oó]n y ahorro de la energ/i, 'IDAE'],
  [/^diputaci[oó]n/i, 'DIP'], [/^concello|^ayuntamiento/i, 'CON'], [/^xunta|^conseller[ií]a/i, 'XG'], [/^ministerio/i, 'MIN']];
export function siglas(nombre) {
  for (const [re, s] of SIGLAS_CONOCIDAS) if (re.test(nombre || '')) return s;
  const p = /\(([A-ZÁÉÍÓÚÑ0-9 .-]{2,12})\)/.exec(nombre || '');
  if (p) return p[1].replace(/[ .-]/g, '').slice(0, 5);
  const vacias = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'a', 'para', 'por', 'en', 'o']);
  const ps = String(nombre || '').replace(/[,.]/g, ' ').split(/\s+/).filter((w) => w && !vacias.has(w.toLowerCase()));
  return ps.slice(0, 3).map((w) => w[0]).join('').toUpperCase() || '·';
}

// ---------- plazos
export const esViva = (c) => (c.resultado === 'ENCAJA' || c.resultado === 'DUDOSA') && c.plazo !== 'CERRADO' && c.plazo !== '';

/** Urgencia para colorear y ordenar: critica (≤5 días), pronto (≤diasPronto), normal, abre, sinfecha, cerrada. */
export function urgencia(c, diasPronto = 10) {
  if (c.plazo === 'CERRADO' || c.plazo === '') return 'cerrada';
  if (c.plazo === 'PENDIENTE') return 'abre';
  if (c.dias == null) return 'sinfecha';
  if (c.dias <= 5) return 'critica';
  if (c.dias <= diasPronto) return 'pronto';
  return 'normal';
}

/** Texto corto del plazo: «Cierra hoy», «Quedan 8 días», «Abre el 22 dic», «Sin fecha», «Cerrada». */
export function textoPlazo(c, hoy) {
  if (c.plazo === 'CERRADO' || c.plazo === '') return 'Cerrada';
  if (c.plazo === 'PENDIENTE') return c.inicio ? 'Abre el ' + fechaCorta(c.inicio) + (c.inicio ? ' · en ' + diasEntre(hoy, c.inicio) + ' d' : '') : 'Por abrir';
  if (c.dias == null) return 'Sin fecha de cierre';
  if (c.dias === 0) return 'Cierra hoy';
  if (c.dias === 1) return 'Cierra mañana';
  return 'Quedan ' + c.dias + ' días';
}

/** Parte del plazo ya consumida (0 a 1), o null si no hay inicio y fin. */
export function progresoPlazo(c, hoy) {
  if (!c.inicio || !c.fin || c.fin <= c.inicio) return null;
  const total = diasEntre(c.inicio, c.fin);
  return Math.max(0, Math.min(1, diasEntre(c.inicio, hoy) / total));
}

// ---------- filtros, orden y facetas
export const FILTROS_INICIALES = () => ({
  q: '', resultado: ['ENCAJA', 'DUDOSA'], plazo: ['ABIERTO', 'PENDIENTE', 'SIN_FECHA'], empresa: [], nivel: [], tema: '',
  minimis: '', mrr: false, seguimiento: '', orden: 'cierre', asc: true,
});

export function cumple(c, f, seg) {
  if (f.resultado.length && f.resultado.indexOf(c.resultado) < 0) return false;
  if (f.plazo.length && f.plazo.indexOf(c.plazo || 'CERRADO') < 0) return false;
  if (f.empresa.length && !f.empresa.some((e) => c.porEmpresa[e] === 'ENCAJA' || c.porEmpresa[e] === 'DUDOSA')) return false;
  if (f.nivel.length && f.nivel.indexOf(c.nivel || 'OTROS') < 0) return false;
  if (f.tema && c.temas.indexOf(f.tema) < 0) return false;
  if (f.minimis === 'si' && !c.minimis) return false;
  if (f.minimis === 'no' && c.minimis) return false;
  if (f.mrr && !c.mrr) return false;
  const enSeg = !!(seg && seg.items && seg.items[c.codigo]);
  if (f.seguimiento === 'si' && !enSeg) return false;
  if (f.seguimiento === 'no' && enSeg) return false;
  if (f.q) {
    const t = normalizar(f.q).trim();
    if (t && normalizar(c.codigo + ' ' + c.titulo + ' ' + c.organismo + ' ' + c.organo + ' ' + c.temas.join(' ') + ' ' + c.finalidad).indexOf(t) < 0) return false;
  }
  return true;
}

const CLAVES_ORDEN = {
  cierre: (c) => (c.plazo === 'ABIERTO' && c.fin ? '0' + c.fin : c.plazo === 'PENDIENTE' ? '1' + (c.inicio || '9') : c.plazo === 'SIN_FECHA' ? '2' : '3' + (c.fin || '')),
  registrada: (c) => c.registrada || '',
  presupuesto: (c) => (c.presupuesto == null ? -1 : c.presupuesto),
  resultado: (c) => (RESULTADOS[c.resultado] ? RESULTADOS[c.resultado].orden : 9),
  titulo: (c) => normalizar(c.titulo),
  organismo: (c) => normalizar(c.organo || c.organismo),
};
export function ordenar(lista, clave, asc) {
  const k = CLAVES_ORDEN[clave] || CLAVES_ORDEN.cierre;
  return lista.slice().sort((a, b) => {
    const x = k(a), y = k(b);
    const r = x < y ? -1 : x > y ? 1 : a.codigo < b.codigo ? -1 : 1;
    return asc ? r : -r;
  });
}

/** Cuántas cumplen cada opción si se cambiara solo esa dimensión (facetas «honestas»). */
export function facetas(lista, f, seg, empresas) {
  const contar = (dim, valores, prueba) => {
    const sin = Object.assign({}, f, { [dim]: dim === 'tema' ? '' : [] });
    const base = lista.filter((c) => cumple(c, sin, seg));
    const r = {};
    for (const v of valores) r[v] = base.filter((c) => prueba(c, v)).length;
    return r;
  };
  return {
    resultado: contar('resultado', Object.keys(RESULTADOS), (c, v) => c.resultado === v),
    plazo: contar('plazo', Object.keys(PLAZOS), (c, v) => (c.plazo || 'CERRADO') === v),
    empresa: contar('empresa', empresas, (c, v) => c.porEmpresa[v] === 'ENCAJA' || c.porEmpresa[v] === 'DUDOSA'),
    nivel: contar('nivel', Object.keys(NIVELES), (c, v) => (c.nivel || 'OTROS') === v),
  };
}

/** Vivas que encajan o son dudosas y que el radar vio (o la BDNS registró) después de `desdeIso`. */
export function novedades(lista, desdeIso) {
  if (!desdeIso) return [];
  const d = desdeIso.slice(0, 10);
  return lista.filter((c) => esViva(c) && (c.vista > d || c.registrada > d));
}

/** Estado del plazo y días que quedan a fecha `hoy` (los datos pueden ser de días antes). */
export function alDia(c, hoy) {
  const r = Object.assign({}, c);
  if (c.plazo === 'CERRADO' || c.plazo === '') { r.dias = null; return r; }
  if (c.fin && c.fin < hoy) { r.plazo = 'CERRADO'; r.dias = null; return r; }
  if (c.inicio && c.inicio > hoy) { r.plazo = 'PENDIENTE'; r.dias = c.fin ? diasEntre(hoy, c.fin) : null; return r; }
  if (c.fin) { r.plazo = 'ABIERTO'; r.dias = diasEntre(hoy, c.fin); return r; }
  r.plazo = c.plazo === 'PENDIENTE' ? 'SIN_FECHA' : c.plazo; r.dias = null;
  return r;
}

// ---------- radar de Inicio y navegación entre fichas
export const SECTORES_RADAR = ['ESTADO', 'AUTONOMICA', 'LOCAL', 'OTROS'];
export const ANILLOS_RADAR = [7, 30, 90];
/** Radio (0 a 1) de un punto a `dias` del cierre: escala raíz, para separar lo cercano; 90 días o más, en el anillo exterior. */
export const radioRadar = (dias) => 0.16 + 0.68 * Math.sqrt(Math.min(Math.max(dias, 0), 90) / 90);

/**
 * Posición de cada convocatoria en el radar: el centro es hoy y el radio, los días hasta el cierre; el sector, el nivel
 * de la administración; el tamaño (0 a 1), el presupuesto en escala logarítmica. Sin fecha de cierre o a más de 90 días,
 * en la banda exterior. `hueco`: aún no ha abierto. Dentro de un sector los puntos se reparten por igual, en orden de
 * código, para que no se tapen.
 */
export function radar(lista) {
  const grupos = {};
  for (const c of lista) { const s = SECTORES_RADAR.includes(c.nivel) ? c.nivel : 'OTROS'; (grupos[s] = grupos[s] || []).push(c); }
  const r = [];
  SECTORES_RADAR.forEach((s, i) => {
    const g = (grupos[s] || []).slice().sort((a, b) => (a.codigo < b.codigo ? -1 : a.codigo > b.codigo ? 1 : 0));
    let previo = null, desplazado = false;
    g.forEach((c, k) => {
      const dias = c.dias == null ? null : c.dias;
      const exterior = dias == null || dias > 90;
      // Vecinas con casi el mismo plazo: una de cada dos se separa un poco hacia fuera para que no se tapen.
      const separa = !exterior && previo != null && Math.abs(dias - previo) <= 3 && !desplazado;
      desplazado = separa; previo = exterior ? null : dias;
      r.push({
        codigo: c.codigo, sector: s, dias, exterior, hueco: c.plazo === 'PENDIENTE',
        r: exterior ? 0.92 : radioRadar(dias) + (separa ? 0.06 : 0),
        a: -Math.PI / 2 + (i + (k + 1) / (g.length + 1)) * (Math.PI / 2),
        tam: c.presupuesto ? Math.max(0, Math.min(1, (Math.log10(c.presupuesto) - 5) / 4)) : 0.25,
      });
    });
  });
  return r;
}

/** Anterior y siguiente de `codigo` en `lista` (para recorrer las fichas sin cerrarlas), con su posición. */
export function vecinos(lista, codigo) {
  const i = lista.findIndex((c) => c.codigo === codigo);
  if (i < 0) return null;
  return { pos: i + 1, total: lista.length, anterior: i > 0 ? lista[i - 1].codigo : '', siguiente: i < lista.length - 1 ? lista[i + 1].codigo : '' };
}

// ---------- seguimiento (se guarda solo en el navegador)
export const estadoVacio = () => ({ v: 1, items: {}, ultimaVisita: '', visitaAnterior: '' });

export function nuevoItem(etapa, ahora) {
  return { etapa: etapa || 'estudio', prioridad: 'media', responsable: '', sociedad: '', importeSolicitado: '', notas: '', hecho: {}, propios: [], limite: '', actualizado: ahora || '' };
}

/** Une un estado importado con el actual: por convocatoria gana el actualizado más reciente. */
export function fusionarEstado(actual, importado) {
  const r = { v: 1, items: Object.assign({}, actual.items), ultimaVisita: actual.ultimaVisita, visitaAnterior: actual.visitaAnterior };
  for (const k of Object.keys((importado && importado.items) || {})) {
    const a = r.items[k], b = importado.items[k];
    if (!a || (b.actualizado || '') > (a.actualizado || '')) r.items[k] = b;
  }
  return r;
}

export function progresoChecklist(item, plantilla) {
  if (!item) return { hechos: 0, total: 0 };
  const total = plantilla.length + (item.propios || []).length;
  const hechos = plantilla.filter((_, i) => item.hecho && item.hecho[i]).length + (item.propios || []).filter((p) => p.ok).length;
  return { hechos, total };
}

export const ETAPAS_INFORME = ['estudio', 'preparando', 'presentada'];

/** El informe cuenta cada convocatoria una vez y usa la sociedad registrada en su seguimiento. */
export function informeDireccion(lista, items, { hoy, diasPronto, etapa, sociedad, checklist }) {
  const porCodigo = new Map(lista.map((c) => [String(c.codigo), c]));
  const grupos = ETAPAS_INFORME.filter((id) => !etapa || id === etapa)
    .map((id) => ({ id, filas: [] }));
  const porEtapa = new Map(grupos.map((g) => [g.id, g.filas]));
  const ordenPrioridad = { alta: 0, media: 1, baja: 2 };
  let total = 0, vencePronto = 0, vencidas = 0, importe = 0, conImporte = 0, sinFicha = 0;

  for (const [codigo, item] of Object.entries(items)) {
    const grupo = porEtapa.get(item?.etapa);
    if (!grupo) continue;
    const asignada = item.sociedad || '';
    if (sociedad != null && sociedad !== asignada) continue;
    const convocatoria = porCodigo.get(codigo);
    const fechas = [item.limite, convocatoria?.fin]
      .filter((f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)).sort();
    const dias = item.etapa !== 'presentada' && fechas.length ? diasEntre(hoy, fechas[0]) : Infinity;
    const valor = item.importeSolicitado === '' || item.importeSolicitado == null ? NaN : Number(item.importeSolicitado);
    const solicitado = Number.isFinite(valor) && valor >= 0 ? valor : null;

    total++;
    if (dias < 0) vencidas++;
    else if (dias <= diasPronto) vencePronto++;
    if (solicitado != null) {
      importe += Math.round(solicitado * 100);
      conImporte++;
    }
    if (!convocatoria) sinFicha++;
    grupo.push({ codigo, convocatoria, item, dias, solicitado, documentos: progresoChecklist(item, checklist) });
  }
  for (const { filas } of grupos) {
    filas.sort((a, b) => (a.dias === b.dias ? 0 : a.dias - b.dias)
      || (ordenPrioridad[a.item.prioridad] ?? 1) - (ordenPrioridad[b.item.prioridad] ?? 1)
      || a.codigo.localeCompare(b.codigo, 'es', { numeric: true }));
  }
  return { grupos, total, vencePronto, vencidas, importe: importe / 100, conImporte, sinFicha };
}

// ---------- calendario
/** Eventos: cierre y apertura de las vivas, y fecha límite interna del seguimiento. */
export function eventos(lista, seg) {
  const r = [];
  for (const c of lista) {
    const enSeg = seg && seg.items && seg.items[c.codigo];
    if (!esViva(c) && !enSeg) continue;
    if (c.fin) r.push({ fecha: c.fin, tipo: 'cierre', codigo: c.codigo, titulo: c.titulo, c });
    if (c.inicio && c.plazo === 'PENDIENTE') r.push({ fecha: c.inicio, tipo: 'apertura', codigo: c.codigo, titulo: c.titulo, c });
    if (enSeg && enSeg.limite) r.push({ fecha: enSeg.limite, tipo: 'interno', codigo: c.codigo, titulo: c.titulo, c });
  }
  return r.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
}

/** Rejilla de un mes (semanas de lunes a domingo) con los eventos de cada día. */
export function rejillaMes(anio, mes0, evs) {
  const primero = new Date(Date.UTC(anio, mes0, 1));
  const desplaz = (primero.getUTCDay() + 6) % 7;
  const inicio = sumarDias(primero.toISOString().slice(0, 10), -desplaz);
  const semanas = [];
  let dia = inicio;
  const porDia = {};
  for (const e of evs) (porDia[e.fecha] = porDia[e.fecha] || []).push(e);
  for (let s = 0; s < 6; s++) {
    const sem = [];
    for (let d = 0; d < 7; d++) { sem.push({ fecha: dia, delMes: +dia.slice(5, 7) - 1 === mes0, eventos: porDia[dia] || [] }); dia = sumarDias(dia, 1); }
    semanas.push(sem);
    if (+dia.slice(5, 7) - 1 !== mes0 && s >= 3) break;
  }
  return semanas;
}

// ---------- exportaciones
const icsTexto = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function plegar(linea) {
  // RFC 5545: líneas de 75 octetos como máximo; las siguientes empiezan por un espacio.
  const enc = new TextEncoder();
  if (enc.encode(linea).length <= 75) return linea;
  const partes = []; let actual = '';
  for (const ch of linea) {
    if (enc.encode(actual + ch).length > (partes.length ? 74 : 75)) { partes.push(actual); actual = ''; }
    actual += ch;
  }
  partes.push(actual);
  return partes.join('\r\n ');
}
/** Calendario .ics (Outlook, Google, Apple) con aviso 3 días antes de cada cierre. */
export function ics(evs, ahoraIso, producto) {
  const sello = ahoraIso.replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + (producto || 'Radar de Subvenciones') + '//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of evs) {
    const d = e.fecha.replace(/-/g, '');
    const fin = sumarDias(e.fecha, 1).replace(/-/g, '');
    const pref = e.tipo === 'cierre' ? 'Cierra' : e.tipo === 'apertura' ? 'Abre' : 'Límite interno';
    l.push('BEGIN:VEVENT', 'UID:' + e.codigo + '-' + e.tipo + '@radar-subvenciones', 'DTSTAMP:' + sello, 'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + fin,
      plegar('SUMMARY:' + icsTexto(pref + ': ' + e.titulo)), plegar('DESCRIPTION:' + icsTexto('BDNS ' + e.codigo + (e.c && e.c.enlace ? ' · ' + e.c.enlace : ''))));
    if (e.c && e.c.enlace) l.push(plegar('URL:' + e.c.enlace));
    if (e.tipo === 'cierre') l.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsTexto('Cierra en 3 días'), 'TRIGGER:-P3D', 'END:VALARM');
    l.push('END:VEVENT');
  }
  l.push('END:VCALENDAR');
  return l.join('\r\n') + '\r\n';
}

/** CSV con punto y coma y BOM, para abrir directamente en Excel en español. */
export function csv(filas) {
  const q = (v) => { const s = String(v == null ? '' : v); return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '\ufeff' + filas.map((f) => f.map(q).join(';')).join('\r\n');
}

export function filasCsv(lista, seg, etapas) {
  const nombreEtapa = (id) => ((etapas || []).find((e) => e.id === id) || { nombre: '' }).nombre;
  const cab = ['Código BDNS', 'Título', 'Organismo', 'Órgano', 'Resultado', 'Sociedades', 'Motivo', 'Temas', 'Plazo', 'Inicio', 'Fin', 'Días', 'Presupuesto (€)', 'Mínimis', 'MRR', 'Beneficiarios', 'Enlace', 'Etapa', 'Prioridad', 'Responsable', 'Límite interno', 'Notas'];
  return [cab].concat(lista.map((c) => {
    const s = (seg && seg.items && seg.items[c.codigo]) || {};
    return [c.codigo, c.titulo, c.organismo, c.organo, (RESULTADOS[c.resultado] || { nombre: c.resultado }).nombre, c.empresas.join(', '), c.motivos, c.temas.join(', '),
      PLAZOS[c.plazo] || c.plazo, c.inicio, c.fin, c.dias == null ? '' : c.dias, c.presupuesto == null ? '' : String(c.presupuesto).replace('.', ','),
      c.minimis ? 'sí' : '', c.mrr ? 'sí' : '', c.beneficiarios, c.enlace, nombreEtapa(s.etapa), s.prioridad ? PRIORIDADES[s.prioridad] : '', s.responsable || '', s.limite || '', s.notas || ''];
  }));
}

/** Resumen en texto llano para copiar o enviar por correo. */
export function resumenTexto(c, hoy) {
  const l = [c.titulo, '', 'Organismo: ' + [c.organismo, c.organo].filter(Boolean).join(' · '), 'Código BDNS: ' + c.codigo,
    'Resultado: ' + (RESULTADOS[c.resultado] || { nombre: c.resultado }).nombre + (c.empresas.length ? ' (' + c.empresas.join(', ') + ')' : ''),
    'Plazo: ' + textoPlazo(c, hoy) + (c.inicio ? ' · desde ' + fecha(c.inicio) : '') + (c.fin ? ' · hasta ' + fecha(c.fin) : '')];
  if (c.presupuesto != null) l.push('Presupuesto total: ' + euros(c.presupuesto));
  if (c.beneficiarios) l.push('Beneficiarios: ' + c.beneficiarios);
  if (c.minimis) l.push('Régimen de mínimis: sí (cuenta para el límite de ayudas de mínimis)');
  if (c.motivos) l.push('Motivo: ' + c.motivos);
  l.push('', 'Ficha oficial: ' + c.enlace);
  return l.join('\n');
}

export function mailto(asunto, cuerpo) {
  return 'mailto:?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);
}
