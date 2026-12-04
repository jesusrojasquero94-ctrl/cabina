// Vista 3D desde el asiento elegido (taquilla y check-in).
import * as THREE from 'three';
import { construirCabina, vistaDesdeAsiento, texturaVentana } from './cabina3d.js';

export function crearVista(lienzo) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x0B1530);
  const cab = construirCabina(escena, { hora: 'dia' });
  const cam = new THREE.PerspectiveCamera(62, 1, 0.05, 80);
  const desde = new THREE.Vector3(0, 1.6, 2), hacia = new THREE.Vector3(0, 1.2, -6);
  const posObj = desde.clone(), miraObj = hacia.clone();
  let animando = 0;

  function ajustar() {
    const w = lienzo.clientWidth || 600, h = lienzo.clientHeight || 340;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    pintarCuadro();
  }
  new ResizeObserver(ajustar).observe(lienzo);

  function pintarCuadro() {
    cam.position.copy(desde); cam.lookAt(hacia);
    renderer.render(escena, cam);
  }
  function animar() {
    desde.lerp(posObj, 0.09); hacia.lerp(miraObj, 0.09);
    pintarCuadro();
    if (desde.distanceTo(posObj) > 0.005 && animando++ < 240) requestAnimationFrame(animar);
    else animando = 0;
  }

  return {
    mostrar(id, ocupados = new Set()) {
      cab.pintar({ ocupados, elegido: id });
      if (!id) { posObj.set(0, 1.7, 2); miraObj.set(0, 1.1, -10); }
      else {
        const v = vistaDesdeAsiento(id);
        posObj.copy(v.ojo); miraObj.copy(v.mira);
      }
      if (!animando) { animando = 1; animar(); }
    },
    ajustar,
    // para renders fijos (herramientas/render.py)
    mostrarYa(id, ocupados = new Set()) {
      cab.pintar({ ocupados, elegido: id });
      const v = vistaDesdeAsiento(id);
      desde.copy(v.ojo); hacia.copy(v.mira); posObj.copy(v.ojo); miraObj.copy(v.mira);
      pintarCuadro();
    },
  };
}

// Vista por la ventanilla como imagen (para el pase y la tarjeta del asiento)
export function imagenVentana(fila, lado) {
  const tex = texturaVentana({ ala: fila >= 10 && fila <= 17, hora: 'dia', lado, ancho: 480, alto: 360 });
  return tex.image.toDataURL('image/jpeg', 0.85);
}
