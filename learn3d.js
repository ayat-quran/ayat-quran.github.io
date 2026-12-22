// 3D-Figur für „Beten lernen“: gesichtslose Figur aus einfachen Formen, selbst gebaut mit three.js (MIT-Lizenz, vendor/).
// Ein einziger WebGL-Renderer zeichnet alle Bilder; jedes Bild ist ein normales 2D-Canvas, in das das Ergebnis kopiert wird.
// So bleibt es bei einem WebGL-Kontext, auch wenn die Seite viele Bilder zeigt. Gezeichnet wird nur bei Bedarf
// (sichtbar geworden, gedreht, Abspielen läuft), nie in einer Dauerschleife im Hintergrund.
// Zwei Szenen: Gebet auf dem Teppich und Waschung auf einem Hocker am Wasserhahn. Die Figur gibt es als Mann
// (mit Gebetskappe) und als Frau (mit Kopftuch und weitem Kleid); die Bewegungen sind bei beiden gleich.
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

// Waschung: Figur sitzt auf einem Hocker, vor ihr (+x) der Wasserhahn
const SEAT = side({ head: [102, 70, 0], neck: [100, 94, 0], pel: [94, 138, 0] },
  { sh: [100, 97, .38], el: [104, 120, .42], ha: [117, 134, .3], hi: [94, 140, .17], kn: [128, 141, .19], an: [130, 180, .19], to: [141, 182, .19] });
const mix = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
const mir = p => [p[0], p[1], -p[2]];
const wave = (p, n) => (1 - Math.cos(p * Math.PI * 2 * n)) / 2; // 0 → 1 → 0, n-mal
const TAP_HAND = [150, 124, .05]; // Hand unter dem Wasserstrahl

// Haltung im Waschungsschritt i bei Fortschritt p (0 … 1); die Reihenfolge folgt WUDU in learn-data.js
function wuduPose(i, p) {
  const o = { ...SEAT };
  const osc = n => Math.sin(p * Math.PI * 2 * n);
  switch (i) {
    case 1: { // Hände reiben unter dem Wasser
      const s = osc(4) * .05;
      o.rha = [150, 124, .07 + s]; o.lha = [150, 126, -.07 + s];
      o.rel = [127, 116, .36]; o.lel = [127, 116, -.36];
      break;
    }
    case 2: case 3: { // Wasser mit der rechten Hand zum Mund bzw. zur Nase
      const w = wave(p, 3);
      o.rha = mix(TAP_HAND, i === 2 ? [114, 82, .06] : [115, 76, .05], w);
      o.rel = mix([127, 116, .38], [110, 106, .38], w);
      if (i === 3) { o.lha = [111, 94, -.12]; o.lel = [103, 118, -.4]; }
      break;
    }
    case 4: { // Gesicht: beide Hände streichen auf und ab
      const y = 72 + 9 * osc(3);
      o.rha = [115, y, .11]; o.lha = [115, y, -.11];
      o.rel = [112, 100, .36]; o.lel = [112, 100, -.36];
      break;
    }
    case 5: { // Arme bis über die Ellbogen, erst rechts, dann links
      const right = p < .5, s = wave((p % .5) * 2, 2);
      const ext = { el: [119, 112, .42], ha: [139, 118, .3] };
      const rub = { el: [113, 120, -.02], ha: mix([135, 116, .2], [120, 110, .3], s) };
      if (right) { o.rel = ext.el; o.rha = ext.ha; o.lel = rub.el; o.lha = rub.ha; }
      else { o.lel = mir(ext.el); o.lha = mir(ext.ha); o.rel = mir(rub.el); o.rha = mir(rub.ha); }
      break;
    }
    case 6: { // Über den Kopf streichen (vorne nach hinten und zurück), danach die Ohren
      if (p < .6) {
        const x = 114 - 26 * wave(p / .6, 1);
        const y = 57 + Math.abs(x - 102) * .35;
        o.rha = [x, y, .12]; o.lha = [x, y, -.12];
        o.rel = [106, 80, .52]; o.lel = [106, 80, -.52];
      } else {
        o.rha = [101, 71, .37]; o.lha = [101, 71, -.37];
        o.rel = [98, 92, .6]; o.lel = [98, 92, -.6];
      }
      break;
    }
    case 7: { // Füße: nach vorn beugen, erst den rechten, dann den linken Fuß
      const right = p < .5, z = right ? .19 : -.19, s = Math.sin(p * Math.PI * 2 * 6) * .04;
      o.neck = [114, 106, 0]; o.head = [130, 94, 0];
      o.rsh = [113, 109, .38]; o.lsh = [113, 109, -.38];
      o.rha = [134, 175, z + .07 + s]; o.lha = [132, 173, z - .07 - s];
      o.rel = [128, 146, right ? .34 : .05]; o.lel = [128, 146, right ? -.05 : -.34];
      break;
    }
    case 8: // Schahada: rechter Zeigefinger nach oben
      o.rha = [118, 104, .16]; o.rel = [106, 124, .4];
      break;
  }
  return o;
}
// Welche Körperstellen im Schritt nass werden (blau), und ob Wasser läuft
// face = nur das Gesicht (beim Kopftuch bleibt das Tuch trocken), head = über Kopf bzw. Tuch streichen
const WET = [[], ['hands'], ['face'], ['face'], ['face'], ['arms'], ['head'], ['feet'], []];
const WATER = [false, true, true, true, true, true, false, true, false];

