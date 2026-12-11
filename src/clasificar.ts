// AM-006 · Clasificación de una convocatoria frente al perfil de las empresas del grupo.
// Reglas fijas sobre los datos de la BDNS, sin IA. Numeración de reglas: docs/02_DISENO.md.
//
//   DESCARTADA  no hay nada a lo que presentarse (nominativa, solo para particulares o
//               entidades sin actividad económica, plazo cerrado). No se avisa.
//   NO_ENCAJA   es para empresas, pero no para las nuestras (región, sector, tamaño, tema).
//               Se registra, no se avisa.
//   DUDOSA      podría encajar y falta un dato (tamaño del grupo, sector sin especificar…).
//   ENCAJA      con lo publicado en la BDNS, alguna empresa del grupo puede optar.
//
// ENCAJA no es «somos beneficiarios»: los requisitos finos están en las bases y los revisa
// Subvenciones (o, más adelante, la ficha de la parte 2 del módulo).

import type { Clasificacion, Criterios, DetalleBDNS, Empresa, Resultado, ResultadoEmpresa } from './tipos.ts';
import { plano, palabrasEn } from './texto.ts';
import { plazoDe } from './plazos.ts';

const ORDEN: Resultado[] = ['ENCAJA', 'DUDOSA', 'NO_ENCAJA', 'DESCARTADA'];

function descripciones(l: { descripcion: string }[] | null | undefined): string[] {
  return (l || []).map((x) => plano(x.descripcion));
}

/** «ES111 - A Coruña» → «ES111». */
function codigoRegion(d: string): string {
  return d.split(' - ')[0].trim().toUpperCase();
}

/** El código de sector de la convocatoria cubre la actividad de la empresa. */
export function sectorCubre(codigo: string, e: Empresa): boolean {
  const c = codigo.trim().toUpperCase();
  if (/^[A-Z]$/.test(c)) return e.secciones.indexOf(c) >= 0;
  return e.cnae.some((k) => k === c || (k.indexOf(c) === 0 && (c.indexOf('.') >= 0 || k.charAt(c.length) === '.')));
}

function evaluarEmpresa(c: DetalleBDNS, e: Empresa, cr: Criterios, titulo: string): ResultadoEmpresa {
  const no: string[] = [];
  const dudas: string[] = [];
  const bien: string[] = [];

  // R-05 · Región: vale si la convocatoria no la limita, si es «todo el mundo» o si incluye la
  // región de algún centro de la empresa (ES cubre ES1, ES11 y ES111).
  const regiones = (c.regiones || []).map((r) => codigoRegion(r.descripcion));
  if (regiones.length > 0 && regiones.indexOf('XXXX') < 0) {
    const vale = regiones.some((r) => e.nuts.some((n) => n.indexOf(r) === 0));
    if (!vale) no.push('región: solo ' + regiones.join(', '));
  }

  // R-06 · Tamaño (definición UE de pyme, contando todo el grupo).
  const ben = descripciones(c.tiposBeneficiarios);
  const pyme = ben.some((b) => b.indexOf('pyme') === 0);
  const gran = ben.some((b) => b.indexOf('gran empresa') === 0);
  const sinInfo = ben.length === 0 || ben.some((b) => b.indexOf('sin informacion') === 0);
  if (pyme && !gran && !sinInfo) {
    if (e.tamano === 'GRANDE') no.push('solo para pymes');
    else if (e.tamano === 'PENDIENTE') dudas.push('solo para pymes: falta confirmar si el grupo es pyme');
  } else if (gran && !pyme && !sinInfo && e.tamano !== 'GRANDE') {
    dudas.push('solo para gran empresa');
  } else if (sinInfo && !pyme && !gran) {
    dudas.push('la BDNS no dice qué empresas pueden pedirla');
  }

  // R-07 · Sector (CNAE-2025). Los códigos «comodín» que algunas administraciones ponen a todo
  // (la Diputación de A Coruña marca «O» incluso en ayudas a la contratación) no dicen nada.
  const sectores = (c.sectores || []).map((s) => String(s.codigo || '').trim().toUpperCase()).filter((s) => s !== '');
  const utiles = sectores.filter((s) => cr.sectoresComodin.indexOf(s) < 0);
  if (utiles.length > 0) {
    if (utiles.some((s) => sectorCubre(s, e))) bien.push('sector incluido');
    else if (e.cnae.length === 0 && e.secciones.length === 0) dudas.push('sector ' + utiles.join(', ') + ': falta el CNAE de la empresa');
    else no.push('sector: solo ' + utiles.slice(0, 6).join(', ') + (utiles.length > 6 ? '…' : ''));
  }

  // R-08 · Temas que no interesan al grupo, por el título.
  const excluidas = palabrasEn(titulo, cr.excluir);
  if (excluidas.length > 0) no.push('tema: «' + excluidas.join('», «') + '»');

  // R-09 · Requisitos de las bases que Subvenciones ya sabe que no cumple (domicilio, antigüedad…).
  const t = ' ' + plano(titulo) + ' ';
  for (const d of cr.descartes) {
    if (d.texto && t.indexOf(d.texto) >= 0 && (d.empresas.length === 0 || d.empresas.indexOf(e.clave) >= 0)) no.push(d.motivo);
  }

  const resultado: Resultado = no.length > 0 ? 'NO_ENCAJA' : (dudas.length > 0 ? 'DUDOSA' : 'ENCAJA');
  if (!e.confirmado && resultado !== 'NO_ENCAJA') dudas.push('perfil de la empresa sin validar');
  return { empresa: e.clave, resultado, motivos: no.concat(dudas, bien) };
}

