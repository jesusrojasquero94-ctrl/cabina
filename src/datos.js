// Datos de demostración de Cabina. Aerolíneas, vuelos y precios inventados.

export const AEROPUERTOS = {
  CCS: { ciudad: 'Caracas', nombre: 'Maiquetía Simón Bolívar', pais: 'Venezuela', lat: 10.6031, lon: -66.9906, nac: true },
  BLA: { ciudad: 'Barcelona', nombre: 'General José Antonio Anzoátegui', pais: 'Venezuela', lat: 10.1071, lon: -64.6892, nac: true },
  PMV: { ciudad: 'Porlamar', nombre: 'Santiago Mariño, Margarita', pais: 'Venezuela', lat: 10.9126, lon: -63.9666, nac: true },
  PZO: { ciudad: 'Puerto Ordaz', nombre: 'Manuel Carlos Piar', pais: 'Venezuela', lat: 8.2885, lon: -62.7604, nac: true },
  MAR: { ciudad: 'Maracaibo', nombre: 'La Chinita', pais: 'Venezuela', lat: 10.5582, lon: -71.7279, nac: true },
  VLN: { ciudad: 'Valencia', nombre: 'Arturo Michelena', pais: 'Venezuela', lat: 10.1497, lon: -67.9284, nac: true },
  BRM: { ciudad: 'Barquisimeto', nombre: 'Jacinto Lara', pais: 'Venezuela', lat: 10.0427, lon: -69.3586, nac: true },
  VIG: { ciudad: 'El Vigía', nombre: 'Juan Pablo Pérez Alfonzo', pais: 'Venezuela', lat: 8.6241, lon: -71.6727, nac: true },
  CUM: { ciudad: 'Cumaná', nombre: 'Antonio José de Sucre', pais: 'Venezuela', lat: 10.4503, lon: -64.1305, nac: true },
  LRV: { ciudad: 'Los Roques', nombre: 'Gran Roque', pais: 'Venezuela', lat: 11.9500, lon: -66.6700, nac: true, privado: true },
  CAJ: { ciudad: 'Canaima', nombre: 'Canaima', pais: 'Venezuela', lat: 6.2320, lon: -62.8544, nac: true, privado: true },
  MIA: { ciudad: 'Miami', nombre: 'Miami International', pais: 'Estados Unidos', lat: 25.7959, lon: -80.2870 },
  CUR: { ciudad: 'Curazao', nombre: 'Hato', pais: 'Curazao', lat: 12.1889, lon: -68.9598 },
  AUA: { ciudad: 'Aruba', nombre: 'Reina Beatrix', pais: 'Aruba', lat: 12.5014, lon: -70.0152 },
  BOG: { ciudad: 'Bogotá', nombre: 'El Dorado', pais: 'Colombia', lat: 4.7016, lon: -74.1469 },
  MDE: { ciudad: 'Medellín', nombre: 'José María Córdova', pais: 'Colombia', lat: 6.1645, lon: -75.4231 },
  PTY: { ciudad: 'Panamá', nombre: 'Tocumen', pais: 'Panamá', lat: 9.0714, lon: -79.3835 },
  SDQ: { ciudad: 'Santo Domingo', nombre: 'Las Américas', pais: 'Rep. Dominicana', lat: 18.4297, lon: -69.6689 },
};

// Aerolíneas ficticias de la demo
export const AEROLINEAS = {
  TP: { nombre: 'Tepuy Air', color: '#F5A524' },
  BC: { nombre: 'Brisa Caribe', color: '#3FC1C9' },
  LL: { nombre: 'Llanos Express', color: '#E2725B' },
};