const BONES = [['neck', 'pel', .37], ...['r', 'l'].flatMap(s => [
  [s + 'sh', s + 'el', .12], [s + 'el', s + 'ha', .11], [s + 'hi', s + 'kn', .2], [s + 'kn', s + 'an', .18], [s + 'an', s + 'to', .15]])];
// Frau: weites Kleid – die Beine werden zu breiten, weichen Formen
const DRESS = { hi: .27, kn: .27, an: .24 };
const JOINTS = Object.keys(POSE.stand);
const toV = (p, out) => out.set((p[0] - 100) / 40, (185 - p[1]) / 40, p[2]);

// Die 7 Stellen am Boden in der Niederwerfung: Stirn mit Nase, beide Hände, beide Knie, beide Zehen
const SEVEN = [[150, 0], [128, .3], [128, -.3], [76, .17], [76, -.17], [44, .17], [44, -.17]];

let R = null, scene, camera, figure, joints = {}, bones = [], hands = [], rings, finger, arrow, mats;
let prayerSet, wuduSet, water, cap, hijab, cape, skirt, deco, look = null;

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
  mats = {
    body: M(0xe9e6df), gold: M(0xe0a33c), cap: M(0xfbfaf6),
    // Mann: weißer Thobe (langes Gewand bis zu den Knöcheln), Gesicht hautfarben, damit man Kleid und Kopf unterscheidet
    thobe: new THREE.MeshStandardMaterial({ color: 0xfbfaf5, roughness: .48, metalness: .02 }),
    skin: M(0xc99470), seam: M(0xd9d5ca),
    // Frau: schwarze Abaya mit leichtem Glanz (damit sie vor dem dunklen Hintergrund sichtbar bleibt), pinkes Kopftuch
    abaya: new THREE.MeshStandardMaterial({ color: 0x1d1c24, roughness: .42, metalness: .08 }),
    scarf: new THREE.MeshStandardMaterial({ color: 0xf274ad, roughness: .6, side: THREE.DoubleSide }),
    wet: new THREE.MeshStandardMaterial({ color: 0x58b6f2, roughness: .25, emissive: 0x0d3b66, emissiveIntensity: .5 }),
    wetScarf: new THREE.MeshStandardMaterial({ color: 0x58b6f2, roughness: .3, emissive: 0x0d3b66, emissiveIntensity: .5, side: THREE.DoubleSide }),
    ring: new THREE.MeshBasicMaterial({ color: 0xf0ac4b, transparent: true }),
    water: new THREE.MeshStandardMaterial({ color: 0x7cc8ff, roughness: .1, transparent: true, opacity: .75, emissive: 0x1d6fb8, emissiveIntensity: .35 }),
  };

  // Gebet: Teppich mit goldenem Rand, Richtung Qibla längs
  prayerSet = new THREE.Group();
  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.6, .06, 2.2), M(0x1f6f5c));
  rug.position.y = -.03; rug.receiveShadow = true; prayerSet.add(rug);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(4.8, .04, 2.4), M(0xb98a2e));
  edge.position.y = -.05; prayerSet.add(edge);
  rings = SEVEN.map(([x, z]) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(.12, .17, 32), mats.ring);
    r.rotation.x = -Math.PI / 2; toV([x, 183.5, z], r.position); prayerSet.add(r);
    return r;
  });
  scene.add(prayerSet);

  // Waschung: Fliesenboden, Holzhocker, Säule mit Wasserhahn, Ablauf im Boden
  wuduSet = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(4.6, .06, 2.2), M(0x8796ab));
  floor.position.y = -.03; floor.receiveShadow = true; wuduSet.add(floor);
  const stool = new THREE.Mesh(new THREE.BoxGeometry(.55, .9, .55), M(0x9a6a3c));
  stool.position.set(-.2, .45, 0); stool.castShadow = stool.receiveShadow = true; wuduSet.add(stool);
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(.22, 2.3, .34), M(0xd8d2c4));
  pillar.position.set(1.8, 1.15, 0); pillar.castShadow = true; wuduSet.add(pillar);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9d1da, roughness: .25, metalness: .8 });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .5, 12), steel);
  pipe.rotation.z = Math.PI / 2; pipe.position.set(1.5, 1.86, .05); wuduSet.add(pipe);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(.05, .04, .12, 12), steel);
  spout.position.set(1.25, 1.81, .05); wuduSet.add(spout);
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .02, 28), M(0x4a566a));
  drain.position.set(1.25, .01, .05); wuduSet.add(drain);
  water = new THREE.Mesh(new THREE.CylinderGeometry(.03, .045, 1.76, 10, 1, true), mats.water);
  water.position.set(1.25, .9, .05); wuduSet.add(water);
  scene.add(wuduSet);

  figure = new THREE.Group();
  const sph = new THREE.SphereGeometry(1, 24, 16), cyl = new THREE.CylinderGeometry(1, 1, 1, 20);
  // An jedem Gelenk eine Kugel, dazwischen Zylinder: wirkt wie weiche Glieder und bleibt beim Bewegen sauber
  const radius = {};
  for (const [a, b, r] of BONES) { radius[a] = Math.max(radius[a] || 0, r); radius[b] = Math.max(radius[b] || 0, r); }
  for (const j of JOINTS) {
    if (j === 'head') continue;
    const isHand = j.endsWith('ha');
    const m = new THREE.Mesh(sph, isHand ? mats.gold : mats.body);
    m.userData = { base: m.material, r: isHand ? .14 : radius[j], j };
    m.scale.setScalar(m.userData.r);
    m.castShadow = true; figure.add(m); joints[j] = m;
    if (isHand) hands.push(m);
  }
  const head = new THREE.Mesh(sph, mats.body);
  head.userData = { base: mats.body, j: 'head' };
  head.scale.setScalar(.34); head.castShadow = true; figure.add(head); joints.head = head;
  for (const [a, b, r] of BONES) {
    const m = new THREE.Mesh(cyl, mats.body);
    m.userData = { base: mats.body };
    m.castShadow = true; figure.add(m);
    bones.push({ m, a, b, r, r0: r });
  }
  // Mann: Gebetskappe oben auf dem Kopf
  cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI * .42), mats.cap);
  cap.scale.setScalar(.36); cap.castShadow = true; figure.add(cap);
  // Frau: Kopftuch um den Kopf (vorne offen fürs Gesicht) und Umhang über Schultern und Oberarme
  hijab = new THREE.Group();
  const top = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI * .36), mats.scarf);
  const open = Math.PI * .62;
  const wrap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, Math.PI + open / 2, Math.PI * 2 - open, Math.PI * .3, Math.PI * .62), mats.scarf);
  top.scale.setScalar(.385); wrap.scale.setScalar(.385);
  for (const m of [top, wrap]) { m.castShadow = true; m.userData = { base: mats.scarf }; hijab.add(m); }
  // Umhang: liegt flach auf Brust und Rücken (kaum breiter als der Rumpf) und fällt bis kurz über die Ellbogen;
  // folgt dem Oberkörper, nicht dem Kopf
  // Form wie ein Khimar: oben schmal am Hals, runde Schultern, dann gerade und flach nach unten
  const prof = [[.34, .5], [.62, .46], [.84, .37], [.96, .24], [1, .08], [1.01, -.2], [1.03, -.5]].map(([r, y]) => new THREE.Vector2(r, y));
  cape = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), mats.scarf);
  cape.castShadow = true;
  figure.add(hijab, cape);
  // Thobe: runder Stehkragen am Hals und eine Knopfleiste vorne auf der Brust
  deco = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.215, .04, 10, 32), mats.seam);
  collar.rotation.x = Math.PI / 2; collar.position.y = .29;
  const placket = new THREE.Mesh(new THREE.BoxGeometry(.03, .5, .075), mats.seam);
  placket.position.set(.36, -.2, 0);
  deco.add(collar, placket);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), mats.gold); b.position.set(.38, -.05 - i * .14, 0); deco.add(b); }
  figure.add(deco);
  // Abaya bzw. Thobe: langer Rock von der Hüfte bis zu den Knöcheln, nur wenn die Beine gerade stehen
  skirt = new THREE.Mesh(new THREE.CylinderGeometry(.3, .52, 1, 28, 1, true), mats.abaya);
  skirt.castShadow = true; figure.add(skirt);
  // Zeigefinger der rechten Hand beim Taschahhud und bei der Schahada
  finger = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .3, 10), mats.gold);
  figure.add(finger);
  // Salam: Pfeil neben dem Kopf, der zeigt, wohin man den Kopf dreht (erst nach rechts)
  arrow = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .5, 10), mats.gold);
  shaft.rotation.x = Math.PI / 2; shaft.position.z = .7;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.11, .24, 16), mats.gold);
  tip.rotation.x = Math.PI / 2; tip.position.z = 1.05;
  arrow.add(shaft, tip); figure.add(arrow);
  scene.add(figure);
  camera = new THREE.PerspectiveCamera(30, 4 / 3, .1, 60);
}

