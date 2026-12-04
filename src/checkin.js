// Check-in en línea: localizador + apellido → confirmar datos → pase con QR.
import { AEROPUERTOS, buscarVuelos, hoyISO, fechaLarga } from './datos.js';
import { buscarViaje, guardarViaje, leerViajes } from './pase.js';
import { $, $$, esc, aviso, pintarPases, menuMovil, registrarSW } from './ui.js';

menuMovil();
registrarSW();

const f = $('#formCheckin'), res = $('#resultado');
const params = new URLSearchParams(location.search);
if (params.get('pnr')) f.pnr.value = params.get('pnr');

// Reserva de prueba para quien llega sin haber comprado
$('#usarPrueba').addEventListener('click', () => {
  const d = new Date(); d.setDate(d.getDate() + 1);
  const fecha = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const vuelo = buscarVuelos('CCS', 'PMV', fecha)[0];
  const viaje = { pnr: 'PRUEBA', creado: new Date().toISOString(), privado: false, tarifa: 'clasica', internacional: false, vuelo, pasajeros: [{ nombre: 'Andrea', apellido: 'Rondon', documento: 'V-12345678', asiento: '14A' }], contacto: { correo: 'demo@cabina.app', tel: '+58 414 0000000' }, checkin: false };
  guardarViaje(viaje);
  f.pnr.value = 'PRUEBA'; f.apellido.value = 'Rondon';
  f.requestSubmit();
});

f.addEventListener('submit', e => {
  e.preventDefault();
  const err = $('#errorCheckin');
  err.textContent = '';
  const pnr = f.pnr.value.trim().toUpperCase(), ap = f.apellido.value.trim();
  if (pnr.length < 5 || !ap) { err.textContent = 'Escribe el localizador de 6 caracteres y el apellido.'; return; }
  const viaje = buscarViaje(pnr, ap) || leerViajes().find(v => v.pnr === pnr && v.pasajeros.some(p => p.apellido.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '') === ap.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '')));
  if (!viaje) { err.textContent = 'No encontramos esa reserva en este dispositivo. En la demo, las reservas se guardan en el navegador donde se compraron.'; return; }
  mostrar(viaje);
});

function mostrar(viaje) {
  const v = viaje.vuelo;
  const salida = new Date(`${v.fecha}T${v.sale}:00`);
  const horas = (salida - new Date()) / 36e5;
  let estado = '';
  if (horas < 0) estado = '<span class="chip mal">El vuelo ya salió</span>';
  else if (horas > 48) estado = `<span class="chip gris">El check-in abre 48 h antes (en la demo puedes hacerlo ya)</span>`;
  else estado = '<span class="chip ok">Check-in abierto</span>';
  res.innerHTML = `<div class="bloque">
    <h3>${v.numero} · ${v.origen} → ${v.destino} ${estado}</h3>
    <p style="color:var(--gris-2)">${esc(AEROPUERTOS[v.origen].ciudad)} a ${esc(AEROPUERTOS[v.destino].ciudad)} · ${fechaLarga(v.fecha)}, sale a las ${v.sale}${viaje.privado ? ' · Terminal privada' : ` · Puerta ${v.puerta}`}</p>
    <div style="margin-top:18px;display:grid;gap:10px">${viaje.pasajeros.map(p => `<label class="extra"><input type="checkbox" checked data-pax><span><b>${esc(p.nombre)} ${esc(p.apellido)}</b><small>${esc(p.documento)} · Asiento ${esc(p.asiento)}</small></span></label>`).join('')}</div>
    <div style="margin-top:18px;display:grid;gap:10px;font-size:14.5px;color:var(--gris-2)">
      <label style="display:flex;gap:10px"><input type="checkbox" id="decl1"> No llevo artículos prohibidos (baterías sueltas en bodega, inflamables, armas).</label>
      <label style="display:flex;gap:10px"><input type="checkbox" id="decl2"> Mis documentos de viaje están vigentes${viaje.internacional ? ' (pasaporte con más de 6 meses de vigencia)' : ''}.</label>
    </div>
    <p class="error" id="errorDecl" role="alert" style="margin-top:10px"></p>
    <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap"><button class="btn btn-ambar" id="confirmar">Confirmar check-in</button></div>
  </div><div id="pasesCheckin"></div>`;
  $('#confirmar').onclick = async () => {
    if (!$('#decl1').checked || !$('#decl2').checked) { $('#errorDecl').textContent = 'Confirma las dos declaraciones para continuar.'; return; }
    viaje.checkin = true; guardarViaje(viaje);
    $('#confirmar').disabled = true; $('#confirmar').textContent = 'Check-in hecho';
    await pintarPases($('#pasesCheckin'), viaje);
    $('#pasesCheckin').scrollIntoView({ behavior: 'smooth' });
    aviso('Check-in confirmado. Tu pase quedó guardado en este teléfono.');
  };
}

// Viajes guardados como atajos
const lista = leerViajes();
if (lista.length) {
  $('#guardados').innerHTML = `<p style="color:var(--gris);font-size:13.5px;margin:18px 0 8px">Tus reservas en este dispositivo:</p><div style="display:flex;gap:8px;flex-wrap:wrap">${lista.slice(0, 6).map(v => `<button class="btn btn-borde btn-chico" data-pnr="${v.pnr}" data-ap="${esc(v.pasajeros[0].apellido)}">${v.pnr} · ${v.vuelo.origen}→${v.vuelo.destino}</button>`).join('')}</div>`;
  $$('[data-pnr]').forEach(b => b.onclick = () => { f.pnr.value = b.dataset.pnr; f.apellido.value = b.dataset.ap; f.requestSubmit(); });
}
