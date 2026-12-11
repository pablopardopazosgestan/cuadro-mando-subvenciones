// AM-006 · Estructura del libro AM006_Subvenciones.xlsx y lectura de su configuración.
// Código puro: recibe y devuelve matrices de valores. Las llamadas a Excel están solo en los
// main de los scripts (trampa 4 de Office Scripts: nada de clases ni llamadas en callbacks).

import type { Antecedente, Criterios, Descarte, Empresa, Tamano } from './tipos.ts';
import { planoMayus, plano } from './texto.ts';
import { EMPRESAS_BORRADOR, CRITERIOS_BORRADOR } from './perfil-borrador.ts';

export type Valor = string | number | boolean;

export const HOJA_INSTRUCCIONES = 'AM006_Instrucciones';
export const HOJA_EMPRESAS = 'AM006_Empresas';
export const HOJA_CRITERIOS = 'AM006_Criterios';
export const HOJA_CONVOCATORIAS = 'AM006_Convocatorias';
export const HOJA_EJECUCIONES = 'AM006_Ejecuciones';

export const CABECERA_EMPRESAS = ['Clave', 'Razón social', 'CNAE (separados por coma)', 'Secciones CNAE', 'Tamaño', 'Regiones NUTS', 'Validado', 'Nota'];
export const CABECERA_CRITERIOS = ['Tipo', 'Valor', 'Para qué sirve'];
export const CABECERA_EJECUCIONES = ['Fecha y hora', 'Versión', 'Script', 'Recibidas', 'Resultado', 'Detalle'];

/** Columnas del registro. Las dos últimas de Subvenciones (Decisión, Nota) el script no las escribe nunca. */
export const COLUMNAS = [
  'Código BDNS', 'Registrada', 'Organismo', 'Órgano', 'Título', 'Resultado', 'Empresas que encajan', 'Motivos',
  'Temas', 'Plazo', 'Inicio', 'Fin', 'Días', 'Presupuesto', 'Beneficiarios', 'Enlace', 'Vista', 'Revisada', 'Huella', 'Perfil', 'Avisada',
  'Decisión', 'Nota',
];
export const COL = {
  codigo: 0, registrada: 1, organismo: 2, organo: 3, titulo: 4, resultado: 5, empresas: 6, motivos: 7, temas: 8,
  plazo: 9, inicio: 10, fin: 11, dias: 12, presupuesto: 13, beneficiarios: 14, enlace: 15, vista: 16, revisada: 17,
  huella: 18, perfil: 19, avisada: 20, decision: 21, nota: 22,
};
/** Columnas que escribe el script (de Código a Avisada). */
export const N_COLUMNAS_SCRIPT = COL.avisada + 1;
export const DECISIONES = ['Interesa', 'Descartada', 'Presentada', 'Concedida', 'Denegada'];

export const TIPOS_CRITERIO = ['ESTADO', 'COMUNIDAD', 'LOCAL', 'OTROS', 'COMODIN', 'EXCLUIR', 'INTERES', 'DESCARTE', 'ANTECEDENTE'];
const PARA_QUE: { [t: string]: string } = {
  ESTADO: 'SÍ o NO: vigilar ministerios y organismos del Estado (CDTI, IDAE, SEPE…)',
  COMUNIDAD: 'Comunidad autónoma vigilada, como la escribe la BDNS',
  LOCAL: 'Diputación o concello vigilado, como lo escribe la BDNS (CORUÑA, A)',
  OTROS: 'Otros organismos (cámaras, fundaciones) cuyo nombre contenga este texto',
  COMODIN: 'Código de sector que no dice nada del beneficiario (no excluye)',
  EXCLUIR: 'Palabra del título que hace que NO encaje',
  INTERES: 'Palabra del título que interesa al grupo (sube en el aviso; no cambia el resultado)',
  DESCARTE: 'Texto del título | motivo | empresas (vacío = todas): requisito de las bases que no se cumple; esas empresas NO encajan',
  ANTECEDENTE: 'Texto del título | nota: lo que pasó en ediciones anteriores; se enseña, no cambia el resultado',
};

function texto(v: Valor | undefined): string {
  return v === undefined || v === null ? '' : String(v).trim();
}

function lista(v: Valor | undefined): string[] {
  return texto(v).split(/[,;]/).map((x: string) => x.trim()).filter((x: string) => x !== '');
}

