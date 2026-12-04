// Portal de ventas de la aerolínea (demo con datos generados + ventas hechas en este navegador).
import { AEROPUERTOS, AEROLINEAS, RUTAS, buscarVuelos, hoyISO, fechaLarga, fechaCorta, azar } from './datos.js';
import { leerViajes } from './pase.js';
import { $, $$, esc, aviso, dinero, opcionesAeropuertos } from './ui.js';

const HOY = hoyISO();
const sumar = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const NOMBRES = ['Rondón', 'Salazar', 'Guerra', 'Medina', 'Ibarra', 'Rangel', 'Quintero', 'Brito', 'Pérez', 'Marcano', 'Villarroel', 'Hernández', 'Rojas', 'Carrillo', 'Lugo'];
const PILA = ['Andrea', 'Luis', 'María', 'José', 'Carla', 'Pedro', 'Ana', 'Diego', 'Valentina', 'Miguel', 'Daniela', 'Gabriel'];

const selAl = $('#poAerolinea');
selAl.innerHTML = Object.entries(AEROLINEAS).map(([c, a]) => `<option value="${c}">${a.nombre}</option>`).join('');
let AL = 'TP';
selAl.onchange = () => { AL = selAl.value; pintar(); };
$('#poFecha').textContent = fechaLarga(HOY);

function vuelosAl(fecha) {
  return RUTAS.filter(r => r[2] === AL).flatMap(([o, d]) => [...buscarVuelos(o, d, fecha), ...buscarVuelos(d, o, fecha)]).filter(v => v.aerolinea === AL)
    .filter((v, i, a) => a.findIndex(x => x.id === v.id) === i).sort((a, b) => a.sale.localeCompare(b.sale));
}

function ventasDemo() {
  const r = azar(AL + HOY);
  const dias = [];
  for (let i = 13; i >= 0; i--) {
    const f = sumar(HOY, -i);
    const base = AL === 'TP' ? 9200 : AL === 'BC' ? 7400 : 6100;
    const fin = [5, 6].includes(new Date(f + 'T12:00:00').getDay()) ? 1.25 : 1;
    dias.push({ f, monto: Math.round(base * fin * (0.75 + r() * 0.5)), boletos: Math.round(60 * fin * (0.7 + r() * 0.6)) });
  }
  return dias;
}

function ventasLocales() {
  try { return JSON.parse(localStorage.getItem('cabina.ventas') || '[]'); } catch { return []; }
}
function guardarLocales(v) { try { localStorage.setItem('cabina.ventas', JSON.stringify(v)); } catch { /* */ } }

function pagosDemo() {
  const r = azar('pagos' + AL + HOY);
  const metodos = ['pagomovil', 'pagomovil', 'zelle', 'usdt', 'tarjeta', 'pagomovil', 'zelle'];
  return Array.from({ length: 6 }, (_, i) => {
    const m = metodos[Math.floor(r() * metodos.length)];
    return { pnr: Math.floor(r() * 1e9).toString(36).toUpperCase().slice(0, 6).padEnd(6, 'X'), fecha: new Date(Date.now() - r() * 8 * 36e5).toISOString(), vuelo: `${AL}${200 + Math.floor(r() * 600)}`, pax: 1 + Math.floor(r() * 3), total: Math.round(90 + r() * 400), metodo: m, ref: m === 'usdt' ? '0x' + Math.floor(r() * 1e12).toString(16) : String(Math.floor(r() * 1e6)).padStart(6, '0'), estado: i < 3 ? 'por conciliar' : 'aprobado', demo: true };
  });
}
const PAGOS = {};
const pagosDe = al => (PAGOS[al] ||= pagosDemo());

const METODO = { pagomovil: 'Pago Móvil', zelle: 'Zelle', usdt: 'USDT', tarjeta: 'Tarjeta' };