export function clasificar(c: DetalleBDNS, empresas: Empresa[], cr: Criterios, hoy: string): Clasificacion {
  const titulo = (c.descripcion || '') + ' ' + (c.descripcionLeng || '');
  const plazo = plazoDe(c, hoy);
  const interes = palabrasEn(titulo, cr.interes);
  const base = { codigo: String(c.codigoBDNS), interes, plazo };
  const tipo = plano(c.tipoConvocatoria);

  // R-02 · Concesión directa instrumental (nominativas y convenios): no hay convocatoria abierta.
  if (tipo.indexOf('concesion directa - instrumental') === 0) {
    return { ...base, resultado: 'DESCARTADA', motivos: ['concesión directa o nominativa'], porEmpresa: [] };
  }
  // R-03 · Beneficiarios: si los indica y ninguno es empresa, no podemos pedirla.
  const ben = descripciones(c.tiposBeneficiarios);
  const paraEmpresas = ben.length === 0 || ben.some((b) => b.indexOf('pyme') === 0 || b.indexOf('gran empresa') === 0 || b.indexOf('sin informacion') === 0);
  if (!paraEmpresas) {
    return { ...base, resultado: 'DESCARTADA', motivos: ['solo para personas físicas o entidades sin actividad económica'], porEmpresa: [] };
  }
  // R-04 · Plazo cerrado.
  if (plazo.estado === 'CERRADO') {
    const cuando = plazo.fin ? 'el ' + plazo.fin : plazo.texto.split(';')[0].replace('cerró ', '');
    return { ...base, resultado: 'DESCARTADA', motivos: ['plazo cerrado ' + cuando], porEmpresa: [] };
  }

  const porEmpresa = empresas.map((e) => evaluarEmpresa(c, e, cr, titulo));
  const motivos: string[] = [];
  if (tipo.indexOf('concesion directa') === 0) motivos.push('concesión directa: comprobar en las bases si está abierta a cualquier empresa');
  if (plazo.texto.indexOf('anterior al registro') >= 0) motivos.push('fechas con errata en la BDNS');
  let resultado: Resultado = 'NO_ENCAJA';
  for (const r of porEmpresa) {
    if (ORDEN.indexOf(r.resultado) < ORDEN.indexOf(resultado)) resultado = r.resultado;
  }
  if (resultado === 'ENCAJA' && motivos.length > 0) resultado = 'DUDOSA';
  // R-10 · Antecedentes: se enseñan con la convocatoria, sin cambiar el resultado.
  const t = ' ' + plano(titulo) + ' ';
  for (const a of cr.antecedentes) if (a.texto && t.indexOf(a.texto) >= 0) motivos.push('antecedente: ' + a.nota);
  return { ...base, resultado, motivos, porEmpresa };
}
