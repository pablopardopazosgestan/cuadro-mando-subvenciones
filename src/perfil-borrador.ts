// AM-006 · Perfil del grupo y criterios. Borrador del 07/12/2026; confirmado por Subvenciones el 11/12/2026.
// En producción vive en las hojas AM006_Empresas y AM006_Criterios del libro (las mantiene
// Subvenciones); aquí está el inicial, que usa «Preparar libro» y el cuadro de mando público.
// SOLO datos públicos (Registro Mercantil, web del grupo): este fichero se publica en el
// repositorio del cuadro de mando. El origen de cada dato está en la documentación del módulo.

import type { Criterios, Empresa } from './tipos.ts';

// Sociedades del grupo que piden ayudas, confirmadas por Subvenciones el 11/12/2026 con lo que
// declaran en las solicitudes: tamaño (las tres del grupo ambiental, mediana empresa porque
// consolidan cuentas como grupo; las otras dos, pequeña empresa) y CNAE-2025. Las dos últimas
// salen aquí por su actividad, sin razón social: su pertenencia al grupo no es pública. Las
// razones sociales y las notas internas están en perfil-interno.ts, que no se publica.
export const EMPRESAS_BORRADOR: Empresa[] = [
  {
    clave: 'AM',
    nombre: 'Acttia Medioambiental, S.L.U. (vertedero de Sobrado y planta de pélet de As Pontes) · mediana empresa',
    cnae: ['38.32', '16.28'], // depósito en vertederos; fabricación de otros productos de madera
    secciones: ['E', 'C'],
    tamano: 'PYME',
    nuts: ['ES111'], // Sobrado, As Pontes, Arteixo
    confirmado: true,
  },
  {
    clave: 'GC',
    nombre: 'Gestán Contenedores de La Coruña, S.L. (Conteco) · mediana empresa',
    cnae: ['38.11'], // recogida de residuos no peligrosos
    secciones: ['E'],
    tamano: 'PYME',
    nuts: ['ES111'], // Arteixo (Sabón, Santa Icía), A Coruña (Nostián)
    confirmado: true,
  },
  {
    clave: 'GSA',
    nombre: 'Gestán Servicios Ambientales, S.L. (matriz) · mediana empresa',
    cnae: ['70.10'], // actividades de las sedes centrales
    secciones: ['N'],
    tamano: 'PYME',
    nuts: ['ES111'], // Sabón (Arteixo)
    confirmado: true,
  },
  {
    clave: 'ESPAZO',
    nombre: 'Espazo Nature Retreat (alojamiento turístico en Razo, Carballo) · pequeña empresa',
    cnae: ['55.20'], // alojamientos turísticos y otros de corta estancia
    secciones: ['I'],
    tamano: 'PYME',
    nuts: ['ES111'],
    confirmado: true,
  },
  {
    clave: 'LUA',
    nombre: 'Cafés Lúa, S.L. (tostadero en Bertoa, Carballo) · pequeña empresa',
    cnae: ['10.83'], // elaboración de café, té e infusiones
    secciones: ['C'],
    tamano: 'PYME',
    nuts: ['ES111'],
    confirmado: true,
  },
];

export const CRITERIOS_BORRADOR: Criterios = {
  ambito: {
    estado: true, // ministerios, CDTI, IDAE, SEPE…
    comunidades: ['GALICIA'], // Xunta: consellerías, INEGA, IGAPE, GAIN…
    // Concellos de los centros del grupo (nombres tal como los escribe la BDNS, sin tildes)
    locales: ['DIPUTACION PROV. DE A CORUNA', 'CORUNA, A', 'ARTEIXO', 'SOBRADO', 'PONTES DE GARCIA RODRIGUEZ, AS', 'CERCEDA', 'CARBALLO'],
    otrosContiene: ['CORUNA', 'GALICIA'], // Cámara de Comercio de A Coruña, fundaciones públicas gallegas
  },
  // Códigos que no dicen nada del sector del beneficiario: los genéricos que algunas
  // administraciones ponen a todo y los de I+D (72), que describen la actividad financiada
  // (el CDTI marca 72 en INNTERCONECTA, abierta a empresas de cualquier sector).
  sectoresComodin: ['O', 'P', 'T', 'V', '84', '84.1', '84.2', '99', '99.0', '72', '72.1', '72.2'],
  excluir: [
    'audiovisual', 'cinematograf', 'festival', 'escaparate', 'vitivin', 'pesquer', 'marisqueo',
    'acuicultura', 'comedor', 'librer', 'artes escenicas', 'deportist',
  ],
  interes: [
    'residu', 'circular', 'reciclax', 'reciclaj', 'biomasa', 'pelet', 'pellet', 'forestal', 'madeira', 'madera',
    'eficiencia energ', 'aforro', 'ahorro', 'renovable', 'autoconsumo', 'descarboniz', 'hidrogeno', 'hidroxeno',
    'vehicul', 'flota', 'transporte', 'industria', 'contratacion', 'emprego', 'empleo', 'formacion',
    'i+d', 'innovacion', 'digitaliz', 'dixitaliz', 'medio ambiente', 'medioambient', 'ambiental',
    // Añadidos el 11/12/2026 por las dos sociedades de turismo y café y por lo que ha pedido el grupo
    'turism', 'aloxamento', 'alojamiento', 'hostaler', 'restauracion', 'cafe', 'alimentari',
    'conciliacion', 'teletrab', 'igualdad', 'igualdade', 'atraccion de empresas', 'internacionaliz',
  ],
  // Requisitos de las bases que ninguna sociedad del grupo cumple (comprobado por Subvenciones con
  // las de 2027; si cambian las bases, se quita la fila).
  descartes: [
    { texto: 'pel-emprende invest', motivo: 'exige domicilio fiscal en un concello de la provincia de menos de 10.000 habitantes', empresas: [] },
    { texto: 'pel-pemes cre/amp', motivo: 'exige domicilio fiscal en un concello de la provincia de menos de 20.000 habitantes', empresas: [] },
    // Propuesta técnica (11/12/2026, sin confirmar por Subvenciones): la línea de la Diputación para
    // autónomos no es para sociedades.
    { texto: 'pel-autonomos', motivo: 'solo para personas autónomas', empresas: [] },
  ],
  antecedentes: [],
};
