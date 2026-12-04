// Página de inicio: recorrido 3D, buscador y flujo de compra.
import { AEROPUERTOS, AEROLINEAS, TARIFAS, JETS, CABINA, buscarVuelos, precioMinimoDia, cotizarPrivado, tramosVacios, hoyISO, fechaLarga, fechaCorta, fmtDur, azar } from './datos.js';
import { localizador, guardarViaje, leerViajes } from './pase.js';
import { $, $$, dinero, dineroAmbos, fijarMoneda, esc, aviso, opcionesAeropuertos, htmlPase, pintarPases, menuMovil, registrarSW } from './ui.js';

menuMovil();
registrarSW();

const HOY = hoyISO();
const manana = sumarDias(HOY, 1);
function sumarDias(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }

/* ---------------- Recorrido por cuadros ---------------- */
(async function recorrido() {
  const seccion = $('#recorrido');
  const momentos = $$('.momento', seccion);
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const marcar = p => {
    momentos.forEach(el => { const [d, h] = el.dataset.r.split(',').map(Number); el.classList.toggle('activo', p >= d && p < h); });
    $('#barraProg').style.width = (p * 100).toFixed(2) + '%';
    $('#desliza').style.opacity = p > 0.02 ? 0 : 1;
    $('#altitud').textContent = p < 0.4 ? `${(35000 - Math.round(p * 6000 / 100) * 100).toLocaleString('es-VE')} ft` : p < 0.88 ? 'Cabina' : 'Planta';
    $('#rumbo').textContent = p < 0.4 ? 'CCS → PMV' : p < 0.88 ? 'Fila 14 · 14A' : '27 filas · 156 asientos';
  };
  if (reducido) { document.documentElement.classList.add('sin-mov'); marcar(0); return; }
  let manifiesto;
  try { manifiesto = await fetch('/assets/recorrido/recorrido.json').then(r => r.json()); } catch { document.documentElement.classList.add('sin-mov'); return; }
  const { iniciarSecuencia } = await import('./secuencia.js');
  const api = iniciarSecuencia({ lienzo: $('#secuencia'), seccion, manifiesto });
  const leer = () => {
    const r = seccion.getBoundingClientRect();
    const total = seccion.offsetHeight - innerHeight;
    const p = Math.max(0, Math.min(1, -r.top / total));
    api.fijar(p); marcar(p);
  };
  addEventListener('scroll', leer, { passive: true });
  addEventListener('resize', leer);
  leer();
})();

/* ---------------- La cabina, en vivo ---------------- */
import('./taquilla.js').then(({ iniciarTaquilla }) => iniciarTaquilla({
  manana,
  alComprar: ({ vuelo, tarifa, asientos, pax }) => abrirTaquilla({ modo: 'comercial', origen: vuelo.origen, destino: vuelo.destino, fecha: vuelo.fecha, fechaVuelta: null, pax, promo: false, preVuelo: vuelo, preTarifa: tarifa, preAsientos: asientos }),
}));

/* ---------------- Buscador ---------------- */
const fC = $('#formComercial'), fP = $('#formPrivado');
opcionesAeropuertos($('#origen'), { valor: 'CCS' });
opcionesAeropuertos($('#destino'), { valor: 'PMV' });
opcionesAeropuertos($('#origenP'), { soloPrivados: true, valor: 'CCS' });
opcionesAeropuertos($('#destinoP'), { soloPrivados: true, valor: 'LRV' });
['#fechaIda', '#fechaP'].forEach(s => { $(s).value = manana; $(s).min = HOY; });
$('#fechaVuelta').min = HOY; $('#fechaVuelta').value = sumarDias(HOY, 5);

$('#moneda').addEventListener('change', e => { fijarMoneda(e.target.value); pintarDestinos(); pintarJets(); if ($('#dlgTaquilla').open) mostrarPaso(); });

$$('[role="tab"]').forEach(t => t.addEventListener('click', () => {
  $$('[role="tab"]').forEach(x => x.setAttribute('aria-selected', x === t));
  fC.hidden = t.id !== 'tabComercial';
  fP.hidden = t.id !== 'tabPrivado';
}));
$$('input[name="tipo"]', fC).forEach(r => r.addEventListener('change', () => { $('#campoVuelta').hidden = fC.tipo.value !== 'vuelta'; }));
$('#invertir').addEventListener('click', () => { const o = $('#origen').value; $('#origen').value = $('#destino').value; $('#destino').value = o; });

fC.addEventListener('submit', e => {
  e.preventDefault();
  const o = fC.origen.value, d = fC.destino.value, err = $('#errorComercial');
  err.textContent = '';
  if (o === d) { err.textContent = 'El origen y el destino son iguales.'; return; }
  if (!fC.ida.value) { err.textContent = 'Escoge la fecha de salida.'; return; }
  const vuelta = fC.tipo.value === 'vuelta';
  if (vuelta && (!fC.vuelta.value || fC.vuelta.value < fC.ida.value)) { err.textContent = 'La fecha de regreso debe ser igual o posterior a la salida.'; return; }
  if (!buscarVuelos(o, d, fC.ida.value).length) {
    err.textContent = `No hay vuelos directos entre ${AEROPUERTOS[o].ciudad} y ${AEROPUERTOS[d].ciudad} en esta demo. Prueba otra ruta o cotiza un vuelo privado.`;
    return;
  }
  const promo = fC.promo.value.trim().toUpperCase();
  if (promo && promo !== 'CABINA10') { err.textContent = 'Ese código promocional no existe.'; return; }
  abrirTaquilla({ modo: 'comercial', origen: o, destino: d, fecha: fC.ida.value, fechaVuelta: vuelta ? fC.vuelta.value : null, pax: +fC.pax.value, promo: promo === 'CABINA10' });
});

