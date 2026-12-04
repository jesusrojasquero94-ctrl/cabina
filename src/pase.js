// Pase de abordar: firma, verificación, QR y almacenamiento local.
// Demo: la clave vive en el navegador. En producción la firma se hace en el servidor
// con una clave privada (ECDSA) y el escáner solo guarda la clave pública.

const CLAVE_DEMO = 'cabina-demo-2026-qiu-agency';
const PREFIJO = 'CBN1';

const enc = new TextEncoder();

function b64url(bytes) {
  let s = '';
  bytes.forEach(b => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deB64url(txt) {
  const s = atob(txt.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((txt.length + 3) % 4));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}

async function hmac(texto) {
  const k = await crypto.subtle.importKey('raw', enc.encode(CLAVE_DEMO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(texto)));
  return b64url(sig).slice(0, 22);
}

export async function firmarPase(datos) {
  const cuerpo = b64url(enc.encode(JSON.stringify(datos)));
  const base = `${PREFIJO}.${cuerpo}`;
  return `${base}.${await hmac(base)}`;
}

// Devuelve { ok, datos, motivo }
export async function verificarPase(texto) {
  const partes = String(texto || '').trim().split('.');
  if (partes.length !== 3 || partes[0] !== PREFIJO) return { ok: false, motivo: 'Este código no es un pase de Cabina.' };
  let datos;
  try {
    datos = JSON.parse(new TextDecoder().decode(deB64url(partes[1])));
  } catch {
    return { ok: false, motivo: 'El código está dañado o incompleto.' };
  }
  const esperado = await hmac(`${partes[0]}.${partes[1]}`);
  if (esperado !== partes[2]) return { ok: false, datos, motivo: 'Firma inválida: el pase fue alterado o no lo emitió Cabina.' };
  return { ok: true, datos };
}

export function localizador() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(r, x => L[x % L.length]).join('');
}

// Dibuja un QR en un <canvas> o devuelve SVG
export function qrSVG(texto, { oscuro = '#0B1530', claro = '#FFFFFF', margen = 2 } = {}) {
  const qr = window.qrcode(0, 'M');
  qr.addData(texto);
  qr.make();
  const n = qr.getModuleCount();
  const t = n + margen * 2;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + margen} ${y + margen}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges" role="img" aria-label="Código QR del pase de abordar"><rect width="${t}" height="${t}" fill="${claro}"/><path d="${d}" fill="${oscuro}"/></svg>`;
}

const LLAVE = 'cabina.viajes';

export function leerViajes() {
  try { return JSON.parse(localStorage.getItem(LLAVE) || '[]'); } catch { return []; }
}

export function guardarViaje(v) {
  try {
    const lista = leerViajes().filter(x => x.pnr !== v.pnr);
    lista.unshift(v);
    localStorage.setItem(LLAVE, JSON.stringify(lista.slice(0, 30)));
  } catch { /* almacenamiento no disponible */ }
}

export function buscarViaje(pnr, apellido) {
  const a = (apellido || '').trim().toUpperCase();
  return leerViajes().find(v => v.pnr === pnr.trim().toUpperCase() && v.pasajeros.some(p => p.apellido.toUpperCase() === a));
}

// Hora de embarque: 40 min antes en nacionales, 60 en internacionales
export function horaEmbarque(sale, internacional) {
  const [h, m] = sale.split(':').map(Number);
  const t = h * 60 + m - (internacional ? 60 : 40);
  const r = (t + 1440) % 1440;
  return `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`;
}

export function grupoEmbarque(asiento, tarifa) {
  const fila = parseInt(asiento, 10);
  if (fila <= 3) return '1';
  if (tarifa === 'flex') return '2';
  if (/[AF]$/.test(asiento)) return '3';
  return fila >= 16 ? '4' : '5';
}

// Datos que viajan dentro del QR (cortos a propósito)
export function datosQR(viaje, pax, i) {
  const v = viaje.vuelo;
  return {
    v: 1, l: viaje.pnr, n: `${pax.apellido}/${pax.nombre}`.toUpperCase(), d: pax.documento,
    f: v.numero, fe: v.fecha, o: v.origen, de: v.destino, s: pax.asiento, g: grupoEmbarque(pax.asiento, viaje.tarifa),
    p: v.puerta, h: horaEmbarque(v.sale, viaje.internacional), sq: String(i + 1 + (viaje.pnr.charCodeAt(0) % 40)).padStart(3, '0'),
    t: viaje.tarifa, pv: viaje.privado ? 1 : 0,
  };
}

export function descargarICS(viaje) {
  const v = viaje.vuelo;
  const f = v.fecha.replace(/-/g, '');
  const [h, m] = v.sale.split(':');
  const fin = new Date(`${v.fecha}T${v.sale}:00`);
  fin.setMinutes(fin.getMinutes() + v.duracion);
  const pad = x => String(x).padStart(2, '0');
  const ff = `${fin.getFullYear()}${pad(fin.getMonth() + 1)}${pad(fin.getDate())}T${pad(fin.getHours())}${pad(fin.getMinutes())}00`;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cabina//ES', 'BEGIN:VEVENT', `UID:${viaje.pnr}@cabina.qiuagency.com`,
    `DTSTART:${f}T${h}${m}00`, `DTEND:${ff}`, `SUMMARY:Vuelo ${v.numero} ${v.origen}-${v.destino} (${viaje.pnr})`,
    `DESCRIPTION:Localizador ${viaje.pnr}. Puerta ${v.puerta}. Embarque ${horaEmbarque(v.sale, viaje.internacional)}.`,
    'BEGIN:VALARM', 'TRIGGER:-PT3H', 'ACTION:DISPLAY', 'DESCRIPTION:Sal al aeropuerto', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = `vuelo-${viaje.pnr}.ics`;
  a.click();
}

// Solo para la demo del escáner: cambia datos del pase sin volver a firmarlo.
export function alterarPase(codigo, cambios) {
  const [p, cuerpo, firma] = codigo.split('.');
  const datos = JSON.parse(new TextDecoder().decode(deB64url(cuerpo)));
  Object.assign(datos, cambios);
  return `${p}.${b64url(enc.encode(JSON.stringify(datos)))}.${firma}`;
}
