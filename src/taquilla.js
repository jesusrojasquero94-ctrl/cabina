// La cabina, en vivo: planta del avión con zonas tocables, foto desde cada zona y asientos exactos.
import { AEROPUERTOS, AEROLINEAS, TARIFAS, CABINA, buscarVuelos, ocupacion, fechaLarga, fmtDur } from './datos.js';
import { $, $$, dinero, esc, aviso } from './ui.js';

const ZONAS = {
  ejecutiva: { nombre: 'Ejecutiva', filas: [1, 3], foto: 'ejecutiva', texto: 'Asientos anchos de cuero, dos por lado y servicio a bordo. Sales primero del avión.' },
  adelante: { nombre: 'Adelante', filas: [4, 9], foto: 'adelante', texto: 'Cerca de la puerta: sales rápido y la vista por la ventanilla queda despejada, sin ala.' },
  ala: { nombre: 'Sobre el ala', filas: [10, 17], excluye: CABINA.salidas, foto: 'ala', texto: 'El punto más estable del avión. Por la ventanilla ves el ala y el winglet ámbar.' },
  salida: { nombre: 'Salida de emergencia', filas: CABINA.salidas, foto: 'salida', texto: 'Más espacio para las piernas. Solo mayores de 15 años y sin infantes.' },
  cola: { nombre: 'Cola', filas: [18, 27], foto: 'cola', texto: 'Más filas libres y cerca de los baños traseros. Por la ventanilla, el motor y el borde del ala.' },
};

function filasDe(z) {
  const zona = ZONAS[z];
  const lista = Array.isArray(zona.filas) && zona.filas.length === 2 && zona.filas[1] - zona.filas[0] > 1
    ? Array.from({ length: zona.filas[1] - zona.filas[0] + 1 }, (_, i) => zona.filas[0] + i)
    : zona.filas;
  return lista.filter(f => !(zona.excluye || []).includes(f));
}
function zonaDeFila(f) { return Object.keys(ZONAS).find(z => filasDe(z).includes(f)); }

export function costoAsientoTaquilla(id, tarifa) {
  const fila = parseInt(id, 10);
  if (fila <= 3) return 90;
  if (CABINA.salidas.includes(fila)) return tarifa === 'flex' ? 0 : 25;
  if (fila <= 8) return tarifa === 'basica' ? 15 : tarifa === 'clasica' ? 9 : 0;
  return tarifa === 'basica' ? 7 : 0;
}