fP.addEventListener('submit', e => {
  e.preventDefault();
  const o = fP.origen.value, d = fP.destino.value, err = $('#errorPrivado');
  err.textContent = '';
  if (o === d) { err.textContent = 'El origen y el destino son iguales.'; return; }
  const pax = +fP.pax.value;
  const opciones = cotizarPrivado(o, d, pax, fP.tipoP.value === 'vuelta');
  if (!opciones.length) { err.textContent = 'No hay aviones de la demo para ese número de pasajeros en esa ruta.'; return; }
  abrirTaquilla({ modo: 'privado', origen: o, destino: d, fecha: fP.fecha.value || manana, hora: fP.hora.value, pax, idaYVuelta: fP.tipoP.value === 'vuelta', mascota: fP.mascota.checked, opciones });
});

/* ---------------- Destinos ---------------- */
const POSTALES = { PMV: ['#FFB35C', '#2BA7C9'], MIA: ['#FF7A8A', '#3A6FF2'], BLA: ['#F5A524', '#1B5E8C'], CUR: ['#3FC1C9', '#F7D26A'], BOG: ['#7C8DB5', '#2C3E66'], PZO: ['#E2725B', '#3A2C4A'], MAR: ['#F2994A', '#6A3093'], PTY: ['#56CCF2', '#2F80ED'] };
function pintarDestinos() {
  const lista = ['PMV', 'MIA', 'BLA', 'CUR', 'BOG', 'PZO', 'MAR', 'PTY'];
  $('#listaDestinos').innerHTML = lista.map(c => {
    let min = Infinity;
    for (let i = 1; i <= 7; i++) { const p = precioMinimoDia('CCS', c, sumarDias(HOY, i)); if (p && p < min) min = p; }
    const [a, b] = POSTALES[c];
    return `<button class="tarjeta destino" data-destino="${c}" aria-label="Buscar vuelos de Caracas a ${AEROPUERTOS[c].ciudad}">
      <div class="foto" style="background:linear-gradient(160deg, ${a} 0%, ${b} 100%);display:grid;place-items:end start;padding:16px"><span style="font:700 64px/0.9 var(--disp);color:rgba(255,255,255,.92);letter-spacing:-.03em">${c}</span></div>
      <div class="info"><div><h3>${AEROPUERTOS[c].ciudad}</h3><small>Desde Caracas · ${AEROPUERTOS[c].pais}</small></div><span class="precio">${isFinite(min) ? dinero(min) : '—'}</span></div>
    </button>`;
  }).join('');
}
$('#listaDestinos').addEventListener('click', e => {
  const b = e.target.closest('[data-destino]');
  if (!b) return;
  $('#tabComercial').click();
  $('#origen').value = 'CCS'; $('#destino').value = b.dataset.destino;
  $('#buscar').scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => fC.requestSubmit(), 500);
});
pintarDestinos();

/* ---------------- Privados ---------------- */
function pintarJets() {
  $('#listaJets').innerHTML = JETS.map(j => `<article class="tarjeta jet">
    <span class="plazas">${j.plazas} plazas · ${j.vel} km/h</span>
    <h3>${j.nombre}</h3><p>${j.ejemplo}. ${j.nota}.</p>
    <div class="hora">${dinero(j.hora)} <small>por hora de vuelo</small></div>
  </article>`).join('');
  const tramos = tramosVacios(HOY);
  $('#listaTramos').innerHTML = tramos.map(t => `<div class="tramo">
    <div><div class="ruta">${t.origen} <i></i> ${t.destino}</div>
      <small>${AEROPUERTOS[t.origen].ciudad} a ${AEROPUERTOS[t.destino].ciudad} · ${fechaLarga(t.fecha)}, ${t.hora} · ${t.jet.nombre}, hasta ${t.jet.plazas} personas</small></div>
    <div style="text-align:right"><span class="tachado">${dinero(t.normal)}</span><b style="font:600 22px var(--disp);color:var(--ambar-2)">${dinero(t.precio)}</b><br>
      <button class="btn btn-borde btn-chico" style="margin-top:8px" data-tramo="${t.id}">Reservar el avión</button></div>
  </div>`).join('');
}
pintarJets();
$('#listaTramos').addEventListener('click', e => {
  const b = e.target.closest('[data-tramo]');
  if (!b) return;
  const t = tramosVacios(HOY).find(x => x.id === b.dataset.tramo);
  const op = { ...t.jet, total: t.precio, dur: Math.round(((cotizarPrivado(t.origen, t.destino, 1, false).find(j => j.id === t.jet.id) || {}).dur) || 60), tramoVacio: true };
  abrirTaquilla({ modo: 'privado', origen: t.origen, destino: t.destino, fecha: t.fecha, hora: t.hora, pax: 2, idaYVuelta: false, opciones: [op], jet: op });
});

/* ---------------- Pase de muestra en el teléfono ---------------- */
(async () => {
  const vuelo = buscarVuelos('CCS', 'PMV', manana)[1];
  const demo = { pnr: 'CBN7QX', tarifa: 'clasica', internacional: false, vuelo, pasajeros: [{ nombre: 'Andrea', apellido: 'Rondón', documento: 'V-12345678', asiento: '14A' }] };
  $('#paseMuestra').innerHTML = await htmlPase(demo, demo.pasajeros[0], 0);
})();

/* ================= Taquilla ================= */
const dlg = $('#dlgTaquilla');
let E = null; // estado de la compra
let vista = null;

