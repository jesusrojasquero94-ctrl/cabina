// Escáner de embarque para el personal del aeropuerto.
import { AEROPUERTOS, buscarVuelos, hoyISO, fechaLarga } from './datos.js';
import { verificarPase, firmarPase, datosQR, qrSVG, leerViajes, alterarPase } from './pase.js';
import { $, $$, esc, aviso } from './ui.js';

const PIN_DEMO = '2468';
const HOY = hoyISO();
const sumar = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

/* ---------- Vuelos disponibles para embarcar ---------- */
function vuelosDisponibles() {
  const mapa = new Map();
  leerViajes().forEach(v => mapa.set(`${v.vuelo.numero}|${v.vuelo.fecha}`, { ...v.vuelo, deViajes: true }));
  [HOY, sumar(HOY, 1)].forEach(f => [['CCS', 'PMV'], ['CCS', 'MIA'], ['CCS', 'BOG'], ['BLA', 'PMV']].forEach(([o, d]) => buscarVuelos(o, d, f).forEach(v => {
    const k = `${v.numero}|${v.fecha}`; if (!mapa.has(k)) mapa.set(k, v);
  })));
  return [...mapa.values()].sort((a, b) => (a.fecha + a.sale).localeCompare(b.fecha + b.sale));
}
const VUELOS = vuelosDisponibles();
$('#selVuelo').innerHTML = VUELOS.map((v, i) => `<option value="${i}">${v.numero} · ${v.origen}→${v.destino} · ${fechaLarga(v.fecha)} ${v.sale}${v.puerta ? ` · Puerta ${v.puerta}` : ''}${v.deViajes ? ' · con reservas en este equipo' : ''}</option>`).join('');

let S = null; // sesión de embarque
try { S = JSON.parse(sessionStorage.getItem('cabina.staff.sesion') || 'null'); } catch { S = null; }

$('#formAcceso').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, err = $('#errorAcceso');
  if (!f.agente.value.trim()) { err.textContent = 'Escribe tu nombre: queda en el registro de la puerta.'; return; }
  if (f.pin.value !== PIN_DEMO) { err.textContent = 'PIN incorrecto. En la demo es 2468.'; return; }
  const v = VUELOS[+f.vuelo.value];
  S = { agente: f.agente.value.trim(), vuelo: v, libre: f.libre.checked, grupo: 5 };
  try { sessionStorage.setItem('cabina.staff.sesion', JSON.stringify(S)); } catch { /* */ }
  abrirEscaner();
});

$('#salir').addEventListener('click', e => { e.preventDefault(); try { sessionStorage.removeItem('cabina.staff.sesion'); } catch { /* */ } detenerCamara(); location.reload(); });

/* ---------- Registro de abordados ---------- */
const llave = () => `cabina.staff.${S.vuelo.numero}.${S.vuelo.fecha}`;
function registro() { try { return JSON.parse(localStorage.getItem(llave()) || '[]'); } catch { return []; } }
function guardarRegistro(r) { try { localStorage.setItem(llave(), JSON.stringify(r)); } catch { /* */ } }

function totalEsperado() {
  const reservados = leerViajes().filter(v => v.vuelo.numero === S.vuelo.numero && v.vuelo.fecha === S.vuelo.fecha).reduce((s, v) => s + v.pasajeros.length, 0);
  return Math.max(reservados, 156 - (S.vuelo.libres || 0));
}

function pintarRegistro() {
  const r = registro();
  const abord = r.filter(x => x.estado === 'ok').length;
  $('#stAbordados').textContent = abord;
  $('#stTotal').textContent = totalEsperado();
  $('#stRegistro').innerHTML = r.length ? r.slice().reverse().map(x => `<li><i style="background:${x.estado === 'ok' ? 'var(--ok)' : x.estado === 'aviso' ? 'var(--aviso)' : 'var(--alerta)'}"></i>
    <span>${esc(x.nombre || 'Pase no válido')}${x.asiento ? ` · <b>${esc(x.asiento)}</b>` : ''}<br><small>${esc(x.nota)}</small></span><small>${x.hora}</small></li>`).join('')
    : '<li style="grid-template-columns:1fr;color:var(--gris)">Todavía no hay pases escaneados.</li>';
}