// Rutas comerciales (origen-destino) con aerolínea y salidas diarias (hora local)
export const RUTAS = [
  ['CCS', 'PMV', 'TP', ['06:40', '11:20', '17:05']],
  ['CCS', 'BLA', 'TP', ['07:15', '15:30']],
  ['CCS', 'PZO', 'BC', ['08:00', '16:45']],
  ['CCS', 'MAR', 'LL', ['06:20', '12:10', '18:40']],
  ['CCS', 'VIG', 'LL', ['09:30']],
  ['CCS', 'BRM', 'BC', ['10:15']],
  ['CCS', 'CUM', 'TP', ['13:40']],
  ['BLA', 'PMV', 'TP', ['08:50', '14:20']],
  ['BLA', 'MIA', 'TP', ['09:10']],
  ['BLA', 'CUR', 'TP', ['12:30']],
  ['VLN', 'MIA', 'BC', ['11:00']],
  ['VLN', 'PMV', 'BC', ['07:45']],
  ['CCS', 'MIA', 'TP', ['08:30', '19:20']],
  ['CCS', 'BOG', 'LL', ['07:05', '16:10']],
  ['CCS', 'MDE', 'LL', ['10:40']],
  ['CCS', 'PTY', 'BC', ['06:55', '14:35']],
  ['CCS', 'CUR', 'BC', ['09:45']],
  ['CCS', 'AUA', 'BC', ['15:20']],
  ['CCS', 'SDQ', 'TP', ['11:50']],
  ['MAR', 'PTY', 'LL', ['09:00']],
  ['MAR', 'BOG', 'LL', ['13:15']],
];

export const TARIFAS = [
  { id: 'basica', nombre: 'Básica', factor: 1, incluye: ['Artículo personal', 'Asiento asignado al azar'], no: ['Maleta de bodega', 'Cambios'] },
  { id: 'clasica', nombre: 'Clásica', factor: 1.28, incluye: ['Equipaje de mano 10 kg', 'Maleta de bodega 23 kg', 'Escoge tu asiento'], no: ['Cambios sin costo'], destacada: true },
  { id: 'flex', nombre: 'Flex', factor: 1.62, incluye: ['Todo lo de Clásica', 'Cambios sin costo', 'Embarque prioritario', 'Millas x2'], no: [] },
];

// Categorías de vuelo privado (precio por hora de vuelo, USD, demo)
export const JETS = [
  { id: 'turbo', nombre: 'Turbohélice', ejemplo: 'King Air 350 o similar', plazas: 8, vel: 500, hora: 2400, pista: true, nota: 'Llega a pistas cortas: Los Roques, Canaima' },
  { id: 'ligero', nombre: 'Jet ligero', ejemplo: 'Citation CJ3 o similar', plazas: 7, vel: 720, hora: 3600, nota: 'Ideal para 2 a 6 personas en vuelos de hasta 3 h' },
  { id: 'mediano', nombre: 'Jet mediano', ejemplo: 'Learjet 60 o similar', plazas: 8, vel: 780, hora: 4900, nota: 'Cabina de pie, baño cerrado' },
  { id: 'super', nombre: 'Súper mediano', ejemplo: 'Challenger 350 o similar', plazas: 9, vel: 830, hora: 6800, nota: 'Alcance para Miami sin escala' },
  { id: 'grande', nombre: 'Jet grande', ejemplo: 'Gulfstream G450 o similar', plazas: 14, vel: 850, hora: 9800, nota: 'Camas, cocina y tripulación de cabina' },
];

// Configuración de cabina comercial (tipo 737): filas 1-3 Ejecutiva 2-2, 4-27 Económica 3-3
export const CABINA = {
  ejecutiva: { filas: [1, 3], letras: ['A', 'C', 'D', 'F'] },
  economica: { filas: [4, 27], letras: ['A', 'B', 'C', 'D', 'E', 'F'] },
  salidas: [12, 13],
  ala: [10, 17],
  sinFila: [], // aviones con fila 13 omitida: no en esta demo
};

export const CAMBIO_BS = 52.4; // tasa de demostración Bs por USD

