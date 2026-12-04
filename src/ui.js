// Utilidades de interfaz compartidas.
import { AEROPUERTOS, AEROLINEAS, CAMBIO_BS, fechaCorta } from './datos.js';
import { qrSVG, firmarPase, datosQR, horaEmbarque, grupoEmbarque, descargarICS } from './pase.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let moneda = 'USD';
export function fijarMoneda(m) { moneda = m; }
export function dinero(usd, m = moneda) {
  if (m === 'VES') return 'Bs ' + Math.round(usd * CAMBIO_BS).toLocaleString('es-VE');
  return '$' + Math.round(usd).toLocaleString('en-US');
}
export function dineroAmbos(usd) {
  return `${dinero(usd, 'USD')} · ${dinero(usd, 'VES')}`;
}

export function esc(t) {
  return String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let tt;
export function aviso(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg; t.classList.add('ver');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('ver'), 2600);
}

export function opcionesAeropuertos(select, { soloPrivados = false, valor } = {}) {
  const grupos = { Venezuela: [], Internacional: [] };
  Object.entries(AEROPUERTOS).forEach(([c, a]) => {
    if (!soloPrivados && a.privado) return;
    (a.nac ? grupos.Venezuela : grupos.Internacional).push(`<option value="${c}">${a.ciudad} (${c})</option>`);
  });
  select.innerHTML = Object.entries(grupos).map(([g, o]) => `<optgroup label="${g}">${o.join('')}</optgroup>`).join('');
  if (valor) select.value = valor;
}

const AVION_SVG = '<svg viewBox="0 0 54 20" fill="none" aria-hidden="true"><path d="M2 10h46" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M38 4l10 6-10 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Pase de abordar en HTML con QR firmado
export async function htmlPase(viaje, pax, i) {
  const v = viaje.vuelo;
  const datos = datosQR(viaje, pax, i);
  const codigo = await firmarPase(datos);
  const al = v.aerolinea ? AEROLINEAS[v.aerolinea] : null;
  return `<article class="pase" aria-label="Pase de abordar de ${esc(pax.nombre)} ${esc(pax.apellido)}">
    <div class="pase-cab"><img src="/assets/marca/logo-horizontal-blanco.svg" alt="Cabina"><span>${viaje.privado ? 'VUELO PRIVADO' : esc(al ? al.nombre.toUpperCase() : '')}</span></div>
    <div class="pase-ruta">
      <div><b>${v.origen}</b><small>${esc(AEROPUERTOS[v.origen].ciudad)}</small></div>
      ${AVION_SVG}
      <div class="der"><b>${v.destino}</b><small>${esc(AEROPUERTOS[v.destino].ciudad)}</small></div>
    </div>
    <div class="pase-datos">
      <div><span>Pasajero</span><b>${esc(pax.apellido.toUpperCase())}/${esc(pax.nombre.toUpperCase())}</b></div>
      <div><span>Vuelo</span><b>${esc(v.numero)}</b></div>
      <div><span>Fecha</span><b>${fechaCorta(v.fecha)}</b></div>
      <div><span>Embarque</span><b>${horaEmbarque(v.sale, viaje.internacional)}</b></div>
      <div><span>${viaje.privado ? 'Terminal' : 'Puerta'}</span><b>${viaje.privado ? 'FBO' : esc(v.puerta)}</b></div>
      <div><span>Asiento</span><b>${esc(pax.asiento)}</b></div>
      <div><span>Grupo</span><b>${grupoEmbarque(pax.asiento, viaje.tarifa)}</b></div>
      <div><span>Sale</span><b>${v.sale}</b></div>
      <div><span>Localizador</span><b class="mono">${viaje.pnr}</b></div>
    </div>
    <div class="pase-corte"></div>
    <div class="pase-qr">${qrSVG(codigo)}<small>SEC ${datos.sq} · ${esc(pax.documento || '')}</small></div>
  </article>`;
}

export async function pintarPases(cont, viaje) {
  const html = await Promise.all(viaje.pasajeros.map((p, i) => htmlPase(viaje, p, i)));
  cont.innerHTML = `<div class="pases">${html.join('')}</div>
    <div class="acciones-pase">
      <button class="btn btn-ambar" data-acc="imprimir">Imprimir o guardar PDF</button>
      <button class="btn btn-borde" data-acc="calendario">Agregar al calendario</button>
      <a class="btn btn-borde" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`Mi vuelo ${viaje.vuelo.numero} ${viaje.vuelo.origen}-${viaje.vuelo.destino} el ${viaje.vuelo.fecha} a las ${viaje.vuelo.sale}. Localizador ${viaje.pnr}. Check-in: https://cabina.qiuagency.com/checkin/`)}">Compartir por WhatsApp</a>
    </div>`;
  cont.querySelector('[data-acc="imprimir"]').onclick = () => print();
  cont.querySelector('[data-acc="calendario"]').onclick = () => descargarICS(viaje);
}

export function menuMovil() {
  const b = $('.menu-btn'), n = $('#nav');
  if (!b || !n) return;
  b.addEventListener('click', () => {
    const a = n.classList.toggle('abierto');
    b.setAttribute('aria-expanded', a);
  });
  n.addEventListener('click', e => { if (e.target.closest('a')) { n.classList.remove('abierto'); b.setAttribute('aria-expanded', 'false'); } });
}

export function registrarSW() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
}
