// Radar de Subvenciones · Aplicación (interfaz). La lógica que decide está en logica.js (probada).
// El seguimiento (etapas, notas, documentación) se guarda SOLO en el navegador de quien lo usa.
import * as L from './logica.js?v=0.4.2';

const CLAVE = 'radar-subvenciones:v1';
const CLAVE_TEMA = 'radar-subvenciones:tema:v2';
const CLAVE_VISTA = 'radar-subvenciones:vista-explorar';

// ---------- utilidades
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const corto = (s, n) => (s.length > n ? s.slice(0, n - 1).trim() + '…' : s);
const hoyMadrid = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const fechaHora = (iso) => { try { return new Date(iso).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Madrid' }); } catch { return iso; } };
const eurosInforme = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  kanban: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  building: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M3 21h18M8 7h4M8 11h4M8 15h4"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  euro: '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10h9M4 14h9"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  filter: '<path d="M3 5h18l-7 8.5V19l-4 2v-7.5L3 5z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
};
const ico = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ''}</svg>`;

// ---------- estado
let P = null; // datos del panel
let CONV = []; // convocatorias recalculadas a hoy
let HOY = hoyMadrid();
let CFG = { producto: 'Radar de Subvenciones', cliente: '', diasPronto: 10, etapas: [], checklist: [] };
let S = cargarEstado();
let F = L.FILTROS_INICIALES();
let modoExplorar = localStorage.getItem(CLAVE_VISTA) || 'tarjetas';
let limite = 60;
let ultimaVistaPintada = '';
const filtrosInforme = { sociedad: '*', etapa: '', notas: false };
const fichas = new Map();

function cargarEstado() {
  try { const s = JSON.parse(localStorage.getItem(CLAVE)); if (s && s.items) return Object.assign(L.estadoVacio(), s); } catch { /* estado vacío */ }
  return L.estadoVacio();
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch { tostada('No se ha podido guardar en este navegador (¿modo privado?)'); }
  pintarNav();
}
const enSeg = (k) => !!S.items[k];
const etapa = (id) => CFG.etapas.find((e) => e.id === id) || { id, nombre: id, ayuda: '' };
const COLOR_ETAPA = { bandeja: '--text-3', estudio: '--n-estado', preparando: '--r-dudosa', presentada: '--n-otros', concedida: '--ok', denegada: '--rojo', descartada: '--r-no' };

// ---------- piezas
const NIV = (c) => c.nivel || 'OTROS';
const etqRes = (r) => `<span class="etq ${esc(r)}">${esc((L.RESULTADOS[r] || { nombre: r }).nombre)}</span>`;
const urgChip = (c) => { const u = L.urgencia(c, CFG.diasPronto); return `<span class="urg ${u}">${u === 'critica' || u === 'pronto' ? ico('clock', 'peq') : ''}${esc(L.textoPlazo(c, HOY))}</span>`; };
const avatar = (c) => `<span class="avatar ${NIV(c)}" title="${esc(L.NIVELES[NIV(c)] || '')}">${esc(L.siglas(c.organo || c.organismo))}</span>`;
const nombreOrg = (c) => L.bonito(c.organo || c.organismo) || '—';
const subOrg = (c) => [L.NIVELES[NIV(c)], c.organo && c.organismo !== c.organo ? L.bonito(c.organismo) : ''].filter(Boolean).join(' · ');
const chipsSoc = (c) => c.empresas.map((e) => `<span class="chip soc">${esc(e)}</span>`).join('');
const chipsExtra = (c, max = 2) => (c.minimis ? '<span class="chip minimis" title="Ayuda de mínimis: cuenta para el límite de 300.000 € en tres años">Mínimis</span>' : '') +
  (c.mrr ? '<span class="chip mrr" title="Plan de Recuperación, Transformación y Resiliencia">MRR</span>' : '') + c.temas.slice(0, max).map((t) => `<span class="chip">${esc(t)}</span>`).join('');
const btnSeguir = (c) => `<button class="seguir${enSeg(c.codigo) ? ' on' : ''}" data-seguir="${esc(c.codigo)}" title="${enSeg(c.codigo) ? 'En seguimiento: pulse para quitarla' : 'Añadir al seguimiento'}">${ico('bookmark', 'peq')}${enSeg(c.codigo) ? esc(etapa(S.items[c.codigo].etapa).nombre) : 'Seguir'}</button>`;

// Convocatorias nuevas desde la visita anterior: se marcan en tarjetas, tabla y radar.
let NUEVAS = new Set();
const marcaNueva = (c) => (NUEVAS.has(c.codigo) ? '<span class="nueva" title="Nueva desde su última visita">Nueva</span>' : '');

function tarjeta(c) {
  const pr = L.progresoPlazo(c, HOY);
  const u = L.urgencia(c, CFG.diasPronto);
  const colorBarra = u === 'critica' ? '--rojo' : u === 'pronto' ? '--warn' : '--ok';
  return `<article class="conv${enSeg(c.codigo) ? ' seguida' : ''}" data-abrir="${esc(c.codigo)}" tabindex="0" aria-label="${esc(c.titulo)}">
    <div class="conv-cab">${avatar(c)}<div class="org"><b>${esc(nombreOrg(c))}</b><small>${esc(subOrg(c))}</small></div><div class="marcas">${etqRes(c.resultado)}${marcaNueva(c)}</div></div>
    <h4>${esc(c.titulo)}</h4>
    <div class="chips">${chipsSoc(c)}${chipsExtra(c)}</div>
    <div class="plazo-l">${urgChip(c)}<span>${c.fin ? 'Cierre ' + esc(L.fechaCorta(c.fin)) : c.inicio ? 'Inicio ' + esc(L.fechaCorta(c.inicio)) : ''}</span></div>
    ${pr != null && c.plazo === 'ABIERTO' ? `<div class="progreso" title="Plazo consumido: ${Math.round(pr * 100)} %"><span style="width:${Math.round(pr * 100)}%;--c:var(${colorBarra})"></span></div>` : ''}
    <div class="pie"><span class="dato">${ico('euro', 'peq')}${c.presupuesto != null ? esc(L.euros(c.presupuesto)) : 'n. d.'}</span><span class="dato">${ico('file', 'peq')}${c.nDocs} doc.</span><span class="esp"></span>${btnSeguir(c)}</div>
  </article>`;
}

// ---------- rutas
const VISTAS = {
  inicio: { titulo: 'Inicio', icono: 'home', pintar: vInicio },
  explorar: { titulo: 'Oportunidades', icono: 'search', pintar: vExplorar },
  seguimiento: { titulo: 'Seguimiento', icono: 'kanban', pintar: vSeguimiento },
  calendario: { titulo: 'Calendario', icono: 'calendar', pintar: vCalendario },
  analisis: { titulo: 'Análisis', icono: 'chart', pintar: vAnalisis },
  perfil: { titulo: 'Perfil y reglas', icono: 'building', pintar: vPerfil },
  estado: { titulo: 'Estado y fuente', icono: 'activity', pintar: vEstado },
};
function ruta() {
  const h = location.hash.replace(/^#\/?/, '');
  const i = h.indexOf('?');
  const v = i >= 0 ? h.slice(0, i) : h;
  return { vista: VISTAS[v] ? v : 'inicio', p: new URLSearchParams(i >= 0 ? h.slice(i + 1) : '') };
}
function hashDe(vista, p) { const q = p.toString(); return '#/' + vista + (q ? '?' + q : ''); }
function ir(vista, params) { location.hash = hashDe(vista, new URLSearchParams(params || '')); }
function cambiarParam(clave, valor) {
  const r = ruta();
  if (valor == null || valor === '') r.p.delete(clave); else r.p.set(clave, valor);
  location.hash = hashDe(r.vista, r.p);
}

function pintar() {
  const r = ruta();
  const sinFicha = new URLSearchParams(r.p); sinFicha.delete('c');
  const clave = r.vista + '?' + sinFicha.toString();
  if (clave !== ultimaVistaPintada) {
    ultimaVistaPintada = clave;
    NUEVAS = new Set(novedadesActuales().map((c) => c.codigo));
    const titulo = r.vista === 'seguimiento' && r.p.has('informe') ? 'Informe de dirección' : VISTAS[r.vista].titulo;
    $('#titulo-vista').textContent = titulo;
    document.title = titulo + ' · ' + CFG.producto;
    VISTAS[r.vista].pintar(r.p);
    pintarNav();
    if (!r.p.get('c')) window.scrollTo(0, 0);
    $('#lateral').classList.remove('abierta');
  }
  const c = r.p.get('c');
  if (c) abrirFicha(c); else cerrarFicha(false);
}

function pintarNav() {
  if (!P) return;
  const r = ruta();
  const vivas = CONV.filter(L.esViva).length;
  const pronto = CONV.filter((c) => L.esViva(c) && ['critica', 'pronto'].includes(L.urgencia(c, CFG.diasPronto))).length;
  const nSeg = Object.keys(S.items).length;
  const cuenta = { explorar: [vivas, ''], seguimiento: [nSeg, ''], calendario: [pronto, 'alerta'] };
  const a = (v) => `<a href="#/${v}"${r.vista === v ? ' class="activo" aria-current="page"' : ''}>${ico(VISTAS[v].icono)}${VISTAS[v].titulo}${cuenta[v] && cuenta[v][0] ? `<span class="cuenta ${cuenta[v][1]}">${cuenta[v][0]}</span>` : ''}</a>`;
  $('#nav').innerHTML = ['inicio', 'explorar', 'seguimiento', 'calendario', 'analisis'].map(a).join('') + '<div class="sep"></div>' + ['perfil', 'estado'].map(a).join('');
  const corta = { inicio: 'Inicio', explorar: 'Buscar', seguimiento: 'Tablero', calendario: 'Plazos', analisis: 'Análisis' };
  $('#nav-movil').innerHTML = Object.keys(corta).map((v) => `<a href="#/${v}" class="${r.vista === v ? 'activo' : ''}"${r.vista === v ? ' aria-current="page"' : ''}>${ico(VISTAS[v].icono)}${corta[v]}${v === 'calendario' && pronto ? `<span class="cuenta">${pronto}</span>` : ''}</a>`).join('');
  const ult = P.ejecuciones[P.ejecuciones.length - 1];
  $('#pie-lateral').innerHTML = `<span class="vivo${ult && ult.resultado !== 'ok' ? ' error' : ''}">${ult && ult.resultado !== 'ok' ? 'Última actualización con error' : 'Datos al día'}</span><br>Actualizado: ${ult ? esc(fechaHora(ult.fecha)) : '—'}<br>Fuente: BDNS (IGAE)`;
  const nov = novedadesActuales();
  const n = $('#n-novedades');
  n.textContent = nov.length; n.classList.toggle('oculto', !nov.length);
}

// ---------- INICIO
function vInicio() {
  const vivas = CONV.filter(L.esViva);
  const enc = vivas.filter((c) => c.resultado === 'ENCAJA');
  const dud = vivas.filter((c) => c.resultado === 'DUDOSA');
  const pronto = vivas.filter((c) => ['critica', 'pronto'].includes(L.urgencia(c, CFG.diasPronto)));
  const abrir = vivas.filter((c) => c.plazo === 'PENDIENTE');
  const nov = novedadesActuales();
  const presu = vivas.reduce((s, c) => s + (c.presupuesto || 0), 0);
  const h = new Date().getHours();
  const saludo = h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  const proximos = L.ordenar(vivas.filter((c) => c.plazo !== 'SIN_FECHA'), 'cierre', true).slice(0, 7);
  const destacadas = L.ordenar(vivas, 'cierre', true).sort((a, b) => L.RESULTADOS[a.resultado].orden - L.RESULTADOS[b.resultado].orden).slice(0, 6);
  const etapas = CFG.etapas.map((e) => ({ e, n: Object.values(S.items).filter((it) => it.etapa === e.id).length }));
  const totalSeg = etapas.reduce((s, x) => s + x.n, 0);
  const vig = CONV.length, abiertasEmp = CONV.filter((c) => c.resultado !== 'DESCARTADA').length, ed = CONV.filter((c) => c.resultado === 'ENCAJA' || c.resultado === 'DUDOSA').length;
  const embudo = [['Publicadas en España', P.publicadas], ['De organismos vigilados', vig], ['Dirigidas a empresas', abiertasEmp], ['Encajan o dudosas', ed], ['Vivas hoy', vivas.length]];
  const maxLog = Math.log10((P.publicadas || 1) + 1);
  const kpi = (tit, n, pie, icono, color, accion) => `<button class="kpi" style="--c:var(${color})" ${accion}><div class="k-cab">${esc(tit)}${ico(icono)}</div><div class="k-num">${n}</div><div class="k-pie">${pie}</div></button>`;
  const dia = new Date(HOY + 'T12:00:00Z').toLocaleDateString('es-ES', { weekday: 'long', timeZone: 'UTC' });
  const ult = P.ejecuciones[P.ejecuciones.length - 1];
  const hora = ult ? new Date(ult.fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }) : '';
  const plural = (n, uno, varios) => (n === 1 ? uno : varios);

  $('#vista').innerHTML = `
  <section class="portada">
    <div class="portada-txt">
      <p class="fecha-linea"><span class="marcador" aria-hidden="true"></span>${esc(dia.charAt(0).toUpperCase() + dia.slice(1))}, ${esc(L.fechaLarga(HOY))}${hora ? ` · BDNS leída a las ${esc(hora)}` : ''}</p>
      <h2>${vivas.length} ${plural(vivas.length, 'oportunidad viva', 'oportunidades vivas')}${pronto.length ? `; ${pronto.length} ${plural(pronto.length, 'cierra', 'cierran')} en ${CFG.diasPronto} días o menos` : ' y ninguna con prisa'}</h2>
      <p class="entradilla">${saludo}. Son convocatorias que encajan con ${esc(CFG.cliente || 'la empresa')} o a las que solo les falta un dato${nov.length ? `, y <b>${nov.length} ${plural(nov.length, 'es nueva', 'son nuevas')}</b> desde su última visita` : ''}. En el radar, cuanto más cerca del centro, antes cierra.</p>
      <div class="acc"><a class="btn primario" href="#/explorar">${ico('search', 'peq')}Ver oportunidades</a><button class="btn" data-ics="vivas">${ico('calendar', 'peq')}Plazos a mi calendario</button><button class="btn" onclick="window.print()">${ico('print', 'peq')}Imprimir</button></div>
      <div class="kpis">
        ${kpi('Encajan', enc.length, 'vivas, todo cuadra', 'target', '--r-encaja', `data-ir="explorar" data-q="res=ENCAJA"`)}
        ${kpi('Dudosas', dud.length, 'vivas, falta un dato', 'help', '--r-dudosa', `data-ir="explorar" data-q="res=DUDOSA"`)}
        ${kpi('Cierran pronto', pronto.length, `en ${CFG.diasPronto} días o menos`, 'clock', '--rojo', `data-ir="explorar" data-q="plz=ABIERTO&ord=cierre"`)}
        ${kpi('Por abrir', abrir.length, 'plazo aún no iniciado', 'flag', '--n-otros', `data-ir="explorar" data-q="plz=PENDIENTE"`)}
        ${kpi('En seguimiento', totalSeg, totalSeg ? 'en su tablero' : 'aún ninguna', 'kanban', '--n-autonomica', `data-ir="seguimiento"`)}
        ${kpi('En juego', esc(L.euros(presu) || '0 €'), 'presupuesto de las vivas', 'euro', '--n-local', `data-ir="explorar" data-q="ord=presupuesto&asc=0"`)}
      </div>
    </div>
    <figure class="radar-fig" aria-label="Radar de las convocatorias vivas">
      <div class="radar" id="radar"></div><div class="radar-tip" id="radar-tip" role="status"></div>
      <figcaption class="radar-ley"><span><i style="--c:var(--r-encaja)"></i>Encaja</span><span><i style="--c:var(--r-dudosa)"></i>Dudosa</span><span><i class="hueco"></i>Aún no abre</span><span><i class="urgente"></i>Cierra en ${CFG.diasPronto} días o menos</span>
        <span class="nota">Centro: hoy. Anillos a 7, 30 y 90 días del cierre; fuera, sin fecha o más lejos. Tamaño: presupuesto.</span></figcaption>
    </figure>
  </section>
  <div class="avisos-ini">${avisosGenerales()}</div>
  <div class="dos">
    <section><div class="seccion-tit"><h3>Próximos plazos</h3><a href="#/calendario">Ver calendario</a></div>
      ${proximos.length ? `<ul class="lista-cierres">${proximos.map((c) => {
        const u = L.urgencia(c, CFG.diasPronto); const f = c.plazo === 'PENDIENTE' ? c.inicio : c.fin;
        return `<li data-abrir="${esc(c.codigo)}" tabindex="0"><div class="fecha-bloque ${u}"><b>${esc(f ? String(Number(f.slice(8, 10))) : '—')}</b><small>${esc(L.fechaCorta(f).split(' ')[1] || '')}</small></div>
          <div><div class="li-tit">${esc(c.titulo)}</div><div class="li-sub">${esc(nombreOrg(c))} · ${c.plazo === 'PENDIENTE' ? 'abre' : 'cierra'} el ${esc(L.fecha(f))}</div></div>${urgChip(c)}</li>`;
      }).join('')}</ul>` : '<div class="vacio">No hay plazos con fecha en las convocatorias vivas.</div>'}
    </section>
    <div class="columna-ini">
      <section class="bloque-ini"><div class="seccion-tit"><h3>Su seguimiento</h3><a href="#/seguimiento">Abrir tablero</a></div>
        ${totalSeg ? `<div class="pipeline">${etapas.filter((x) => x.n).map((x) => `<span style="flex:${x.n};background:var(${COLOR_ETAPA[x.e.id] || '--accent'})" title="${esc(x.e.nombre)}: ${x.n}"></span>`).join('')}</div>
          <div class="leyenda">${etapas.map((x) => `<span><i style="--c:var(${COLOR_ETAPA[x.e.id] || '--accent'})"></i>${esc(x.e.nombre)} <b>${x.n}</b></span>`).join('')}</div>`
        : `<p class="meta" style="margin:0;font-size:14px">Pulse <b>Seguir</b> en cualquier convocatoria para llevarla a su tablero: etapas, responsable, fecha límite interna, notas y lista de documentación. Se guarda solo en este navegador.</p>`}
      </section>
      <section class="bloque-ini"><div class="seccion-tit"><h3>Lo que filtra el radar</h3><span class="meta">desde el ${esc(L.fecha(P.resumen.desde))}</span></div>
        <div class="embudo-mini">${embudo.map(([t, n]) => `<div class="fila"><span>${esc(t)}</span><div class="barra-e"><span style="width:${Math.max(1, (Math.log10((n || 0) + 1) / maxLog) * 100)}%"></span></div><b>${L.num(n)}</b></div>`).join('')}
        <span class="meta">Escala logarítmica. De cada ${L.num(Math.round((P.publicadas || 0) / Math.max(1, vivas.length)))} convocatorias publicadas, una sigue viva y puede interesar.</span></div>
      </section>
    </div>
  </div>
  <div class="seccion-tit"><h3>Oportunidades destacadas</h3><a href="#/explorar">Ver todas (${vivas.length})</a></div>
  ${destacadas.length ? `<div class="rejilla-conv">${destacadas.map(tarjeta).join('')}</div>` : '<div class="panel vacio">No hay convocatorias vivas que encajen o sean dudosas.</div>'}
  <div class="seccion-tit"><h3>Claves de la semana</h3><span class="meta">Salen de los datos, sin interpretación</span></div>
  <ul class="claves">${P.claves.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
  ${pieFuente()}`;
  montarRadar(vivas);
}

// Radar de Inicio: dibujado a su tamaño real (texto siempre legible) y redibujado al cambiar de ancho.
let roRadar = null;
function montarRadar(vivas) {
  const caja = $('#radar'); if (!caja) return;
  const pts = L.radar(vivas);
  const porCod = new Map(vivas.map((c) => [c.codigo, c]));
  const nSector = {}; for (const p of pts) nSector[p.sector] = (nSector[p.sector] || 0) + 1;
  const dibuja = () => {
    const S = caja.clientWidth; if (!S) return;
    const cx = S / 2, cy = S / 2, R = S / 2 - Math.max(34, S * 0.09);
    const k = Math.max(0.75, Math.min(1.15, S / 460));
    const P2 = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    const anillos = L.ANILLOS_RADAR.map((d) => { const r = R * L.radioRadar(d); return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border-2)" stroke-width="1"/><text x="${cx}" y="${cy - r + 4}" text-anchor="middle">${d} d</text>`; }).join('');
    const ext = R * (L.radioRadar(90) + 0.04);
    const esquinas = [['ESTADO', S - 4, 16, 'end', 1], ['AUTONOMICA', S - 4, S - 26, 'end', 1], ['LOCAL', 4, S - 26, 'start', 1], ['OTROS', 4, 16, 'start', 1]]
      .map(([s, x, y, anc]) => `<text class="sector-t" x="${x}" y="${y}" text-anchor="${anc}">${esc(s === 'AUTONOMICA' ? 'Autonómica' : L.NIVELES[s])}</text><text class="sector-n" x="${x}" y="${y + 21}" text-anchor="${anc}">${nSector[s] || 0}</text>`).join('');
    const ordenados = pts.slice().sort((a, b) => b.tam - a.tam); // los grandes debajo
    const blips = ordenados.map((p) => {
      const c = porCod.get(p.codigo); const [x, y] = P2(p.a, R * p.r); const rr = (4.5 + p.tam * 9) * k;
      const col = c.resultado === 'ENCAJA' ? 'var(--r-encaja)' : 'var(--r-dudosa)';
      const urg = ['critica', 'pronto'].includes(L.urgencia(c, CFG.diasPronto));
      return `<g class="blip" data-abrir="${esc(c.codigo)}" data-tip="${esc(c.codigo)}" tabindex="0" role="button" aria-label="${esc(L.RESULTADOS[c.resultado].nombre + ': ' + c.titulo + '. ' + L.textoPlazo(c, HOY))}">
        ${urg ? `<circle cx="${x}" cy="${y}" r="${rr + 4.5}" fill="none" stroke="var(--rojo)" stroke-width="2"/>` : ''}
        <circle cx="${x}" cy="${y}" r="${rr}" fill="${p.hueco ? 'var(--fondo)' : col}" stroke="${p.hueco ? col : 'var(--fondo)'}" stroke-width="${p.hueco ? 2.5 : 1.5}"/>
        ${NUEVAS.has(c.codigo) ? `<circle cx="${x + rr * 0.75}" cy="${y - rr * 0.75}" r="3.2" fill="var(--rojo)" stroke="var(--fondo)" stroke-width="1.5"/>` : ''}</g>`;
    }).join('');
    const ang = 34 * Math.PI / 180; const [bx, by] = P2(-Math.PI / 2, R); const [ex, ey] = P2(-Math.PI / 2 - ang, R);
    caja.innerHTML = `<svg viewBox="0 0 ${S} ${S}" role="img" aria-label="Radar: ${pts.length} convocatorias vivas por días al cierre y administración">
      <defs><linearGradient id="g-barrido" gradientUnits="userSpaceOnUse" x1="${bx}" y1="${by}" x2="${ex}" y2="${ey}"><stop offset="0" stop-color="var(--accent)" stop-opacity=".22"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--surface-2)"/>
      <circle cx="${cx}" cy="${cy}" r="${ext}" fill="none" stroke="var(--border-2)" stroke-dasharray="2 4"/>
      <g class="barrido" style="transform-origin:${cx}px ${cy}px"><path d="M${cx} ${cy} L${bx} ${by} A${R} ${R} 0 0 0 ${ex} ${ey} Z" fill="url(#g-barrido)"/><line x1="${cx}" y1="${cy}" x2="${bx}" y2="${by}" stroke="var(--accent)" stroke-opacity=".55" stroke-width="1.5"/></g>
      <line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="var(--border-2)"/><line x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}" stroke="var(--border-2)"/>
      ${anillos}<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--text-3)" stroke-width="1"/>
      <circle cx="${cx}" cy="${cy}" r="3.5" fill="var(--text)"/><text x="${cx + 7}" y="${cy + 16}" style="font-weight:650;fill:var(--text)">hoy</text>
      ${esquinas}${blips}</svg>`;
  };
  if (roRadar) roRadar.disconnect();
  roRadar = new ResizeObserver(dibuja); roRadar.observe(caja);
  dibuja();
  const tip = $('#radar-tip');
  const muestra = (g) => {
    const c = porCod.get(g.dataset.tip); if (!c) return;
    $$('.blip.sel', caja).forEach((x) => x.classList.remove('sel')); g.classList.add('sel');
    tip.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap">${etqRes(c.resultado)}${urgChip(c)}${marcaNueva(c)}</div><b>${esc(corto(c.titulo, 120))}</b><span class="meta">${esc(nombreOrg(c))}${c.presupuesto != null ? ' · ' + esc(L.euros(c.presupuesto)) : ''}</span>`;
    const cr = caja.getBoundingClientRect(), br = g.getBoundingClientRect();
    const x = br.left - cr.left + br.width / 2, y = br.top - cr.top + br.height / 2;
    const w = Math.min(260, cr.width - 8); tip.style.width = w + 'px';
    tip.style.left = Math.max(4, Math.min(cr.width - w - 4, x < cr.width / 2 ? x + 16 : x - w - 16)) + 'px';
    tip.style.top = Math.max(0, Math.min(cr.height - 90, y - 30)) + 'px';
    tip.classList.add('on');
  };
  const oculta = () => { tip.classList.remove('on'); $$('.blip.sel', caja).forEach((x) => x.classList.remove('sel')); };
  caja.addEventListener('mouseover', (e) => { const g = e.target.closest('.blip'); if (g) muestra(g); });
  caja.addEventListener('mouseout', (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.blip')) oculta(); });
  caja.addEventListener('focusin', (e) => { const g = e.target.closest('.blip'); if (g) muestra(g); });
  caja.addEventListener('focusout', oculta);
}

function avisosGenerales() {
  const r = [];
  const ult = P.ejecuciones[P.ejecuciones.length - 1];
  if (ult && ult.resultado !== 'ok') r.push(`<div class="aviso error">${ico('alert')}<div><b>La última actualización falló</b> (${esc(fechaHora(ult.fecha))}): ${esc(ult.mensaje)}. Se muestran los datos de la última actualización correcta.</div></div>`);
  else if (ult && Date.now() - Date.parse(ult.fecha) > 4 * 86400000) r.push(`<div class="aviso">${ico('alert')}<div>Los datos son del ${esc(fechaHora(ult.fecha))}: la actualización automática lleva más de cuatro días sin ejecutarse.</div></div>`);
  if (P.empresas.some((e) => !e.validado)) r.push(`<div class="aviso info">${ico('info')}<div><b>Perfil pendiente de validar.</b> Mientras no se confirme el tamaño de las sociedades (pyme o gran empresa), las convocatorias reservadas a pymes aparecen como «dudosas». <a href="#/perfil">Ver perfil</a></div></div>`);
  return r.join('');
}

function pieFuente() {
  const ult = P.ejecuciones[P.ejecuciones.length - 1];
  return `<div class="pie-fuente">${esc(P.fuente.cita)}. Última actualización de los datos: ${ult ? esc(fechaHora(ult.fecha)) : '—'}. Reutilización conforme al <a href="${esc(P.fuente.avisoLegal)}" target="_blank" rel="noopener">aviso legal de la BDNS</a>; la Intervención General no participa ni patrocina este servicio. La clasificación es orientativa: la referencia son siempre las bases de cada convocatoria.</div>`;
}

// ---------- OPORTUNIDADES (explorar)
const P2F = { q: 'q', res: 'resultado', plz: 'plazo', emp: 'empresa', niv: 'nivel', tema: 'tema', min: 'minimis', mrr: 'mrr', seg: 'seguimiento', ord: 'orden', asc: 'asc' };
function filtrosDeUrl(p) {
  const f = L.FILTROS_INICIALES();
  for (const [k, campo] of Object.entries(P2F)) {
    if (!p.has(k)) continue;
    const v = p.get(k);
    if (Array.isArray(f[campo])) f[campo] = v ? v.split(',') : [];
    else if (campo === 'mrr' || campo === 'asc') f[campo] = v === '1';
    else f[campo] = v;
  }
  return f;
}
function urlDeFiltros(f) {
  const base = L.FILTROS_INICIALES(); const p = new URLSearchParams();
  for (const [k, campo] of Object.entries(P2F)) {
    const v = f[campo], b = base[campo];
    if (JSON.stringify(v) === JSON.stringify(b)) continue;
    p.set(k, Array.isArray(v) ? v.join(',') : typeof v === 'boolean' ? (v ? '1' : '0') : v);
  }
  return p;
}
function vExplorar(p) {
  F = filtrosDeUrl(p); limite = 60;
  const temas = [...new Set(CONV.flatMap((c) => c.temas))].sort();
  $('#vista').innerHTML = `
  <div class="titular"><div><h2>Oportunidades</h2><p>Convocatorias de los organismos vigilados, comparadas con cada sociedad. Por defecto, las vivas que encajan o son dudosas.</p></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-csv="filtradas">${ico('download', 'peq')}Excel (CSV)</button><button class="btn" data-ics="filtradas">${ico('calendar', 'peq')}Calendario</button></div></div>
  <nav class="rapidas" id="rapidas" aria-label="Búsquedas rápidas"></nav>
  <div class="explorar">
    <aside class="filtros panel" id="facetas" aria-label="Filtros"></aside>
    <section>
      <div class="herramientas">
        <label class="busca">${ico('search', 'peq')}<span class="sr">Buscar</span><input type="search" id="q" placeholder="Buscar por título, organismo, tema o código BDNS" value="${esc(F.q)}"></label>
        <select id="orden" aria-label="Ordenar por">
          ${[['cierre', 'Cierre más próximo'], ['registrada', 'Más recientes'], ['presupuesto', 'Mayor presupuesto'], ['resultado', 'Resultado'], ['organismo', 'Organismo'], ['titulo', 'Título']].map(([v, t]) => `<option value="${v}"${F.orden === v ? ' selected' : ''}>${t}</option>`).join('')}
        </select>
        <button class="btn solo-movil" data-ver-filtros aria-controls="facetas" aria-expanded="false">${ico('filter', 'peq')}Filtros</button>
        <div class="seg" role="group" aria-label="Vista"><button data-modo="tarjetas" class="${modoExplorar === 'tarjetas' ? 'activo' : ''}">${ico('grid', 'peq')}Tarjetas</button><button data-modo="tabla" class="${modoExplorar === 'tabla' ? 'activo' : ''}">${ico('list', 'peq')}Tabla</button></div>
      </div>
      <div class="filtros-act" id="filtros-act"></div>
      <p class="resultado-n" id="resultado-n"></p>
      <div id="resultados"></div>
    </section>
  </div>`;
  $('#q').addEventListener('input', (e) => { F.q = e.target.value; aplicarFiltros(); });
  $('#orden').addEventListener('change', (e) => { F.orden = e.target.value; F.asc = !['registrada', 'presupuesto'].includes(F.orden); aplicarFiltros(); });
  $$('[data-modo]').forEach((b) => b.addEventListener('click', () => { modoExplorar = b.dataset.modo; localStorage.setItem(CLAVE_VISTA, modoExplorar); $$('[data-modo]').forEach((x) => x.classList.toggle('activo', x === b)); pintarResultados(); }));
  $('#facetas').addEventListener('change', (e) => {
    const t = e.target; const dim = t.dataset.dim; if (!dim) return;
    if (t.type === 'checkbox' && Array.isArray(F[dim])) F[dim] = $$(`input[data-dim="${dim}"]:checked`, $('#facetas')).map((x) => x.value);
    else if (t.type === 'checkbox') F[dim] = t.checked;
    else F[dim] = t.value;
    aplicarFiltros();
  });
  $('#facetas').dataset.temas = JSON.stringify(temas);
  aplicarFiltros(true);
}
function aplicarFiltros(inicial) {
  if (!inicial) {
    const r = ruta(); const p = urlDeFiltros(F); if (r.p.get('c')) p.set('c', r.p.get('c'));
    const h = hashDe('explorar', p); ultimaVistaPintada = 'explorar?' + urlDeFiltros(F).toString();
    history.replaceState(null, '', h);
    limite = 60;
  }
  pintarFacetas(); pintarResultados(); pintarRapidas();
}
// Búsquedas rápidas: atajos a combinaciones de filtros frecuentes, con su recuento. No sustituyen a los filtros.
const TODO_RES = 'res=ENCAJA,DUDOSA,NO_ENCAJA,DESCARTADA', TODO_PLZ = 'plz=ABIERTO,PENDIENTE,SIN_FECHA,CERRADO';
const RAPIDAS = [
  ['Vivas que interesan', ''], ['Encajan', 'res=ENCAJA'], ['Dudosas', 'res=DUDOSA'], ['Por abrir', 'plz=PENDIENTE'],
  ['De mínimis', 'min=si'], ['Plan de Recuperación', 'mrr=1'], ['Mayor presupuesto', 'ord=presupuesto&asc=0'],
  ['En mi seguimiento', `${TODO_RES}&${TODO_PLZ}&seg=si`], ['Todo el archivo', `${TODO_RES}&${TODO_PLZ}&ord=registrada&asc=0`],
];
function pintarRapidas() {
  const caja = $('#rapidas'); if (!caja) return;
  const actual = urlDeFiltros(F); actual.delete('q');
  caja.innerHTML = RAPIDAS.map(([t, q]) => {
    const f = filtrosDeUrl(new URLSearchParams(q)); const n = CONV.filter((c) => L.cumple(c, f, S)).length;
    const on = urlDeFiltros(f).toString() === actual.toString();
    return `<a href="${hashDe('explorar', new URLSearchParams(q))}" class="${on ? 'activo' : ''}"${on ? ' aria-current="true"' : ''}>${esc(t)}<span class="n">${L.num(n)}</span></a>`;
  }).join('');
}
function pintarFacetas() {
  const fc = L.facetas(CONV, F, S, P.empresas.map((e) => e.clave));
  const temas = JSON.parse($('#facetas').dataset.temas || '[]');
  const grupo = (tit, dim, opciones) => `<h4>${tit}</h4>${opciones.map(([v, txt, color]) => {
    const n = fc[dim][v] || 0; const on = F[dim].includes(v);
    return `<label class="opcion${!n && !on ? ' cero' : ''}"><input type="checkbox" data-dim="${dim}" value="${esc(v)}"${on ? ' checked' : ''}>${color ? `<span class="pto" style="--c:var(${color})"></span>` : ''}${esc(txt)}<span class="n">${L.num(n)}</span></label>`;
  }).join('')}`;
  $('#facetas').innerHTML =
    grupo('Resultado', 'resultado', [['ENCAJA', 'Encaja', '--r-encaja'], ['DUDOSA', 'Dudosa', '--r-dudosa'], ['NO_ENCAJA', 'No encaja', '--r-no'], ['DESCARTADA', 'Descartada', '--r-desc']]) +
    grupo('Plazo', 'plazo', Object.entries(L.PLAZOS).map(([k, v]) => [k, v])) +
    grupo('Sociedad', 'empresa', P.empresas.map((e) => [e.clave, e.clave])) +
    grupo('Organismo', 'nivel', [['ESTADO', 'Estado', '--n-estado'], ['AUTONOMICA', 'Autonómico', '--n-autonomica'], ['LOCAL', 'Local', '--n-local'], ['OTROS', 'Otros', '--n-otros']]) +
    `<h4>Tema</h4><select data-dim="tema" style="width:100%"><option value="">Todos los temas</option>${temas.map((t) => `<option${F.tema === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
     <h4>Régimen</h4><select data-dim="minimis" style="width:100%"><option value="">Todas</option><option value="si"${F.minimis === 'si' ? ' selected' : ''}>Solo de mínimis</option><option value="no"${F.minimis === 'no' ? ' selected' : ''}>Sin mínimis</option></select>
     <label class="opcion" style="margin-top:6px"><input type="checkbox" data-dim="mrr"${F.mrr ? ' checked' : ''}>Solo Plan de Recuperación (MRR)</label>
     <h4>Seguimiento</h4><select data-dim="seguimiento" style="width:100%"><option value="">Todas</option><option value="si"${F.seguimiento === 'si' ? ' selected' : ''}>En mi seguimiento</option><option value="no"${F.seguimiento === 'no' ? ' selected' : ''}>Sin seguimiento</option></select>
     <button class="btn peq" style="margin-top:16px;width:100%;justify-content:center" data-restablecer>Restablecer filtros</button>`;
}
function filtradas() { return L.ordenar(CONV.filter((c) => L.cumple(c, F, S)), F.orden, F.asc); }
function pintarResultados() {
  const lista = filtradas();
  const base = L.FILTROS_INICIALES();
  const act = [];
  if (F.q) act.push(['q', '«' + F.q + '»']);
  if (JSON.stringify(F.resultado) !== JSON.stringify(base.resultado)) act.push(['resultado', 'Resultado: ' + (F.resultado.map((r) => L.RESULTADOS[r].nombre).join(', ') || 'ninguno')]);
  if (JSON.stringify(F.plazo) !== JSON.stringify(base.plazo)) act.push(['plazo', 'Plazo: ' + (F.plazo.map((x) => L.PLAZOS[x]).join(', ') || 'ninguno')]);
  if (F.empresa.length) act.push(['empresa', 'Sociedad: ' + F.empresa.join(', ')]);
  if (F.nivel.length) act.push(['nivel', 'Organismo: ' + F.nivel.map((n) => L.NIVELES[n]).join(', ')]);
  if (F.tema) act.push(['tema', 'Tema: ' + F.tema]);
  if (F.minimis) act.push(['minimis', F.minimis === 'si' ? 'Solo mínimis' : 'Sin mínimis']);
  if (F.mrr) act.push(['mrr', 'Solo MRR']);
  if (F.seguimiento) act.push(['seguimiento', F.seguimiento === 'si' ? 'En seguimiento' : 'Sin seguimiento']);
  $('#filtros-act').innerHTML = act.map(([k, t]) => `<button data-quitar="${k}" title="Quitar este filtro">${esc(t)} ${ico('x', 'peq')}</button>`).join('');
  $('#resultado-n').innerHTML = `<b>${L.num(lista.length)}</b> de ${L.num(CONV.length)} convocatorias`;
  if (!lista.length) { $('#resultados').innerHTML = `<div class="panel vacio">Ninguna convocatoria cumple estos filtros. <button class="btn peq" data-restablecer>Restablecer</button></div>`; return; }
  const vis = lista.slice(0, limite);
  const mas = lista.length > limite ? `<div style="text-align:center;margin-top:16px"><button class="btn" data-mas>Mostrar ${Math.min(60, lista.length - limite)} más</button></div>` : '';
  if (modoExplorar === 'tarjetas') { $('#resultados').innerHTML = `<div class="rejilla-conv">${vis.map(tarjeta).join('')}</div>${mas}`; return; }
  const th = (k, t, cls = '') => `<th class="${cls}" data-ordenar="${k}">${t}${F.orden === k ? (F.asc ? ' ▲' : ' ▼') : ''}</th>`;
  $('#resultados').innerHTML = `<div class="panel tabla-env"><table class="tabla"><thead><tr>${th('resultado', 'Resultado')}${th('titulo', 'Convocatoria')}${th('organismo', 'Organismo')}<th>Sociedades</th>${th('cierre', 'Plazo')}${th('presupuesto', 'Presupuesto', 'num')}${th('registrada', 'Registrada', 'num')}<th></th></tr></thead><tbody>
    ${vis.map((c) => `<tr class="fila" data-abrir="${esc(c.codigo)}"><td>${etqRes(c.resultado)}</td><td class="c-tit"><div class="t">${esc(c.titulo)}</div><div class="chips" style="margin-top:5px;display:flex;gap:4px;flex-wrap:wrap">${marcaNueva(c)}<span class="meta">${esc(c.codigo)}</span>${chipsExtra(c, 3)}</div></td>
      <td class="c-org">${esc(nombreOrg(c))}<div class="meta">${esc(L.NIVELES[NIV(c)] || '')}</div></td><td>${chipsSoc(c) || '<span class="meta">—</span>'}</td><td>${urgChip(c)}<div class="meta">${c.fin ? 'hasta ' + esc(L.fecha(c.fin)) : ''}</div></td>
      <td class="num">${c.presupuesto != null ? esc(L.euros(c.presupuesto)) : '<span class="meta">n. d.</span>'}</td><td class="num">${esc(L.fecha(c.registrada))}</td><td>${btnSeguir(c)}</td></tr>`).join('')}
  </tbody></table></div>${mas}`;
}

// ---------- FICHA
function abrirFicha(codigo) {
  const c = CONV.find((x) => x.codigo === codigo);
  if (!c) { tostada('La convocatoria ' + codigo + ' aún no está en el radar: se actualiza de lunes a viernes varias veces al día. Mientras, búsquela en la BDNS.'); cambiarParam('c', ''); return; }
  const cajon = $('#cajon');
  const yaAbierta = cajon.classList.contains('on') && cajon.dataset.k === codigo;
  cajon.dataset.k = codigo;
  cajon.inert = false;
  if (!yaAbierta) pintarFicha(c, fichas.get(codigo));
  cajon.classList.add('on'); $('#velo').classList.add('on'); document.body.style.overflow = 'hidden';
  if (!fichas.has(codigo)) {
    fetch('datos/fichas/' + encodeURIComponent(codigo) + '.json').then((r) => (r.ok ? r.json() : null)).then((x) => {
      if (!x) return; fichas.set(codigo, x);
      if ($('#cajon').dataset.k === codigo) pintarFicha(c, x, true);
    }).catch((e) => { console.error('Ficha ' + codigo, e); });
  }
}
function cerrarFicha(tocarUrl = true) {
  const cajon = $('#cajon');
  if (!cajon.classList.contains('on')) return;
  cajon.classList.remove('on'); $('#velo').classList.remove('on'); document.body.style.overflow = ''; cajon.dataset.k = '';
  cajon.inert = true;
  if ($('#informe-documento')) pintarInforme();
  if (tocarUrl) cambiarParam('c', '');
}
function pintarFicha(c, x, conservarScroll) {
  const f = Object.assign({}, x || {}, c); // los datos de plazo de la lista están recalculados a hoy
  const cuerpo = $('#cajon .cajon-cuerpo'); const scroll = conservarScroll && cuerpo ? cuerpo.scrollTop : 0;
  const u = L.urgencia(f, CFG.diasPronto);
  const colorU = { critica: '--bad', pronto: '--warn', normal: '--ok', abre: '--accent' }[u] || '--text-3';
  const pr = L.progresoPlazo(f, HOY);
  const it = S.items[f.codigo];
  const dato = (t, v) => (v ? `<div><small>${t}</small><span>${v}</span></div>` : '');
  const cargando = !x ? '<p class="meta">Cargando documentación…</p>' : '';
  const cuenta = f.plazo === 'ABIERTO' && f.dias != null ? [f.dias, f.dias === 1 ? 'día para el cierre' : 'días para el cierre']
    : f.plazo === 'PENDIENTE' && f.inicio ? [L.diasEntre(HOY, f.inicio), 'días para que abra'] : f.plazo === 'CERRADO' ? ['—', 'plazo cerrado'] : ['—', 'sin fecha de cierre en la BDNS'];
  $('#cajon').innerHTML = `
  <div class="cajon-cab">
    <div class="fila1">${avatar(f)}<div class="org"><b>${esc(nombreOrg(f))}</b><small>${esc(subOrg(f))}</small></div>${navFicha(f.codigo)}<button class="icono-btn" data-cerrar aria-label="Cerrar la ficha">${ico('x')}</button></div>
    <h2>${esc(f.titulo)}</h2>
    <div class="chips">${etqRes(f.resultado)}${urgChip(f)}${chipsExtra(f, 4)}${f.instrumento ? `<span class="chip">${esc(corto(f.instrumento.toLowerCase(), 40))}</span>` : ''}</div>
    <div class="cajon-acc">
      <button class="btn ${it ? 'activo' : 'primario'}" data-seguir="${esc(f.codigo)}">${ico('bookmark', 'peq')}${it ? 'En seguimiento · ' + esc(etapa(it.etapa).nombre) : 'Seguir esta convocatoria'}</button>
      <button class="btn" data-ics-una="${esc(f.codigo)}">${ico('calendar', 'peq')}Al calendario</button>
      <button class="btn" data-copiar="${esc(f.codigo)}">${ico('copy', 'peq')}Copiar resumen</button>
      <a class="btn" href="${esc(L.mailto('Convocatoria: ' + f.titulo, L.resumenTexto(f, HOY)))}">${ico('mail', 'peq')}Enviar por correo</a>
      <button class="btn" data-imprimir>${ico('print', 'peq')}Imprimir</button>
      <a class="btn fantasma" href="${esc(f.enlace)}" target="_blank" rel="noopener">${ico('external', 'peq')}Ficha oficial BDNS</a>
    </div>
  </div>
  <div class="cajon-cuerpo">
    <div class="bloque"><h3>${ico('clock', 'peq')}Plazo de solicitud</h3>
      <div class="plazo-grande"><div class="cuenta-atras" style="--c:var(${colorU})"><b>${cuenta[0]}</b><small>${cuenta[1]}</small></div>
        <div class="linea-plazo">${pr != null ? `<div class="riel"><span style="width:${pr * 100}%;--c:var(${colorU})"></span></div>${f.plazo === 'ABIERTO' ? `<div class="hoy" style="left:calc(${pr * 100}% - 1px)"></div>` : ''}` : '<div class="riel"></div>'}
          <div class="extremos"><span>${f.inicio ? 'Abre ' + esc(L.fechaLarga(f.inicio)) : 'Inicio no indicado'}</span><span>${f.fin ? 'Cierra ' + esc(L.fechaLarga(f.fin)) : 'Cierre no indicado'}</span></div></div></div>
    </div>
    <div class="bloque"><h3>${ico('info', 'peq')}Datos clave</h3><div class="datos-clave">
      ${dato('Presupuesto total', f.presupuesto != null ? esc(L.euros(f.presupuesto)) + ' <span class="meta">(de toda la convocatoria)</span>' : 'No indicado')}
      ${dato('Beneficiarios', esc((f.tiposBeneficiario && f.tiposBeneficiario.join(' · ')) || f.beneficiarios))}
      ${dato('Tipo de convocatoria', esc(f.tipo))}${dato('Instrumento', esc((f.instrumentos || []).join(' · ')))}
      ${dato('Finalidad', esc(f.finalidad))}
      ${dato('Régimen de ayuda', esc(f.reglamento) + (f.minimis ? '<br><span class="meta">Mínimis: cuenta para el límite de 300.000 € por empresa en tres años.</span>' : ''))}
      ${dato('Ayuda de Estado', f.ayudaEstado ? (f.urlAyudaEstado ? `<a href="${esc(f.urlAyudaEstado)}" target="_blank" rel="noopener">${esc(f.ayudaEstado)}</a>` : esc(f.ayudaEstado)) : '')}
      ${dato('Fondos', esc([...(f.fondos || []), f.mrr ? 'Plan de Recuperación (MRR)' : ''].filter(Boolean).join(' · ')))}
      ${dato('Ámbito', esc((f.regiones || []).join(' · ')))}${dato('Registrada en la BDNS', esc(L.fechaLarga(f.registrada)) + ' · código ' + esc(f.codigo))}
    </div>${cargando}</div>
    <div class="bloque"><h3>${ico('users', 'peq')}Encaje por sociedad</h3><div class="empresas-encaje">
      ${P.empresas.map((e) => { const r = f.porEmpresa[e.clave]; const m = (f.motivosEmpresa && f.motivosEmpresa[e.clave]) || [];
        return `<div class="empresa-c"><div class="ec-cab"><b>${esc(e.clave)}</b>${r ? etqRes(r) : '<span class="meta">—</span>'}</div>${m.length ? `<ul>${m.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : (r ? '' : '<span class="meta">No se compara: la convocatoria se descartó antes.</span>')}</div>`; }).join('')}
    </div>${f.motivos && !f.motivosEmpresa ? `<p class="meta" style="margin:10px 0 0">Motivo: ${esc(f.motivos)}</p>` : ''}<p class="meta" style="margin:10px 0 0">Encaje orientativo según el perfil público de cada sociedad: confirme los requisitos en las bases.</p></div>
    <div class="bloque"><h3>${ico('file', 'peq')}Documentación oficial</h3>
      ${x ? `<ul class="docs">
        ${(f.documentos || []).map((d) => `<li><a href="${esc(d.url)}" target="_blank" rel="noopener">${ico('file')}<span><b>${esc(d.descripcion || d.nombre)}</b><small>${esc(d.nombre)}${d.bytes ? ' · ' + esc(L.bytes(d.bytes)) : ''}${d.fecha ? ' · ' + esc(L.fecha(d.fecha)) : ''}</small></span>${ico('download', 'peq')}</a></li>`).join('')}
        ${(f.anuncios || []).filter((a) => a.url).map((a) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${ico('globe')}<span><b>${esc(a.diario || 'Boletín oficial')}</b><small>${esc(a.cve)}${a.fecha ? ' · ' + esc(L.fecha(a.fecha)) : ''}</small></span>${ico('external', 'peq')}</a></li>`).join('')}
        ${f.sede ? `<li><a href="${esc(f.sede)}" target="_blank" rel="noopener">${ico('external')}<span><b>Sede electrónica para presentar la solicitud</b><small>${esc(corto(f.sede, 70))}</small></span>${ico('external', 'peq')}</a></li>` : ''}
        <li><a href="${esc(f.enlace)}" target="_blank" rel="noopener">${ico('globe')}<span><b>Ficha en la Base de Datos Nacional de Subvenciones</b><small>BDNS ${esc(f.codigo)}</small></span>${ico('external', 'peq')}</a></li>
      </ul>${f.bases ? `<details style="margin-top:10px"><summary>Objeto de las bases reguladoras</summary><p>${esc(f.bases)}</p></details>` : ''}` : cargando}
    </div>
    ${gestionHtml(f, it)}
    ${x && ((f.sectores || []).length || (f.objetivos || []).length) ? `<div class="bloque"><h3>Sectores y objetivos según la BDNS</h3>${(f.sectores || []).length ? `<div class="chips" style="display:flex;gap:5px;flex-wrap:wrap">${f.sectores.map((s) => `<span class="chip">${esc(corto(s, 70))}</span>`).join('')}</div>` : ''}${(f.objetivos || []).length ? `<ul class="meta">${f.objetivos.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}</div>` : ''}
    <p class="meta">La clasificación es orientativa y la hace un programa con reglas fijas: la referencia son las bases. ${esc(P.fuente.cita)}.</p>
  </div>`;
  if (scroll) $('#cajon .cajon-cuerpo').scrollTop = scroll;
}
// Lista de la vista actual, para pasar de una ficha a la siguiente sin cerrarla.
function listaContexto() {
  const v = ruta().vista;
  if (v === 'explorar') return filtradas();
  if (v === 'seguimiento') return L.ordenar(CONV.filter((c) => enSeg(c.codigo)), 'cierre', true);
  return L.ordenar(CONV.filter(L.esViva), 'cierre', true);
}
function navFicha(codigo) {
  const n = L.vecinos(listaContexto(), codigo); if (!n || n.total < 2) return '';
  return `<div class="cajon-nav"><button class="icono-btn" data-nav-ficha="${esc(n.anterior)}" aria-label="Convocatoria anterior (←)"${n.anterior ? '' : ' disabled'}>${ico('left')}</button><span>${n.pos} de ${n.total}</span><button class="icono-btn" data-nav-ficha="${esc(n.siguiente)}" aria-label="Convocatoria siguiente (→)"${n.siguiente ? '' : ' disabled'}>${ico('right')}</button></div>`;
}
function pasarFicha(paso) {
  const k = $('#cajon').dataset.k; const n = k && L.vecinos(listaContexto(), k); if (!n) return;
  const destino = paso < 0 ? n.anterior : n.siguiente; if (destino) cambiarParam('c', destino);
}
function gestionHtml(f, it) {
  if (!it) return `<div class="bloque gestion"><h3>${ico('kanban', 'peq')}Mi gestión</h3><p style="margin:0 0 10px">Siga esta convocatoria para organizar su preparación: etapa, responsable, fecha límite interna, notas y la lista de documentación con su avance.</p><button class="btn primario" data-seguir="${esc(f.codigo)}">${ico('plus', 'peq')}Añadir al seguimiento</button><p class="meta">Se guarda solo en este navegador: no se publica ni se envía a ningún sitio.</p></div>`;
  const pc = L.progresoChecklist(it, CFG.checklist);
  return `<div class="bloque gestion" data-gestion="${esc(f.codigo)}"><h3>${ico('kanban', 'peq')}Mi gestión <span class="guardado" id="guardado">${ico('check', 'peq')}Guardado en este navegador</span></h3>
    <div class="etapas seg" role="group" aria-label="Etapa">${CFG.etapas.map((e) => `<button data-etapa="${e.id}" class="${it.etapa === e.id ? 'activo' : ''}" title="${esc(e.ayuda)}">${esc(e.nombre)}</button>`).join('')}</div>
    <div class="campos">
      <label>Prioridad<select data-campo="prioridad">${Object.entries(L.PRIORIDADES).map(([k, v]) => `<option value="${k}"${it.prioridad === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Responsable<input type="text" data-campo="responsable" value="${esc(it.responsable)}" placeholder="Quién la prepara"></label>
      <label>Fecha límite interna<input type="date" data-campo="limite" value="${esc(it.limite)}"></label>
      <label>Sociedad solicitante<select data-campo="sociedad"><option value="">Sin asignar</option>${opcionesSociedad(it.sociedad)}</select></label>
      <label>Importe solicitado (€)<input type="number" min="0" step="0.01" inputmode="decimal" data-campo="importeSolicitado" value="${esc(it.importeSolicitado)}" placeholder="Sin registrar"></label>
    </div>
    <label>Notas<textarea data-campo="notas" placeholder="Requisitos clave, dudas para el organismo, importe a solicitar…">${esc(it.notas)}</textarea></label>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><b style="font-size:13px">Documentación (${pc.hechos}/${pc.total})</b><span class="meta">${pc.total ? Math.round((pc.hechos / pc.total) * 100) : 0} %</span></div>
    <div class="progreso" style="margin-top:6px"><span style="width:${pc.total ? (pc.hechos / pc.total) * 100 : 0}%;--c:var(--ok)"></span></div>
    <ul class="checklist">
      ${CFG.checklist.map((t, i) => `<li class="${it.hecho[i] ? 'ok' : ''}"><input type="checkbox" data-check="${i}"${it.hecho[i] ? ' checked' : ''} id="ck${i}"><label for="ck${i}" style="flex-direction:row;font-size:13.5px;color:inherit"><span>${esc(t)}</span></label></li>`).join('')}
      ${(it.propios || []).map((p, i) => `<li class="${p.ok ? 'ok' : ''}"><input type="checkbox" data-propio="${i}"${p.ok ? ' checked' : ''} id="cp${i}"><label for="cp${i}" style="flex:1;flex-direction:row;font-size:13.5px;color:inherit"><span>${esc(p.t)}</span></label><button class="btn fantasma peq" data-borrar-propio="${i}" aria-label="Quitar">${ico('x', 'peq')}</button></li>`).join('')}
    </ul>
    <form data-nuevo-propio style="display:flex;gap:8px;margin-top:10px"><input type="text" name="t" placeholder="Añadir un documento o tarea propia" style="flex:1"><button class="btn">${ico('plus', 'peq')}Añadir</button></form>
    <button class="btn fantasma peq" style="margin-top:14px;color:var(--bad)" data-dejar="${esc(f.codigo)}">${ico('trash', 'peq')}Quitar del seguimiento</button>
  </div>`;
}
function marcarGuardado() { const g = $('#guardado'); if (g) { g.style.opacity = '1'; clearTimeout(marcarGuardado.t); marcarGuardado.t = setTimeout(() => { g.style.opacity = '.55'; }, 1200); } }

// ---------- SEGUIMIENTO (tablero)
function vSeguimiento(p) {
  if (p.has('informe')) { vInforme(); return; }
  const scrollTablero = $('.tablero')?.scrollLeft || 0;
  const vivasSin = L.ordenar(CONV.filter((c) => L.esViva(c) && !enSeg(c.codigo)), 'cierre', true);
  const columnas = [{ id: 'bandeja', nombre: 'Bandeja', ayuda: 'Vivas sin seguimiento', lista: vivasSin },
    ...CFG.etapas.map((e) => ({ ...e, lista: L.ordenar(CONV.filter((c) => S.items[c.codigo]?.etapa === e.id), 'cierre', true) }))];
  const col = ({ id, nombre, ayuda, lista }) => `<section class="columna" data-columna="${esc(id)}" style="--c:var(${COLOR_ETAPA[id] || '--text-3'})"><div class="col-cab"><div><h3 tabindex="-1">${esc(nombre)}</h3><small>${esc(ayuda)}</small></div><span class="n">${lista.length}</span></div>${lista.map(tarjetaK).join('') || '<div class="col-vacia">Sin convocatorias</div>'}</section>`;
  $('#vista').innerHTML = `
  <div class="titular cab-seguimiento"><div><h2>Seguimiento de subvenciones</h2><p>Cambie la etapa desde la ficha o arrastre las convocatorias. El seguimiento se guarda en este navegador.</p></div>
    <a class="btn primario" href="#/seguimiento?informe=1">${ico('file', 'peq')}Generar informe de dirección</a></div>
  <div class="barra-seguimiento">
    <div class="acciones-seguimiento"><button class="btn" data-csv="seguimiento">${ico('download', 'peq')}Excel (CSV)</button><button class="btn" data-ics="seguimiento">${ico('calendar', 'peq')}Calendario</button></div>
    <div class="acciones-seguimiento"><button class="btn" data-exportar>${ico('download', 'peq')}Copia de seguridad</button><button class="btn" data-importar>${ico('upload', 'peq')}Importar copia</button></div>
  </div>
  ${Object.keys(S.items).length ? '' : `<div class="aviso info">${ico('info')}<div>Su tablero está vacío. En la columna <b>Bandeja</b> están las oportunidades vivas: arrástrelas a <b>En estudio</b> o pulse <b>Seguir</b> en cualquier ficha.</div></div>`}
  <div class="etapas-tablero" role="group" aria-label="Ir a una etapa">${columnas.map(({ id, nombre, lista }) => `<button class="btn peq" style="--c:var(${COLOR_ETAPA[id] || '--text-3'})" data-ir-etapa="${esc(id)}">${esc(nombre)} <b>${lista.length}</b></button>`).join('')}</div>
  <div class="tablero" role="region" aria-label="Tablero de seguimiento" tabindex="0">${columnas.map(col).join('')}</div>
  ${pieFuente()}`;
  $('.tablero').scrollLeft = scrollTablero;
  $$('.etapas-tablero button').forEach((boton) => {
    boton.addEventListener('click', () => {
      const columna = $$('.columna').find((c) => c.dataset.columna === boton.dataset.irEtapa);
      columna.scrollIntoView({ block: 'nearest', inline: 'start' });
      $('h3', columna).focus({ preventScroll: true });
    });
  });
  $$('.tarjeta-k').forEach((t) => {
    t.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', t.dataset.abrir); e.dataTransfer.effectAllowed = 'move'; t.classList.add('arrastrando'); });
    t.addEventListener('dragend', () => t.classList.remove('arrastrando'));
  });
  $$('.columna').forEach((cdom) => {
    cdom.addEventListener('dragover', (e) => { e.preventDefault(); cdom.classList.add('sobre'); });
    cdom.addEventListener('dragleave', () => cdom.classList.remove('sobre'));
    cdom.addEventListener('drop', (e) => {
      e.preventDefault(); cdom.classList.remove('sobre');
      const k = e.dataTransfer.getData('text/plain'); const destino = cdom.dataset.columna;
      if (!k) return;
      if (destino === 'bandeja') { if (S.items[k]) dejarDeSeguir(k); return; }
      if (!S.items[k]) S.items[k] = L.nuevoItem(destino, new Date().toISOString());
      S.items[k].etapa = destino; S.items[k].actualizado = new Date().toISOString();
      guardar(); ultimaVistaPintada = ''; pintar();
      tostada('Movida a «' + etapa(destino).nombre + '»');
    });
  });
}
function tarjetaK(c) {
  const it = S.items[c.codigo];
  const pc = L.progresoChecklist(it, CFG.checklist);
  const ini = it && it.responsable ? it.responsable.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() : '';
  return `<div class="tarjeta-k ${it ? esc(it.prioridad) : ''}" draggable="true" data-abrir="${esc(c.codigo)}" tabindex="0">
    <div class="fila-k"><span>${esc(corto(nombreOrg(c), 34))}</span>${etqRes(c.resultado)}</div>
    <h5>${esc(c.titulo)}</h5>
    <div class="fila-k">${urgChip(c)}${it ? `<span title="Documentación">${ico('check', 'peq')} ${pc.hechos}/${pc.total}</span>` : `<span>${esc(c.presupuesto != null ? L.euros(c.presupuesto) : '')}</span>`}</div>
    ${it?.sociedad ? `<div class="fila-k"><span title="Sociedad solicitante">${ico('building', 'peq')} ${esc(it.sociedad)}</span></div>` : ''}
    ${it && (ini || it.limite) ? `<div class="fila-k">${ini ? `<span class="inicial" title="${esc(it.responsable)}">${esc(ini)}</span>` : '<span></span>'}${it.limite ? `<span>${ico('flag', 'peq')} interno ${esc(L.fechaCorta(it.limite))}</span>` : ''}</div>` : ''}
  </div>`;
}
function seguir(k) {
  S.items[k] = L.nuevoItem(CFG.etapas[0] ? CFG.etapas[0].id : 'estudio', new Date().toISOString());
  guardar(); refrescar();
  tostada('Añadida al seguimiento · ' + etapa(S.items[k].etapa).nombre, 'Abrir tablero', () => ir('seguimiento'));
}
function dejarDeSeguir(k) {
  const copia = S.items[k];
  delete S.items[k]; guardar(); refrescar();
  tostada('Quitada del seguimiento', 'Deshacer', () => { S.items[k] = copia; guardar(); refrescar(); });
}
function refrescar() {
  ultimaVistaPintada = '';
  const k = $('#cajon').dataset.k;
  const y = window.scrollY;
  pintar();
  window.scrollTo(0, y);
  if (k) { const c = CONV.find((x) => x.codigo === k); if (c) pintarFicha(c, fichas.get(k), true); }
}

// ---------- INFORME DE DIRECCIÓN
function opcionesSociedad(seleccion, adicionales = []) {
  const nombres = new Set([...P.empresas.map((e) => e.clave), ...adicionales, seleccion].filter((s) => s && s !== '*'));
  return [...nombres].map((s) => `<option value="${esc(s)}"${s === seleccion ? ' selected' : ''}>${esc(s)}</option>`).join('');
}

function nombreEtapaInforme(id) {
  return { estudio: 'En estudio', preparando: 'En proceso', presentada: 'Presentadas' }[id] || etapa(id).nombre;
}

function vInforme() {
  const { sociedad, etapa: etapaFiltro, notas } = filtrosInforme;
  const sociedadesRegistradas = Object.values(S.items).map((it) => it?.sociedad);
  $('#vista').innerHTML = `
    <div class="informe-controles">
      <a class="btn fantasma" href="#/seguimiento">${ico('left', 'peq')}Volver al tablero</a>
      <form class="informe-filtros" aria-label="Filtros del informe">
        <label><span id="filtro-informe-sociedad">Sociedad solicitante</span><select name="sociedad" aria-labelledby="filtro-informe-sociedad">
          <option value="*"${sociedad === '*' ? ' selected' : ''}>Todas las sociedades</option>
          <option value=""${sociedad === '' ? ' selected' : ''}>Sin sociedad asignada</option>
          ${opcionesSociedad(sociedad, sociedadesRegistradas)}
        </select></label>
        <label><span id="filtro-informe-etapa">Etapa</span><select name="etapa" aria-labelledby="filtro-informe-etapa"><option value="">Todas las etapas del informe</option>
          ${L.ETAPAS_INFORME.map((id) => `<option value="${id}"${id === etapaFiltro ? ' selected' : ''}>${esc(nombreEtapaInforme(id))}</option>`).join('')}
        </select></label>
        <label class="informe-notas-control"><input name="notas" type="checkbox"${notas ? ' checked' : ''}> Incluir notas internas</label>
      </form>
      <button class="btn primario" data-imprimir-informe>${ico('print', 'peq')}Imprimir / Guardar PDF</button>
    </div>
    <article class="informe-documento" id="informe-documento" aria-label="Informe de dirección"></article>`;
  const filtros = $('.informe-filtros');
  filtros.addEventListener('submit', (e) => e.preventDefault());
  filtros.addEventListener('change', () => {
    filtrosInforme.sociedad = filtros.elements.sociedad.value;
    filtrosInforme.etapa = filtros.elements.etapa.value;
    filtrosInforme.notas = filtros.elements.notas.checked;
    pintarInforme();
  });
  pintarInforme();
}

function pintarInforme() {
  const { sociedad, etapa: etapaFiltro, notas } = filtrosInforme;
  const informe = L.informeDireccion(CONV, S.items, {
    hoy: HOY, diasPronto: CFG.diasPronto, etapa: etapaFiltro, sociedad: sociedad === '*' ? null : sociedad, checklist: CFG.checklist,
  });
  const { grupos, total, vencePronto, vencidas, importe, conImporte, sinFicha } = informe;
  const ultima = P.ejecuciones[P.ejecuciones.length - 1];
  const partida = (label, valor, texto, color) => `<div class="informe-kpi" style="--c:var(${color})"><span>${label}</span><strong>${esc(valor)}</strong><small>${texto}</small></div>`;
  $('#informe-documento').innerHTML = `
    <header class="informe-cab">
      <p class="informe-marca">${ico('target')}${esc(CFG.cliente || CFG.producto)}</p>
      <h2>Informe de dirección</h2>
      <p>Cartera de subvenciones · ${esc(L.fechaLarga(HOY))}</p>
      <div class="informe-alcance"><span>${esc(sociedad === '*' ? 'Todas las sociedades' : sociedad || 'Sin sociedad asignada')}</span><span>${esc(etapaFiltro ? nombreEtapaInforme(etapaFiltro) : 'En estudio, en proceso y presentadas')}</span></div>
    </header>
    <div class="informe-resumen" aria-label="Resumen ejecutivo">
      ${partida('Convocatorias', total, 'En el alcance del informe', '--accent')}
      ${partida('Vencen pronto', vencePronto, `${CFG.diasPronto} días naturales o menos`, '--warn')}
      ${partida('Plazos vencidos', vencidas, 'En estudio o en proceso', '--bad')}
      ${partida('Importe solicitado', conImporte ? eurosInforme.format(importe) : '—', `${conImporte} de ${total} con importe registrado`, '--ok')}
    </div>
    ${total ? '<p class="meta informe-criterio">Los avisos de plazo cuentan cada convocatoria en estudio o en proceso una sola vez, según su primera fecha límite interna u oficial.</p>' : ''}
    ${sinFicha ? `<div class="aviso info">${ico('info')}<div>Sin ficha en el catálogo actual: ${sinFicha} ${sinFicha === 1 ? 'convocatoria' : 'convocatorias'}. El informe muestra sus datos de seguimiento.</div></div>` : ''}
    ${total ? grupos.map(({ id, filas }) => `<section class="informe-grupo" style="--c:var(${COLOR_ETAPA[id]})">
      <h3>${esc(nombreEtapaInforme(id))} <span>${filas.length}</span></h3>
      ${filas.length ? filas.map((fila) => detalleInforme(fila, notas)).join('') : '<p class="meta">Sin convocatorias en esta etapa.</p>'}
    </section>`).join('') : `<div class="informe-vacio vacio">${ico('file')}<p><b>Sin convocatorias en este informe</b><br>Revise los filtros o añada convocatorias al seguimiento.</p></div>`}
    <footer class="informe-pie">Fuente de las convocatorias: BDNS (IGAE)${ultima ? ' · Última consulta ' + esc(fechaHora(ultima.fecha)) + (ultima.resultado !== 'ok' ? ' (con error)' : '') : ''}. Los datos de gestión proceden del seguimiento de este navegador.</footer>`;
}

function detalleInforme({ codigo, convocatoria: c, item, dias, solicitado, documentos }, notas) {
  const campo = (etiqueta, valor) => `<div><dt>${etiqueta}</dt><dd>${esc(valor || '—')}</dd></div>`;
  const titulo = c ? esc(c.titulo) : 'Convocatoria sin ficha disponible';
  const urlFicha = '#/seguimiento?' + new URLSearchParams({ informe: '1', c: codigo });
  const urgencia = dias < 0 ? '<span class="urg critica">Plazo vencido</span>'
    : dias === 0 ? '<span class="urg critica">Vence hoy</span>'
    : dias <= CFG.diasPronto ? `<span class="urg pronto">Vence en ${dias} ${dias === 1 ? 'día' : 'días'}</span>` : '';
  return `<div class="informe-ficha">
    <div class="informe-ficha-cab"><span class="meta">BDNS ${esc(codigo)}${c ? ' · ' + esc(nombreOrg(c)) : ''}</span>${urgencia}</div>
    <h4>${c ? `<a href="${esc(urlFicha)}">${titulo}</a>` : titulo}</h4>
    <dl>
      ${campo('Sociedad solicitante', item.sociedad || 'Sin asignar')}
      ${campo('Responsable', item.responsable || 'Sin asignar')}
      ${campo('Prioridad', L.PRIORIDADES[item.prioridad])}
      ${campo('Límite interno', L.fecha(item.limite))}
      ${campo('Cierre oficial', L.fecha(c?.fin))}
      ${campo('Importe solicitado', solicitado == null ? 'Sin registrar' : eurosInforme.format(solicitado))}
      ${campo('Documentación', documentos.total ? documentos.hechos + ' de ' + documentos.total + ' tareas' : '')}
      ${campo('Encaje en el radar', c && L.RESULTADOS[c.resultado]?.nombre)}
      ${campo('Encaje posible por sociedad', c?.empresas.join(', '))}
    </dl>
    ${notas && item.notas ? `<div class="informe-nota"><b>Notas internas</b><p>${esc(item.notas)}</p></div>` : ''}
  </div>`;
}

// ---------- CALENDARIO
function vCalendario(p) {
  const m = /^\d{4}-\d{2}$/.test(p.get('m') || '') ? p.get('m') : HOY.slice(0, 7);
  const anio = +m.slice(0, 4), mes0 = +m.slice(5, 7) - 1;
  const evs = L.eventos(CONV, S);
  const sem = L.rejillaMes(anio, mes0, evs);
  const mesDe = (d) => { const x = new Date(Date.UTC(anio, mes0 + d, 1)); return x.toISOString().slice(0, 7); };
  const proximos = evs.filter((e) => e.fecha >= HOY && e.fecha <= L.sumarDias(HOY, 60));
  const etiquetaEv = { cierre: 'Cierra', apertura: 'Abre', interno: 'Límite interno' };
  $('#vista').innerHTML = `
  <div class="titular"><div><h2>Calendario</h2><p>Cierres y aperturas de las convocatorias vivas, y las fechas límite internas de su seguimiento.</p></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primario" data-ics="vivas">${ico('download', 'peq')}Todas las vivas (.ics)</button><button class="btn" data-ics="seguimiento">${ico('download', 'peq')}Solo mi seguimiento (.ics)</button></div></div>
  <div class="cal-env"><div class="panel pad">
    <div class="cal-cab"><button class="icono-btn" data-ir="calendario" data-q="m=${mesDe(-1)}" aria-label="Mes anterior">${ico('left')}</button><h3>${L.nombreMes(mes0)} ${anio}</h3><button class="icono-btn" data-ir="calendario" data-q="m=${mesDe(1)}" aria-label="Mes siguiente">${ico('right')}</button><button class="btn peq" data-ir="calendario" data-q="">Hoy</button><span class="esp" style="flex:1"></span>
      <div class="leyenda" style="margin:0"><span><i style="--c:var(--bad)"></i>Cierre</span><span><i style="--c:var(--ok)"></i>Apertura</span><span><i style="--c:var(--n-otros)"></i>Límite interno</span></div></div>
    <div class="mes">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<div class="dsem">${d}</div>`).join('')}
      ${sem.flat().map((d) => `<div class="dia${d.delMes ? '' : ' fuera'}${d.fecha === HOY ? ' hoy' : ''}"><span class="nd">${Number(d.fecha.slice(8, 10))}</span>
        ${d.eventos.slice(0, 3).map((e) => `<button class="ev ${e.tipo}" data-abrir="${esc(e.codigo)}" title="${esc(etiquetaEv[e.tipo] + ': ' + e.titulo)}">${esc(etiquetaEv[e.tipo])} · ${esc(corto(e.titulo, 40))}</button>`).join('')}
        ${d.eventos.length > 3 ? `<span class="meta">+${d.eventos.length - 3} más</span>` : ''}</div>`).join('')}
    </div></div>
    <div class="panel"><div class="seccion-tit" style="margin:14px 16px 4px"><h3>Próximos 60 días</h3><span class="meta">${proximos.length} fechas</span></div>
      ${proximos.length ? `<ul class="agenda">${proximos.map((e) => `<li data-abrir="${esc(e.codigo)}"><div class="ag-fecha">${esc(L.fechaLarga(e.fecha))} · <span class="ev ${e.tipo}" style="display:inline;padding:1px 6px">${esc(etiquetaEv[e.tipo])}</span></div><div class="li-tit">${esc(e.titulo)}</div><div class="li-sub">${esc(nombreOrg(e.c))}</div></li>`).join('')}</ul>` : '<div class="vacio">Sin fechas en los próximos 60 días.</div>'}
    </div></div>
  <p class="meta" style="margin-top:12px">El archivo .ics se abre con Outlook, Google Calendar o el calendario de Apple. Cada cierre lleva un aviso tres días antes.</p>
  ${pieFuente()}`;
}

// ---------- ANÁLISIS
function cargarPlotly() {
  if (window.Plotly) return Promise.resolve();
  return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'plotly.min.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
}
function vAnalisis() {
  const noDesc = CONV.filter((c) => c.resultado !== 'DESCARTADA');
  const conPlazo = noDesc.filter((c) => c.inicio && c.fin && c.fin > c.inicio);
  const plazoMedio = conPlazo.length ? Math.round(conPlazo.reduce((s, c) => s + L.diasEntre(c.inicio, c.fin), 0) / conPlazo.length) : null;
  const vivas = CONV.filter(L.esViva);
  const pctMin = noDesc.length ? Math.round((noDesc.filter((c) => c.minimis).length / noDesc.length) * 100) : 0;
  const tile = (t, v, pie) => `<div class="kpi" style="cursor:default"><div class="k-cab">${esc(t)}</div><div class="k-num">${v}</div><div class="k-pie">${esc(pie)}</div></div>`;
  $('#vista').innerHTML = `
  <div class="titular"><div><h2>Análisis</h2><p>Qué publica cada organismo, qué parte interesa al grupo y cómo evoluciona, desde el ${esc(L.fecha(P.resumen.desde))}.</p></div></div>
  <div class="kpis analisis-kpis">
    ${tile('Publicadas en España', L.num(P.publicadas), 'en la BDNS en el periodo')}
    ${tile('De organismos vigilados', L.num(CONV.length), Math.round((CONV.length / Math.max(1, P.publicadas)) * 1000) / 10 + ' % del total')}
    ${tile('Dirigidas a empresas', L.num(noDesc.length), 'no descartadas en el primer filtro')}
    ${tile('Plazo medio de solicitud', plazoMedio != null ? plazoMedio + ' días' : 'n. d.', 'de las dirigidas a empresas')}
    ${tile('De mínimis', pctMin + ' %', 'de las dirigidas a empresas')}
    ${tile('Vivas que interesan', L.num(vivas.length), 'encajan o dudosas, con plazo vivo')}
  </div>
  <div class="graficos">
    <div class="panel ancho"><h4>Convocatorias dirigidas a empresas por semana</h4><p class="meta">Organismos vigilados, por resultado y semana de registro en la BDNS. Las descartadas (${L.num(CONV.length - noDesc.length)}) no se dibujan.</p><div class="g" id="g-semanas"></div></div>
    <div class="panel"><h4>Organismos con más oportunidades</h4><p class="meta">Encajan o dudosas, todo el periodo. Diez primeros.</p><div class="g" id="g-org"></div></div>
    <div class="panel"><h4>Por nivel de la administración</h4><p class="meta">Dirigidas a empresas, por resultado.</p><div class="g" id="g-nivel"></div></div>
    <div class="panel"><h4>Temas de interés</h4><p class="meta">Dirigidas a empresas que mencionan cada tema en el título o la finalidad.</p><div class="g" id="g-temas"></div></div>
    <div class="panel"><h4>Presupuesto de las vivas por organismo</h4><p class="meta">Suma del presupuesto total de cada convocatoria viva que encaja o es dudosa.</p><div class="g" id="g-presu"></div></div>
  </div>
  ${pieFuente()}`;
  cargarPlotly().then(dibujar).catch(() => $$('.g').forEach((g) => { g.innerHTML = '<p class="vacio">No se ha podido cargar la librería de gráficos.</p>'; }));
}
function dibujar() {
  const base = (extra) => Object.assign({
    paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)', font: { family: 'Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif', size: 12.5, color: css('--text-2') },
    margin: { l: 44, r: 16, t: 8, b: 36 }, hoverlabel: { bgcolor: css('--surface'), bordercolor: css('--border'), font: { color: css('--text') } },
    xaxis: { gridcolor: css('--grid'), zeroline: false, automargin: true }, yaxis: { gridcolor: css('--grid'), zeroline: false, automargin: true },
    legend: { orientation: 'h', y: -0.18, x: 0 }, bargap: 0.28, separators: ',.',
  }, extra || {});
  const CFGP = { displaylogo: false, responsive: true, modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d', 'toImage'] };
  const COL = { ENCAJA: '--r-encaja', DUDOSA: '--r-dudosa', NO_ENCAJA: '--r-no' };
  const noDesc = CONV.filter((c) => c.resultado !== 'DESCARTADA');
  const lunes = (iso) => L.sumarDias(iso, -((new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7));
  const semanas = [...new Set(CONV.filter((c) => c.registrada).map((c) => lunes(c.registrada)))].sort();
  Plotly.react('g-semanas', ['ENCAJA', 'DUDOSA', 'NO_ENCAJA'].map((r) => ({ type: 'bar', name: L.RESULTADOS[r].nombre, x: semanas, marker: { color: css(COL[r]), line: { color: css('--surface'), width: 1 } },
    y: semanas.map((s) => noDesc.filter((c) => c.resultado === r && lunes(c.registrada) === s).length), hovertemplate: 'Semana del %{x|%d/%m/%Y}<br>' + L.RESULTADOS[r].nombre + ': %{y}<extra></extra>' })),
  base({ barmode: 'stack', xaxis: { type: 'date', tickformat: '%d %b', gridcolor: 'rgba(0,0,0,0)' }, yaxis: { gridcolor: css('--grid'), rangemode: 'tozero', tickformat: 'd' } }), CFGP);
  const cuenta = {};
  for (const c of CONV) if (c.resultado === 'ENCAJA' || c.resultado === 'DUDOSA') { const k = nombreOrg(c); cuenta[k] = cuenta[k] || { ENCAJA: 0, DUDOSA: 0 }; cuenta[k][c.resultado]++; }
  const top = Object.keys(cuenta).sort((a, b) => cuenta[a].ENCAJA + cuenta[a].DUDOSA - cuenta[b].ENCAJA - cuenta[b].DUDOSA).slice(-10);
  Plotly.react('g-org', ['ENCAJA', 'DUDOSA'].map((r) => ({ type: 'bar', orientation: 'h', name: L.RESULTADOS[r].nombre, y: top.map((t) => corto(t, 38)), x: top.map((t) => cuenta[t][r]), customdata: top,
    marker: { color: css(COL[r]), line: { color: css('--surface'), width: 1 } }, hovertemplate: '%{customdata}<br>' + L.RESULTADOS[r].nombre + ': %{x}<extra></extra>' })), base({ barmode: 'stack', xaxis: { gridcolor: css('--grid'), dtick: 1 } }), CFGP);
  const niveles = Object.keys(L.NIVELES);
  Plotly.react('g-nivel', ['ENCAJA', 'DUDOSA', 'NO_ENCAJA'].map((r) => ({ type: 'bar', name: L.RESULTADOS[r].nombre, x: niveles.map((n) => L.NIVELES[n]), y: niveles.map((n) => noDesc.filter((c) => NIV(c) === n && c.resultado === r).length),
    marker: { color: css(COL[r]), line: { color: css('--surface'), width: 1 } }, hovertemplate: '%{x} · ' + L.RESULTADOS[r].nombre + ': %{y}<extra></extra>' })), base({ barmode: 'stack' }), CFGP);
  const tc = {}; for (const c of noDesc) for (const t of c.temas) tc[t] = (tc[t] || 0) + 1;
  const temas = Object.keys(tc).sort((a, b) => tc[a] - tc[b]).slice(-12);
  if (temas.length) Plotly.react('g-temas', [{ type: 'bar', orientation: 'h', y: temas, x: temas.map((t) => tc[t]), marker: { color: css('--accent') }, hovertemplate: '%{y}: %{x}<extra></extra>' }], base({ showlegend: false, xaxis: { gridcolor: css('--grid'), dtick: 1 } }), CFGP);
  else $('#g-temas').innerHTML = '<p class="vacio">Ninguna convocatoria menciona los temas de interés.</p>';
  const pz = {}; for (const c of CONV.filter(L.esViva)) { const k = nombreOrg(c); pz[k] = (pz[k] || 0) + (c.presupuesto || 0); }
  const tp = Object.keys(pz).filter((k) => pz[k] > 0).sort((a, b) => pz[a] - pz[b]).slice(-10);
  if (tp.length) Plotly.react('g-presu', [{ type: 'bar', orientation: 'h', y: tp.map((t) => corto(t, 38)), x: tp.map((t) => pz[t]), customdata: tp.map((t) => [t, L.euros(pz[t])]), marker: { color: css('--text') },
    hovertemplate: '%{customdata[0]}<br>%{customdata[1]}<extra></extra>' }], base({ showlegend: false, xaxis: { gridcolor: css('--grid'), tickformat: '~s', ticksuffix: ' €' } }), CFGP);
  else $('#g-presu').innerHTML = '<p class="vacio">Las convocatorias vivas no indican presupuesto.</p>';
  $('#g-org').on && $('#g-org').on('plotly_click', (e) => { const org = e.points[0].customdata; ir('explorar', 'q=' + encodeURIComponent(org) + '&res=ENCAJA,DUDOSA&plz=ABIERTO,PENDIENTE,SIN_FECHA,CERRADO'); });
  $('#g-temas').on && $('#g-temas').on('plotly_click', (e) => ir('explorar', 'tema=' + encodeURIComponent(e.points[0].y) + '&res=ENCAJA,DUDOSA,NO_ENCAJA&plz=ABIERTO,PENDIENTE,SIN_FECHA,CERRADO'));
}

// ---------- PERFIL
function vPerfil() {
  const o = P.organismos;
  const cap = (s) => s.toLowerCase().replace(/(^|[\s(,/-])\S/g, (x) => x.toUpperCase());
  $('#vista').innerHTML = `
  <div class="titular"><div><h2>Perfil y reglas</h2><p>Con qué datos compara el radar cada convocatoria y cómo decide. Sin inteligencia artificial: reglas fijas, siempre con su motivo.</p></div></div>
  ${P.empresas.some((e) => !e.validado) ? `<div class="aviso info">${ico('info')}<div><b>Perfil pendiente de validar.</b> Los CNAE se han deducido de fuentes públicas y falta confirmar el tamaño. Con el tamaño confirmado, las convocatorias solo para pymes dejan de ser «dudosas».</div></div>` : ''}
  <div class="panel tabla-env"><table class="tabla"><thead><tr><th>Sociedad</th><th>Actividad (CNAE)</th><th>Tamaño</th><th>Validado</th></tr></thead><tbody>
    ${P.empresas.map((e) => `<tr><td><b>${esc(e.clave)}</b><div class="meta">${esc(e.nombre)}</div></td><td>${esc(e.cnae)}</td><td>${e.tamano === 'PENDIENTE' ? '<span class="urg pronto">Pendiente</span>' : esc(e.tamano === 'PYME' ? 'Pyme' : 'Gran empresa')}</td><td>${e.validado ? '<span class="urg normal">Sí</span>' : '<span class="urg sinfecha">No</span>'}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="dos" style="margin-top:16px">
    <div class="panel pad"><h3 style="margin-top:0">Cómo decide</h3><ol style="padding-left:18px;margin:0;display:flex;flex-direction:column;gap:8px">
      <li><b>Organismo.</b> ${esc([o.estado ? 'Administración General del Estado (ministerios, CDTI, IDAE…)' : '', o.comunidades.length ? 'comunidad autónoma: ' + o.comunidades.map(cap).join(', ') : '', o.locales.length ? 'entidades locales: ' + o.locales.map(cap).join(', ') : ''].filter(Boolean).join('; '))}.</li>
      <li><b>Primer filtro.</b> Se descartan las nominativas, las que no se dirigen a empresas y las de plazo ya cerrado.</li>
      <li><b>Comparación con cada sociedad:</b> tipo de beneficiario, región, sector (CNAE), tamaño y temas excluidos.</li>
      <li><b>Resultado:</b> ${etqRes('ENCAJA')} si todo cuadra, ${etqRes('DUDOSA')} si falta un dato (de la empresa o de la BDNS), ${etqRes('NO_ENCAJA')} si algo lo impide y ${etqRes('DESCARTADA')} si cae en el primer filtro.</li>
      <li><b>Cada día laborable</b> se leen los últimos 7 días de la BDNS y se revisan las que estaban pendientes de fecha.</li></ol></div>
    <div class="panel pad"><h3 style="margin-top:0">Temas de interés</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${P.temas.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
      <h3>Se adapta a cada cliente</h3><p class="meta" style="font-size:13px">Sociedades (CNAE, tamaño, regiones), organismos vigilados, temas, etapas del seguimiento y lista de documentación se definen en la configuración del cliente, sin tocar la aplicación.</p></div>
  </div>
  ${pieFuente()}`;
}

// ---------- ESTADO
function vEstado() {
  const tam = new Blob([localStorage.getItem(CLAVE) || '']).size;
  $('#vista').innerHTML = `
  <div class="titular"><div><h2>Estado y fuente</h2><p>Cuándo se actualizó, qué se leyó y de dónde salen los datos.</p></div><a class="btn" href="${esc(P.repo.url + '/actions/workflows/' + P.repo.workflow)}" target="_blank" rel="noopener">${ico('external', 'peq')}Lanzar actualización</a></div>
  ${avisosGenerales()}
  <div class="panel tabla-env" style="max-height:420px"><table class="tabla"><thead><tr><th>Fecha</th><th>Resultado</th><th class="num">Leídas en la BDNS</th><th class="num">Nuevas vigiladas</th><th class="num">Revisadas</th><th class="num">Avisos</th><th>Detalle</th></tr></thead><tbody>
    ${P.ejecuciones.slice().reverse().slice(0, 60).map((e) => `<tr><td>${esc(fechaHora(e.fecha))}</td><td>${e.resultado === 'ok' ? '<span class="urg normal">Correcta</span>' : '<span class="urg critica">Error</span>'}</td><td class="num">${L.num(e.leidas)}</td><td class="num">${L.num(e.nuevasAmbito)}</td><td class="num">${L.num(e.revisadas)}</td><td class="num">${L.num(e.avisos)}</td><td>${esc(e.mensaje)}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="dos" style="margin-top:16px">
    <div class="panel pad"><h3 style="margin-top:0">Fuente de los datos</h3><p>${esc(P.fuente.cita)}. Portal: <a href="${esc(P.fuente.portal)}" target="_blank" rel="noopener">infosubvenciones.es</a>.</p>
      <p class="meta" style="font-size:13px">La BDNS permite reutilizar sus datos, también con fines comerciales, citando la fuente y la fecha de actualización, sin alterar su sentido y sin sugerir que la Intervención General patrocina el servicio (<a href="${esc(P.fuente.avisoLegal)}" target="_blank" rel="noopener">aviso legal</a>). Este radar solo usa convocatorias, que no contienen datos personales.</p></div>
    <div class="panel pad"><h3 style="margin-top:0">Sus datos en este navegador</h3><p>${Object.keys(S.items).length} convocatorias en seguimiento · ${L.num(tam / 1024)} KB. No salen de este equipo.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-exportar>${ico('download', 'peq')}Copia de seguridad</button><button class="btn" data-importar>${ico('upload', 'peq')}Importar copia</button><button class="btn" data-borrar-todo style="color:var(--bad)">${ico('trash', 'peq')}Borrar mis datos</button></div></div>
  </div>
  <p class="meta" style="margin-top:14px">${esc(CFG.producto)} · versión ${esc(P.version)} · generado el ${esc(fechaHora(P.generado))}.</p>`;
}

// ---------- novedades y paleta
function novedadesActuales() { return L.novedades(CONV, S.visitaAnterior || L.sumarDias(HOY, -7)); }
function pintarNovedades() {
  const nov = L.ordenar(novedadesActuales(), 'cierre', true);
  $('#pop-novedades').innerHTML = `<div class="pop-cab"><b>Novedades ${S.visitaAnterior ? 'desde su última visita' : 'de los últimos 7 días'}</b>${nov.length ? '<button class="btn peq" data-vistas>Marcar como vistas</button>' : ''}</div>
    ${nov.length ? `<ul>${nov.map((c) => `<li data-abrir="${esc(c.codigo)}"><div style="display:flex;gap:8px;align-items:center;margin-bottom:3px">${etqRes(c.resultado)}${urgChip(c)}</div><div class="li-tit">${esc(c.titulo)}</div><div class="li-sub">${esc(nombreOrg(c))}</div></li>`).join('')}</ul>` : '<div class="vacio">No hay novedades. Le avisaremos aquí cuando aparezca algo que encaje.</div>'}`;
}
const COMANDOS = [
  ['Ir a Inicio', () => ir('inicio')], ['Ir a Oportunidades', () => ir('explorar')], ['Ir a Seguimiento', () => ir('seguimiento')], ['Ir al Calendario', () => ir('calendario')],
  ['Ir a Análisis', () => ir('analisis')], ['Ver perfil y reglas', () => ir('perfil')], ['Ver estado y fuente', () => ir('estado')],
  ['Exportar plazos al calendario (.ics)', () => exportarIcs('vivas')], ['Cambiar entre modo claro y oscuro', () => cambiarTema()],
];
let selPaleta = 0, resPaleta = [];
function abrirPaleta() { $('#paleta').classList.add('on'); $('#paleta-q').value = ''; pintarPaleta(); setTimeout(() => $('#paleta-q').focus(), 10); }
function cerrarPaleta() { $('#paleta').classList.remove('on'); }
function pintarPaleta() {
  const q = L.normalizar($('#paleta-q').value.trim());
  const convs = (q ? CONV.filter((c) => L.normalizar(c.codigo + ' ' + c.titulo + ' ' + nombreOrg(c) + ' ' + c.temas.join(' ')).includes(q)) : CONV.filter(L.esViva))
    .sort((a, b) => (L.esViva(b) ? 1 : 0) - (L.esViva(a) ? 1 : 0)).slice(0, 8);
  const cmds = COMANDOS.filter(([t]) => !q || L.normalizar(t).includes(q)).slice(0, q ? 4 : 9);
  resPaleta = convs.map((c) => ({ html: `${avatar(c)}<span class="t">${esc(c.titulo)}</span><span class="grupo">${esc(L.RESULTADOS[c.resultado].nombre)} · ${esc(L.textoPlazo(c, HOY))}</span>`, hacer: () => cambiarParam('c', c.codigo) }))
    .concat(cmds.map(([t, f]) => ({ html: `${ico('right')}<span class="t">${esc(t)}</span><span class="grupo">Acción</span>`, hacer: f })));
  selPaleta = Math.min(selPaleta, Math.max(0, resPaleta.length - 1));
  $('#paleta-res').innerHTML = resPaleta.map((r, i) => `<li data-i="${i}" class="${i === selPaleta ? 'sel' : ''}">${r.html}</li>`).join('') || '<li class="meta">Sin resultados</li>';
}

// ---------- exportaciones
function descargar(nombre, contenido, tipo) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenido], { type: tipo })); a.download = nombre;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function listaPara(que) {
  if (que === 'filtradas') return filtradas();
  if (que === 'seguimiento') return CONV.filter((c) => enSeg(c.codigo));
  return CONV.filter(L.esViva);
}
function exportarIcs(que, codigo) {
  const lista = codigo ? CONV.filter((c) => c.codigo === codigo) : listaPara(que);
  const evs = codigo ? L.eventos(lista, { items: { [codigo]: S.items[codigo] || { limite: '' } } }) : L.eventos(lista, que === 'seguimiento' ? S : { items: {} });
  if (!evs.length) { tostada('No hay fechas que exportar'); return; }
  descargar((codigo ? 'convocatoria-' + codigo : 'plazos-' + que + '-' + HOY) + '.ics', L.ics(evs, new Date().toISOString(), CFG.producto), 'text/calendar;charset=utf-8');
  tostada(evs.length + (evs.length === 1 ? ' fecha exportada' : ' fechas exportadas') + ': abra el archivo para añadirlas a su calendario');
}
function exportarCsv(que) {
  const lista = listaPara(que);
  descargar('convocatorias-' + que + '-' + HOY + '.csv', L.csv(L.filasCsv(lista, S, CFG.etapas)), 'text/csv;charset=utf-8');
  tostada(lista.length + ' convocatorias exportadas a CSV (se abre con Excel)');
}
function copiaSeguridad() { descargar('radar-seguimiento-' + HOY + '.json', JSON.stringify(S, null, 2), 'application/json'); tostada('Copia descargada: guárdela para restaurar el seguimiento o llevarlo a otro equipo'); }

// ---------- tema, avisos
function cambiarTema() {
  const nuevo = document.documentElement.dataset.radarTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.radarTheme = nuevo;
  $('meta[name="theme-color"]').content = nuevo === 'dark' ? '#0b101b' : '#ffffff';
  try { localStorage.setItem(CLAVE_TEMA, nuevo); } catch { /* el tema sigue activo en esta página */ }
  iconoTema();
  if (ruta().vista === 'analisis' && window.Plotly) dibujar();
}
function iconoTema() { $('#b-tema').innerHTML = ico(document.documentElement.dataset.radarTheme === 'dark' ? 'sun' : 'moon'); }
function tostada(msg, accion, fn) {
  const t = document.createElement('div'); t.className = 'tostada';
  t.innerHTML = `${ico('check', 'peq')}<span>${esc(msg)}</span>${accion ? `<button class="btn peq">${esc(accion)}</button>` : ''}`;
  if (accion) t.querySelector('button').addEventListener('click', () => { fn(); t.remove(); });
  $('#tostadas').appendChild(t); setTimeout(() => t.remove(), accion ? 6000 : 3500);
}

// ---------- eventos globales
document.addEventListener('click', (e) => {
  const vf = e.target.closest('[data-ver-filtros]');
  if (vf) { const on = $('#facetas').classList.toggle('abierto'); vf.setAttribute('aria-expanded', on ? 'true' : 'false'); return; }
  const t = e.target.closest('button, a, [data-abrir], li[data-i]');
  if (!t) return;
  const d = t.dataset;
  if (d.navFicha !== undefined) { if (d.navFicha) cambiarParam('c', d.navFicha); return; }
  if (d.seguir) { e.stopPropagation(); enSeg(d.seguir) ? dejarDeSeguir(d.seguir) : seguir(d.seguir); return; }
  if (d.dejar) { dejarDeSeguir(d.dejar); return; }
  if (d.ir) { ir(d.ir, d.q || ''); return; }
  if (d.cerrar !== undefined) { cerrarFicha(); return; }
  if (d.ics) { exportarIcs(d.ics); return; }
  if (d.icsUna) { exportarIcs(null, d.icsUna); return; }
  if (d.csv) { exportarCsv(d.csv); return; }
  if (d.imprimirInforme !== undefined) { window.print(); return; }
  if (d.copiar) { const c = CONV.find((x) => x.codigo === d.copiar); navigator.clipboard.writeText(L.resumenTexto(Object.assign({}, fichas.get(d.copiar) || {}, c), HOY)).then(() => tostada('Resumen copiado'), () => tostada('No se ha podido copiar')); return; }
  if (d.imprimir !== undefined) { document.body.classList.add('imprime-ficha'); window.print(); setTimeout(() => document.body.classList.remove('imprime-ficha'), 500); return; }
  if (d.exportar !== undefined) { copiaSeguridad(); return; }
  if (d.importar !== undefined) { $('#importar').click(); return; }
  if (d.borrarTodo !== undefined) { if (confirm('¿Borrar todo el seguimiento guardado en este navegador? No se puede deshacer (descargue antes una copia si la necesita).')) { S = L.estadoVacio(); guardar(); refrescar(); tostada('Datos borrados de este navegador'); } return; }
  if (d.vistas !== undefined) { S.visitaAnterior = new Date().toISOString(); guardar(); pintarNovedades(); return; }
  if (d.restablecer !== undefined) { F = L.FILTROS_INICIALES(); const q = $('#q'); if (q) q.value = ''; aplicarFiltros(); return; }
  if (d.quitar) { const b = L.FILTROS_INICIALES(); F[d.quitar] = b[d.quitar]; if (d.quitar === 'q') $('#q').value = ''; aplicarFiltros(); return; }
  if (d.mas !== undefined) { limite += 60; pintarResultados(); return; }
  if (d.ordenar) { if (F.orden === d.ordenar) F.asc = !F.asc; else { F.orden = d.ordenar; F.asc = !['registrada', 'presupuesto'].includes(F.orden); } const o = $('#orden'); if (o) o.value = F.orden; aplicarFiltros(); return; }
  if (d.etapa) { const k = $('#cajon').dataset.k; if (S.items[k]) { S.items[k].etapa = d.etapa; S.items[k].actualizado = new Date().toISOString(); guardar(); refrescar(); } return; }
  if (d.borrarPropio) { const k = $('#cajon').dataset.k; S.items[k].propios.splice(+d.borrarPropio, 1); S.items[k].actualizado = new Date().toISOString(); guardar(); pintarFicha(CONV.find((x) => x.codigo === k), fichas.get(k), true); return; }
  if (t.matches('li[data-i]')) { const r = resPaleta[+d.i]; cerrarPaleta(); if (r) r.hacer(); return; }
  if (d.abrir && !e.target.closest('a[href]')) { $('#pop-novedades').classList.remove('on'); cambiarParam('c', d.abrir); }
});
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrirPaleta(); return; }
  if (e.key === 'Escape') { if ($('#paleta').classList.contains('on')) cerrarPaleta(); else if ($('#pop-novedades').classList.contains('on')) $('#pop-novedades').classList.remove('on'); else cerrarFicha(); return; }
  if ($('#paleta').classList.contains('on')) {
    if (e.key === 'ArrowDown') { selPaleta = Math.min(selPaleta + 1, resPaleta.length - 1); pintarPaleta(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { selPaleta = Math.max(selPaleta - 1, 0); pintarPaleta(); e.preventDefault(); }
    if (e.key === 'Enter') { const r = resPaleta[selPaleta]; cerrarPaleta(); if (r) r.hacer(); e.preventDefault(); }
    return;
  }
  if (e.key === 'Enter' && e.target.matches('[data-abrir][tabindex]')) cambiarParam('c', e.target.dataset.abrir);
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && $('#cajon').classList.contains('on') && !e.target.matches('input, textarea, select')) { e.preventDefault(); pasarFicha(e.key === 'ArrowLeft' ? -1 : 1); return; }
  if (e.key === '/' && !e.target.matches('input, textarea, select')) { const q = $('#q'); if (q) { e.preventDefault(); q.focus(); } else { e.preventDefault(); abrirPaleta(); } }
});
// Cambios en «Mi gestión»: se guardan al momento.
document.addEventListener('input', (e) => {
  const caja = e.target.closest('[data-gestion]'); if (!caja) return;
  const k = caja.dataset.gestion; const it = S.items[k]; if (!it) return;
  if (e.target.dataset.campo && e.target.validity.valid) { it[e.target.dataset.campo] = e.target.value; it.actualizado = new Date().toISOString(); guardar(); marcarGuardado(); }
});
document.addEventListener('change', (e) => {
  const caja = e.target.closest('[data-gestion]'); if (!caja) return;
  const k = caja.dataset.gestion; const it = S.items[k]; if (!it) return;
  if (e.target.dataset.check != null) it.hecho[e.target.dataset.check] = e.target.checked;
  else if (e.target.dataset.propio != null) it.propios[+e.target.dataset.propio].ok = e.target.checked;
  else return;
  it.actualizado = new Date().toISOString(); guardar(); pintarFicha(CONV.find((x) => x.codigo === k), fichas.get(k), true);
});
document.addEventListener('submit', (e) => {
  if (!e.target.matches('[data-nuevo-propio]')) return;
  e.preventDefault();
  const k = $('#cajon').dataset.k; const t = e.target.t.value.trim(); if (!t || !S.items[k]) return;
  S.items[k].propios.push({ t, ok: false }); S.items[k].actualizado = new Date().toISOString(); guardar();
  pintarFicha(CONV.find((x) => x.codigo === k), fichas.get(k), true);
});
$('#importar').addEventListener('change', (e) => {
  const f = e.target.files[0]; if (!f) return;
  f.text().then((txt) => { const imp = JSON.parse(txt); if (!imp || !imp.items) throw new Error('formato'); const antes = Object.keys(S.items).length; S = L.fusionarEstado(S, imp); guardar(); refrescar(); tostada('Copia importada: ' + (Object.keys(S.items).length - antes) + ' convocatorias nuevas en el seguimiento'); })
    .catch(() => tostada('El archivo no es una copia válida del seguimiento')).finally(() => { e.target.value = ''; });
});
$('#velo').addEventListener('click', () => cerrarFicha());
$('#paleta').addEventListener('click', (e) => { if (e.target.id === 'paleta') cerrarPaleta(); });
$('#paleta-q').addEventListener('input', () => { selPaleta = 0; pintarPaleta(); });
$('#b-buscar').addEventListener('click', abrirPaleta);
$('#b-tema').addEventListener('click', cambiarTema);
$('#b-menu').addEventListener('click', () => $('#lateral').classList.toggle('abierta'));
$('#b-novedades').addEventListener('click', (e) => { e.stopPropagation(); pintarNovedades(); $('#pop-novedades').classList.toggle('on'); });
document.addEventListener('click', (e) => { if (!e.target.closest('#pop-novedades, #b-novedades')) $('#pop-novedades').classList.remove('on'); });
window.addEventListener('hashchange', pintar);
window.addEventListener('storage', (e) => { if (e.key === CLAVE) { S = cargarEstado(); refrescar(); } });
if (/Mac|iPhone|iPad/.test(navigator.platform)) $('#atajo').textContent = '⌘K';
iconoTema();

// ---------- arranque
fetch('datos/panel.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((d) => {
  P = d;
  CFG = Object.assign(CFG, d.cliente || {});
  HOY = hoyMadrid() > d.hoy ? hoyMadrid() : d.hoy;
  CONV = d.convocatorias.map((c) => L.alDia(c, HOY));
  $('#nombre-producto').textContent = CFG.producto; $('#nombre-cliente').textContent = CFG.cliente || '';
  const ahora = new Date().toISOString();
  if (S.ultimaVisita && S.ultimaVisita.slice(0, 10) < ahora.slice(0, 10)) S.visitaAnterior = S.ultimaVisita;
  S.ultimaVisita = ahora; guardar();
  pintar();
}).catch((e) => { $('#vista').innerHTML = `<div class="cargando">${ico('alert')}No se han podido cargar los datos (${esc(e.message)}).</div>`; });
