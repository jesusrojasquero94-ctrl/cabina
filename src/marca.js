// Manual de marca: pase de abordar real como aplicación.
import { buscarVuelos, hoyISO } from './datos.js';
import { htmlPase } from './ui.js';
import { menuMovil } from './ui.js';

menuMovil();
const d = new Date(hoyISO() + 'T12:00:00'); d.setDate(d.getDate() + 1);
const vuelo = buscarVuelos('CCS', 'PMV', d.toISOString().slice(0, 10))[0];
const viaje = { pnr: 'CBN7QX', tarifa: 'clasica', internacional: false, vuelo, pasajeros: [{ nombre: 'Andrea', apellido: 'Rondón', documento: 'V-12345678', asiento: '14A' }] };
htmlPase(viaje, viaje.pasajeros[0], 0).then(h => { document.getElementById('paseManual').innerHTML = h; });
