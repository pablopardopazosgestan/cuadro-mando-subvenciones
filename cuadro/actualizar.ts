// Cuadro de mando · Actualización: lee la BDNS, clasifica con el mismo código de AM-006 y guarda
// el registro en datos/. Lo ejecuta GitHub Actions de lunes a viernes; también a mano:
//
//   node cuadro/actualizar.ts                 últimos 7 días (o 90 si el registro está vacío)
//   node cuadro/actualizar.ts --dias 30       ventana a medida
//   node cuadro/actualizar.ts --completar 2000  completa hasta 2.000 fichas antiguas (por defecto 150)
//
// Solo lee datos públicos de la API de la BDNS. Si falla, deja el error en datos/estado.json,
// conserva los datos anteriores y termina con código 1 (la página se publica igual, con el aviso).

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { clasificar } from '../src/clasificar.ts';
import { COLUMNAS, N_COLUMNAS_SCRIPT, huellaPerfil } from '../src/libro.ts';
import type { Valor } from '../src/libro.ts';
import { aPedir, fusionar, leerListado } from '../src/registro.ts';
import { CRITERIOS_BORRADOR as CR, EMPRESAS_BORRADOR as EMP } from '../src/perfil-borrador.ts';
import type { DetalleBDNS, ResumenBDNS } from '../src/tipos.ts';
import { VERSION_EXTRA, extraDe } from './modelo.ts';
import type { DetalleCompleto, Ejecucion, Extra } from './modelo.ts';

const API = 'https://www.infosubvenciones.es/bdnstrans/api';
const UA = 'cuadro-mando-subvenciones (+https://github.com/pablopardopazosgestan/cuadro-mando-subvenciones)';
const DATOS = new URL('../datos/', import.meta.url).pathname;
const MAX_EJECUCIONES = 400;

export function hoyMadrid(d: Date = new Date()): string {
  return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
}
const ddmm = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

function leer<T>(nombre: string, porDefecto: T): T {
  return existsSync(DATOS + nombre) ? (JSON.parse(readFileSync(DATOS + nombre, 'utf8')) as T) : porDefecto;
}
function escribir(nombre: string, dato: unknown): void {
  mkdirSync(DATOS, { recursive: true });
  writeFileSync(DATOS + nombre, JSON.stringify(dato) + '\n');
}

