// AM-006 · Perfil del grupo y criterios. Borrador del 07/12/2026, revisado el 09/12/2026.
// En producción vive en las hojas AM006_Empresas y AM006_Criterios del libro (las mantiene
// Subvenciones); aquí está el inicial, que usa «Preparar libro» y el cuadro de mando público.
// SOLO datos públicos (Registro Mercantil, web del grupo): este fichero se publica en el
// repositorio del cuadro de mando. El origen de cada dato está en la documentación del módulo.

import type { Criterios, Empresa } from './tipos.ts';

// Sociedades del grupo que pueden pedir ayudas: la matriz y sus dos filiales operativas
// (Acttia incluye la planta de pélet de As Pontes). CNAE deducidos de datos públicos y tamaño
// pendiente de confirmar: por eso confirmado: false.
export const EMPRESAS_BORRADOR: Empresa[] = [
  {
    clave: 'Acttia',
    nombre: 'Acttia Medioambiental, S.L.U. (con la planta de pélet de Biomasa Forestal)',
    cnae: ['38', '16.29'], // tratamiento y eliminación de residuos; fabricación de pélet
    secciones: ['E', 'C'],
    tamano: 'PENDIENTE',
    nuts: ['ES111'], // Sobrado (As Pías), As Pontes, Arteixo
    confirmado: false,
  },
  {
    clave: 'Conteco',
    nombre: 'Gestán Contenedores de La Coruña, S.L.',
    cnae: ['38.11'], // recogida de residuos no peligrosos
    secciones: ['E'],
    tamano: 'PENDIENTE',
    nuts: ['ES111'], // Arteixo (Sabón, Santa Icía), A Coruña (Nostián)
    confirmado: false,
  },
  {
    clave: 'GSA',
    nombre: 'Gestán Servicios Ambientales, S.L. (matriz)',
    cnae: ['70.10'], // actividades de las sedes centrales
    secciones: ['N'],
    tamano: 'PENDIENTE',
    nuts: ['ES111'], // Sabón (Arteixo)
    confirmado: false,
  },
];

export const CRITERIOS_BORRADOR: Criterios = {
  ambito: {
    estado: true, // ministerios, CDTI, IDAE, SEPE…
    comunidades: ['GALICIA'], // Xunta: consellerías, INEGA, IGAPE, GAIN…
    // Concellos de los centros del grupo (nombres tal como los escribe la BDNS, sin tildes)
    locales: ['DIPUTACION PROV. DE A CORUNA', 'CORUNA, A', 'ARTEIXO', 'SOBRADO', 'PONTES DE GARCIA RODRIGUEZ, AS', 'CERCEDA'],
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
  ],
};