/** Lee AM006_Empresas (con cabecera). Las filas sin clave se ignoran. */
export function leerEmpresas(filas: Valor[][]): { empresas: Empresa[]; avisos: string[] } {
  const empresas: Empresa[] = [];
  const avisos: string[] = [];
  for (let i = 1; i < filas.length; i++) {
    const f = filas[i];
    const clave = texto(f[0]);
    if (!clave) continue;
    let tamano = planoMayus(texto(f[4])) as Tamano;
    if (tamano !== 'PYME' && tamano !== 'GRANDE') {
      if (tamano && tamano !== 'PENDIENTE') avisos.push(clave + ': tamaño «' + texto(f[4]) + '» no reconocido, se trata como PENDIENTE');
      tamano = 'PENDIENTE';
    }
    const nuts = lista(f[5]).map((x: string) => x.toUpperCase());
    if (nuts.length === 0) avisos.push(clave + ': sin regiones NUTS, no encajará en ninguna convocatoria regional');
    empresas.push({
      clave,
      nombre: texto(f[1]) || clave,
      cnae: lista(f[2]),
      secciones: lista(f[3]).map((x: string) => x.toUpperCase()),
      tamano,
      nuts,
      confirmado: planoMayus(texto(f[6])) === 'SI',
    });
  }
  if (empresas.length === 0) avisos.push('AM006_Empresas no tiene ninguna empresa');
  return { empresas, avisos };
}

/** Lee AM006_Criterios (con cabecera): una fila por valor. */
export function leerCriterios(filas: Valor[][]): { criterios: Criterios; avisos: string[] } {
  const c: Criterios = { ambito: { estado: false, comunidades: [], locales: [], otrosContiene: [] }, sectoresComodin: [], excluir: [], interes: [], descartes: [], antecedentes: [] };
  const avisos: string[] = [];
  for (let i = 1; i < filas.length; i++) {
    const tipo = planoMayus(texto(filas[i][0]));
    const valor = texto(filas[i][1]);
    if (!tipo && !valor) continue;
    if (!valor) continue;
    if (tipo === 'ESTADO') c.ambito.estado = planoMayus(valor) === 'SI';
    else if (tipo === 'COMUNIDAD') c.ambito.comunidades.push(planoMayus(valor));
    else if (tipo === 'LOCAL') c.ambito.locales.push(planoMayus(valor));
    else if (tipo === 'OTROS') c.ambito.otrosContiene.push(planoMayus(valor));
    else if (tipo === 'COMODIN') c.sectoresComodin.push(valor.toUpperCase());
    else if (tipo === 'EXCLUIR') c.excluir.push(plano(valor));
    else if (tipo === 'INTERES') c.interes.push(plano(valor));
    else if (tipo === 'DESCARTE' || tipo === 'ANTECEDENTE') {
      const partes = valor.split('|').map((x: string) => x.trim());
      if (!partes[0] || !partes[1]) { avisos.push('Fila ' + (i + 1) + ' de AM006_Criterios: ' + tipo + ' necesita «texto | motivo»'); continue; }
      if (tipo === 'DESCARTE') c.descartes.push({ texto: plano(partes[0]), motivo: partes[1], empresas: lista(partes[2]) });
      else c.antecedentes.push({ texto: plano(partes[0]), nota: partes[1] });
    }
    else avisos.push('Fila ' + (i + 1) + ' de AM006_Criterios: tipo «' + texto(filas[i][0]) + '» no reconocido');
  }
  if (!c.ambito.estado && c.ambito.comunidades.length === 0 && c.ambito.locales.length === 0) avisos.push('AM006_Criterios no vigila ningún organismo');
  return { criterios: c, avisos };
}

export interface HojaInicial { valores: Valor[][]; anchos: number[]; listas: { columna: number; opciones: string }[] }