async function pedir(ruta: string): Promise<{ estado: number; cuerpo: unknown }> {
  for (let intento = 1; ; intento++) {
    try {
      const r = await fetch(API + ruta, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (r.status === 204) return { estado: 204, cuerpo: null };
      if (!r.ok) throw new Error('HTTP ' + r.status + ' en ' + ruta);
      return { estado: r.status, cuerpo: await r.json() };
    } catch (e) {
      if (intento >= 4) throw e;
      await esperar(2000 * intento * intento);
    }
  }
}

async function main(): Promise<void> {
  const hoy = hoyMadrid();
  const registro = leer<{ columnas: string[]; filas: Valor[][] }>('registro.json', { columnas: COLUMNAS.slice(0, N_COLUMNAS_SCRIPT), filas: [] });
  const extra = leer<{ [k: string]: Extra }>('extra.json', {});
  const ejecuciones = leer<Ejecucion[]>('ejecuciones.json', []);
  const porDia = leer<{ [fecha: string]: number }>('publicadas-por-dia.json', {});
  const ic = process.argv.indexOf('--completar');
  const maxCompletar = ic > 0 ? Number(process.argv[ic + 1]) : 150;
  const i = process.argv.indexOf('--dias');
  const dias = i > 0 ? Number(process.argv[i + 1]) : registro.filas.length ? 7 : 90;
  const desdeIso = new Date(Date.parse(hoy + 'T12:00:00Z') - dias * 86400000).toISOString().slice(0, 10);
  const ej: Ejecucion = {
    fecha: new Date().toISOString(), hoy, desde: ddmm(desdeIso), hasta: ddmm(hoy), leidas: 0, nuevasAmbito: 0, revisadas: 0,
    errores: 0, porResultado: {}, avisos: 0, resultado: 'ok', mensaje: '',
  };
  try {
    // 1 · Listado de toda España, todas las páginas (orden ascendente: lo que entra mientras se
    // pagina va al final y no desplaza páginas) y comprobación contra el total anunciado.
    const todas: ResumenBDNS[] = [];
    let total = 0;
    for (let pagina = 0; pagina < 100; pagina++) {
      const q = new URLSearchParams({ vpd: 'GE', page: String(pagina), pageSize: '1000', order: 'fechaRecepcion', direccion: 'asc', fechaDesde: ej.desde, fechaHasta: ej.hasta });
      const r = (await pedir('/convocatorias/busqueda?' + q)).cuerpo as { content: ResumenBDNS[]; last: boolean; totalElements: number };
      if (pagina === 0) total = r.totalElements;
      todas.push(...r.content);
      if (r.last) break;
      await esperar(300);
    }
    const { lista, completo, unicas } = leerListado(JSON.stringify(todas), total);
    ej.leidas = unicas;
    if (!completo) throw new Error('listado de la BDNS incompleto: ' + unicas + ' de ' + total);
    // Publicadas por día de registro (toda España). Las ventanas se solapan: se sustituye el día.
    const dia: { [f: string]: number } = {};
    for (const r of lista) if (r.fechaRecepcion) dia[r.fechaRecepcion] = (dia[r.fechaRecepcion] || 0) + 1;
    Object.assign(porDia, dia);

    // 2 · Qué pedir: lo mismo que el script «Preseleccionar» del flujo.
    const perfil = huellaPerfil(EMP, CR);
    const conCabecera: Valor[][] = [registro.columnas as Valor[]].concat(registro.filas);
    const p = aPedir(lista, CR, conCabecera, perfil, hoy);
    ej.nuevasAmbito = p.nuevos.length;
    ej.revisadas = p.revisar.length;
    const niveles: { [k: string]: string } = {};
    for (const r of lista) niveles[String(r.numeroConvocatoria)] = r.nivel1 || '';

    // 3 · Detalles, de uno en uno y sin prisa (la API pide no abusar).
    const detalles: DetalleBDNS[] = [];
    for (const k of p.nuevos.concat(p.revisar)) {
      try {
        const r = await pedir('/convocatorias?vpd=GE&numConv=' + encodeURIComponent(k));
        const d = r.cuerpo as DetalleBDNS | null;
        if (d && d.codigoBDNS) detalles.push(d);
        else ej.errores++;
      } catch {
        ej.errores++;
      }
      await esperar(150);
    }

    // 4 · Clasificar y fundir con el registro: lo mismo que «Clasificar y registrar».
    const f = fusionar(conCabecera, detalles, EMP, CR, perfil, hoy);
    for (const d of detalles) {
      const c = clasificar(d, EMP, CR, hoy);
      extra[c.codigo] = extraDe(d as DetalleCompleto, c, niveles[c.codigo] || (extra[c.codigo] || { nivel: '' }).nivel);
    }
    // 5 · Fichas antiguas sin el contenido actual (documentos, anuncios, mínimis…): se completan poco a
    // poco, primero las que encajan o son dudosas. No cambia el registro, solo extra.json.
    const prioridad = (fila: Valor[]) => (fila[5] === 'ENCAJA' || fila[5] === 'DUDOSA' ? 0 : fila[5] === 'NO_ENCAJA' ? 1 : 2);
    const completar = registro.filas.filter((fila) => fila[0] && (!extra[String(fila[0])] || extra[String(fila[0])].v !== VERSION_EXTRA))
      .sort((a, b) => prioridad(a) - prioridad(b)).slice(0, maxCompletar).map((fila) => String(fila[0]));
    let completadas = 0;
    for (const k of completar) {
      try {
        const d = (await pedir('/convocatorias?vpd=GE&numConv=' + encodeURIComponent(k))).cuerpo as DetalleCompleto | null;
        if (d && d.codigoBDNS) { extra[k] = extraDe(d, clasificar(d, EMP, CR, hoy), (extra[k] || { nivel: '' }).nivel); completadas++; }
      } catch { /* se reintenta en la próxima ejecución */ }
      await esperar(150);
    }
    ej.porResultado = f.porResultado;
    ej.avisos = f.avisos.length;
    registro.filas = f.filas;
    escribir('registro.json', registro);
    escribir('extra.json', extra);
    escribir('publicadas-por-dia.json', porDia);
    ej.mensaje = unicas + ' convocatorias en la BDNS del ' + ej.desde + ' al ' + ej.hasta + '; ' + p.nuevos.length + ' nuevas de los organismos vigilados, ' +
      p.revisar.length + ' revisadas' + (p.pospuestas ? ' (' + p.pospuestas + ' quedan para otro día)' : '') + (ej.errores ? '; ' + ej.errores + ' detalles sin respuesta' : '') +
      (completadas ? '; ' + completadas + ' fichas antiguas completadas' : '') + '.';
  } catch (e) {
    ej.resultado = 'error';
    ej.mensaje = String(e instanceof Error ? e.message : e);
  }
  ejecuciones.push(ej);
  escribir('ejecuciones.json', ejecuciones.slice(-MAX_EJECUCIONES));
  console.log((ej.resultado === 'ok' ? '✔ ' : '✖ ') + ej.mensaje);
  if (ej.resultado !== 'ok') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop() || '')) await main();