function abrirEscaner() {
  $('#vistaAcceso').hidden = true;
  $('#vistaEscaner').hidden = false;
  const v = S.vuelo;
  $('#stVuelo').textContent = `${v.numero} · Puerta ${v.puerta || '—'}`;
  $('#stRuta').textContent = `${AEROPUERTOS[v.origen].ciudad} → ${AEROPUERTOS[v.destino].ciudad} · ${fechaLarga(v.fecha)}, ${v.sale}${S.libre ? ' · modo libre' : ''}`;
  $('#stAgente').textContent = `Agente: ${S.agente}`;
  pintarGrupos();
  pintarRegistro();
  red();
}
function pintarGrupos() {
  $('#stGrupos').innerHTML = [1, 2, 3, 4, 5].map(g => `<button data-g="${g}" aria-pressed="${g === S.grupo}" aria-label="Llamar hasta el grupo ${g}">${g}</button>`).join('');
  $$('[data-g]').forEach(b => b.onclick = () => { S.grupo = +b.dataset.g; try { sessionStorage.setItem('cabina.staff.sesion', JSON.stringify(S)); } catch { /* */ } pintarGrupos(); aviso(`Embarcando hasta el grupo ${S.grupo}`); });
}
function red() { $('#stRed').textContent = navigator.onLine ? 'En línea' : 'Sin conexión: la validación sigue funcionando'; }
addEventListener('online', () => S && red()); addEventListener('offline', () => S && red());

/* ---------- Validación ---------- */
let ultimo = { codigo: '', t: 0 };
async function procesar(codigo, { forzar = false } = {}) {
  const ahora = Date.now();
  if (!forzar && codigo === ultimo.codigo && ahora - ultimo.t < 3500) return;
  ultimo = { codigo, t: ahora };
  const r = await verificarPase(codigo);
  const hora = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
  const reg = registro();
  if (!r.ok) {
    mostrar('mal', 'Pase inválido', r.datos, r.motivo);
    reg.push({ estado: 'mal', nombre: r.datos ? r.datos.n : '', nota: r.motivo, hora }); guardarRegistro(reg); pintarRegistro();
    return;
  }
  const d = r.datos;
  const v = S.vuelo;
  if (!S.libre && (d.f !== v.numero || d.fe !== v.fecha)) {
    const motivo = `Es del vuelo ${d.f} del ${d.fe} (${d.o}→${d.de}). Envíalo a su puerta${d.p ? `: ${d.p}` : ''}.`;
    mostrar('mal', 'Otro vuelo', d, motivo);
    reg.push({ estado: 'mal', nombre: d.n, asiento: d.s, nota: motivo, hora }); guardarRegistro(reg); pintarRegistro();
    return;
  }
  const previo = reg.find(x => x.estado === 'ok' && x.clave === `${d.l}|${d.n}|${d.f}`);
  if (previo) {
    mostrar('aviso', 'Ya abordó', d, `Este pase se escaneó a las ${previo.hora} por ${previo.agente}. Revisa el documento.`);
    reg.push({ estado: 'aviso', nombre: d.n, asiento: d.s, nota: 'Escaneo repetido', hora }); guardarRegistro(reg); pintarRegistro();
    return;
  }
  if (+d.g > S.grupo && !forzar) {
    mostrar('aviso', `Grupo ${d.g} aún no`, d, `Ahora se embarca hasta el grupo ${S.grupo}.`, codigo);
    return;
  }
  reg.push({ estado: 'ok', clave: `${d.l}|${d.n}|${d.f}`, nombre: d.n, asiento: d.s, doc: d.d, pnr: d.l, grupo: d.g, nota: `Grupo ${d.g} · ${d.l}`, hora, agente: S.agente });
  guardarRegistro(reg); pintarRegistro();
  mostrar('ok', 'Adelante', d, d.pv ? 'Vuelo privado: acompáñalo a la plataforma.' : `Grupo ${d.g} · secuencia ${d.sq}`);
}

