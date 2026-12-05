import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

window.__avatar3d = 'started'; // lets index.html know this script actually ran
console.log('[avatar3d] script started');

/* ============================================================
   ★ SETTINGS — change values here
   ============================================================ */
const CONFIG = {
  modelUrl: './assets/avatar.glb',

  /* How much of the box the character fills.
       0.80 → margin   0.95 → nearly touching edges   1.00 → touching   1.10 → bigger than box */
  fill: 1.05,

  /* Fixed up/down viewing angle in degrees (users can't change it). 0 = straight on. */
  cameraElevationDeg: 4,

  /* Drag left/right to turn */
  rotation: {
    speed: 0.4,
    returnToFront: true,   // spring back to facing forward after release
    returnDelayMs: 800,    // wait before returning
    returnSpeed: 3.5,      // higher = snappier
    touchAllowsPageScroll: true,
  },

  /* Levitation */
  float: { amplitude: 0.06, speed: 1.2, tiltZ: 0.03, swayY: 0.06 },

  modelHeight: 2.0, // internal size; use `fill` to resize on screen
};

/* ============================================================
   ELEMENTS
   ============================================================ */
const stage      = document.getElementById('avatar-stage');
const fallbackEl = document.getElementById('avatar-fallback');
const statusEl   = document.getElementById('avatar-status');
if (!stage) throw new Error('#avatar-stage not found');

// Self-contained layout: the stage always fills its parent box, even if styles.css wasn't updated.
const host = stage.parentElement;
if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
Object.assign(stage.style, { position: 'absolute', inset: '0', cursor: 'grab' });
if (statusEl) Object.assign(statusEl.style, {
  position: 'absolute', inset: '0', display: 'grid', placeItems: 'center',
  pointerEvents: 'none', fontSize: '12px',
});

/* ============================================================
   RENDERER / SCENE / CAMERA
   ============================================================ */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
Object.assign(renderer.domElement.style, { display: 'block', width: '100%', height: '100%' });
stage.appendChild(renderer.domElement);

const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

/* ============================================================
   LIGHTING
   ============================================================ */
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a3340, 0.9));

const key = new THREE.DirectionalLight(0xfff1e0, 1.6);
key.position.set(-3, 4, 4);
scene.add(key);

const rim = new THREE.DirectionalLight(0x9db8ff, 1.4);
rim.position.set(3, 2.5, -4);
scene.add(rim);

const fill = new THREE.DirectionalLight(0xffffff, 0.35);
fill.position.set(3, 0.5, 3);
scene.add(fill);

/* ============================================================
   CONTROLS — left/right turn only. No zoom, no pan, no up/down.
   ============================================================ */
const POLAR = Math.PI / 2 - THREE.MathUtils.degToRad(CONFIG.cameraElevationDeg);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed   = CONFIG.rotation.speed;
controls.enableZoom    = false;   // no zoom
controls.enablePan     = false;   // no pan
controls.minPolarAngle = POLAR;   // min == max → locked up/down
controls.maxPolarAngle = POLAR;
if (CONFIG.rotation.touchAllowsPageScroll) {
  renderer.domElement.style.touchAction = 'pan-y';
}

let dragging = false;
let releasedAt = 0;
controls.addEventListener('start', () => { dragging = true; });
controls.addEventListener('end',   () => { dragging = false; releasedAt = performance.now(); });

/* ============================================================
   FLOAT WRAPPER
   ============================================================ */
const floatGroup = new THREE.Group();
scene.add(floatGroup);
let modelSize = null;

/* ============================================================
   LOAD → SCALE → CENTER
   ============================================================ */
