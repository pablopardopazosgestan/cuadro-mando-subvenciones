// AM-006 · Tipos. Los nombres de campo de la BDNS son los de su API pública
// (https://www.infosubvenciones.es/bdnstrans/api, especificación en
// /bdnstrans/estaticos/doc/snpsap-api.json). Solo se declaran los que se usan.

/** Fila de /convocatorias/busqueda: lo que llega en el listado diario. */
export interface ResumenBDNS {
  id: number;
  numeroConvocatoria: string;
  descripcion: string;
  fechaRecepcion: string; // AAAA-MM-DD
  nivel1: string | null; // ESTADO, AUTONOMICA, LOCAL, OTROS
  nivel2: string | null; // ministerio, comunidad, ayuntamiento…
  nivel3: string | null; // órgano concreto
}

export interface Descripcion { descripcion: string; codigo?: string | null }

export interface DocumentoBDNS { id: number; descripcion: string | null; nombreFic: string; datMod?: string | null; datPublicacion?: string | null }

export interface AnuncioBDNS { numAnuncio: number; titulo: string | null; url: string | null; cve: string | null; desDiarioOficial: string | null; datPublicacion: string | null }

/** Detalle de /convocatorias?numConv=…: lo que se clasifica. */
export interface DetalleBDNS {
  codigoBDNS: string;
  organo: { nivel1: string | null; nivel2: string | null; nivel3: string | null };
  fechaRecepcion: string;
  tipoConvocatoria: string | null;
  descripcion: string | null;
  descripcionLeng?: string | null;
  tiposBeneficiarios: Descripcion[] | null;
  sectores: Descripcion[] | null;
  regiones: Descripcion[] | null;
  instrumentos?: Descripcion[] | null;
  descripcionFinalidad?: string | null;
  presupuestoTotal?: number | null;
  abierto?: boolean | null;
  fechaInicioSolicitud: string | null;
  fechaFinSolicitud: string | null;
  textInicio: string | null;
  textFin: string | null;
  mrr?: boolean | null;
  documentos?: DocumentoBDNS[] | null;
  anuncios?: AnuncioBDNS[] | null;
}

export type Tamano = 'PYME' | 'GRANDE' | 'PENDIENTE';

/** Una empresa del grupo, tal como la necesitan las reglas. */
export interface Empresa {
  clave: string; // nombre corto
  nombre: string; // razón social
  cnae: string[]; // códigos CNAE-2025 de su actividad: '38.11', '16.29'…
  secciones: string[]; // letras de sección CNAE-2025 de esas actividades: 'E', 'C'…
  tamano: Tamano; // definición UE de pyme, contando el grupo (empresas vinculadas)
  nuts: string[]; // regiones donde tiene centros: 'ES111' (A Coruña)…
  confirmado: boolean; // false mientras Subvenciones no lo valide
}

/** Qué organismos se vigilan. Todo en mayúsculas y sin tildes (se compara así). */
export interface Ambito {
  estado: boolean; // nivel1 ESTADO: ministerios, CDTI, IDAE…
  comunidades: string[]; // nivel2 de AUTONOMICA: ['GALICIA']
  locales: string[]; // nivel2 de LOCAL: diputación y concellos
  otrosContiene: string[]; // OTROS (cámaras, fundaciones públicas) cuyo nombre contenga…
}

export interface Criterios {
  ambito: Ambito;
  /** Secciones o códigos que las administraciones ponen por defecto y no dicen nada del sector. */
  sectoresComodin: string[];
  /** Palabras que, en el título, hacen que no encaje (sin tildes, minúsculas). */
  excluir: string[];
  /** Palabras que marcan interés para el grupo (sin tildes, minúsculas). No cambian la aptitud. */
  interes: string[];
  /**
   * Convocatorias que se repiten y que Subvenciones ya sabe que no puede pedir por un requisito
   * de las bases que la BDNS no recoge (domicilio, antigüedad…). Si el título contiene el texto,
   * las empresas indicadas (todas si la lista está vacía) no encajan, con ese motivo.
   */
  descartes: Descarte[];
  /** Notas de ediciones anteriores (quién la pidió, por qué se descartó). Se enseñan; no cambian el resultado. */
  antecedentes: Antecedente[];
}

export interface Descarte { texto: string; motivo: string; empresas: string[] }
export interface Antecedente { texto: string; nota: string }

export type Resultado = 'ENCAJA' | 'DUDOSA' | 'NO_ENCAJA' | 'DESCARTADA';

export type EstadoPlazo = 'ABIERTO' | 'PENDIENTE' | 'CERRADO' | 'SIN_FECHA';

export interface Plazo {
  estado: EstadoPlazo;
  inicio: string | null; // AAAA-MM-DD si se conoce
  fin: string | null; // AAAA-MM-DD si se conoce
  diasRestantes: number | null;
  texto: string; // cómo lo dice la convocatoria
}

export interface ResultadoEmpresa { empresa: string; resultado: Resultado; motivos: string[] }

export interface Clasificacion {
  codigo: string;
  resultado: Resultado; // el mejor de las empresas
  motivos: string[]; // comunes a todas las empresas
  porEmpresa: ResultadoEmpresa[];
  interes: string[]; // palabras de interés encontradas
  plazo: Plazo;
}