/** Contenido inicial de las hojas de configuración, desde el perfil del código. */
export function hojasIniciales(grupo: Empresa[] = EMPRESAS_BORRADOR, notas: { [clave: string]: string } = {}, extra: { descartes: Descarte[]; antecedentes: Antecedente[] } = { descartes: [], antecedentes: [] }): { [nombre: string]: HojaInicial } {
  const empresas: Valor[][] = [CABECERA_EMPRESAS];
  for (const e of grupo) {
    empresas.push([e.clave, e.nombre, e.cnae.join(', '), e.secciones.join(', '), e.tamano, e.nuts.join(', '), e.confirmado ? 'SÍ' : 'NO', notas[e.clave] || '']);
  }
  const criterios: Valor[][] = [CABECERA_CRITERIOS];
  const fila = (t: string, v: string) => { criterios.push([t, v, PARA_QUE[t]]); };
  const cr = CRITERIOS_BORRADOR;
  fila('ESTADO', cr.ambito.estado ? 'SÍ' : 'NO');
  for (const v of cr.ambito.comunidades) fila('COMUNIDAD', v);
  for (const v of cr.ambito.locales) fila('LOCAL', v);
  for (const v of cr.ambito.otrosContiene) fila('OTROS', v);
  for (const v of cr.sectoresComodin) fila('COMODIN', v);
  for (const v of cr.excluir) fila('EXCLUIR', v);
  for (const v of cr.interes) fila('INTERES', v);
  for (const d of cr.descartes.concat(extra.descartes)) fila('DESCARTE', d.texto + ' | ' + d.motivo + (d.empresas.length ? ' | ' + d.empresas.join(', ') : ''));
  for (const a of cr.antecedentes.concat(extra.antecedentes)) fila('ANTECEDENTE', a.texto + ' | ' + a.nota);
  const instrucciones: Valor[][] = [
    ['AM-006 · Vigilancia de subvenciones'],
    ['Cada mañana el flujo «AM-006 Vigilar subvenciones» lee la Base de Datos Nacional de Subvenciones (BDNS), apunta aquí las convocatorias de los organismos vigilados y avisa de las que encajan o son dudosas.'],
    ['AM006_Convocatorias: el registro. Resultado: ENCAJA (alguna empresa del grupo puede optar según lo registrado en la BDNS; las bases no se han leído), DUDOSA (falta un dato), NO_ENCAJA, DESCARTADA (nominativas, no son para empresas o plazo cerrado).'],
    ['Las columnas Decisión y Nota son de Subvenciones: el script no las toca nunca. El resto lo reescribe el script; no editarlas a mano.'],
    ['AM006_Empresas y AM006_Criterios: la configuración. Se pueden añadir, cambiar o borrar filas; el cambio vale desde la siguiente ejecución. Tamaño: PYME, GRANDE o PENDIENTE. Validado: SÍ o NO.'],
    ['AM006_Ejecuciones: una línea por ejecución de cada script, con lo que hizo o el error.'],
    ['Detalle técnico: AM_Modulos/AM-006_CONVOCATORIAS_Y_PLIEGOS/docs/05_MONTAJE.md'],
  ];
  return {
    [HOJA_INSTRUCCIONES]: { valores: instrucciones, anchos: [900], listas: [] },
    [HOJA_EMPRESAS]: { valores: empresas, anchos: [110, 330, 150, 110, 100, 120, 80, 300], listas: [{ columna: 4, opciones: 'PYME,GRANDE,PENDIENTE' }, { columna: 6, opciones: 'SÍ,NO' }] },
    [HOJA_CRITERIOS]: { valores: criterios, anchos: [110, 260, 520], listas: [{ columna: 0, opciones: TIPOS_CRITERIO.join(',') }] },
    [HOJA_CONVOCATORIAS]: {
      valores: [COLUMNAS],
      anchos: [80, 85, 160, 200, 420, 95, 150, 360, 160, 90, 85, 85, 55, 95, 200, 70, 85, 85, 60, 60, 85, 100, 260],
      listas: [{ columna: COL.decision, opciones: DECISIONES.join(',') }],
    },
    [HOJA_EJECUCIONES]: { valores: [CABECERA_EJECUCIONES], anchos: [140, 60, 110, 80, 360, 600], listas: [] },
  };
}

export const HOJAS_A_CREAR = [HOJA_INSTRUCCIONES, HOJA_EMPRESAS, HOJA_CRITERIOS, HOJA_CONVOCATORIAS, HOJA_EJECUCIONES];

/**
 * Huella de la configuración (AM006_Empresas y AM006_Criterios ya leídas). Cada fila del registro
 * guarda la del día en que se clasificó: si cambia (tamaño confirmado, CNAE corregido, un concello
 * más…), las convocatorias aún abiertas se vuelven a pedir y a clasificar.
 */
export function huellaPerfil(empresas: Empresa[], criterios: Criterios): string {
  const s = JSON.stringify({ e: empresas, c: criterios });
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** Columnas de AM006_Convocatorias que van como texto (si no, Excel convierte fechas y códigos). */
export const COLUMNAS_TEXTO = [COL.codigo, COL.registrada, COL.inicio, COL.fin, COL.vista, COL.revisada, COL.perfil, COL.avisada];

/** Matriz de formatos de una columna (setNumberFormats necesita una por celda). */
export function columnaDe(n: number, valor: string): string[][] {
  const m: string[][] = [];
  for (let i = 0; i < n; i++) m.push([valor]);
  return m;
}

/** Línea de AM006_Ejecuciones. La hora es la del servidor de Excel, en UTC. */
export function lineaEjecucion(ahora: Date, version: string, script: string, recibidas: number, resultado: string, detalle: string): Valor[] {
  return [ahora.toISOString().slice(0, 16).replace('T', ' ') + ' UTC', version, script, recibidas, resultado, detalle.slice(0, 2000)];
}

/** Filas por lectura o escritura de AM006_Convocatorias (límite de tamaño de cada llamada a Excel). */
export const BLOQUE_FILAS = 500;
/** Columnas que se leen del registro: las del script más Decisión y Nota. */
export const N_COLUMNAS_LEER = COL.nota + 1;

/** Comprueba que lo leído de AM006_Convocatorias empieza por la cabecera; si no, mejor parar que desalinear. */
export function comprobarCabecera(registro: Valor[][]): void {
  const c = registro.length ? texto(registro[0][0]) : '';
  if (c !== COLUMNAS[0]) throw new Error('AM006_Convocatorias no empieza por la cabecera en A1 («' + c + '»): no se escribe nada');
}