function abrirTaquilla(base) {
  E = { ...base, paso: 0, tarifa: null, vuelo: null, vueloRegreso: null, asientos: [], paxActivo: 0, pasajeros: [], contacto: {}, extras: {}, metodo: 'pagomovil', referencia: '', jet: base.jet || null };
  E.pasos = E.modo === 'comercial'
    ? ['vuelo', ...(E.fechaVuelta ? ['regreso'] : []), 'asiento', 'pasajeros', 'pago', 'listo']
    : ['avion', 'pasajeros', 'pago', 'listo'];
  if (E.jet) E.paso = 1;
  if (base.preVuelo) {
    E.vuelo = base.preVuelo; E.tarifa = base.preTarifa; E.asientos = base.preAsientos.slice();
    E.pasos = ['asiento', 'pasajeros', 'pago', 'listo'];
    E.paso = 1;
  }
  dlg.showModal();
  document.body.style.overflow = 'hidden';
  mostrarPaso();
}
dlg.addEventListener('close', () => { document.body.style.overflow = ''; });
$$('[data-cerrar]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

const NOMBRES_PASO = { vuelo: 'Vuelo de ida', regreso: 'Regreso', asiento: 'Asiento', pasajeros: 'Pasajeros', pago: 'Pago', listo: 'Pase', avion: 'Avión' };

function mostrarPaso() {
  const id = E.pasos[E.paso];
  $('#pasos').innerHTML = E.pasos.map((p, i) => `<li ${i === E.paso ? 'aria-current="step"' : ''} class="${i < E.paso ? 'hecho' : ''}">${i + 1}. ${NOMBRES_PASO[p]}</li>`).join('');
  const c = $('#pasoCuerpo');
  ({ vuelo: () => pasoVuelo(c, false), regreso: () => pasoVuelo(c, true), asiento: () => pasoAsiento(c), pasajeros: () => pasoPasajeros(c), pago: () => pasoPago(c), listo: () => pasoListo(c), avion: () => pasoAvion(c) })[id]();
  $('.panel', dlg).scrollTo({ top: 0 });
  actualizarPie();
}

function siguiente() { if (E.paso < E.pasos.length - 1) { E.paso++; mostrarPaso(); } }
function atras() { if (E.paso > 0 && !(E.jet && E.paso === 1 && E.opciones.length === 1 && E.opciones[0].tramoVacio)) { E.paso--; mostrarPaso(); } else dlg.close(); }
$('#pieAtras').onclick = atras;
$('#pieSeguir').onclick = () => {
  const id = E.pasos[E.paso];
  if (id === 'asiento' && E.asientos.filter(Boolean).length < E.pax) { aviso(`Escoge ${E.pax > 1 ? 'los asientos de todos los pasajeros' : 'tu asiento'}.`); return; }
  if (id === 'pasajeros' && !validarPasajeros()) return;
  if (id === 'pago') { pagar(); return; }
  if (id === 'avion' && !E.jet) { aviso('Escoge un avión.'); return; }
  siguiente();
};

/* ---- Precios ---- */
function tarifaObj() { return TARIFAS.find(t => t.id === E.tarifa) || TARIFAS[0]; }
function internacional() { return !(AEROPUERTOS[E.origen].nac && AEROPUERTOS[E.destino].nac); }

export function costoAsiento(id, tarifa) {
  const fila = parseInt(id, 10);
  if (fila <= 3) return 90;
  if (CABINA.salidas.includes(fila)) return tarifa === 'flex' ? 0 : 25;
  if (fila <= 8) return tarifa === 'basica' ? 15 : tarifa === 'clasica' ? 9 : 0;
  return tarifa === 'basica' ? 7 : 0;
}

const EXTRAS = [
  { id: 'maleta', nombre: 'Maleta adicional de 23 kg', det: 'Por pasajero y tramo', precio: 35 },
  { id: 'prioridad', nombre: 'Embarque prioritario', det: 'Grupo 2, primero en la fila', precio: 12 },
  { id: 'seguro', nombre: 'Asistencia en viaje', det: 'Médica y por pérdida de equipaje', precio: null },
  { id: 'comida', nombre: 'Combo a bordo', det: 'Arepa, jugo y café', precio: 8 },
];

function calcular() {
  const lineas = [];
  let total = 0;
  const add = (t, v) => { if (v) { lineas.push([t, v]); total += v; } };
  if (E.modo === 'privado') {
    if (E.jet) add(`${E.jet.nombre}${E.idaYVuelta ? ', ida y regreso' : ''}${E.jet.tramoVacio ? ' (tramo vacío)' : ''}`, E.jet.total);
    if (E.jet && E.mascota) add('Mascota en cabina', 60);
    if (E.extras.catering && E.jet) add('Catering a bordo', 45 * E.pax);
    return { lineas, total };
  }
  const t = tarifaObj();
  const tramos = [E.vuelo, E.vueloRegreso].filter(Boolean);
  let tarifas = 0;
  tramos.forEach(v => { tarifas += Math.round(v.precio * t.factor) * E.pax; });
  add(`Tarifa ${t.nombre} × ${E.pax}${tramos.length > 1 ? ', ida y regreso' : ''}`, tarifas);
  if (E.promo) add('Código CABINA10', -Math.round(tarifas * 0.1));
  const asientos = E.asientos.reduce((s, a) => s + (a ? costoAsiento(a, t.id) : 0), 0);
  add('Asientos escogidos', asientos);
  EXTRAS.forEach(x => {
    if (!E.extras[x.id]) return;
    const precio = x.id === 'seguro' ? (internacional() ? 19 : 9) : x.precio;
    const por = x.id === 'maleta' || x.id === 'comida' ? tramos.length : 1;
    add(x.nombre, precio * E.pax * por);
  });
  const tasas = internacional() ? tramos.length * E.pax * 48 + Math.round(tarifas * 0.05) : tramos.length * E.pax * 6 + Math.round(tarifas * 0.12);
  add('Tasas e impuestos', tasas);
  return { lineas, total };
}

function actualizarPie() {
  const pie = $('#piePanel'), id = E.pasos[E.paso];
  pie.hidden = id === 'listo' || id === 'vuelo' || id === 'regreso';
  if (E.modo === 'privado' && id === 'avion') pie.hidden = !E.jet;
  const { total } = calcular();
  $('#pieTotal').textContent = dinero(total);
  $('#pieEtiqueta').textContent = `Total ${E.modo === 'comercial' ? `para ${E.pax} ${E.pax > 1 ? 'pasajeros' : 'pasajero'}` : 'del avión'}, con tasas`;
  $('#pieSeguir').textContent = id === 'pago' ? `Pagar ${dinero(total)}` : 'Continuar';
}

/* ---- Paso: vuelo ---- */
function pasoVuelo(c, regreso) {
  const o = regreso ? E.destino : E.origen, d = regreso ? E.origen : E.destino;
  const fecha = regreso ? (E.fechaRegresoSel || E.fechaVuelta) : (E.fechaSel || E.fecha);
  const dias = [-3, -2, -1, 0, 1, 2, 3].map(n => sumarDias(fecha, n)).filter(f => f >= HOY);
  while (dias.length < 7) dias.push(sumarDias(dias[dias.length - 1], 1));
  const precios = dias.map(f => precioMinimoDia(o, d, f));
  const minimo = Math.min(...precios.filter(Boolean));
  const vuelos = buscarVuelos(o, d, fecha);
  c.innerHTML = `<div class="resumen-viaje"><b>${AEROPUERTOS[o].ciudad} → ${AEROPUERTOS[d].ciudad}</b><span>${fechaLarga(fecha)} · ${E.pax} ${E.pax > 1 ? 'pasajeros' : 'pasajero'}</span>${E.promo ? '<span class="chip ok">CABINA10 aplicado</span>' : ''}</div>
    <div class="calendario" role="group" aria-label="Precio más bajo por día">${dias.map((f, i) => `<button data-dia="${f}" aria-pressed="${f === fecha}" class="${precios[i] === minimo ? 'barato' : ''}"><small>${new Date(f + 'T12:00:00').toLocaleDateString('es-VE', { weekday: 'short', day: 'numeric' })}</small><b>${precios[i] ? dinero(precios[i]) : '—'}</b></button>`).join('')}</div>
    ${vuelos.length ? vuelos.map(v => tarjetaVuelo(v)).join('') : '<p>No hay vuelos ese día.</p>'}`;
  $$('[data-dia]', c).forEach(b => b.onclick = () => { if (regreso) E.fechaRegresoSel = b.dataset.dia; else E.fechaSel = b.dataset.dia; mostrarPaso(); });
  $$('[data-tarifa]', c).forEach(b => b.onclick = () => {
    const v = vuelos.find(x => x.id === b.dataset.vuelo);
    if (regreso) E.vueloRegreso = v; else { E.vuelo = v; E.tarifa = b.dataset.tarifa; E.asientos = []; }
    siguiente();
  });
}

function tarjetaVuelo(v) {
  const al = AEROLINEAS[v.aerolinea];
  const t = E.tarifa && E.pasos[E.paso] === 'regreso' ? TARIFAS.filter(x => x.id === E.tarifa) : TARIFAS;
  return `<article class="vuelo">
    <div class="vuelo-linea">
      <div class="horas"><div><b>${v.sale}</b><small>${v.origen}</small></div>
        <div class="trayecto">${fmtDur(v.duracion)}<i></i>Directo</div>
        <div><b>${v.llega}${v.masDias ? '<sup>+1</sup>' : ''}</b><small>${v.destino}</small></div></div>
      <div class="vuelo-meta"><span class="al"><i style="background:${al.color}"></i>${al.nombre} · ${v.numero}</span><span>${v.avion} · ${v.libres < 12 ? `<span class="chip mal">Quedan ${v.libres}</span>` : `${v.libres} asientos libres`}</span></div>
      <div class="desde"><small>desde</small><b>${dinero(v.precio)}</b></div>
    </div>
    <div class="tarifas">${t.map(x => `<button class="tarifa" data-vuelo="${v.id}" data-tarifa="${x.id}">
      <span class="nom">${x.nombre}${x.destacada ? '<span class="chip">Más escogida</span>' : ''}</span>
      <span class="pr">${dinero(Math.round(v.precio * x.factor))}</span>
      <ul>${x.incluye.map(i => `<li>${i}</li>`).join('')}${x.no.map(i => `<li class="no">${i}</li>`).join('')}</ul>
    </button>`).join('')}</div>
  </article>`;
}

/* ---- Paso: asiento ---- */
function ocupadosDe(v) {
  const r = azar(v.id);
  const set = new Set();
  const total = 156;
  const ocupar = total - Math.max(v.libres * 2, E.pax + 30);
  const todos = [];
  for (let f = 1; f <= 27; f++) (f <= 3 ? ['A', 'C', 'D', 'F'] : ['A', 'B', 'C', 'D', 'E', 'F']).forEach(l => todos.push(`${f}${l}`));
  todos.sort(() => r() - 0.5).slice(0, ocupar).forEach(id => set.add(id));
  return set;
}

let lienzoVista = null;
function mapaHTML() {
  const ocup = E.ocupados, t = E.tarifa;
  const fila = (f, letras, eje) => {
    const bot = l => {
      const id = `${f}${l}`;
      const libre = !ocup.has(id);
      const costo = costoAsiento(id, t);
      const idx = E.asientos.indexOf(id);
      const tipo = l === 'A' || l === 'F' ? 'ventanilla' : (l === 'C' || l === 'D') ? 'pasillo' : 'centro';
      const cls = ['as', eje ? 'eje' : '', CABINA.salidas.includes(f) ? 'salida' : '', !eje && f <= 8 ? 'extra' : '', idx >= 0 && idx !== E.paxActivo ? 'de-otro' : ''].join(' ');
      return `<button class="${cls}" data-as="${id}" ${libre ? '' : 'disabled'} aria-pressed="${idx === E.paxActivo}" aria-label="Asiento ${id}, ${tipo}${libre ? `, ${costo ? dinero(costo) : 'incluido'}` : ', ocupado'}">${idx >= 0 ? idx + 1 : ''}</button>`;
    };
    const mitad = letras.length / 2;
    return `<div class="fila-asientos ${eje ? 'eje' : ''} ${CABINA.salidas.includes(f) ? 'salida' : ''}">${letras.slice(0, mitad).map(bot).join('')}<span class="n">${f}</span>${letras.slice(mitad).map(bot).join('')}</div>`;
  };
  let mapa = '<span class="nariz">CABINA DE MANDO</span>';
  mapa += '<div class="letras" style="grid-template-columns:repeat(2,1fr) 30px repeat(2,1fr)"><span>A</span><span>C</span><span></span><span>D</span><span>F</span></div>';
  for (let f = 1; f <= 3; f++) mapa += fila(f, ['A', 'C', 'D', 'F'], true);
  mapa += '<div class="letras" style="margin-top:14px"><span>A</span><span>B</span><span>C</span><span></span><span>D</span><span>E</span><span>F</span></div>';
  for (let f = 4; f <= 27; f++) {
    if (f === 10) mapa += '<div style="text-align:center;font:500 10px var(--mono);color:#9A6A10;margin:4px 0 6px">▼ INICIO DEL ALA</div>';
    mapa += fila(f, ['A', 'B', 'C', 'D', 'E', 'F'], false);
    if (f === 17) mapa += '<div style="text-align:center;font:500 10px var(--mono);color:#9A6A10;margin:0 0 8px">▲ FIN DEL ALA</div>';
  }
  return mapa;
}
function paxHTML() {
  return E.pax > 1 ? Array.from({ length: E.pax }, (_, i) => `<button data-pax="${i}" aria-pressed="${i === E.paxActivo}">Pasajero ${i + 1}: <b>${E.asientos[i] || '—'}</b></button>`).join('') : '';
}
function refrescarAsientos(id) {
  const m = $('#mapa'), s = m.scrollTop;
  m.innerHTML = mapaHTML(); m.scrollTop = s;
  const px = $('#paxAsientos'); if (px) px.innerHTML = paxHTML();
  if (vista) vista.mostrar(id || null, E.ocupados);
  ficha(id);
  actualizarPie();
}

async function pasoAsiento(c) {
  const v = E.vuelo;
  E.ocupados = ocupadosDe(v);
  c.innerHTML = `<div class="resumen-viaje"><b>${v.numero} · ${v.origen} → ${v.destino}</b><span>${fechaLarga(v.fecha)}, ${v.sale} · ${v.avion} · Tarifa ${tarifaObj().nombre}</span></div>
    <div class="pax-asientos" id="paxAsientos">${paxHTML()}</div>
    <div class="asientos-lay">
      <div><div class="mapa" id="mapa">${mapaHTML()}</div>
        <div class="leyenda"><span><i style="background:#B98D5E"></i>Ejecutiva ${dinero(90)}</span><span><i style="background:#355FBF"></i>Adelante</span><span><i style="background:#3E6FD8;outline:2px solid #E8B04A"></i>Salida de emergencia</span><span><i style="background:#2A4C9A"></i>Estándar</span><span><i style="background:#C9CDD8"></i>Ocupado</span></div></div>
      <div class="pegajoso">
        <div class="vista3d" id="cajaVista"><span class="marca-vista" id="marcaVista">Toca un asiento para sentarte</span></div>
        <div class="ficha-asiento" id="fichaAsiento"></div>
      </div>
    </div>`;
  $('#paxAsientos').addEventListener('click', e => {
    const b = e.target.closest('[data-pax]'); if (!b) return;
    E.paxActivo = +b.dataset.pax; refrescarAsientos(E.asientos[E.paxActivo]);
  });
  $('#mapa').addEventListener('click', e => {
    const b = e.target.closest('[data-as]');
    if (!b || b.disabled) return;
    const id = b.dataset.as;
    const ya = E.asientos.indexOf(id);
    if (ya >= 0 && ya !== E.paxActivo) { aviso(`El ${id} ya es del pasajero ${ya + 1}.`); return; }
    E.asientos[E.paxActivo] = id;
    const actual = E.paxActivo;
    if (E.paxActivo < E.pax - 1 && E.asientos.filter(Boolean).length < E.pax) E.paxActivo++;
    refrescarAsientos(E.asientos[actual]);
  });
  if (!lienzoVista) {
    lienzoVista = document.createElement('canvas');
    lienzoVista.setAttribute('aria-label', 'Vista 3D desde el asiento escogido');
  }
  $('#cajaVista').prepend(lienzoVista);
  try {
    if (!vista) { const { crearVista } = await import('./vista.js'); vista = crearVista(lienzoVista); }
  } catch (e) { console.warn(e); }
  const ultimo = E.asientos[E.paxActivo] || E.asientos.filter(Boolean).slice(-1)[0];
  if (vista) { vista.ajustar(); vista.mostrar(ultimo || null, E.ocupados); }
  ficha(ultimo);
}

async function ficha(id) {
  const f = $('#fichaAsiento');
  if (!f) return;
  if (!id) { f.innerHTML = '<p style="color:var(--gris-2);grid-column:1/-1">La vista 3D te pone en el asiento, a la altura de los ojos. Las filas 10 a 17 quedan sobre el ala.</p>'; return; }
  const fila = parseInt(id, 10), l = id.slice(-1);
  const { imagenVentana } = await import('./vista.js');
  const ventana = l === 'A' || l === 'F';
  const notas = [];
  if (fila <= 3) notas.push('Ejecutiva: asiento ancho, 2 por lado, servicio a bordo.');
  if (CABINA.salidas.includes(fila)) notas.push('Salida de emergencia: más espacio para las piernas. Solo mayores de 15 años, sin infantes.');
  if (fila >= 10 && fila <= 17) notas.push('Sobre el ala: el vuelo se siente más estable.');
  if (fila >= 25) notas.push('Cerca de los baños traseros.');
  if (fila <= 8 && fila > 3) notas.push('Adelante: sales primero del avión.');
  notas.push(ventana ? 'Ventanilla: tienes la vista y la pared para apoyarte.' : (l === 'C' || l === 'D') ? 'Pasillo: te levantas sin molestar a nadie.' : 'Centro: entre ventanilla y pasillo.');
  const costo = costoAsiento(id, E.tarifa);
  f.innerHTML = `${ventana ? `<div class="ventanilla-img" style="background-image:url(${imagenVentana(fila, l === 'A' ? 'izq' : 'der')})" role="img" aria-label="Vista por la ventanilla del asiento ${id}"></div>` : '<div class="ventanilla-img" style="background:var(--tinta-2);display:grid;place-items:center;border-color:var(--tinta-2)"><span style="font:600 13px var(--disp);color:var(--gris-2)">Sin ventanilla</span></div>'}
    <div><h3 style="font-size:26px">Asiento ${id}</h3><p style="color:var(--ambar-2);margin:4px 0 10px;font-weight:600">${costo ? dinero(costo) : 'Incluido en tu tarifa'}</p>
    <ul style="margin:0;padding-left:18px;color:var(--gris-2);font-size:14.5px;display:grid;gap:4px">${notas.map(n => `<li>${n}</li>`).join('')}</ul></div>`;
  const m = $('#marcaVista'); if (m) m.textContent = `Vista desde el ${id}`;
}

/* ---- Paso: avión privado ---- */
function pasoAvion(c) {
  c.innerHTML = `<div class="resumen-viaje"><b>${AEROPUERTOS[E.origen].ciudad} → ${AEROPUERTOS[E.destino].ciudad}</b><span>${fechaLarga(E.fecha)}, ${E.hora} · ${E.pax} ${E.pax > 1 ? 'pasajeros' : 'pasajero'}${E.idaYVuelta ? ' · ida y regreso' : ''}</span></div>
    <div class="rejilla r3">${E.opciones.map(j => `<button class="tarjeta jet tarifa" data-jet="${j.id}" aria-pressed="${E.jet && E.jet.id === j.id}" style="${E.jet && E.jet.id === j.id ? 'border-color:var(--ambar)' : ''}">
      <span class="plazas">${j.plazas} plazas · ${fmtDur(j.dur)} de vuelo</span><h3>${j.nombre}</h3><p>${j.ejemplo}. ${j.nota}.</p>
      <div class="hora">${dinero(j.total)} <small>total${E.idaYVuelta ? ' ida y regreso' : ''}</small></div><small style="color:var(--gris)">${dinero(Math.round(j.total / E.pax))} por persona</small>
    </button>`).join('')}</div>
    <p style="color:var(--gris);font-size:14px;margin-top:18px">Sales desde la terminal privada (FBO) 30 minutos antes. Sin filas de seguridad comercial.</p>`;
  $$('[data-jet]', c).forEach(b => b.onclick = () => { E.jet = E.opciones.find(j => j.id === b.dataset.jet); mostrarPaso(); });
}

/* ---- Paso: pasajeros ---- */
function pasoPasajeros(c) {
  const p = i => E.pasajeros[i] || {};
  c.innerHTML = `<div class="dos-col"><div>
    ${Array.from({ length: E.pax }, (_, i) => `<fieldset class="bloque" style="margin:0 0 16px;border:1px solid var(--linea)"><h3>Pasajero ${i + 1}${E.modo === 'comercial' ? ` <span class="chip">Asiento ${E.asientos[i]}</span>` : ''}</h3>
      <div class="campos">
        <label class="campo"><span>Nombre</span><input data-p="${i}" name="nombre" autocomplete="given-name" value="${esc(p(i).nombre)}" required></label>
        <label class="campo"><span>Apellido</span><input data-p="${i}" name="apellido" autocomplete="family-name" value="${esc(p(i).apellido)}" required></label>
        <label class="campo"><span>Documento</span><input data-p="${i}" name="documento" placeholder="${internacional() ? 'Pasaporte' : 'V-12345678'}" value="${esc(p(i).documento)}" required></label>
        <label class="campo"><span>Fecha de nacimiento</span><input data-p="${i}" name="nacimiento" type="date" value="${esc(p(i).nacimiento)}"></label>
      </div></fieldset>`).join('')}
    <div class="bloque"><h3>Contacto</h3><div class="campos">
      <label class="campo"><span>Correo</span><input id="cCorreo" type="email" autocomplete="email" value="${esc(E.contacto.correo)}" required></label>
      <label class="campo"><span>Teléfono (WhatsApp)</span><input id="cTel" type="tel" autocomplete="tel" placeholder="+58 414 0000000" value="${esc(E.contacto.tel)}" required></label>
    </div></div>
    <div class="bloque"><h3>Agrega a tu viaje</h3><div class="extras">
      ${(E.modo === 'comercial' ? EXTRAS : [{ id: 'catering', nombre: 'Catering a bordo', det: 'Por persona', precio: 45 }]).map(x => `<label class="extra"><input type="checkbox" data-extra="${x.id}" ${E.extras[x.id] ? 'checked' : ''}><span><b>${x.nombre}</b><small>${x.det}</small></span><span class="pr">${dinero(x.precio ?? (internacional() ? 19 : 9))}</span></label>`).join('')}
    </div></div>
    <p class="error" id="errorPax" role="alert"></p>
  </div><aside class="pegajoso">${htmlResumen()}</aside></div>`;
  $$('[data-p]', c).forEach(inp => inp.addEventListener('input', () => { const i = +inp.dataset.p; E.pasajeros[i] = { ...E.pasajeros[i], [inp.name]: inp.value.trim() }; }));
  $('#cCorreo').oninput = e => (E.contacto.correo = e.target.value.trim());
  $('#cTel').oninput = e => (E.contacto.tel = e.target.value.trim());
  $$('[data-extra]', c).forEach(x => x.onchange = () => { E.extras[x.dataset.extra] = x.checked; $('aside.pegajoso', c).innerHTML = htmlResumen(); actualizarPie(); });
}

function validarPasajeros() {
  const err = $('#errorPax');
  for (let i = 0; i < E.pax; i++) {
    const p = E.pasajeros[i] || {};
    if (!p.nombre || !p.apellido || !p.documento) { err.textContent = `Completa nombre, apellido y documento del pasajero ${i + 1}.`; return false; }
  }
  if (!/^\S+@\S+\.\S+$/.test(E.contacto.correo || '')) { err.textContent = 'Escribe un correo válido para enviarte los pases.'; return false; }
  if ((E.contacto.tel || '').replace(/\D/g, '').length < 10) { err.textContent = 'Escribe un teléfono con código de área.'; return false; }
  err.textContent = '';
  return true;
}

function htmlResumen() {
  const { lineas, total } = calcular();
  const v = E.vuelo;
  const cab = E.modo === 'comercial'
    ? `<h3>${v.numero} · ${v.origen} → ${v.destino}</h3><p style="color:var(--gris-2);font-size:14px;margin:-8px 0 14px">${fechaLarga(v.fecha)}, ${v.sale}${E.vueloRegreso ? `<br>Regreso ${E.vueloRegreso.numero}: ${fechaLarga(E.vueloRegreso.fecha)}, ${E.vueloRegreso.sale}` : ''}</p>`
    : `<h3>${E.origen} → ${E.destino} · privado</h3><p style="color:var(--gris-2);font-size:14px;margin:-8px 0 14px">${fechaLarga(E.fecha)}, ${E.hora}</p>`;
  return `<div class="bloque">${cab}<div class="desglose">${lineas.map(([t, x]) => `<div><span>${t}</span><span>${x < 0 ? '−' : ''}${dinero(Math.abs(x))}</span></div>`).join('')}
    <div class="tot"><span>Total</span><span>${dinero(total)}</span></div><div><span></span><span style="font-size:13px">${dineroAmbos(total)}</span></div></div></div>`;
}

/* ---- Paso: pago ---- */
const METODOS = [
  { id: 'pagomovil', nombre: 'Pago Móvil', det: 'Bolívares, al instante' },
  { id: 'zelle', nombre: 'Zelle', det: 'Dólares' },
  { id: 'usdt', nombre: 'USDT', det: 'Red TRON (TRC-20)' },
  { id: 'tarjeta', nombre: 'Tarjeta', det: 'Visa o Mastercard' },
];
function pasoPago(c) {
  const { total } = calcular();
  const datos = {
    pagomovil: [['Banco', 'Banco de ejemplo (0000)'], ['Teléfono', '0414-000-0000'], ['RIF', 'J-00000000-0'], ['Monto', dinero(total, 'VES')]],
    zelle: [['Correo', 'pagos@ejemplo.com'], ['Titular', 'Cabina Demo LLC'], ['Monto', dinero(total, 'USD')]],
    usdt: [['Red', 'TRON (TRC-20)'], ['Dirección', 'TDemoCabina000000000000000000000'], ['Monto', `${Math.round(total)} USDT`]],
    tarjeta: [['Proceso', 'Te enviamos un enlace de pago seguro'], ['Monto', dinero(total, 'USD')]],
  }[E.metodo];
  const pideRef = E.metodo === 'pagomovil' || E.metodo === 'zelle' || E.metodo === 'usdt';
  c.innerHTML = `<div class="dos-col"><div>
    <div class="bloque"><h3>¿Cómo pagas?</h3>
      <div class="metodos">${METODOS.map(m => `<button class="metodo" data-metodo="${m.id}" aria-pressed="${E.metodo === m.id}"><b>${m.nombre}</b><small>${m.det}</small></button>`).join('')}</div>
      <div class="datos-pago">${datos.map(([a, b]) => `<div><span>${a}</span><b class="${a === 'Dirección' ? 'mono' : ''}" style="word-break:break-all">${b}</b></div>`).join('')}</div>
      ${pideRef ? `<label class="campo" style="margin-top:14px"><span>${E.metodo === 'usdt' ? 'Hash de la transacción' : 'Número de referencia'}</span><input id="ref" value="${esc(E.referencia)}" placeholder="${E.metodo === 'usdt' ? 'Pega el hash' : 'Últimos 6 dígitos'}"></label>` : ''}
      <label style="display:flex;gap:10px;margin-top:16px;font-size:14px;color:var(--gris-2)"><input type="checkbox" id="acepto"> Acepto los <a href="/terminos.html" target="_blank">términos</a> y las condiciones de la tarifa.</label>
      <p class="error" id="errorPago" role="alert"></p>
    </div>
    <p style="color:var(--gris);font-size:13.5px">Demo: no hagas ningún pago real. Escribe cualquier referencia para ver el pase.</p>
  </div><aside class="pegajoso">${htmlResumen()}</aside></div>`;
  $$('[data-metodo]', c).forEach(b => b.onclick = () => { E.metodo = b.dataset.metodo; mostrarPaso(); });
  const r = $('#ref'); if (r) r.oninput = e => (E.referencia = e.target.value.trim());
}

function pagar() {
  const err = $('#errorPago');
  const pideRef = E.metodo !== 'tarjeta';
  if (pideRef && (E.referencia || '').length < 4) { err.textContent = 'Escribe la referencia del pago.'; return; }
  if (!$('#acepto').checked) { err.textContent = 'Acepta los términos para continuar.'; return; }
  const btn = $('#pieSeguir');
  btn.disabled = true; btn.textContent = 'Verificando el pago…';
  setTimeout(() => { btn.disabled = false; emitir(); }, 1400);
}

function emitir() {
  const { total } = calcular();
  const pnr = localizador();
  let vuelo = E.vuelo;
  if (E.modo === 'privado') {
    vuelo = { numero: `CB${String(100 + Math.floor(Math.random() * 800))}P`, origen: E.origen, destino: E.destino, fecha: E.fecha, sale: E.hora, duracion: E.jet.dur, puerta: 'FBO', avion: E.jet.nombre, id: `${pnr}-priv` };
  }
  const viaje = {
    pnr, creado: new Date().toISOString(), privado: E.modo === 'privado', tarifa: E.tarifa || 'privado', internacional: internacional(),
    vuelo, vueloRegreso: E.vueloRegreso, metodo: E.metodo, total, contacto: E.contacto, jet: E.jet ? E.jet.nombre : null,
    pasajeros: Array.from({ length: E.pax }, (_, i) => ({ ...E.pasajeros[i], asiento: E.modo === 'privado' ? `P${i + 1}` : E.asientos[i] })),
    checkin: true,
  };
  guardarViaje(viaje);
  try {
    const v = JSON.parse(localStorage.getItem('cabina.ventas') || '[]');
    v.unshift({ pnr, fecha: viaje.creado, vuelo: vuelo.numero, ruta: `${vuelo.origen}-${vuelo.destino}`, pax: E.pax, total, metodo: E.metodo, ref: E.referencia, privado: viaje.privado, estado: E.metodo === 'tarjeta' ? 'aprobado' : 'por conciliar' });
    localStorage.setItem('cabina.ventas', JSON.stringify(v.slice(0, 200)));
  } catch { /* sin almacenamiento */ }
  E.viaje = viaje;
  siguiente();
}

/* ---- Paso: listo ---- */
async function pasoListo(c) {
  const v = E.viaje;
  c.innerHTML = `<div class="confirmacion"><div class="ok"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
    <h2>¡Listo! Tienes ${v.pasajeros.length > 1 ? 'tus pases' : 'tu pase'}.</h2>
    <p>Te los enviamos a ${esc(v.contacto.correo)}. Quedan guardados en este teléfono, en «Mis viajes».</p><span class="loc">${v.pnr}</span></div>
    <div id="pasesListo"></div>`;
  await pintarPases($('#pasesListo'), v);
}

/* ================= Mis viajes ================= */
$$('[data-abrir="viajes"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); abrirViajes(); }));
function abrirViajes() {
  const d = $('#dlgViajes'), c = $('#viajesCuerpo');
  const lista = leerViajes();
  c.innerHTML = lista.length ? lista.map(v => `<div class="tramo tarjeta" style="margin-bottom:10px">
      <div><div class="ruta">${v.vuelo.origen} <i></i> ${v.vuelo.destino}</div><small>${v.vuelo.numero} · ${fechaLarga(v.vuelo.fecha)}, ${v.vuelo.sale} · ${v.pasajeros.length} ${v.pasajeros.length > 1 ? 'pasajeros' : 'pasajero'} · <span class="mono">${v.pnr}</span></small></div>
      <button class="btn btn-ambar btn-chico" data-ver="${v.pnr}">Ver pases</button></div>`).join('') + '<div id="pasesViaje" style="margin-top:30px"></div>'
    : `<div class="confirmacion" style="margin-top:40px"><h2>Aún no tienes viajes aquí.</h2><p>Los pases que compres o saques en el check-in quedan guardados en este navegador.</p><div class="acciones-pase"><a class="btn btn-ambar" href="#taquilla" data-cerrar-ir>Buscar vuelos</a><a class="btn btn-borde" href="/checkin/">Check-in</a></div></div>`;
  $$('[data-ver]', c).forEach(b => b.onclick = async () => { await pintarPases($('#pasesViaje'), lista.find(x => x.pnr === b.dataset.ver)); $('#pasesViaje').scrollIntoView({ behavior: 'smooth' }); });
  const ir = $('[data-cerrar-ir]', c); if (ir) ir.onclick = () => d.close();
  d.showModal();
}
if (location.hash === '#mis-viajes') abrirViajes();