new GLTFLoader().load(
  CONFIG.modelUrl,
  (gltf) => {
    const model = gltf.scene;
    model.updateMatrixWorld(true);

    let box  = new THREE.Box3().setFromObject(model);
    let size = box.getSize(new THREE.Vector3());
    model.scale.multiplyScalar(CONFIG.modelHeight / size.y);

    model.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(model);
    model.position.sub(box.getCenter(new THREE.Vector3()));

    model.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });

    modelSize = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    floatGroup.add(model);

    fitToBox();
    console.log('[avatar3d] model loaded. model size:', modelSize,
                'box size:', stage.clientWidth, 'x', stage.clientHeight);

    if (stage.clientWidth < 10 || stage.clientHeight < 10) {
      // The box has no size, so the 3D view would be invisible: keep the image and explain.
      console.warn('[avatar3d] #avatar-stage has no size. Check the .avatar CSS.');
      if (statusEl) statusEl.textContent = '3D box has zero size (see console).';
      return;
    }
    if (fallbackEl) fallbackEl.style.display = 'none';
    if (statusEl)   statusEl.style.display = 'none';
  },
  (e) => {
    // Download progress → "Loading 3D… 42%"
    if (statusEl && e.lengthComputable) {
      statusEl.textContent = `Loading 3D… ${Math.round((e.loaded / e.total) * 100)}%`;
    } else if (statusEl) {
      statusEl.textContent = `Loading 3D… ${(e.loaded / 1048576).toFixed(1)} MB`;
    }
  },
  (err) => {
    console.error('Failed to load', CONFIG.modelUrl, err);
    // Keep the fallback image visible and show a small hint (details are in the browser console)
    if (statusEl) {
      statusEl.style.background = 'rgba(0,0,0,.55)';
      statusEl.style.color = '#fff';
      statusEl.style.padding = '0 12px';
      statusEl.style.textAlign = 'center';
      statusEl.textContent = `3D model failed to load (${CONFIG.modelUrl}). Open the console (F12) for details.`;
    }
  }
);

/* ============================================================
   AUTO-FIT to the box (runs on load and on resize)
   ============================================================ */
function fitToBox() {
  if (!modelSize) return;

  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);

  const halfH = modelSize.y / 2 + CONFIG.float.amplitude;
  const halfW = Math.max(modelSize.x, modelSize.z) / 2;

  const distV = halfH / Math.tan(vFov / 2);
  const distH = halfW / Math.tan(hFov / 2);
  const dist  = Math.max(distV, distH) / CONFIG.fill + modelSize.z / 2;

  const off   = camera.position.clone().sub(controls.target);
  const theta = off.lengthSq() ? new THREE.Spherical().setFromVector3(off).theta : 0;
  off.setFromSpherical(new THREE.Spherical(dist, POLAR, theta));
  camera.position.copy(controls.target).add(off);

  controls.update();
}

function resize() {
  const w = stage.clientWidth  || 1;
  const h = stage.clientHeight || 1;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fitToBox();
}
new ResizeObserver(resize).observe(stage);
camera.position.set(0, 0, 5);
resize();

/* ============================================================
   ANIMATION LOOP
   ============================================================ */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = new THREE.Clock();
const sph   = new THREE.Spherical();
const off   = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const t  = clock.elapsedTime;
  const f  = CONFIG.float;
  const k  = reduceMotion ? 0.25 : 1;

  floatGroup.position.y = Math.sin(t * f.speed) * f.amplitude * k;
  floatGroup.rotation.z = Math.sin(t * f.speed * 0.65 + 1.0) * f.tiltZ * k;
  floatGroup.rotation.y = Math.sin(t * f.speed * 0.45 + 2.0) * f.swayY * k;

  // Spring back to facing forward after release
  const r = CONFIG.rotation;
  if (r.returnToFront && !dragging && performance.now() - releasedAt > r.returnDelayMs) {
    off.copy(camera.position).sub(controls.target);
    sph.setFromVector3(off);
    if (Math.abs(sph.theta) > 0.0005) {
      sph.theta *= Math.exp(-r.returnSpeed * dt);
      camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    } else if (sph.theta !== 0) {
      sph.theta = 0;
      camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    }
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
