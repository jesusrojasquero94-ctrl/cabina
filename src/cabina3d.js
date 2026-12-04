// Cabina 3D de pasajeros (tipo 737) construida con primitivas de three.js.
import * as THREE from 'three';
import { CABINA } from './datos.js';

export const PASO = 0.82; // distancia entre filas (m, aprox. 32 pulgadas)
const POS_ECO = { A: -1.42, B: -0.93, C: -0.44, D: 0.44, E: 0.93, F: 1.42 };
const POS_EJE = { A: -1.3, C: -0.62, D: 0.62, F: 1.3 };

export function posAsiento(fila, letra) {
  const eje = fila <= CABINA.ejecutiva.filas[1];
  const x = (eje ? POS_EJE : POS_ECO)[letra];
  // las filas de ejecutiva tienen más espacio
  const z = fila <= 3 ? -(fila - 1) * 1.05 : -(3 * 1.05 + (fila - 4) * PASO + 0.35);
  return new THREE.Vector3(x, 0, z);
}

export function listaAsientos() {
  const out = [];
  for (let f = CABINA.ejecutiva.filas[0]; f <= CABINA.ejecutiva.filas[1]; f++) CABINA.ejecutiva.letras.forEach(l => out.push({ id: `${f}${l}`, fila: f, letra: l, clase: 'ejecutiva' }));
  for (let f = CABINA.economica.filas[0]; f <= CABINA.economica.filas[1]; f++) CABINA.economica.letras.forEach(l => out.push({ id: `${f}${l}`, fila: f, letra: l, clase: 'economica' }));
  return out;
}

