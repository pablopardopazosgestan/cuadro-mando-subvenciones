// Cuadro de mando · Genera sitio/datos/panel.json a partir de datos/ (registro, extra y ejecuciones).
// La página (sitio/index.html) es estática y lee ese JSON; aquí no se dibuja nada.
//
//   node cuadro/generar.ts

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { CRITERIOS_BORRADOR as CR, EMPRESAS_BORRADOR as EMP } from '../src/perfil-borrador.ts';
import type { Valor } from '../src/libro.ts';
import { construirModelo } from './modelo.ts';
import type { Ejecucion, Extra } from './modelo.ts';
import { hoyMadrid } from './actualizar.ts';

const RAIZ = new URL('../', import.meta.url).pathname;
const leer = <T>(f: string, d: T): T => (existsSync(RAIZ + f) ? (JSON.parse(readFileSync(RAIZ + f, 'utf8')) as T) : d);

const version = (JSON.parse(readFileSync(RAIZ + 'package.json', 'utf8')) as { version: string }).version;
const registro = leer<{ filas: Valor[][] }>('datos/registro.json', { filas: [] });
const modelo = construirModelo({
  filas: registro.filas,
  extra: leer<{ [k: string]: Extra }>('datos/extra.json', {}),
  ejecuciones: leer<Ejecucion[]>('datos/ejecuciones.json', []),
  porDia: leer<{ [f: string]: number }>('datos/publicadas-por-dia.json', {}),
  empresas: EMP, criterios: CR, hoy: hoyMadrid(), version, generado: new Date().toISOString(),
});
const repo = process.env.GITHUB_REPOSITORY || 'pablopardopazosgestan/cuadro-mando-subvenciones';
const salida = Object.assign({}, modelo, {
  repo: { url: 'https://github.com/' + repo, rama: process.env.GITHUB_REF_NAME || 'main', workflow: 'actualizar.yml',
    ejecucion: process.env.GITHUB_RUN_ID ? 'https://github.com/' + repo + '/actions/runs/' + process.env.GITHUB_RUN_ID : '' },
});
mkdirSync(RAIZ + 'sitio/datos', { recursive: true });
writeFileSync(RAIZ + 'sitio/datos/panel.json', JSON.stringify(salida));
console.log('✔ sitio/datos/panel.json: ' + modelo.convocatorias.length + ' convocatorias, ' + modelo.resumen.encajanAbiertas + ' encajan y ' + modelo.resumen.dudosasAbiertas + ' dudosas vivas');
