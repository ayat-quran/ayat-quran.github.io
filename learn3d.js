// 3D-Figur für „Beten lernen“: gesichtslose Figur aus einfachen Formen, selbst gebaut mit three.js (MIT-Lizenz, vendor/).
// Ein einziger WebGL-Renderer zeichnet alle Bilder; jedes Bild ist ein normales 2D-Canvas, in das das Ergebnis kopiert wird.
// So bleibt es bei einem WebGL-Kontext, auch wenn die Seite viele Bilder zeigt. Gezeichnet wird nur bei Bedarf
// (sichtbar geworden, gedreht, Abspielen läuft), nie in einer Dauerschleife im Hintergrund.
let THREE = null;

// Haltungen von der Seite, Blick in Richtung Qibla (+x). x/y wie in einer 200er-Zeichnung, z = Seite (+ = rechts).
// Gelenke: Kopf, Hals, Becken und je Seite Schulter, Ellbogen, Hand, Hüfte, Knie, Knöchel, Zehen.
const side = (o, R, L) => {
  for (const [k, v] of Object.entries(R)) o['r' + k] = v;
  for (const [k, v] of Object.entries(L || R)) o['l' + k] = [v[0], v[1], -v[2]];
  return o;
};
const STAND_LEGS = { hi: [100, 110, .17], kn: [101, 145, .17], an: [100, 175, .17], to: [114, 178, .17] };
const POSE = {
  stand: side({ head: [100, 40, 0], neck: [100, 64, 0], pel: [100, 106, 0] },
    { ...STAND_LEGS, sh: [100, 67, .38], el: [100, 92, .42], ha: [100, 116, .38] }),
  takbir: side({ head: [100, 40, 0], neck: [100, 64, 0], pel: [100, 106, 0] },
    { ...STAND_LEGS, sh: [100, 67, .38], el: [106, 86, .52], ha: [103, 45, .36] }),
  qiyam: side({ head: [100, 40, 0], neck: [100, 64, 0], pel: [100, 106, 0] },
    { ...STAND_LEGS, sh: [100, 67, .38], el: [102, 93, .36], ha: [113, 87, .04] },
    { ...STAND_LEGS, sh: [100, 67, .38], el: [101, 94, .36], ha: [111, 90, .04] }),
  ruku: side({ head: [146, 104, 0], neck: [126, 104, 0], pel: [82, 106, 0] },
    { hi: [80, 108, .17], kn: [79, 144, .17], an: [78, 175, .17], to: [92, 178, .17], sh: [124, 108, .36], el: [104, 126, .3], ha: [86, 140, .2] }),
  sujud: side({ head: [138, 164, 0], neck: [116, 152, 0], pel: [68, 132, 0] },
    { hi: [64, 132, .17], kn: [76, 177, .17], an: [52, 167, .17], to: [44, 178, .17], sh: [114, 152, .36], el: [106, 168, .42], ha: [128, 178, .3] }),
  sit: side({ head: [88, 88, 0], neck: [86, 112, 0], pel: [85, 158, 0] },
    { hi: [86, 162, .17], kn: [124, 171, .17], an: [88, 177, .17], to: [72, 177, .17], sh: [88, 116, .36], el: [96, 142, .32], ha: [120, 158, .2] }),
};
POSE.salam = POSE.sit;

const BONES = [['neck', 'pel', .37], ...['r', 'l'].flatMap(s => [
  [s + 'sh', s + 'el', .12], [s + 'el', s + 'ha', .11], [s + 'hi', s + 'kn', .2], [s + 'kn', s + 'an', .18], [s + 'an', s + 'to', .15]])];
const JOINTS = Object.keys(POSE.stand);
const toV = (p, out) => out.set((p[0] - 100) / 40, (185 - p[1]) / 40, p[2]);

// Die 7 Stellen am Boden in der Niederwerfung: Stirn mit Nase, beide Hände, beide Knie, beide Zehen
const SEVEN = [[150, 0], [128, .3], [128, -.3], [76, .17], [76, -.17], [44, .17], [44, -.17]];

let R = null, scene, camera, figure, joints = {}, bones = [], hands = [], rings, finger, arrow, mats;

export async function supported() {
  try {
    const c = document.createElement('canvas');
    if (!(c.getContext('webgl2') || c.getContext('webgl'))) return false;
    THREE = THREE || await import('./vendor/three.module.min.js');
    return true;
  } catch { return false; }
}