function mostrar(tipo, titulo, d, motivo, codigoPendiente) {
  const el = $('#stResultado');
  el.hidden = false;
  el.className = `st-resultado ${tipo}`;
  const icono = tipo === 'ok' ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : tipo === 'mal' ? '<path d="M6 6l12 12M18 6L6 18"/>' : '<path d="M12 7v6M12 17h.01"/>';
  el.innerHTML = `<div class="titulo"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">${icono}</svg>${esc(titulo)}</div>
    ${d ? `<div class="nombre">${esc(d.n)}</div><div class="detalle"><div><span>Asiento</span><b>${esc(d.s)}</b></div><div><span>Grupo</span><b>${esc(d.g)}</b></div><div><span>Vuelo</span><b>${esc(d.f)}</b></div><div><span>Doc.</span><b style="font-size:16px">${esc(d.d || '—')}</b></div></div>` : ''}
    <p class="motivo">${esc(motivo || '')}</p>
    ${codigoPendiente ? '<button class="btn btn-claro btn-chico" id="dejarPasar">Dejar pasar igual</button>' : ''}`;
  if (codigoPendiente) $('#dejarPasar').onclick = () => procesar(codigoPendiente, { forzar: true });
  sonar(tipo);
  if (navigator.vibrate) navigator.vibrate(tipo === 'ok' ? 80 : [120, 60, 120]);
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

let audio;
function sonar(tipo) {
  try {
    audio = audio || new AudioContext();
    const tonos = tipo === 'ok' ? [[1046, 0, .09]] : tipo === 'aviso' ? [[660, 0, .12], [660, .16, .12]] : [[220, 0, .16], [196, .2, .22]];
    tonos.forEach(([f, t, d]) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(.0001, audio.currentTime + t);
      g.gain.exponentialRampToValueAtTime(.25, audio.currentTime + t + .01);
      g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + t + d);
      o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + d + .02);
    });
  } catch { /* sin audio */ }
}

/* ---------- Cámara ---------- */
let flujo = null, detector = null, bucle = null;
$('#btnCamara').addEventListener('click', iniciarCamara);
async function iniciarCamara() {
  if (!navigator.mediaDevices?.getUserMedia) { aviso('Este navegador no da acceso a la cámara. Usa «Subir foto del QR».'); return; }
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
  } catch (e) {
    aviso(e.name === 'NotAllowedError' ? 'Permiso de cámara negado. Actívalo en los ajustes del navegador.' : 'No se pudo abrir la cámara.');
    return;
  }
  const video = $('#video');
  video.srcObject = flujo; await video.play();
  $('#stCamara').classList.add('escaneando');
  const pista = flujo.getVideoTracks()[0];
  const cap = pista.getCapabilities ? pista.getCapabilities() : {};
  if (cap.torch) {
    const b = $('#btnLinterna'); b.hidden = false; let on = false;
    b.onclick = async () => { on = !on; await pista.applyConstraints({ advanced: [{ torch: on }] }); b.setAttribute('aria-pressed', on); };
  }
  if ('BarcodeDetector' in window) {
    try { const f = await BarcodeDetector.getSupportedFormats(); if (f.includes('qr_code')) detector = new BarcodeDetector({ formats: ['qr_code'] }); } catch { detector = null; }
  }
  const lienzo = $('#cuadro'), ctx = lienzo.getContext('2d', { willReadFrequently: true });
  const leer = async () => {
    if (!flujo) return;
    if (video.readyState >= 2) {
      let codigo = null;
      if (detector) {
        try { const r = await detector.detect(video); if (r[0]) codigo = r[0].rawValue; } catch { detector = null; }
      } else {
        const lado = 640, w = video.videoWidth, h = video.videoHeight, m = Math.min(w, h);
        lienzo.width = lienzo.height = lado;
        ctx.drawImage(video, (w - m) / 2, (h - m) / 2, m, m, 0, 0, lado, lado);
        const img = ctx.getImageData(0, 0, lado, lado);
        const r = window.jsQR(img.data, lado, lado, { inversionAttempts: 'dontInvert' });
        if (r) codigo = r.data;
      }
      if (codigo) await procesar(codigo);
    }
    bucle = setTimeout(leer, detector ? 120 : 180);
  };
  leer();
}
function detenerCamara() { if (flujo) flujo.getTracks().forEach(t => t.stop()); flujo = null; clearTimeout(bucle); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { detenerCamara(); $('#stCamara').classList.remove('escaneando'); } });

/* ---------- Foto del QR ---------- */
$('#subirQR').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  const img = await createImageBitmap(file);
  const c = document.createElement('canvas');
  const esc2 = Math.min(1, 1400 / Math.max(img.width, img.height));
  c.width = img.width * esc2; c.height = img.height * esc2;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height);
  const r = window.jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  e.target.value = '';
  if (!r) { aviso('No se encontró un QR en la foto. Acércate más y que esté nítido.'); return; }
  procesar(r.data, { forzar: false });
});

