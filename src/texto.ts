// AM-006 · Normalización de texto para comparar. Sin String.normalize: en Office Scripts no
// tiene efecto (trampa vista en AM-005), así que las tildes se quitan a mano.

const TILDES: [RegExp, string][] = [
  [/[áàäâ]/g, 'a'], [/[éèëê]/g, 'e'], [/[íìïî]/g, 'i'], [/[óòöô]/g, 'o'], [/[úùüû]/g, 'u'], [/ñ/g, 'n'], [/ç/g, 'c'],
];

/** Minúsculas, sin tildes y con los espacios colapsados. */
export function plano(s: string | null | undefined): string {
  let t = (s || '').toLowerCase();
  for (const par of TILDES) t = t.replace(par[0], par[1]);
  return t.replace(/\s+/g, ' ').trim();
}

/** Como plano, en mayúsculas: para los nombres de organismos de la BDNS. */
export function planoMayus(s: string | null | undefined): string {
  return plano(s).toUpperCase();
}

/** Palabras de la lista que aparecen en el texto (la lista ya viene en plano). Sin repetir. */
export function palabrasEn(texto: string, lista: string[]): string[] {
  const t = ' ' + plano(texto) + ' ';
  const vistas: string[] = [];
  for (const p of lista) {
    if (p && t.indexOf(p) >= 0 && vistas.indexOf(p) < 0) vistas.push(p);
  }
  return vistas;
}

const LETRA = /[a-z0-9áàäâéèëêíìïîóòöôúùüûñç]/;

/**
 * Para enseñar los temas: cada raíz de la lista encontrada en el texto, completada hasta el final
 * de la palabra y con sus tildes («eficiencia energ» → «eficiencia energética»). Sin repetir.
 */
export function temasEn(texto: string, lista: string[]): string[] {
  // Primero se colapsan los espacios; luego se quitan las tildes letra por letra, así que las dos
  // versiones tienen el mismo largo y la posición encontrada en una vale para la otra.
  const bajo = (texto || '').toLowerCase().replace(/\s+/g, ' ');
  let sinTildes = bajo;
  for (const par of TILDES) sinTildes = sinTildes.replace(par[0], par[1]);
  const salida: string[] = [];
  for (const raiz of lista) {
    const i = raiz ? sinTildes.indexOf(raiz) : -1;
    if (i < 0) continue;
    let fin = i + raiz.length;
    while (fin < bajo.length && LETRA.test(bajo.charAt(fin))) fin++;
    const palabra = bajo.slice(i, fin);
    if (salida.indexOf(palabra) < 0) salida.push(palabra);
  }
  return salida;
}
