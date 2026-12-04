// Avión comercial estilizado (exterior) para el recorrido de portada.
import * as THREE from 'three';

export function construirAvion() {
  const avion = new THREE.Group();
  const blanco = new THREE.MeshStandardMaterial({ color: 0xF4F5F8, metalness: 0.35, roughness: 0.32 });
  const noche = new THREE.MeshStandardMaterial({ color: 0x0B1530, metalness: 0.3, roughness: 0.4 });
  const ambar = new THREE.MeshStandardMaterial({ color: 0xF5A524, metalness: 0.2, roughness: 0.35, emissive: 0x3a2200 });
  const gris = new THREE.MeshStandardMaterial({ color: 0xB9C0CC, metalness: 0.6, roughness: 0.3 });
  const vidrio = new THREE.MeshStandardMaterial({ color: 0x0A0F1E, metalness: 0.9, roughness: 0.12 });

  // Fuselaje: perfil de revolución a lo largo del eje Y y luego girado al eje X
  const perfil = [];
  const L = 34, R = 1.9;
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    let r;
    if (t < 0.12) r = R * Math.sqrt(Math.sin((t / 0.12) * Math.PI / 2)); // nariz
    else if (t < 0.72) r = R;
    else r = R * (1 - Math.pow((t - 0.72) / 0.28, 1.6) * 0.82); // cono de cola
    perfil.push(new THREE.Vector2(Math.max(r, 0.02), t * L - L / 2));
  }
  const fus = new THREE.Mesh(new THREE.LatheGeometry(perfil, 48), blanco);
  fus.rotation.z = Math.PI / 2; // nariz hacia +X
  fus.scale.set(1, 1, 0.98);
  fus.userData.fuselaje = true;
  avion.add(fus);

  // franja de marca: panza noche y línea ámbar
  const franja = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.004, R * 1.004, L * 0.6, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76), noche);
  franja.rotation.z = Math.PI / 2; franja.position.x = -1.2;
  avion.add(franja);
  const linea = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.008, R * 1.008, L * 0.6, 48, 1, true, Math.PI * 0.6, Math.PI * 0.02), ambar);
  linea.rotation.z = Math.PI / 2; linea.position.x = -1.2;
  avion.add(linea);
  const linea2 = linea.clone(); linea2.geometry = new THREE.CylinderGeometry(R * 1.008, R * 1.008, L * 0.6, 48, 1, true, Math.PI * 1.38, Math.PI * 0.02);
  avion.add(linea2);

  // Ventanillas de pasajeros
  const geoVen = new THREE.CircleGeometry(0.13, 20);
  geoVen.scale(1, 1.45, 1);
  const ven = new THREE.InstancedMesh(geoVen, new THREE.MeshStandardMaterial({ color: 0x101a33, metalness: 0.85, roughness: 0.15 }), 2 * 26);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  const yV = 0.45, zV = Math.sqrt(R * R - yV * yV) + 0.012;
  let k = 0;
  for (let i = 0; i < 26; i++) {
    const x = 9.5 - i * 0.78;
    [-1, 1].forEach(s => {
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, yV / R, s * zV / R).normalize());
      m.compose(new THREE.Vector3(x, yV, s * zV), q, new THREE.Vector3(1, 1, 1));
      ven.setMatrixAt(k++, m);
    });
  }
  avion.add(ven);
  // Puerta delantera
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.75, 0.05), new THREE.MeshStandardMaterial({ color: 0xE3E6EC, metalness: 0.3, roughness: 0.4 }));
  puerta.position.set(11.6, 0.1, R * 0.99); avion.add(puerta);

  // Cabina de mando
  const cab = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 4), vidrio);
  cab.scale.set(1.2, 0.9, 1.25); cab.rotation.z = -Math.PI / 2.6; cab.position.set(14.3, 0.75, 0);
  avion.add(cab);

  // Alas (extrusión de una planta en flecha)
  const ala = new THREE.Shape();
  ala.moveTo(0, 0); ala.lineTo(-3.2, 15.5); ala.lineTo(-4.9, 15.7); ala.lineTo(-5.8, 0); ala.closePath();
  const geoAla = new THREE.ExtrudeGeometry(ala, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  [-1, 1].forEach(s => {
    const a = new THREE.Mesh(geoAla, blanco);
    a.rotation.x = Math.PI / 2 * s;
    a.rotation.order = 'XYZ';
    a.position.set(2.6, -0.9, s * 1.2);
    a.rotateZ(0); // diedro leve
    a.rotation.y = s * 0.06;
    a.userData.ala = true;
    avion.add(a);
    // winglet ámbar
    const wl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 0.16), ambar);
    wl.position.set(-1.6, 0.2, s * 16.9);
    wl.rotation.z = 0.35;
    wl.userData.ala = true;
    avion.add(wl);
    // motor
    const mot = new THREE.Group();
    const gondola = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.72, 3.6, 32, 1, true), gris);
    gondola.rotation.z = Math.PI / 2; mot.add(gondola);
    const toma = new THREE.Mesh(new THREE.CircleGeometry(0.86, 32), new THREE.MeshStandardMaterial({ color: 0x1c2233, metalness: 0.8, roughness: 0.4 }));
    toma.rotation.y = Math.PI / 2; toma.position.x = 1.78; mot.add(toma);
    const cono = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 16), gris);
    cono.rotation.z = -Math.PI / 2; cono.position.x = 1.9; mot.add(cono);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.06, 8, 32), noche);
    aro.rotation.y = Math.PI / 2; aro.position.x = 1.8; mot.add(aro);
    const pilon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 0.22), blanco);
    pilon.position.set(-0.2, 0.75, 0); mot.add(pilon);
    mot.position.set(2.3, -2.0, s * 5.4);
    mot.userData.ala = true;
    avion.add(mot);
  });

  // Estabilizadores horizontales
  const est = new THREE.Shape();
  est.moveTo(0, 0); est.lineTo(-2.2, 6); est.lineTo(-3.4, 6.1); est.lineTo(-3.6, 0); est.closePath();
  const geoEst = new THREE.ExtrudeGeometry(est, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 });
  [-1, 1].forEach(s => {
    const e = new THREE.Mesh(geoEst, blanco);
    e.rotation.x = Math.PI / 2 * s;
    e.position.set(-13.2, 0.55, s * 0.4);
    avion.add(e);
  });

  // Deriva (cola vertical) en color noche con horizonte ámbar
  const der = new THREE.Shape();
  der.moveTo(0, 0); der.lineTo(-4.2, 6.4); der.lineTo(-6.2, 6.5); der.lineTo(-5.6, 0); der.closePath();
  const deriva = new THREE.Mesh(new THREE.ExtrudeGeometry(der, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 }), noche);
  deriva.position.set(-10.4, 1.1, -0.12);
  avion.add(deriva);
  const arco = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.12, 8, 40, 1.3), ambar);
  arco.position.set(-13.6, 1.0, 0); arco.rotation.z = 0.5;
  arco.scale.set(1, 0.55, 1);
  const arco2 = arco.clone();
  arco.position.z = 0.2; arco2.position.z = -0.2;
  avion.add(arco, arco2);

  // Luces de navegación
  const roja = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  roja.position.set(-2.4, -0.6, -16.4);
  const verde = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x3bff8a }));
  verde.position.set(-2.4, -0.6, 16.4);
  const estrobo = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  estrobo.position.set(-16.8, 1.2, 0);
  avion.add(roja, verde, estrobo);
  avion.userData.estrobo = estrobo;

  return avion;
}

// Textura suave para nubes
export function texturaNube() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = 128 + (Math.random() - 0.5) * 120, y = 140 + (Math.random() - 0.5) * 50, r = 30 + Math.random() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