export async function iniciarTaquilla({ alComprar, manana }) {
  const raiz = $('#cabinaViva');
  if (!raiz) return;
  let planta;
  try { planta = await fetch('/assets/recorrido/planta.json').then(r => r.json()); } catch { return; }
  const vuelos = buscarVuelos('CCS', 'PMV', manana);
  const S = { vuelo: vuelos[0], zona: null, pax: 1, asientos: [], tarifa: 'clasica' };
  S.ocupados = ocupacion(S.vuelo);

  const svg = $('#plano', raiz), panel = $('#panelCabina', raiz);
  const AN = planta.ancho, AL = planta.alto;
  svg.setAttribute('viewBox', `0 0 ${AN} ${AL}`);

  function vistaInicial() {
    // avión completo; en pantallas angostas, el fuselaje
    return innerWidth < 760 ? [640, 330, 1820, 1365 - 330] : [120, 60, 2560, 1420];
  }
  let vb = vistaInicial(), animando = null;
  function irA(destino) {
    const desde = vb.slice();
    const t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 650;
    cancelAnimationFrame(animando);
    const paso = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      vb = desde.map((v, i) => v + (destino[i] - v) * e);
      svg.setAttribute('viewBox', vb.map(n => n.toFixed(1)).join(' '));
      if (k < 1) animando = requestAnimationFrame(paso);
    };
    animando = requestAnimationFrame(paso);
  }
  function cajaZona(z) {
    const r = planta.zonas.find(x => x.id === z).rects;
    const x1 = Math.min(...r.map(a => a[0])), y1 = Math.min(...r.map(a => a[1]));
    const x2 = Math.max(...r.map(a => a[0] + a[2])), y2 = Math.max(...r.map(a => a[1] + a[3]));
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    const ar = svg.clientWidth / Math.max(1, svg.clientHeight);
    const h = Math.max((y2 - y1) * 2.4, ((x2 - x1) * 2.2) / ar);
    const ww = h * ar;
    return [cx - ww / 2, cy - h / 2, ww, h];
  }

  function pintarPlano() {
    const img = innerWidth < 760 ? 'planta-movil.webp' : 'planta.webp';
    svg.innerHTML = `<image href="/assets/recorrido/${img}" x="0" y="0" width="${AN}" height="${AL}"/>
      ${planta.zonas.map(z => {
        const [ex, ey] = z.etiqueta;
        const libres = libresZona(z.id);
        return `<g class="zona-p ${S.zona === z.id ? 'elegida' : ''}" data-zona="${z.id}" tabindex="0" role="button" aria-label="Zona ${esc(z.nombre)}, ${libres} asientos libres, desde ${dinero(desdeZona(z.id))}">
        ${z.rects.map(r => `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="22"/>`).join('')}
        <g class="etq" transform="translate(${ex} ${ey})"><rect x="-270" y="-74" width="540" height="148" rx="74"/><text y="-10">${esc(z.corto || z.nombre)}</text><text class="pr" y="46">${dinero(desdeZona(z.id))} · ${libres} libres</text></g></g>`;
      }).join('')}`;
    $$('[data-zona]', svg).forEach(g => {
      const ir = () => elegirZona(g.dataset.zona);
      g.addEventListener('click', ir);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
      g.addEventListener('mouseenter', () => panel.querySelector(`[data-zona-l="${g.dataset.zona}"]`)?.classList.add('foco'));
      g.addEventListener('mouseleave', () => panel.querySelector(`[data-zona-l="${g.dataset.zona}"]`)?.classList.remove('foco'));
    });
  }

  function libresZona(z) { return filasDe(z).reduce((s, f) => s + (f <= 3 ? 4 : 6) - [...S.ocupados].filter(id => parseInt(id, 10) === f).length, 0); }
  function precioBase() { return Math.round(S.vuelo.precio * TARIFAS.find(t => t.id === S.tarifa).factor); }
  function desdeZona(z) { return precioBase() + Math.min(...filasDe(z).map(f => costoAsientoTaquilla(`${f}A`, S.tarifa))); }

  function pintarVuelos() {
    $('#vuelosCabina', raiz).innerHTML = vuelos.map(v => `<button class="chip-vuelo" data-v="${v.id}" aria-pressed="${v.id === S.vuelo.id}">
      <b>${v.sale}</b><span>${v.numero} · ${fmtDur(v.duracion)}</span><em>${dinero(Math.round(v.precio * 1.28))}</em></button>`).join('');
    $$('[data-v]', raiz).forEach(b => b.onclick = () => {
      S.vuelo = vuelos.find(v => v.id === b.dataset.v); S.ocupados = ocupacion(S.vuelo); S.asientos = [];
      pintarVuelos(); pintarPlano(); pintarPanel();
    });
    $('#tituloVuelo', raiz).textContent = `${AEROLINEAS[S.vuelo.aerolinea].nombre} · ${S.vuelo.numero} · Caracas → Porlamar · ${fechaLarga(S.vuelo.fecha)}`;
  }

  function elegirZona(z) {
    S.zona = z;
    irA(z ? cajaZona(z) : vistaInicial());
    pintarPlano(); pintarPanel();
    if (z && innerWidth < 900) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function pintarPanel() {
    if (!S.zona) {
      panel.innerHTML = `<div class="pc-cab"><h3>Zonas de la cabina</h3><p>Toca una zona en el avión o en la lista.</p></div>
        <ul class="pc-zonas">${Object.entries(ZONAS).map(([id, z]) => `<li><button data-zona-l="${id}"><span><b>${z.nombre}</b><small>Filas ${filasDe(id)[0]}–${filasDe(id).slice(-1)[0]} · ${libresZona(id)} libres</small></span><em>${dinero(desdeZona(id))}</em></button></li>`).join('')}</ul>
        <div class="pc-tarifa">${tarifasHTML()}</div>`;
      $$('[data-zona-l]', panel).forEach(b => {
        b.onclick = () => elegirZona(b.dataset.zonaL);
        b.onmouseenter = () => svg.querySelector(`[data-zona="${b.dataset.zonaL}"]`)?.classList.add('foco');
        b.onmouseleave = () => svg.querySelector(`[data-zona="${b.dataset.zonaL}"]`)?.classList.remove('foco');
      });
      enlazarTarifas();
      return;
    }
    const z = ZONAS[S.zona];
    const filas = filasDe(S.zona);
    const ultimo = S.asientos[S.asientos.length - 1];
    const ventana = !ultimo || /[AF]$/.test(ultimo);
    const foto = ventana ? z.foto : 'pasillo';
    const eje = S.zona === 'ejecutiva';
    const letras = eje ? ['A', 'C', 'D', 'F'] : ['A', 'B', 'C', 'D', 'E', 'F'];
    const mitad = letras.length / 2;
    const total = S.asientos.reduce((s, a) => s + precioBase() + costoAsientoTaquilla(a, S.tarifa), 0);
    panel.innerHTML = `<div class="pc-cab"><button class="pc-volver" data-volver aria-label="Volver a todas las zonas">←</button><div><h3>${z.nombre}</h3><p>Filas ${filas[0]}–${filas.slice(-1)[0]} · ${libresZona(S.zona)} asientos libres</p></div></div>
      <figure class="pc-foto"><img src="/assets/vistas/${foto}.webp" srcset="/assets/vistas/${foto}.webp 1x, /assets/vistas/${foto}-hd.webp 2x" alt="Vista desde un asiento de ${ventana ? 'ventanilla' : 'pasillo'} en la zona ${esc(z.nombre)}" loading="lazy">
        <figcaption>${ultimo ? `Vista desde el ${ultimo}` : `Vista desde ${ventana ? 'la ventanilla' : 'el pasillo'}`} · recreación</figcaption></figure>
      <p class="pc-texto">${z.texto}</p>
      <div class="pc-pax"><span>Pasajeros</span><div>${[1, 2, 3, 4].map(n => `<button data-pax="${n}" aria-pressed="${S.pax === n}">${n}</button>`).join('')}</div></div>
      <div class="pc-asientos" role="group" aria-label="Asientos de la zona ${esc(z.nombre)}">
        <div class="pc-fila pc-letras ${eje ? 'eje' : ''}">${letras.slice(0, mitad).map(l => `<span>${l}</span>`).join('')}<span></span>${letras.slice(mitad).map(l => `<span>${l}</span>`).join('')}</div>
        ${filas.map(f => `<div class="pc-fila ${eje ? 'eje' : ''}">${letras.slice(0, mitad).map(l => btn(f, l)).join('')}<span class="n">${f}</span>${letras.slice(mitad).map(l => btn(f, l)).join('')}</div>`).join('')}
      </div>
      <div class="pc-total"><div><small>${S.asientos.length ? `${S.asientos.join(', ')} · Tarifa ${TARIFAS.find(t => t.id === S.tarifa).nombre}` : `Escoge ${S.pax > 1 ? `${S.pax} asientos` : 'tu asiento'}`}</small><b>${S.asientos.length ? dinero(total) : `desde ${dinero(desdeZona(S.zona))}`}</b></div>
        <button class="btn btn-ambar" data-comprar ${S.asientos.length === S.pax ? '' : 'disabled'}>Comprar</button></div>
      <div class="pc-tarifa">${tarifasHTML()}</div>`;
    $('[data-volver]', panel).onclick = () => elegirZona(null);
    $$('[data-pax]', panel).forEach(b => b.onclick = () => { S.pax = +b.dataset.pax; S.asientos = S.asientos.slice(0, S.pax); pintarPanel(); pintarPlano(); });
    $$('[data-as]', panel).forEach(b => b.onclick = () => {
      const id = b.dataset.as;
      const i = S.asientos.indexOf(id);
      if (i >= 0) S.asientos.splice(i, 1);
      else { if (S.asientos.length >= S.pax) S.asientos.shift(); S.asientos.push(id); }
      pintarPanel(); pintarPlano();
    });
    $('[data-comprar]', panel).onclick = () => alComprar({ vuelo: S.vuelo, tarifa: S.tarifa, asientos: S.asientos.slice(), pax: S.pax });
    enlazarTarifas();
  }
  function btn(f, l) {
    const id = `${f}${l}`;
    const oc = S.ocupados.has(id), el = S.asientos.includes(id);
    const c = costoAsientoTaquilla(id, S.tarifa);
    return `<button class="pc-as ${el ? 'el' : ''}" data-as="${id}" ${oc ? 'disabled' : ''} aria-pressed="${el}" aria-label="Asiento ${id}${oc ? ', ocupado' : `, ${c ? '+' + dinero(c) : 'incluido'}`}">${el ? id : ''}</button>`;
  }
  function tarifasHTML() {
    return `<span>Tarifa</span><div>${TARIFAS.map(t => `<button data-tar="${t.id}" aria-pressed="${S.tarifa === t.id}">${t.nombre}</button>`).join('')}</div>`;
  }
  function enlazarTarifas() { $$('[data-tar]', panel).forEach(b => b.onclick = () => { S.tarifa = b.dataset.tar; pintarPanel(); }); }

  pintarVuelos(); pintarPlano(); pintarPanel();
  svg.setAttribute('viewBox', vb.join(' '));
  addEventListener('resize', () => { if (S.zona) irA(cajaZona(S.zona)); });
  return { elegirZona };
}

export { ZONAS, zonaDeFila };