// Mann oder Frau: Kappe bzw. Kopftuch zeigen, beim Kleid die Beine breiter machen
function setLook(g) {
  if (g === look) return;
  look = g;
  const f = g === 'f';
  cap.visible = !f; hijab.visible = f; cape.visible = f; deco.visible = !f;
  // Körper in der Abaya schwarz bzw. im weißen Thobe; die goldenen Hände bleiben
  for (const m of [...Object.values(joints), ...bones.map(b => b.m)]) {
    if (m === joints.head || hands.includes(m)) continue;
    m.userData.base = f ? mats.abaya : mats.thobe;
    m.material = m.userData.base;
  }
  joints.head.userData.base = f ? mats.body : mats.skin;
  joints.head.material = joints.head.userData.base;
  skirt.material = f ? mats.abaya : mats.thobe;
  // Beide Gewänder sind weit geschnitten: Arme und Beine etwas breiter
  for (const b of bones) {
    const k = b.a.slice(1);
    b.r = DRESS[k] && b.a.length > 2 && b.b.slice(1) !== 'to' ? DRESS[k] : b.r0;
  }
  for (const j of JOINTS) {
    if (j === 'head') continue;
    const k = j.slice(1), m = joints[j];
    m.scale.setScalar(DRESS[k] ? DRESS[k] : m.userData.r);
  }
}