function build() {
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1);
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2b3550, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(3, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(sun);
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .62 });
  mats = { body: M(0xe9e6df), gold: M(0xe0a33c), ring: new THREE.MeshBasicMaterial({ color: 0xf0ac4b, transparent: true }) };
  // Gebetsteppich mit goldenem Rand, Richtung Qibla längs
  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.6, .06, 2.2), M(0x1f6f5c));
  rug.position.y = -.03; rug.receiveShadow = true; scene.add(rug);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(4.8, .04, 2.4), M(0xb98a2e));
  edge.position.y = -.05; scene.add(edge);

  figure = new THREE.Group();
  const sph = new THREE.SphereGeometry(1, 24, 16), cyl = new THREE.CylinderGeometry(1, 1, 1, 20);
  // An jedem Gelenk eine Kugel, dazwischen Zylinder: wirkt wie weiche Glieder und bleibt beim Bewegen sauber
  const radius = {};
  for (const [a, b, r] of BONES) { radius[a] = Math.max(radius[a] || 0, r); radius[b] = Math.max(radius[b] || 0, r); }
  for (const j of JOINTS) {
    if (j === 'head') continue;
    const isHand = j.endsWith('ha');
    const m = new THREE.Mesh(sph, isHand ? mats.gold : mats.body);
    m.scale.setScalar(isHand ? .14 : radius[j]);
    m.castShadow = true; figure.add(m); joints[j] = m;
    if (isHand) hands.push(m);
  }
  const head = new THREE.Mesh(sph, mats.body);
  head.scale.setScalar(.34); head.castShadow = true; figure.add(head); joints.head = head;
  for (const [a, b, r] of BONES) {
    const m = new THREE.Mesh(cyl, mats.body);
    m.castShadow = true; figure.add(m);
    bones.push({ m, a, b, r });
  }
  // Zeigefinger der rechten Hand beim Taschahhud
  finger = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .3, 10), mats.gold);
  figure.add(finger);
  // Salam: Pfeil neben dem Kopf, der zeigt, wohin man den Kopf dreht (erst nach rechts)
  arrow = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .5, 10), mats.gold);
  shaft.rotation.x = Math.PI / 2; shaft.position.z = .7;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.11, .24, 16), mats.gold);
  tip.rotation.x = Math.PI / 2; tip.position.z = 1.05;
  arrow.add(shaft, tip); figure.add(arrow);
  rings = SEVEN.map(([x, z]) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(.12, .17, 32), mats.ring);
    r.rotation.x = -Math.PI / 2; toV([x, 183.5, z], r.position); scene.add(r);
    return r;
  });
  scene.add(figure);
  camera = new THREE.PerspectiveCamera(30, 4 / 3, .1, 60);
}

const tmpA = () => new THREE.Vector3();
let va, vb, up;
// Figur in eine Haltung setzen; mit t zwischen zwei Haltungen überblenden
function setPose(from, to = from, t = 1, opts = {}) {
  va = va || tmpA(); vb = vb || tmpA(); up = up || new THREE.Vector3(0, 1, 0);
  const A = POSE[from], B = POSE[to];
  const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const pos = {};
  for (const j of JOINTS) {
    toV(A[j], va); toV(B[j], vb);
    pos[j] = va.clone().lerp(vb, e);
    joints[j].position.copy(pos[j]);
  }
  for (const { m, a, b, r } of bones) {
    const d = pos[b].clone().sub(pos[a]);
    m.position.copy(pos[a]).addScaledVector(d, .5);
    m.scale.set(r, d.length(), r);
    m.quaternion.setFromUnitVectors(up, d.normalize());
  }
  const w = k => (from === k ? 1 - e : 0) + (to === k ? e : 0);
  const sujud = w('sujud');
  mats.ring.opacity = sujud;
  rings.forEach(r => { r.visible = sujud > .02; });
  finger.visible = !!opts.finger && w('sit') + w('salam') > .9;
  finger.position.copy(pos.rha).add(new THREE.Vector3(.16, .02, 0));
  finger.rotation.set(0, 0, -Math.PI / 2 + .25);
  arrow.visible = w('salam') > .9;
  arrow.position.copy(pos.head);
  arrow.rotation.y = opts.look === 'left' ? Math.PI : 0;
  // Für die Kamera: Mitte und Höhe der Figur
  const c = new THREE.Vector3();
  let top = 0;
  for (const j of JOINTS) { c.add(pos[j]); top = Math.max(top, pos[j].y); }
  c.divideScalar(JOINTS.length);
  c.y = top + .35;
  return c;
}

// In ein 2D-Canvas zeichnen; az = Blickwinkel um die Figur
export function draw(canvas, from, to, t, az, opts) {
  if (!R) build();
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  R.setSize(w, h, false);
  const c = setPose(from, to, t, opts);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // Ganze Figur samt Teppich im Bild: Abstand nach der Höhe der Figur
  const height = c.y, el = .28;
  const ty = height * .42;
  const dist = Math.max(8.2, height * 2.55) * (w / h < 1.2 ? 1.15 : 1);
  camera.position.set(Math.sin(az) * dist * Math.cos(el) + c.x * .4, ty + Math.sin(el) * dist, Math.cos(az) * dist * Math.cos(el));
  camera.lookAt(c.x * .4, ty, 0);
  R.render(scene, camera);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(R.domElement, 0, 0);
}

export const DEFAULT_AZ = .7;
