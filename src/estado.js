// Tablero de salidas y llegadas con efecto de paletas (split-flap).
import { AEROPUERTOS, RUTAS, buscarVuelos, hoyISO, azar } from './datos.js';
import { $, $$, menuMovil, registrarSW, opcionesAeropuertos } from './ui.js';

menuMovil();
registrarSW();

const sel = $('#aeropuerto');
const conVuelos = new Set(RUTAS.flatMap(r => [r[0], r[1]]));
opcionesAeropuertos(sel, { valor: 'CCS' });
[...sel.querySelectorAll('option')].forEach(o => { if (!conVuelos.has(o.value)) o.remove(); });
let modo = 'salidas';

$$('[data-modo]').forEach(b => b.addEventListener('click', () => {
  modo = b.dataset.modo;
  $$('[data-modo]').forEach(x => x.setAttribute('aria-selected', x === b));
  $('#tituloTablero').textContent = modo === 'salidas' ? 'Salidas' : 'Llegadas';
  $('#colCiudad').textContent = modo === 'salidas' ? 'Destino' : 'Origen';
  $('#filas').innerHTML = '';
  pintar();
}));
sel.addEventListener('change', () => { $('#filas').innerHTML = ''; pintar(); });
$('#filtro').addEventListener('input', () => pintar());

function vuelosDe(aero, fecha) {
  const out = [];
  Object.keys(AEROPUERTOS).forEach(otro => {
    if (otro === aero) return;
    const lista = modo === 'salidas' ? buscarVuelos(aero, otro, fecha) : buscarVuelos(otro, aero, fecha);
    out.push(...lista);
  });
  return out;
}

function estado(v, ahora) {
  const hora = modo === 'salidas' ? v.sale : v.llega;
  const t = new Date(`${v.fecha}T${hora}:00`);
  const r = azar(v.id + 'estado')();
  const demora = r < 0.12 ? 20 + Math.round(r * 300) : 0;
  const min = (t - ahora) / 60000 + demora;
  if (r > 0.985) return ['CANCELADO', 'est-can'];
  if (modo === 'llegadas') {
    if (min < -15) return ['ATERRIZÓ', 'est-sal'];
    if (min < 0) return ['EN PLATAFORMA', 'est-ok'];
    if (min < 40) return ['EN APROXIMACIÓN', 'est-emb'];
    return demora ? [`DEMORADO ${demora} MIN`, 'est-dem'] : ['A TIEMPO', 'est-ok'];
  }
  if (min < -5) return ['DESPEGÓ', 'est-sal'];
  if (min < 12) return ['ÚLTIMA LLAMADA', 'est-ult'];
  if (min < 45) return ['EMBARCANDO', 'est-emb'];
  if (demora) return [`DEMORADO ${demora} MIN`, 'est-dem'];
  return min < 120 ? ['A TIEMPO', 'est-ok'] : ['PROGRAMADO', 'est-ok'];
}

function flap(texto, largo) {
  return `<span class="flap" aria-label="${texto}">${texto.padEnd(largo).slice(0, largo).split('').map(c => `<i>${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</span>`;
}

function pintar() {
  const ahora = new Date();
  const aero = sel.value;
  const hoy = hoyISO();
  const d2 = new Date(hoy + 'T12:00:00'); d2.setDate(d2.getDate() + 1);
  let lista = [...vuelosDe(aero, hoy), ...vuelosDe(aero, d2.toISOString().slice(0, 10))];
  lista = lista.filter(v => (new Date(`${v.fecha}T${modo === 'salidas' ? v.sale : v.llega}:00`) - ahora) > -90 * 60000).slice(0, 14);
  const q = $('#filtro').value.trim().toLowerCase();
  if (q) lista = lista.filter(v => (v.numero + AEROPUERTOS[v.destino].ciudad + AEROPUERTOS[v.origen].ciudad).toLowerCase().includes(q));
  const cont = $('#filas');
  if (!lista.length) { cont.innerHTML = '<div class="t-fila" style="color:var(--gris)">No hay vuelos que coincidan.</div>'; return; }
  const previas = new Map($$('.t-fila[data-id]', cont).map(f => [f.dataset.id, f.textContent]));
  cont.innerHTML = lista.map(v => {
    const [est, cls] = estado(v, ahora);
    const ciudad = AEROPUERTOS[modo === 'salidas' ? v.destino : v.origen].ciudad.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
    return `<div class="t-fila ${cls}" role="row" data-id="${v.id}">
      <span role="cell">${flap(modo === 'salidas' ? v.sale : v.llega, 5)}</span>
      <span role="cell">${flap(v.numero, 5)}</span>
      <span role="cell">${flap(ciudad, 13)}</span>
      <span role="cell">${flap(modo === 'salidas' ? v.puerta : '', 3)}</span>
      <span role="cell">${flap(est, 15)}</span></div>`;
  }).join('');
  // animar las paletas de filas nuevas o que cambiaron
  $$('.t-fila[data-id]', cont).forEach(f => {
    if (previas.get(f.dataset.id) === f.textContent) return;
    $$('i', f).forEach((i, k) => { i.style.animationDelay = `${k * 18}ms`; i.classList.add('gira'); });
  });
}

function reloj() {
  const a = new Date();
  $('#reloj').textContent = a.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', hour12: false });
  $('#fechaHoy').textContent = a.toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' });
}
reloj(); setInterval(reloj, 10000);
pintar(); setInterval(pintar, 30000);