/* ---------- Manual ---------- */
$('#btnManual').addEventListener('click', () => { const f = $('#formManual'); f.hidden = !f.hidden; if (!f.hidden) f.pnr.focus(); });
$('#formManual').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  const pnr = f.pnr.value.trim().toUpperCase(), ap = f.apellido.value.trim().toUpperCase();
  const viaje = leerViajes().find(v => v.pnr === pnr);
  const i = viaje ? viaje.pasajeros.findIndex(p => p.apellido.toUpperCase() === ap) : -1;
  if (i < 0) { mostrar('mal', 'No encontrado', null, 'No hay una reserva con ese localizador y apellido en este equipo. Pide el pase o el documento.'); return; }
  procesar(await firmarPase(datosQR(viaje, viaje.pasajeros[i], i)), { forzar: false });
});

/* ---------- Pase de muestra ---------- */
const NOMBRES = [['Andrea', 'Rondón'], ['Luis', 'Salazar'], ['María', 'Guerra'], ['José', 'Medina'], ['Carla', 'Ibarra'], ['Pedro', 'Rangel'], ['Ana', 'Quintero'], ['Diego', 'Brito']];
let muestra = null;
$('#btnMuestra').addEventListener('click', async () => {
  const [n, a] = NOMBRES[Math.floor(Math.random() * NOMBRES.length)];
  const fila = 4 + Math.floor(Math.random() * 22), letra = 'ABCDEF'[Math.floor(Math.random() * 6)];
  const viaje = { pnr: Math.random().toString(36).slice(2, 8).toUpperCase(), tarifa: 'clasica', internacional: !(AEROPUERTOS[S.vuelo.origen].nac && AEROPUERTOS[S.vuelo.destino].nac), vuelo: S.vuelo, pasajeros: [{ nombre: n, apellido: a, documento: `V-${10000000 + Math.floor(Math.random() * 20000000)}`, asiento: `${fila}${letra}` }] };
  muestra = { viaje, codigo: await firmarPase(datosQR(viaje, viaje.pasajeros[0], 0)) };
  $('#muestraQR').innerHTML = qrSVG(muestra.codigo);
  $('#dlgMuestra').showModal();
});
$$('[data-cerrar]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
$$('[data-probar]').forEach(b => b.addEventListener('click', async () => {
  $('#dlgMuestra').close();
  const tipo = b.dataset.probar;
  if (tipo === 'ok') return procesar(muestra.codigo, { forzar: false });
  if (tipo === 'otro') {
    const otro = { ...muestra.viaje, vuelo: { ...muestra.viaje.vuelo, numero: 'TP999', fecha: sumar(S.vuelo.fecha, 2), puerta: 'B7' } };
    return procesar(await firmarPase(datosQR(otro, otro.pasajeros[0], 0)));
  }
  // alterado: se cambia el asiento a Ejecutiva sin volver a firmar
  procesar(alterarPase(muestra.codigo, { s: '1A', g: '1' }));
}));

/* ---------- Manifiesto y cierre ---------- */
$('#btnCSV').addEventListener('click', () => {
  const r = registro();
  const filas = [['hora', 'estado', 'pasajero', 'asiento', 'grupo', 'localizador', 'documento', 'nota', 'agente']].concat(r.map(x => [x.hora, x.estado, x.nombre || '', x.asiento || '', x.grupo || '', x.pnr || '', x.doc || '', x.nota || '', x.agente || '']));
  const csv = filas.map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = `manifiesto-${S.vuelo.numero}-${S.vuelo.fecha}.csv`; a.click();
});
$('#btnCerrar').addEventListener('click', () => {
  const r = registro(), ok = r.filter(x => x.estado === 'ok').length, mal = r.filter(x => x.estado === 'mal').length;
  detenerCamara(); $('#stCamara').classList.remove('escaneando');
  mostrar('ok', 'Embarque cerrado', null, `${ok} pasajeros abordaron · ${mal} pases rechazados · ${totalEsperado() - ok} sin presentarse. Descarga el manifiesto en CSV para la tripulación.`);
});

if (S) abrirEscaner();