// Nasse Stellen blau färben
function setWet(parts = []) {
  const has = p => parts.includes(p);
  const wetJ = j => (has('hands') && /ha$/.test(j)) || ((has('head') || has('face')) && j === 'head') ||
    (has('arms') && /(el|ha)$/.test(j)) || (has('feet') && /(an|to)$/.test(j));
  for (const j of JOINTS) joints[j].material = wetJ(j) ? mats.wet : joints[j].userData.base;
  for (const b of bones) {
    const wet = (has('arms') && /el$/.test(b.a) && /ha$/.test(b.b)) || (has('feet') && /an$/.test(b.a));
    b.m.material = wet ? mats.wet : b.m.userData.base;
  }
  for (const m of hijab.children) m.material = has('head') ? mats.wetScarf : mats.scarf;
}

let va, vb, up, basis, tmpF, tmpU, tmpR;
// Figur zwischen zwei Haltungen (Objekte mit Gelenkpunkten) überblenden; t = 0 … 1
function place(A, B, t, opts = {}) {
  va = va || new THREE.Vector3(); vb = vb || new THREE.Vector3(); up = up || new THREE.Vector3(0, 1, 0);
  basis = basis || new THREE.Matrix4(); tmpF = tmpF || new THREE.Vector3(); tmpU = tmpU || new THREE.Vector3(); tmpR = tmpR || new THREE.Vector3();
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
  // Kopf-Ausrichtung: oben = vom Hals zum Kopf, vorn = senkrecht dazu Richtung Blick
  tmpU.copy(pos.head).sub(pos.neck).normalize();
  tmpF.set(tmpU.y, -tmpU.x, 0).normalize();
  tmpR.crossVectors(tmpF, tmpU);
  basis.makeBasis(tmpF, tmpU, tmpR);
  for (const o of [cap, hijab]) { o.position.copy(pos.head); o.quaternion.setFromRotationMatrix(basis); }
  // Umhang am Oberkörper ausrichten: oben = vom Becken zum Hals
  tmpU.copy(pos.neck).sub(pos.pel).normalize();
  tmpF.set(tmpU.y, -tmpU.x, 0).normalize();
  tmpR.crossVectors(tmpF, tmpU);
  basis.makeBasis(tmpF, tmpU, tmpR);
  cape.quaternion.setFromRotationMatrix(basis);
  deco.quaternion.copy(cape.quaternion); deco.position.copy(pos.neck);
  // reicht oben bis unters Kopftuch, damit Hals und Schultern bedeckt sind
  cape.scale.set(.42, .9, .58);
  cape.position.copy(pos.neck).addScaledVector(tmpU, .3 - .45);
  const hip = pos.rhi.clone().add(pos.lhi).multiplyScalar(.5), feet = pos.ran.clone().add(pos.lan).multiplyScalar(.5);
  const leg = feet.clone().sub(hip), len = leg.length();
  skirt.visible = leg.y / len < -.94;
  if (skirt.visible) {
    skirt.position.copy(hip).addScaledVector(leg, .5);
    skirt.scale.set(1, len + .1, 1);
    skirt.quaternion.setFromUnitVectors(up, leg.clone().negate().normalize());
  }
  // Für die Kamera: Mitte und Höhe der Figur
  const c = new THREE.Vector3();
  let top = 0;
  for (const j of JOINTS) { c.add(pos[j]); top = Math.max(top, pos[j].y); }
  c.divideScalar(JOINTS.length);
  c.y = top + .35;
  c.pos = pos;
  return c;
}

