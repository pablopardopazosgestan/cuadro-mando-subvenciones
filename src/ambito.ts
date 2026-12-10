// AM-006 · Preselección por organismo (regla R-01). Se aplica al listado diario de la BDNS, antes
// de pedir el detalle: de unas 210 convocatorias al día en toda España quedan unas 15.

import type { Ambito, ResumenBDNS } from './tipos.ts';
import { planoMayus } from './texto.ts';

export function enAmbito(r: ResumenBDNS, a: Ambito): boolean {
  const n1 = planoMayus(r.nivel1);
  const n2 = planoMayus(r.nivel2);
  const n3 = planoMayus(r.nivel3);
  if (n1 === 'ESTADO') return a.estado;
  if (n1 === 'AUTONOMICA') return a.comunidades.indexOf(n2) >= 0;
  if (n1 === 'LOCAL') return a.locales.indexOf(n2) >= 0;
  if (n1 === 'OTROS') return a.otrosContiene.some((p) => (n2 + ' ' + n3).indexOf(p) >= 0);
  return false;
}

/** Códigos que hay que pedir en detalle: los del ámbito que aún no están en el registro. */
export function codigosAPedir(lista: ResumenBDNS[], a: Ambito, yaVistos: string[]): string[] {
  const vistos: { [k: string]: boolean } = {};
  for (const v of yaVistos) vistos[v] = true;
  const salida: string[] = [];
  for (const r of lista) {
    const k = String(r.numeroConvocatoria);
    if (!vistos[k] && enAmbito(r, a)) { salida.push(k); vistos[k] = true; }
  }
  return salida;
}