export function distanciaKm(a, b) {
  const A = AEROPUERTOS[a], B = AEROPUERTOS[b];
  const R = 6371, r = Math.PI / 180;
  const dLat = (B.lat - A.lat) * r, dLon = (B.lon - A.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(A.lat * r) * Math.cos(B.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Generador pseudoaleatorio con semilla para que la demo sea estable
export function azar(semilla) {
  let s = 0;
  for (const c of String(semilla)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function duracionMin(km, vel = 780) {
  return Math.round((km / vel) * 60 + 25);
}

export function sumarMin(hhmm, min) {
  const [h, m] = hhmm.split(':').map(Number);
  const t = h * 60 + m + min;
  const d = Math.floor(t / 1440);
  const r = ((t % 1440) + 1440) % 1440;
  return { hora: `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`, dias: d };
}

export function fmtDur(min) {
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

// Vuelos comerciales disponibles en una fecha
export function buscarVuelos(origen, destino, fechaISO) {
  const salida = [];
  for (const [o, d, al, horas] of RUTAS) {
    const ida = o === origen && d === destino;
    const vuelta = o === destino && d === origen;
    if (!ida && !vuelta) continue;
    const km = distanciaKm(origen, destino);
    const dur = duracionMin(km);
    horas.forEach((hora, i) => {
      const hs = vuelta ? sumarMin(hora, 150 + i * 35).hora : hora;
      const rnd = azar(`${origen}${destino}${fechaISO}${hs}`);
      const base = Math.max(49, Math.round(km * 0.16 + 38));
      const demanda = 0.82 + rnd() * 0.55;
      const precio = Math.round(base * demanda);
      const num = `${al}${(100 + ((origen.charCodeAt(0) * 7 + destino.charCodeAt(1) * 3 + i * 11) % 899))}`;
      const libres = Math.round(4 + rnd() * 60);
      const llegada = sumarMin(hs, dur);
      salida.push({
        id: `${num}-${fechaISO}`, numero: num, aerolinea: al, origen, destino, fecha: fechaISO,
        sale: hs, llega: llegada.hora, masDias: llegada.dias, duracion: dur, km: Math.round(km),
        avion: km > 900 ? 'Boeing 737-800' : 'Boeing 737-400', precio, libres,
        puerta: `${String.fromCharCode(65 + Math.floor(rnd() * 3))}${1 + Math.floor(rnd() * 12)}`,
      });
    });
  }
  return salida.sort((a, b) => a.sale.localeCompare(b.sale));
}

export function precioMinimoDia(origen, destino, fechaISO) {
  const v = buscarVuelos(origen, destino, fechaISO);
  return v.length ? Math.min(...v.map(x => x.precio)) : null;
}

// Cotización de vuelo privado
export function cotizarPrivado(origen, destino, pax, idaYVuelta) {
  const km = distanciaKm(origen, destino);
  return JETS.filter(j => j.plazas >= pax)
    .filter(j => !(AEROPUERTOS[origen].privado || AEROPUERTOS[destino].privado) || j.pista)
    .map(j => {
      const horas = Math.max(1, km / j.vel + 0.35);
      const tramos = idaYVuelta ? 2 : 1;
      const total = Math.round((horas * j.hora * tramos + 650 * tramos) / 10) * 10;
      return { ...j, horas, total, dur: Math.round(horas * 60) };
    });
}

// Tramos vacíos (empty legs) de demostración
export function tramosVacios(hoyISO) {
  const pares = [['CCS', 'PMV', 'ligero'], ['MIA', 'VLN', 'super'], ['PZO', 'CAJ', 'turbo'], ['CCS', 'LRV', 'turbo'], ['BOG', 'CCS', 'mediano'], ['PMV', 'CUR', 'ligero']];
  return pares.map(([o, d, cat], i) => {
    const jet = JETS.find(j => j.id === cat);
    const km = distanciaKm(o, d);
    const normal = Math.round(((km / jet.vel + 0.35) * jet.hora + 650) / 10) * 10;
    const f = new Date(hoyISO + 'T12:00:00');
    f.setDate(f.getDate() + 1 + i);
    return { id: `EL${i + 1}`, origen: o, destino: d, jet, fecha: f.toISOString().slice(0, 10), hora: ['07:30', '10:00', '14:15', '08:45', '16:30', '11:10'][i], normal, precio: Math.round(normal * (0.38 + (i % 3) * 0.07) / 10) * 10 };
  });
}

export function hoyISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function fechaLarga(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function fechaCorta(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-VE', { day: '2-digit', month: 'short' }).replace('.', '');
}

// Asientos ocupados de un vuelo (estable para el mismo vuelo)
export function ocupacion(vuelo, minLibres = 30) {
  const r = azar(vuelo.id);
  const todos = [];
  for (let f = 1; f <= 27; f++) (f <= 3 ? ['A', 'C', 'D', 'F'] : ['A', 'B', 'C', 'D', 'E', 'F']).forEach(l => todos.push(`${f}${l}`));
  const ocupar = todos.length - Math.max(vuelo.libres * 2, minLibres);
  const set = new Set();
  todos.sort(() => r() - 0.5).slice(0, ocupar).forEach(id => set.add(id));
  return set;
}