// Textura de la vista por la ventanilla. Si la fila está sobre el ala, se dibuja el ala.
export function texturaVentana({ ala = false, hora = 'dia', lado = 'izq', ancho = 512, alto = 384 } = {}) {
  const c = document.createElement('canvas');
  c.width = ancho; c.height = alto;
  const g = c.getContext('2d');
  const cielo = g.createLinearGradient(0, 0, 0, alto);
  if (hora === 'amanecer') {
    cielo.addColorStop(0, '#1B2C5C'); cielo.addColorStop(0.45, '#E8875A'); cielo.addColorStop(0.62, '#F8C27A'); cielo.addColorStop(1, '#F3E3C6');
  } else {
    cielo.addColorStop(0, '#2C6BD6'); cielo.addColorStop(0.55, '#8EC3F5'); cielo.addColorStop(1, '#E7F1FA');
  }
  g.fillStyle = cielo; g.fillRect(0, 0, ancho, alto);
  // mar de nubes
  const rnd = mulberry(ala ? 7 : 3);
  for (let i = 0; i < 70; i++) {
    const y = alto * (0.58 + rnd() * 0.42), x = rnd() * ancho, r = 18 + rnd() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  if (ala) {
    const x0 = lado === 'izq' ? ancho * 1.05 : -ancho * 0.05;
    g.save();
    g.translate(x0, alto * 0.78);
    g.scale(lado === 'izq' ? -1 : 1, 1);
    const ag = g.createLinearGradient(0, -40, 0, 40);
    ag.addColorStop(0, '#F4F6F9'); ag.addColorStop(1, '#AEB6C4');
    g.fillStyle = ag;
    g.beginPath();
    g.moveTo(0, -30); g.lineTo(ancho * 0.9, -70); g.lineTo(ancho * 0.95, -58); g.lineTo(ancho * 0.18, 40); g.lineTo(0, 46); g.closePath(); g.fill();
    // winglet ámbar
    g.fillStyle = '#F5A524';
    g.beginPath(); g.moveTo(ancho * 0.9, -70); g.lineTo(ancho * 0.97, -150); g.lineTo(ancho * 1.0, -146); g.lineTo(ancho * 0.95, -58); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,50,70,.25)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(ancho * 0.1, 30); g.lineTo(ancho * 0.85, -55); g.stroke();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Construye la cabina y devuelve utilidades para colorear asientos
export function construirCabina(escena, { hora = 'dia' } = {}) {
  const grupo = new THREE.Group();
  escena.add(grupo);
  const asientos = listaAsientos();
  const largo = Math.abs(posAsiento(27, 'A').z) + 6;
  const zc = -largo / 2 + 2.5;

  // Pared (cilindro visto desde dentro)
  const paredMat = new THREE.MeshStandardMaterial({ color: 0xEEE9DF, roughness: 0.85, side: THREE.BackSide });
  const pared = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, largo, 40, 1, true), paredMat);
  pared.rotation.x = Math.PI / 2;
  pared.position.set(0, 1.0, zc);
  grupo.add(pared);

  // Piso y pasillo
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(3.7, largo), new THREE.MeshStandardMaterial({ color: 0x24305A, roughness: 1 }));
  piso.rotation.x = -Math.PI / 2; piso.position.set(0, 0.001, zc);
  grupo.add(piso);
  const pasillo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, largo), new THREE.MeshStandardMaterial({ color: 0x3A2C4A, roughness: 1 }));
  pasillo.rotation.x = -Math.PI / 2; pasillo.position.set(0, 0.004, zc);
  grupo.add(pasillo);
  // luces de guía en el piso
  const guia = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, largo), new THREE.MeshBasicMaterial({ color: 0xF5A524 }));
  [-0.27, 0.27].forEach(x => { const g = guia.clone(); g.position.set(x, 0.01, zc); grupo.add(g); });

  // Compartimientos superiores (se ocultan en la vista desde arriba)
  const techoG = new THREE.Group();
  grupo.add(techoG);
  const binMat = new THREE.MeshStandardMaterial({ color: 0xF7F4EE, roughness: 0.6 });
  [-1, 1].forEach(s => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, largo - 2), binMat);
    b.position.set(s * 1.38, 1.92, zc);
    b.rotation.z = s * -0.28;
    techoG.add(b);
    const luz = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, largo - 2), new THREE.MeshBasicMaterial({ color: 0xFFD9A0 }));
    luz.position.set(s * 0.98, 1.68, zc); techoG.add(luz);
  });
  const techo = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, largo - 2), new THREE.MeshBasicMaterial({ color: 0xFFF3DF }));
  techo.position.set(0, 2.38, zc); techoG.add(techo);

  // Ventanillas: una por fila a cada lado
  const texNormal = texturaVentana({ hora });
  const texAla = texturaVentana({ hora, ala: true, lado: 'izq' });
  const texAlaD = texturaVentana({ hora, ala: true, lado: 'der' });
  const geoV = new THREE.PlaneGeometry(0.26, 0.36);
  const marcoGeo = new THREE.RingGeometry(0.2, 0.25, 24);
  for (let f = 1; f <= 27; f++) {
    const z = posAsiento(f, 'A').z - 0.15;
    const ala = f >= 10 && f <= 17;
    [-1, 1].forEach(s => {
      const m = new THREE.Mesh(geoV, new THREE.MeshBasicMaterial({ map: ala ? (s < 0 ? texAla : texAlaD) : texNormal }));
      m.position.set(s * 1.86, 1.12, z);
      m.rotation.y = s * -Math.PI / 2 + s * 0.12;
      grupo.add(m);
      const marco = new THREE.Mesh(marcoGeo, new THREE.MeshStandardMaterial({ color: 0xDCD5C8 }));
      marco.scale.set(0.72, 1, 1);
      marco.position.copy(m.position).add(new THREE.Vector3(-s * 0.005, 0, 0));
      marco.rotation.copy(m.rotation);
      grupo.add(marco);
    });
  }

  // Asientos instanciados: base, respaldo y cabecero
  const n = asientos.length;
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05 });
  const base = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.14, 0.46), mat, n);
  const resp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.66, 0.1), mat, n);
  const cab = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.16, 0.115), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
  const apoyo = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.06, 0.4), new THREE.MeshStandardMaterial({ color: 0x9AA2B3, roughness: 0.5 }), n * 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1);
  asientos.forEach((a, i) => {
    const p = posAsiento(a.fila, a.letra);
    const eje = a.clase === 'ejecutiva';
    sc.set(eje ? 1.35 : 1, 1, eje ? 1.15 : 1);
    m4.compose(new THREE.Vector3(p.x, 0.44, p.z), q.identity(), sc); base.setMatrixAt(i, m4);
    e.set(-0.14, 0, 0); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(p.x, 0.82, p.z + 0.25), q, sc); resp.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(p.x, 1.1, p.z + 0.3), q, sc); cab.setMatrixAt(i, m4);
    [-1, 1].forEach((s, k) => {
      m4.compose(new THREE.Vector3(p.x + s * (eje ? 0.33 : 0.245), 0.62, p.z + 0.02), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      apoyo.setMatrixAt(i * 2 + k, m4);
    });
  });
  [base, resp, cab, apoyo].forEach(m => { m.instanceMatrix.needsUpdate = true; grupo.add(m); });

  const COLORES = {
    economica: new THREE.Color(0x1F3A7A), ejecutiva: new THREE.Color(0xC9A27A), salida: new THREE.Color(0x2A5BBF),
    ocupado: new THREE.Color(0x4A5163), elegido: new THREE.Color(0xF5A524), cabEco: new THREE.Color(0x4C6FB8), cabEje: new THREE.Color(0xF2E6D2),
  };
  const indice = new Map(asientos.map((a, i) => [a.id, i]));

  function pintar({ ocupados = new Set(), elegido = null } = {}) {
    asientos.forEach((a, i) => {
      let c = a.clase === 'ejecutiva' ? COLORES.ejecutiva : CABINA.salidas.includes(a.fila) ? COLORES.salida : COLORES.economica;
      if (ocupados.has(a.id)) c = COLORES.ocupado;
      if (elegido === a.id) c = COLORES.elegido;
      base.setColorAt(i, c); resp.setColorAt(i, c);
      cab.setColorAt(i, elegido === a.id ? COLORES.elegido : a.clase === 'ejecutiva' ? COLORES.cabEje : COLORES.cabEco);
    });
    [base, resp, cab].forEach(m => { m.instanceColor.needsUpdate = true; });
  }
  pintar();

  // Iluminación de cabina
  const amb = new THREE.HemisphereLight(0xFFF4E0, 0x1A2142, 1.25);
  grupo.add(amb);
  for (let k = 0; k < 5; k++) {
    const l = new THREE.PointLight(0xFFE3B8, 6, 9, 1.6);
    l.position.set(0, 2.2, zc + (k - 2) * (largo / 5));
    grupo.add(l);
  }

  return { grupo, pintar, indice, asientos, largo, zc, techo: techoG };
}

// Punto de vista sentado en un asiento: ojos a 1.15 m, mirando hacia la ventanilla y adelante
export function vistaDesdeAsiento(id) {
  const fila = parseInt(id, 10), letra = id.replace(/\d+/, '');
  const p = posAsiento(fila, letra);
  const ojo = new THREE.Vector3(p.x * 0.96, 1.24, p.z + 0.04);
  const ventana = Math.abs(p.x) > 1.2;
  const lado = Math.sign(p.x) || 1;
  const mira = ventana
    ? new THREE.Vector3(lado * 2.1, 1.1, p.z - 1.1)
    : new THREE.Vector3(p.x * 0.2, 1.0, p.z - 6);
  return { ojo, mira, ventana, lado };
}
