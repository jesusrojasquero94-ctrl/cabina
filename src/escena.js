// Recorrido cinematográfico de portada: el avión sobre las nubes al amanecer,
// la cámara se acerca a una ventanilla, entra a la cabina y termina en el mapa de asientos.
import * as THREE from 'three';
import { construirAvion, texturaNube } from './avion3d.js';
import { construirCabina, vistaDesdeAsiento } from './cabina3d.js';

export function iniciarRecorrido({ lienzo, seccion, destello, alProgreso }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  } catch {
    document.documentElement.classList.add('sin-webgl');
    return null;
  }
  const movil = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.4 : 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // ---------- Escena exterior ----------
  const fuera = new THREE.Scene();
  fuera.fog = new THREE.Fog(0xF2B784, 120, 520);
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { arriba: { value: new THREE.Color(0x0A1638) }, medio: { value: new THREE.Color(0x3B3F78) }, horizonte: { value: new THREE.Color(0xF6A766) }, abajo: { value: new THREE.Color(0xF7D2A6) }, sol: { value: new THREE.Vector3(-0.8, 0.12, -0.55).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 arriba; uniform vec3 medio; uniform vec3 horizonte; uniform vec3 abajo; uniform vec3 sol; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = mix(horizonte, medio, smoothstep(0.02, 0.28, h)); c = mix(c, arriba, smoothstep(0.25, 0.75, h)); c = mix(abajo, c, smoothstep(-0.2, 0.03, h));
      float a = acos(clamp(dot(vP, sol), -1.0, 1.0)); c += vec3(1.0, 0.6, 0.32) * exp(-a * a * 9.0) * 0.7 + vec3(1.0, 0.9, 0.72) * exp(-a * a * 700.0) * 1.4; gl_FragColor = vec4(c, 1.0); }`,
  }));
  fuera.add(cielo);

  fuera.add(new THREE.HemisphereLight(0xBFD4FF, 0xF2A46B, 1.1));
  const sol = new THREE.DirectionalLight(0xFFD2A0, 3.2);
  sol.position.set(-80, 25, -55);
  fuera.add(sol);
  const relleno = new THREE.DirectionalLight(0x8FA8FF, 0.8);
  relleno.position.set(40, 30, 60);
  fuera.add(relleno);

  const avion = construirAvion();
  fuera.add(avion);

  // Nubes en capas
  const texN = texturaNube();
  const nubes = [];
  const cuantas = movil ? 70 : 140;
  for (let i = 0; i < cuantas; i++) {
    const mat = new THREE.SpriteMaterial({ map: texN, transparent: true, depthWrite: false, opacity: 0.7 + Math.random() * 0.3, color: new THREE.Color().setHSL(0.07, 0.6, 0.86 + Math.random() * 0.1) });
    const s = new THREE.Sprite(mat);
    const esc = 30 + Math.random() * 80;
    s.scale.set(esc * 1.8, esc, 1);
    s.position.set((Math.random() - 0.5) * 700, -18 - Math.random() * 40, (Math.random() - 0.5) * 500);
    fuera.add(s);
    nubes.push(s);
  }
  // mar de nubes
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshBasicMaterial({ color: 0xF4C9A0, fog: true }));
  mar.rotation.x = -Math.PI / 2; mar.position.y = -60;
  fuera.add(mar);

  // ---------- Escena de cabina ----------
  const dentro = new THREE.Scene();
  dentro.background = new THREE.Color(0x0B1530);
  const cab = construirCabina(dentro, { hora: 'amanecer' });
  const ocupados = new Set();
  const r = mulberry(11);
  cab.asientos.forEach(a => { if (r() < 0.55) ocupados.add(a.id); });
  ocupados.delete('14A');
  cab.pintar({ ocupados, elegido: '14A' });

  // ---------- Cámara y guion ----------
  const cam = new THREE.PerspectiveCamera(movil ? 52 : 40, 1, 0.05, 2000);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rutaFuera = new THREE.CatmullRomCurve3([V(54, 10, 64), V(34, 4, 46), V(-6, 7, 34), V(4.9, 1.4, 9), V(4.82, 0.46, 2.3)]);
  const miraFuera = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0, 0), V(2, 0, 0), V(4.82, 0.45, 1.9), V(4.82, 0.45, 0)]);
  const v14 = vistaDesdeAsiento('14A');
  const rutaDentro = new THREE.CatmullRomCurve3([v14.ojo.clone(), V(-0.3, 1.55, v14.ojo.z + 1.6), V(0, 1.7, 1.0), V(0, 4.5, -6), V(0, 15, -11.6)]);
  const miraDentro = new THREE.CatmullRomCurve3([v14.mira.clone(), V(-0.6, 1.25, v14.ojo.z - 4), V(0, 1.1, -12), V(0, 0, -11.8), V(0, 0, -11.65)]);
  const ARRIBA = V(0, 1, 0), NARIZ = V(0, 0, -1);

  const CORTE = 0.58; // momento en que se cruza la ventanilla
  let progreso = 0, objetivo = 0;

  let W = 1, H = 1, ancho = true;
  function ajustar() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    W = w; H = h; ancho = w > 900;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w < h ? 58 : 40;
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', ajustar);
  ajustar();

  const reloj = new THREE.Timer();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '200px' }).observe(seccion);

  function cuadro() {
    requestAnimationFrame(cuadro);
    if (!visible) return;
    reloj.update();
    const t = reloj.getElapsed();
    progreso += (objetivo - progreso) * 0.08;
    const p = progreso;
    let escena;
    if (p < CORTE) {
      const u = easeInOut(p / CORTE);
      cam.up.copy(ARRIBA);
      cam.position.copy(rutaFuera.getPoint(u));
      cam.lookAt(miraFuera.getPoint(u));
      // el avión se corre a la derecha para dejar aire al texto (solo en pantallas anchas)
      const k = ancho ? Math.max(0, 1 - u / 0.7) : 0;
      if (k > 0) cam.setViewOffset(W, H, -W * 0.2 * k, 0, W, H); else cam.clearViewOffset();
      avion.position.y = Math.sin(t * 0.9) * 0.25 * (1 - u);
      avion.rotation.x = Math.sin(t * 0.6) * 0.03 * (1 - u);
      avion.userData.estrobo.visible = (t % 1.2) < 0.08;
      nubes.forEach((n, i) => {
        n.position.x -= (0.6 + (i % 5) * 0.12) * (1 - u * 0.7);
        if (n.position.x < -350) n.position.x = 350;
      });
      escena = fuera;
    } else {
      const u = easeInOut((p - CORTE) / (1 - CORTE));
      cam.clearViewOffset();
      cam.up.copy(ARRIBA).lerp(NARIZ, Math.max(0, (u - 0.55) / 0.45)).normalize();
      cam.position.copy(rutaDentro.getPoint(u));
      cam.lookAt(miraDentro.getPoint(u));
      cab.techo.visible = cam.position.y < 2.6;
      escena = dentro;
    }
    // destello al cruzar la ventanilla
    const d = 1 - Math.min(1, Math.abs(p - CORTE) / 0.035);
    if (destello) destello.style.opacity = d.toFixed(3);
    renderer.render(escena, cam);
  }
  cuadro();

  return {
    fijar(v) { objetivo = v; alProgreso && alProgreso(v); },
    fijarYa(v) { objetivo = progreso = v; },
    renderer,
  };
}

function easeInOut(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
