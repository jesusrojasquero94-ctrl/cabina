// Recorrido por cuadros (como Tribuna): las imágenes avanzan con el scroll y se funden entre sí.
// Carga primero una base liviana y pide cuadros de detalle solo cerca de donde va el scroll.

export function iniciarSecuencia({ lienzo, seccion, manifiesto, alProgreso }) {
  const ctx = lienzo.getContext('2d', { alpha: false });
  const N = manifiesto.n;
  const ruta = (dir, i) => `${manifiesto.raiz}${dir}${String(i + 1).padStart(3, '0')}.${manifiesto.ext}`;
  const base = new Array(N), hd = new Map();
  const red = navigator.connection || {};
  const ahorro = red.saveData || /2g/.test(red.effectiveType || '');
  const usarHD = !ahorro && (innerWidth * devicePixelRatio > 1300);
  let listos = 0;

  function cargar(i, dir) {
    return new Promise(r => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => r(img);
      img.onerror = () => r(null);
      img.src = ruta(dir, i);
    });
  }

  // orden: paradas, luego 1 de cada 16, 8, 4, 2 y el resto
  const orden = [], visto = new Set();
  const agregar = i => { if (i >= 0 && i < N && !visto.has(i)) { visto.add(i); orden.push(i); } };
  (manifiesto.paradas || []).forEach(p => agregar(Math.round(p * (N - 1))));
  agregar(0);
  [16, 8, 4, 2, 1].forEach(paso => { for (let i = 0; i < N; i += paso) agregar(i); });

  let cursor = 0;
  const simultaneos = ahorro ? 2 : 6;
  function siguiente() {
    if (cursor >= orden.length) return;
    const i = orden[cursor++];
    cargar(i, manifiesto.base).then(img => {
      if (img) { base[i] = img; listos++; if (listos === 1) dibujar(true); }
      seccion.style.setProperty('--carga', (listos / N).toFixed(3));
      if (listos === N) seccion.classList.add('cargado');
      siguiente();
    });
  }
  for (let k = 0; k < simultaneos; k++) siguiente();

  // ventana de detalle alrededor del cuadro actual
  let pidiendo = new Set();
  function pedirHD(centro) {
    if (!usarHD) return;
    const radio = 5;
    for (let i = Math.max(0, centro - radio); i <= Math.min(N - 1, centro + radio); i++) {
      if (hd.has(i) || pidiendo.has(i)) continue;
      pidiendo.add(i);
      cargar(i, manifiesto.hd).then(img => { pidiendo.delete(i); if (img) { hd.set(i, img); if (Math.abs(i - actual) < 2) dibujar(true); } });
    }
    for (const k of hd.keys()) if (Math.abs(k - centro) > radio * 3) hd.delete(k);
  }

  function cercano(i) {
    if (hd.has(i)) return hd.get(i);
    if (base[i]) return base[i];
    for (let d = 1; d < N; d++) {
      if (base[i - d]) return base[i - d];
      if (base[i + d]) return base[i + d];
    }
    return null;
  }

  let W = 0, H = 0;
  function ajustar() {
    const r = Math.min(devicePixelRatio, 2);
    W = Math.round(lienzo.clientWidth * r); H = Math.round(lienzo.clientHeight * r);
    lienzo.width = W; lienzo.height = H;
    dibujar(true);
  }

  function pintar(img, alfa) {
    if (!img) return;
    const ir = img.width / img.height, cr = W / H;
    let w, h;
    if (cr > ir) { w = W; h = W / ir; } else { h = H; w = H * ir; }
    // en pantallas verticales el avión queda a la derecha: se corre el encuadre
    const foco = cr < 1 ? (manifiesto.focoMovil ?? 0.62) : 0.5;
    const x = (W - w) * foco, y = (H - h) / 2;
    ctx.globalAlpha = alfa;
    ctx.drawImage(img, x, y, w, h);
  }

  let progreso = 0, objetivo = 0, actual = 0, ultimoDibujo = -1;
  function dibujar(forzar) {
    const f = progreso * (N - 1);
    const i = Math.floor(f), t = f - i;
    const clave = Math.round(f * 40);
    if (!forzar && clave === ultimoDibujo) return;
    ultimoDibujo = clave;
    actual = i;
    const a = cercano(i), b = cercano(Math.min(N - 1, i + 1));
    if (!a) return;
    pintar(a, 1);
    if (b && b !== a && t > 0.02) pintar(b, t);
    ctx.globalAlpha = 1;
  }

  function bucle() {
    const d = objetivo - progreso;
    if (Math.abs(d) > 0.0004) {
      progreso += d * 0.18;
      dibujar(false);
      pedirHD(Math.round(progreso * (N - 1)));
    }
    requestAnimationFrame(bucle);
  }

  addEventListener('resize', ajustar);
  ajustar();
  bucle();

  return {
    fijar(p) { objetivo = Math.max(0, Math.min(1, p)); alProgreso && alProgreso(objetivo); },
    get progreso() { return progreso; },
  };
}