function render(canvas, c, az, tx) {
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  R.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // Ganze Figur samt Boden im Bild: Abstand nach der Höhe der Figur
  const height = c.y, el = .28;
  const ty = height * .42;
  const dist = Math.max(8.2, height * 2.55) * (w / h < 1.2 ? 1.15 : 1);
  camera.position.set(Math.sin(az) * dist * Math.cos(el) + tx, ty + Math.sin(el) * dist, Math.cos(az) * dist * Math.cos(el));
  camera.lookAt(tx, ty, 0);
  R.render(scene, camera);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(R.domElement, 0, 0);
}

// Gebet: in ein 2D-Canvas zeichnen; az = Blickwinkel um die Figur; opts.gender = 'm' oder 'f'
export function draw(canvas, from, to, t, az, opts = {}) {
  if (!R) build();
  if (!canvas.clientWidth) return;
  setLook(opts.gender === 'f' ? 'f' : 'm');
  cap.visible = look === 'm';
  prayerSet.visible = true; wuduSet.visible = false;
  setWet();
  const c = place(POSE[from], POSE[to], t, opts);
  const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const w = k => (from === k ? 1 - e : 0) + (to === k ? e : 0);
  const sujud = w('sujud');
  mats.ring.opacity = sujud;
  rings.forEach(r => { r.visible = sujud > .02; });
  finger.visible = !!opts.finger && w('sit') + w('salam') > .9;
  finger.position.copy(c.pos.rha).add(new THREE.Vector3(.16, .02, 0));
  finger.rotation.set(0, 0, -Math.PI / 2 + .25);
  arrow.visible = w('salam') > .9;
  arrow.position.copy(c.pos.head);
  arrow.rotation.y = opts.look === 'left' ? Math.PI : 0;
  render(canvas, c, az, c.x * .4);
}

// Waschung: Schritt from → to mit Überblendung t, dann Bewegung im Schritt nach Fortschritt p (0 … 1)
export function drawWudu(canvas, from, to, t, p, az, opts = {}) {
  if (!R) build();
  if (!canvas.clientWidth) return;
  setLook(opts.gender === 'f' ? 'f' : 'm');
  // Die Gebetskappe nimmt man zur Waschung ab, sonst kann man nicht über den Kopf streichen
  cap.visible = false;
  prayerSet.visible = false; wuduSet.visible = true;
  const settled = t >= 1;
  setWet(settled ? WET[to] : []);
  water.visible = settled ? WATER[to] : false;
  rings.forEach(r => { r.visible = false; });
  arrow.visible = false;
  const c = place(wuduPose(from, 1), wuduPose(to, settled ? p : 0), t);
  finger.visible = settled && to === 8;
  finger.position.copy(c.pos.rha).add(new THREE.Vector3(.02, .2, 0));
  finger.rotation.set(0, 0, 0);
  c.y = Math.max(c.y, 2.4);
  render(canvas, c, az, .5);
}

export const DEFAULT_AZ = .7;
export const WUDU_AZ = .45;
export const WUDU_STEPS = WET.length;