function pintar() {
  $('#poTitulo').textContent = AEROLINEAS[AL].nombre;
  const dias = ventasDemo();
  const locales = ventasLocales();
  const hoy = dias[dias.length - 1];
  const extraHoy = locales.filter(v => v.fecha.slice(0, 10) === HOY).reduce((s, v) => s + v.total, 0);
  hoy.monto += extraHoy;
  const ayer = dias[dias.length - 2];
  const vuelos = [...vuelosAl(HOY), ...vuelosAl(sumar(HOY, 1))];
  const ocup = vuelos.length ? Math.round(vuelos.reduce((s, v) => s + (156 - v.libres) / 156, 0) / vuelos.length * 100) : 0;
  const pagos = [...locales, ...pagosDe(AL)];
  const pend = pagos.filter(p => p.estado === 'por conciliar');
  const cambio = Math.round((hoy.monto - ayer.monto) / ayer.monto * 100);

  $('#poKpis').innerHTML = [
    ['Ventas de hoy', dinero(hoy.monto, 'USD'), `<small class="${cambio >= 0 ? 'sube' : ''}">${cambio >= 0 ? '▲' : '▼'} ${Math.abs(cambio)} % contra ayer</small>`],
    ['Boletos vendidos hoy', hoy.boletos + locales.filter(v => v.fecha.slice(0, 10) === HOY).reduce((s, v) => s + v.pax, 0), '<small>incluye ventas de esta demo</small>'],
    ['Ocupación promedio', `${ocup} %`, `<small>${vuelos.length} vuelos hoy y mañana</small>`],
    ['Pagos por conciliar', pend.length, `<small>${dinero(pend.reduce((s, p) => s + p.total, 0), 'USD')} en espera</small>`],
  ].map(([a, b, c]) => `<div class="kpi"><span>${a}</span><b>${b}</b>${c}</div>`).join('');

  const max = Math.max(...dias.map(d => d.monto));
  $('#poGrafico').innerHTML = dias.map((d, i) => `<div class="barra-d ${i === dias.length - 1 ? 'hoy' : ''}" style="height:${(d.monto / max * 100).toFixed(1)}%"><em>${dinero(d.monto, 'USD')}</em><span>${i % 2 === 1 || i === dias.length - 1 ? fechaCorta(d.f) : ''}</span></div>`).join('');

  const porMetodo = {};
  pagos.forEach(p => { porMetodo[p.metodo] = (porMetodo[p.metodo] || 0) + p.total; });
  const reparto = { pagomovil: 0.46, zelle: 0.27, usdt: 0.12, tarjeta: 0.15 };
  Object.keys(reparto).forEach(k => { porMetodo[k] = (porMetodo[k] || 0) + Math.round(hoy.monto * reparto[k]); });
  const maxM = Math.max(...Object.values(porMetodo));
  $('#poMetodos').innerHTML = Object.entries(porMetodo).sort((a, b) => b[1] - a[1]).map(([m, t]) => `<div class="met"><span>${METODO[m]}</span><span class="pista"><i style="width:${(t / maxM * 100).toFixed(0)}%"></i></span><b>${dinero(t, 'USD')}</b></div>`).join('');

  const verTodos = $('#poVuelos').dataset.todos === '1';
  const mostrados = verTodos ? vuelos : vuelos.slice(0, 12);
  $('#poVuelos').innerHTML = `<table><thead><tr><th>Vuelo</th><th>Ruta</th><th>Fecha</th><th>Sale</th><th>Puerta</th><th>Ocupación</th><th>Ingreso estimado</th></tr></thead><tbody>${mostrados.map(v => {
    const o = 156 - v.libres, pct = Math.round(o / 156 * 100);
    return `<tr class="clic" data-vuelo="${v.id}" tabindex="0"><td><b>${v.numero}</b></td><td>${v.origen} → ${v.destino}</td><td>${fechaCorta(v.fecha)}</td><td>${v.sale}</td><td>${v.puerta}</td>
      <td><span class="ocup"><span class="pista"><i class="${pct > 80 ? 'alta' : ''}" style="width:${pct}%"></i></span>${o}/156</span></td><td>${dinero(o * v.precio * 1.2, 'USD')}</td></tr>`;
  }).join('')}</tbody></table>${vuelos.length > 12 ? `<button class="btn btn-borde btn-chico" id="poMas" style="margin-top:12px">${verTodos ? 'Ver menos' : `Ver los ${vuelos.length} vuelos`}</button>` : ''}`;
  const mas = $('#poMas'); if (mas) mas.onclick = () => { $('#poVuelos').dataset.todos = verTodos ? '0' : '1'; pintar(); };
  $$('[data-vuelo]').forEach(tr => { const abrir = () => manifiesto(vuelos.find(v => v.id === tr.dataset.vuelo)); tr.onclick = abrir; tr.onkeydown = e => { if (e.key === 'Enter') abrir(); }; });

  $('#poPend').textContent = `${pend.length} por conciliar`;
  $('#poPagos').innerHTML = `<table><thead><tr><th>Localizador</th><th>Hora</th><th>Vuelo</th><th>Método</th><th>Referencia</th><th>Monto</th><th>Estado</th><th></th></tr></thead><tbody>${pagos.slice(0, 14).map((p, i) => `<tr>
    <td class="mono">${esc(p.pnr)}</td><td>${new Date(p.fecha).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}</td><td>${esc(p.vuelo)}</td><td>${METODO[p.metodo]}</td><td class="mono" style="font-size:12.5px">${esc(p.ref || '—')}</td><td>${dinero(p.total, 'USD')}</td>
    <td>${p.estado === 'aprobado' ? '<span class="chip ok">Aprobado</span>' : p.estado === 'rechazado' ? '<span class="chip mal">Rechazado</span>' : '<span class="chip">Por conciliar</span>'}</td>
    <td>${p.estado === 'por conciliar' ? `<button class="btn btn-ambar btn-chico" data-aprobar="${i}">Aprobar</button> <button class="btn btn-borde btn-chico" data-rechazar="${i}">Rechazar</button>` : ''}</td></tr>`).join('')}</tbody></table>`;
  const cambiar = (i, estado) => {
    const p = pagos[i];
    p.estado = estado;
    if (!p.demo) guardarLocales(locales);
    aviso(estado === 'aprobado' ? `Pago ${p.pnr} aprobado: el pase quedó activo.` : `Pago ${p.pnr} rechazado: se avisó al cliente por WhatsApp.`);
    pintar();
  };
  $$('[data-aprobar]').forEach(b => b.onclick = () => cambiar(+b.dataset.aprobar, 'aprobado'));
  $$('[data-rechazar]').forEach(b => b.onclick = () => cambiar(+b.dataset.rechazar, 'rechazado'));
  pintarTramos();
}
let manActual = null;
function manifiesto(v) {
  const r = azar(v.id + 'man');
  const ocupados = 156 - v.libres;
  const filas = [];
  const reales = leerViajes().filter(x => x.vuelo.numero === v.numero && x.vuelo.fecha === v.fecha);
  reales.forEach(x => x.pasajeros.forEach(p => filas.push({ nombre: `${p.apellido}/${p.nombre}`.toUpperCase(), doc: p.documento, asiento: p.asiento, pnr: x.pnr, checkin: x.checkin ? 'Sí' : 'No', real: true })));
  for (let i = filas.length; i < Math.min(ocupados, 60); i++) {
    const f = 1 + Math.floor(r() * 27), l = f <= 3 ? 'ACDF'[Math.floor(r() * 4)] : 'ABCDEF'[Math.floor(r() * 6)];
    filas.push({ nombre: `${NOMBRES[Math.floor(r() * NOMBRES.length)]}/${PILA[Math.floor(r() * PILA.length)]}`.toUpperCase(), doc: `V-${10000000 + Math.floor(r() * 2e7)}`, asiento: `${f}${l}`, pnr: Math.floor(r() * 1e9).toString(36).toUpperCase().slice(0, 6), checkin: r() > 0.35 ? 'Sí' : 'No' });
  }
  filas.sort((a, b) => parseInt(a.asiento) - parseInt(b.asiento) || a.asiento.localeCompare(b.asiento));
  manActual = { v, filas };
  $('#manTitulo').textContent = `Manifiesto ${v.numero} · ${v.origen}→${v.destino} · ${fechaCorta(v.fecha)} ${v.sale}`;
  $('#manCuerpo').innerHTML = `<p style="color:var(--gris-2);margin-bottom:14px">${ocupados} pasajeros${ocupados > 60 ? ' (se muestran 60 en la demo)' : ''} · ${filas.filter(f => f.checkin === 'Sí').length} con check-in · ${reales.length ? `<span class="chip ok">${reales.length} reservas hechas en esta demo</span>` : ''}</p>
    <div class="po-tabla"><table><thead><tr><th>Asiento</th><th>Pasajero</th><th>Documento</th><th>Localizador</th><th>Check-in</th></tr></thead><tbody>${filas.map(f => `<tr${f.real ? ' style="background:rgba(245,165,36,.08)"' : ''}><td><b>${f.asiento}</b></td><td>${esc(f.nombre)}</td><td>${esc(f.doc)}</td><td class="mono">${esc(f.pnr)}</td><td>${f.checkin}</td></tr>`).join('')}</tbody></table></div>`;
  $('#dlgManifiesto').showModal();
}
$$('[data-cerrar]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
$('#manCSV').onclick = () => {
  if (!manActual) return;
  descargarCSV(`manifiesto-${manActual.v.numero}-${manActual.v.fecha}.csv`, [['asiento', 'pasajero', 'documento', 'localizador', 'checkin'], ...manActual.filas.map(f => [f.asiento, f.nombre, f.doc, f.pnr, f.checkin])]);
};
$('#poCSV').onclick = () => {
  const p = [...ventasLocales(), ...pagosDe(AL)];
  descargarCSV(`ventas-${AL}-${HOY}.csv`, [['localizador', 'fecha', 'vuelo', 'pasajeros', 'total_usd', 'metodo', 'referencia', 'estado'], ...p.map(x => [x.pnr, x.fecha, x.vuelo, x.pax, x.total, x.metodo, x.ref || '', x.estado])]);
};
function descargarCSV(nombre, filas) {
  const csv = filas.map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = nombre; a.click();
}

/* ---------- Tramos vacíos ---------- */
opcionesAeropuertos($('#tvO'), { soloPrivados: true, valor: 'CCS' });
opcionesAeropuertos($('#tvD'), { soloPrivados: true, valor: 'LRV' });
$('#poTramo').f.value = sumar(HOY, 2); $('#poTramo').f.min = HOY;
function tramos() { try { return JSON.parse(localStorage.getItem('cabina.tramos') || '[]'); } catch { return []; } }
$('#poTramo').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.o.value === f.d.value) { aviso('El origen y el destino son iguales.'); return; }
  if (!(+f.p.value >= 100)) { aviso('Escribe un precio de al menos $100.'); return; }
  const t = tramos(); t.unshift({ o: f.o.value, d: f.d.value, f: f.f.value, p: +f.p.value });
  try { localStorage.setItem('cabina.tramos', JSON.stringify(t.slice(0, 20))); } catch { /* */ }
  aviso('Tramo publicado. Los clientes lo ven en «Tramos vacíos».');
  pintarTramos();
});
function pintarTramos() {
  const t = tramos();
  $('#poTramos').innerHTML = t.length ? t.map(x => `<div class="tramo" style="padding:12px 4px"><div><div class="ruta" style="font-size:17px">${x.o} <i></i> ${x.d}</div><small>${AEROPUERTOS[x.o].ciudad} a ${AEROPUERTOS[x.d].ciudad} · ${fechaLarga(x.f)}</small></div><b style="color:var(--ambar-2)">${dinero(x.p, 'USD')}</b></div>`).join('') : '<p style="color:var(--gris);font-size:14px">Aún no publicaste tramos en este navegador.</p>';
}

pintar();
