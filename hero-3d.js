/* ============================================================
   House of Priest — Khubsurat Real-Time 3D Hero (Three.js)
   Mirrors archair.in's exact scroll-linked procedural WebGL choreography:
     1. Midnight-navy PRIEST box drops with squash-and-stretch bounce
     2. Hinged top lid & tuck flap swing open smoothly
     3. Cobalt-to-amber Khubsurat glass bottle rises completely out
     4. Glossy black square cap twists & lifts off the atomizer
     5. Silky backlit golden-amber fine mist sprays from the nozzle
     6. Centered claim lines fade in/out cleanly in open air above
   ============================================================ */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const heroEl = document.querySelector(".hero");
const mountEl = document.querySelector(".scene-mount");
const claimsEl = document.getElementById("jar-claims");

const supportsWebGL = () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

/* ---------- Math helpers ---------- */
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const range = (v, a, b) => clamp01((v - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Proportions (tuned so Box + Bottle + Cap + Mist all frame crisply) ---------- */
const BOX = { w: 2.1, h: 2.75, d: 1.24, t: 0.05 };
const BOTTLE = { w: 1.56, h: 2.02, d: 0.84, collarH: 0.34, collarR: 0.25, nozzleH: 0.22, capW: 0.94, capH: 0.78, capD: 0.78 };
const FLAP_LEN = 0.72;
const INSIDE_Y = 0.28;
const EMERGED_Y = 3.16; // clears BOX.h (2.75) completely with clean floating gap!

/* ---------- Procedural Studio Environment Map (softbox strips for real glass highlights) ---------- */
function makeStudioEnvMap(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#102957");

  const addPanel = (color, intensity, w, h, pos, rot) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
  };

  // Vertical softbox reflections on left & right glass edges
  addPanel("#ffffff", 2.6, 2.5, 14, [-6.5, 2, 4], [0, Math.PI / 2.6, 0]);
  addPanel("#e8f0ff", 2.2, 2.2, 14, [6.5, 2, 4], [0, -Math.PI / 2.6, 0]);
  // Overhead diffuser
  addPanel("#fff9ec", 1.9, 10, 4, [0, 8, 2], [Math.PI / 2, 0, 0]);
  // Warm golden backlight glow for the amber base of the bottle
  addPanel("#f3c85c", 2.2, 8, 6, [0, 0.5, -7], [0, 0, 0]);
  // Subtle royal blue fill from front
  addPanel("#3672cf", 1.2, 12, 8, [0, 1, 8], [0, Math.PI, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

/* ---------- Procedural Canvas Textures ---------- */
function makePaperBump() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 108 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1 + Math.random() * 2, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeBoxFrontTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1340;
  const ctx = c.getContext("2d");

  const g = ctx.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, "#112450");
  g.addColorStop(0.55, "#0d1b3e");
  g.addColorStop(1, "#08122b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle vertical edge highlight
  const edge = ctx.createLinearGradient(0, 0, c.width, 0);
  edge.addColorStop(0, "rgba(255,255,255,0.08)");
  edge.addColorStop(0.08, "rgba(255,255,255,0)");
  edge.addColorStop(0.92, "rgba(255,255,255,0)");
  edge.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, c.width, c.height);

  // Large embossed royal-cobalt vertical "PRIEST" (shifted slightly up so zero overlap with bottom text)
  ctx.save();
  ctx.translate(656, 565);
  ctx.rotate(-Math.PI / 2);
  ctx.font = "700 250px Montserrat, 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#1746bf";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 4;
  ctx.fillText("PRIEST", 0, 0);
  ctx.restore();

  // Crisp white vertical "PRIEST"
  ctx.save();
  ctx.translate(226, 725);
  ctx.rotate(-Math.PI / 2);
  ctx.font = "700 164px Montserrat, 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f4f7fc";
  ctx.fillText("PRIEST", 0, 0);
  ctx.restore();

  // Bottom fine spec text cleanly separated below royal-blue "PRIEST"
  ctx.font = "600 30px Montserrat, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillStyle = "#dce6fa";
  ctx.textAlign = "center";
  ctx.fillText("EXTRAIT DE PARFUM", 688, 1218);
  ctx.font = "600 28px Montserrat, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("e50ML   1.7 FL.OZ.", 688, 1262);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeBoxSideTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1340;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, c.width, 0);
  g.addColorStop(0, "#0b1633");
  g.addColorStop(0.5, "#0e1d42");
  g.addColorStop(1, "#091229");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.save();
  ctx.translate(256, 670);
  ctx.rotate(-Math.PI / 2);
  ctx.font = "700 66px Archivo, 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(42, 94, 214, 0.52)";
  ctx.fillText("HOUSE OF PRIEST", 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBoxInnerTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 360);
  g.addColorStop(0, "#142958");
  g.addColorStop(1, "#040a16");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBottleLiquidTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d");

  // Three.js UVs map v=0 to bottom & v=1 to top — put golden amber at canvas top (v=0 after ExtrudeGeometry flip) OR flipY=false!
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, "#02107d");
  g.addColorStop(0.24, "#0625a8");
  g.addColorStop(0.46, "#0d55a8");
  g.addColorStop(0.62, "#2f8989");
  g.addColorStop(0.76, "#b4be4b");
  g.addColorStop(0.90, "#ead04a");
  g.addColorStop(1.0, "#f7e57a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle dark side glass edges for photoreal cylindrical thickness
  const side = ctx.createLinearGradient(0, 0, 256, 0);
  side.addColorStop(0.0, "rgba(0, 8, 35, 0.55)");
  side.addColorStop(0.14, "rgba(255,255,255,0.16)");
  side.addColorStop(0.24, "rgba(255,255,255,0)");
  side.addColorStop(0.76, "rgba(255,255,255,0)");
  side.addColorStop(0.86, "rgba(255,255,255,0.14)");
  side.addColorStop(1.0, "rgba(0, 8, 35, 0.55)");
  ctx.fillStyle = side;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true; // royal cobalt blue at TOP (high contrast for white Khubsurat script), golden amber at BOTTOM!
  return tex;
}

function makeBottleLabelTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1320;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);

  // Crisp white cursive "Khubsurat"
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(3, 8, 22, 0.5)";
  ctx.shadowBlur = 12;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "400 246px 'Great Vibes', 'Brush Script MT', cursive";
  ctx.fillText("Khubsurat", 512, 420);

  // Thin horizontal hairline + 4-point star
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(185, 600);
  ctx.lineTo(476, 600);
  ctx.moveTo(548, 600);
  ctx.lineTo(839, 600);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(512, 562);
  ctx.quadraticCurveTo(517, 595, 548, 600);
  ctx.quadraticCurveTo(517, 605, 512, 638);
  ctx.quadraticCurveTo(507, 605, 476, 600);
  ctx.quadraticCurveTo(507, 595, 512, 562);
  ctx.closePath();
  ctx.fill();

  // "house of priest" cursive script below
  ctx.font = "400 124px 'Great Vibes', 'Brush Script MT', cursive";
  ctx.shadowColor = "rgba(3, 8, 22, 0.45)";
  ctx.shadowBlur = 10;
  ctx.fillText("house of priest", 512, 745);

  // Bottom corners "EDP" / "50 ML" — dark navy ink for crisp contrast over luminous amber-gold glass base
  ctx.shadowColor = "rgba(255, 245, 200, 0.45)";
  ctx.shadowBlur = 4;
  ctx.fillStyle = "rgba(10, 22, 52, 0.88)";
  ctx.font = "700 44px Montserrat, Archivo, 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("EDP", 92, 1185);
  ctx.textAlign = "right";
  ctx.fillText("50 ML", 932, 1185);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeRadialGlow(inner, mid) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(256, 256, 12, 256, 256, 256);
  g.addColorStop(0, inner);
  g.addColorStop(0.42, mid);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

function makeShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(256, 256, 18, 256, 256, 240);
  g.addColorStop(0, "rgba(3, 8, 22, 0.62)");
  g.addColorStop(0.5, "rgba(3, 8, 22, 0.24)");
  g.addColorStop(1, "rgba(3, 8, 22, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

function makeVaporPuffTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0.0, "rgba(255, 246, 220, 0.55)");
  g.addColorStop(0.28, "rgba(248, 226, 172, 0.28)");
  g.addColorStop(0.58, "rgba(220, 204, 168, 0.08)");
  g.addColorStop(1.0, "rgba(220, 204, 168, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function makeLightConeTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  const gx = ctx.createLinearGradient(0, 128, 512, 128);
  gx.addColorStop(0.0, "rgba(255, 242, 196, 0.42)");
  gx.addColorStop(0.18, "rgba(255, 232, 164, 0.20)");
  gx.addColorStop(0.58, "rgba(245, 214, 134, 0.06)");
  gx.addColorStop(1.0, "rgba(245, 214, 134, 0.0)");
  ctx.fillStyle = gx;
  ctx.beginPath();
  ctx.moveTo(0, 122);
  ctx.lineTo(512, 12);
  ctx.lineTo(512, 244);
  ctx.lineTo(0, 134);
  ctx.closePath();
  ctx.fill();
  return new THREE.CanvasTexture(c);
}

function createRoundedBoxGeometry(w, h, d, r = 0.08, s = 4) {
  const shape = new THREE.Shape();
  const hw = w / 2 - r;
  const hh = d / 2 - r;
  shape.moveTo(-hw, -d / 2);
  shape.lineTo(hw, -d / 2);
  shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -hh);
  shape.lineTo(w / 2, hh);
  shape.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
  shape.lineTo(-hw, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, hh);
  shape.lineTo(-w / 2, -hh);
  shape.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h - r * 2,
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: s,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

/* ---------- Init Scene ---------- */
async function init() {
  if (!heroEl || !mountEl || !supportsWebGL()) {
    if (heroEl) heroEl.classList.add("is-photo");
    return;
  }

  // Wait briefly for Great Vibes cursive & Montserrat fonts before rendering textures
  try {
    if (document.fonts && document.fonts.load) {
      await Promise.race([
        Promise.all([
          document.fonts.load("400 120px 'Great Vibes'"),
          document.fonts.load("700 120px Montserrat"),
        ]),
        new Promise((r) => setTimeout(r, 1400)),
      ]);
    }
  } catch {}

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(mountEl.clientWidth, mountEl.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.localClippingEnabled = true;
  mountEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = makeStudioEnvMap(renderer);

  const camera = new THREE.PerspectiveCamera(34, mountEl.clientWidth / Math.max(1, mountEl.clientHeight), 0.1, 60);

  /* Sculpted studio lighting */
  scene.add(new THREE.HemisphereLight("#d8e6ff", "#09152f", 1.1));

  const keyLight = new THREE.DirectionalLight("#fff8eb", 2.0);
  keyLight.position.set(5, 9, 8);
  scene.add(keyLight);

  const rimLeft = new THREE.DirectionalLight("#5b9bff", 1.7);
  rimLeft.position.set(-7, 5, -2);
  scene.add(rimLeft);

  const warmBack = new THREE.PointLight("#f3c85c", 4.2, 16, 1.3);
  warmBack.position.set(0, 3.3, -1.8);
  scene.add(warmBack);

  /* Textures */
  const fiberBump = makePaperBump();
  const boxFrontTex = makeBoxFrontTexture();
  const boxSideTex = makeBoxSideTexture();
  const boxInnerTex = makeBoxInnerTexture();
  const liquidTex = makeBottleLiquidTexture();
  const labelTex = makeBottleLabelTexture();
  const glowTex = makeRadialGlow("rgba(242, 206, 98, 0.56)", "rgba(52, 118, 224, 0.24)");
  const shadowTex = makeShadowTexture();
  const vaporTex = makeVaporPuffTexture();
  const coneTex = makeLightConeTexture();

  /* Floor Shadow */
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(BOX.w * 2.4, BOX.d * 2.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, -0.01, 0.05);
  scene.add(shadowMesh);

  /* Root assembly (drops & bounces together) */
  const assembly = new THREE.Group();
  scene.add(assembly);

  /* Soft Glow Halo behind bottle */
  const glowSprite = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.2),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  assembly.add(glowSprite);

  /* ---------- Midnight-Navy PRIEST Box ---------- */
  const boxGroup = new THREE.Group();
  assembly.add(boxGroup);

  const boxNavyMat = new THREE.MeshStandardMaterial({
    color: "#0e1d42",
    roughness: 0.78,
    metalness: 0.08,
    bumpMap: fiberBump,
    bumpScale: 0.012,
  });
  const boxFrontMat = new THREE.MeshStandardMaterial({
    map: boxFrontTex,
    roughness: 0.72,
    metalness: 0.12,
    bumpMap: fiberBump,
    bumpScale: 0.01,
  });
  const boxSideMat = new THREE.MeshStandardMaterial({
    map: boxSideTex,
    roughness: 0.78,
    metalness: 0.08,
    bumpMap: fiberBump,
    bumpScale: 0.01,
  });
  const boxInnerMat = new THREE.MeshStandardMaterial({
    map: boxInnerTex,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });

  const floorPanel = new THREE.Mesh(new THREE.BoxGeometry(BOX.w, BOX.t, BOX.d), [boxNavyMat, boxNavyMat, boxInnerMat, boxNavyMat, boxNavyMat, boxNavyMat]);
  floorPanel.position.y = BOX.t / 2;
  boxGroup.add(floorPanel);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(BOX.w, BOX.h, BOX.t), [boxNavyMat, boxNavyMat, boxNavyMat, boxNavyMat, boxFrontMat, boxInnerMat]);
  frontWall.position.set(0, BOX.h / 2, BOX.d / 2 - BOX.t / 2);
  boxGroup.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(BOX.w, BOX.h, BOX.t), [boxNavyMat, boxNavyMat, boxNavyMat, boxNavyMat, boxInnerMat, boxFrontMat]);
  backWall.position.set(0, BOX.h / 2, -BOX.d / 2 + BOX.t / 2);
  boxGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(BOX.t, BOX.h, BOX.d - BOX.t * 2), [boxInnerMat, boxSideMat, boxNavyMat, boxNavyMat, boxNavyMat, boxNavyMat]);
  leftWall.position.set(-BOX.w / 2 + BOX.t / 2, BOX.h / 2, 0);
  boxGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(BOX.t, BOX.h, BOX.d - BOX.t * 2), [boxSideMat, boxInnerMat, boxNavyMat, boxNavyMat, boxNavyMat, boxNavyMat]);
  rightWall.position.set(BOX.w / 2 - BOX.t / 2, BOX.h / 2, 0);
  boxGroup.add(rightWall);

  // Hinged top lid
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, BOX.h, -BOX.d / 2);
  boxGroup.add(lidPivot);

  const lidPanel = new THREE.Mesh(new THREE.BoxGeometry(BOX.w, BOX.t, BOX.d), [boxNavyMat, boxNavyMat, boxNavyMat, boxInnerMat, boxNavyMat, boxNavyMat]);
  lidPanel.position.set(0, BOX.t / 2, BOX.d / 2);
  lidPivot.add(lidPanel);

  const lidStripe = new THREE.Mesh(
    new THREE.BoxGeometry(BOX.w * 0.68, 0.008, 0.048),
    new THREE.MeshStandardMaterial({ color: "#dfbc57", metalness: 0.78, roughness: 0.24 })
  );
  lidStripe.position.set(0, BOX.t + 0.004, BOX.d * 0.5);
  lidPivot.add(lidStripe);

  // Tuck flap
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0, BOX.d);
  lidPivot.add(flapPivot);

  const flapShape = new THREE.Shape();
  const fw = BOX.w - 0.14;
  flapShape.moveTo(-fw / 2, 0);
  flapShape.lineTo(fw / 2, 0);
  flapShape.lineTo(fw / 2, FLAP_LEN - 0.18);
  flapShape.quadraticCurveTo(fw / 2, FLAP_LEN, fw / 2 - 0.18, FLAP_LEN);
  flapShape.lineTo(-fw / 2 + 0.18, FLAP_LEN);
  flapShape.quadraticCurveTo(-fw / 2, FLAP_LEN, -fw / 2, FLAP_LEN - 0.18);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, { depth: 0.03, bevelEnabled: false });
  flapGeo.rotateX(Math.PI / 2);
  const flapMesh = new THREE.Mesh(flapGeo, boxNavyMat);
  flapMesh.position.y = 0.03;
  flapPivot.add(flapMesh);

  // Clip plane keeps hidden bottle cleanly inside box until rising out
  const bottleClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BOX.t);
  const clips = [bottleClip];

  /* ---------- Exact Khubsurat Cobalt-to-Amber Glass Bottle ---------- */
  const bottleGroup = new THREE.Group();
  assembly.add(bottleGroup);

  // 1) OPAQUE cobalt-blue (top) -> teal -> golden amber-yellow (bottom) bottle core using exact BoxGeometry UVs!
  const liquidMat = new THREE.MeshPhysicalMaterial({
    map: liquidTex,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.85,
    emissive: "#0a1604",
    emissiveIntensity: 0.18,
    clippingPlanes: clips,
  });
  const liquidSideMat = new THREE.MeshPhysicalMaterial({
    map: liquidTex,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    clippingPlanes: clips,
  });
  const topCobaltMat = new THREE.MeshPhysicalMaterial({
    color: "#02148a",
    roughness: 0.08,
    clearcoat: 1.0,
    clippingPlanes: clips,
  });
  const botGoldMat = new THREE.MeshPhysicalMaterial({
    color: "#f2db62",
    roughness: 0.1,
    clearcoat: 1.0,
    clippingPlanes: clips,
  });
  const liquidBody = new THREE.Mesh(
    new THREE.BoxGeometry(BOTTLE.w * 0.92, BOTTLE.h * 0.90, BOTTLE.d * 0.90),
    [liquidSideMat, liquidSideMat, topCobaltMat, botGoldMat, liquidMat, liquidMat]
  );
  liquidBody.position.y = BOTTLE.h * 0.52;
  liquidBody.renderOrder = 1;
  bottleGroup.add(liquidBody);

  // 2) Heavy thick crystal base glass rim (adds real luxury perfume bottle weight!)
  const crystalBase = new THREE.Mesh(
    createRoundedBoxGeometry(BOTTLE.w, 0.24, BOTTLE.d, 0.045, 3),
    new THREE.MeshPhysicalMaterial({
      color: "#d4e6ff",
      metalness: 0.12,
      roughness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      clippingPlanes: clips,
    })
  );
  crystalBase.position.y = 0.12;
  crystalBase.renderOrder = 2;
  bottleGroup.add(crystalBase);

  // 3) Thin outer crystal sheen shell (subtle crisp softbox edges!)
  const glassShell = new THREE.Mesh(
    createRoundedBoxGeometry(BOTTLE.w, BOTTLE.h, BOTTLE.d, 0.075, 4),
    new THREE.MeshPhysicalMaterial({
      color: "#eaf2ff",
      metalness: 0.12,
      roughness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      clippingPlanes: clips,
    })
  );
  glassShell.position.y = BOTTLE.h / 2;
  glassShell.renderOrder = 3;
  bottleGroup.add(glassShell);

  // Compute EXACT outer front Z face dynamically (accounts for ExtrudeGeometry bevelThickness!)
  const frontGlassZ = new THREE.Box3().setFromObject(glassShell).max.z;

  // 4) Crisp curved internal dip tube illusion (faint bright filament)
  const tubeCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, BOTTLE.h - 0.14, frontGlassZ - 0.04),
    new THREE.Vector3(0.08, BOTTLE.h * 0.5, frontGlassZ - 0.03),
    new THREE.Vector3(0.28, 0.22, frontGlassZ - 0.04)
  );
  const dipTube = new THREE.Mesh(
    new THREE.TubeGeometry(tubeCurve, 18, 0.012, 6, false),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.22, depthWrite: false, clippingPlanes: clips })
  );
  dipTube.renderOrder = 4;
  bottleGroup.add(dipTube);

  // 5) Crisp white front label ("Khubsurat / star / house of priest / EDP / 50 ML") cleanly OUTSIDE glass face!
  const labelMat = new THREE.MeshBasicMaterial({
    map: labelTex,
    transparent: true,
    depthWrite: false,
    clippingPlanes: clips,
  });
  const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(BOTTLE.w * 0.94, BOTTLE.h * 0.92), labelMat);
  labelPlane.position.set(0, BOTTLE.h * 0.52, frontGlassZ + 0.018);
  labelPlane.renderOrder = 6;
  bottleGroup.add(labelPlane);

  // Glossy black collar & atomizer nozzle
  const glossBlackMat = new THREE.MeshPhysicalMaterial({
    color: "#090b10",
    roughness: 0.12,
    metalness: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    clippingPlanes: clips,
  });
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(BOTTLE.collarR, BOTTLE.collarR * 1.06, BOTTLE.collarH, 36),
    glossBlackMat
  );
  collar.position.y = BOTTLE.h + BOTTLE.collarH / 2 - 0.02;
  bottleGroup.add(collar);

  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, BOTTLE.nozzleH, 28),
    glossBlackMat
  );
  nozzle.position.y = BOTTLE.h + BOTTLE.collarH + BOTTLE.nozzleH / 2 - 0.04;
  bottleGroup.add(nozzle);

  // Spray aperture facing right (+x)
  const aperture = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.045, 16),
    new THREE.MeshStandardMaterial({ color: "#f3f6fb", roughness: 0.3 })
  );
  aperture.rotation.z = Math.PI / 2;
  aperture.position.set(0.155, BOTTLE.h + BOTTLE.collarH + BOTTLE.nozzleH * 0.6 - 0.04, 0.02);
  bottleGroup.add(aperture);

  // Removable glossy black square cap
  const capGroup = new THREE.Group();
  capGroup.position.set(0, BOTTLE.h + 0.06, 0);
  bottleGroup.add(capGroup);

  const capBody = new THREE.Mesh(
    createRoundedBoxGeometry(BOTTLE.capW, BOTTLE.capH, BOTTLE.capD, 0.055, 3),
    glossBlackMat
  );
  capBody.position.y = BOTTLE.capH / 2;
  capGroup.add(capBody);

  /* ---------- Premium Dual-Layer Volumetric Luxury Perfume Mist ---------- */
  const nozzleTipX = 0.19;
  const nozzleTipY = BOTTLE.h + BOTTLE.collarH + BOTTLE.nozzleH * 0.6 - 0.04;
  const nozzleTipZ = 0.02;

  // Layer 1: Soft backlit volumetric light cone emanating right out of the atomizer
  const coneGeo = new THREE.PlaneGeometry(4.4, 2.35);
  coneGeo.translate(2.2, 0, 0);
  const coneMat = new THREE.MeshBasicMaterial({
    map: coneTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const sprayCone = new THREE.Mesh(coneGeo, coneMat);
  sprayCone.position.set(nozzleTipX, nozzleTipY, nozzleTipZ);
  sprayCone.rotation.z = 0.12;
  sprayCone.renderOrder = 6;
  bottleGroup.add(sprayCone);

  // Layer 2: Silky billowing vapor plume (large soft overlapping clouds — zero harsh dots!)
  const PUFF_COUNT = 52;
  const puffGroup = new THREE.Group();
  puffGroup.renderOrder = 7;
  bottleGroup.add(puffGroup);
  const puffs = [];
  const resetPuff = (p, preAge = 0) => {
    p.mesh.position.set(nozzleTipX, nozzleTipY, nozzleTipZ);
    const angle = (Math.random() - 0.36) * 0.62;
    const spd = 2.0 + Math.random() * 2.2;
    p.vx = Math.cos(angle) * spd;
    p.vy = Math.sin(angle) * spd + 0.16;
    p.vz = (Math.random() - 0.5) * 0.45;
    p.life = preAge;
    p.max = 0.85 + Math.random() * 0.85;
    p.baseScale = 0.28 + Math.random() * 0.25;
    p.rotSpd = (Math.random() - 0.5) * 0.8;
    p.seed = Math.random() * Math.PI * 2;
  };
  for (let i = 0; i < PUFF_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: vaporTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      color: i % 3 === 0 ? "#fff6de" : "#f5dca0",
      blending: THREE.NormalBlending,
    });
    const sprite = new THREE.Sprite(mat);
    puffGroup.add(sprite);
    const p = { mesh: sprite, mat };
    resetPuff(p, Math.random() * 1.4);
    puffs.push(p);
  }

  // Layer 3: Ultra-fine micro-droplet shimmer (custom GLSL shader — silky champagne mist!)
  const MIST_COUNT = 1600;
  const mistPos = new Float32Array(MIST_COUNT * 3);
  const mistAlpha = new Float32Array(MIST_COUNT);
  const mistSize = new Float32Array(MIST_COUNT);
  const mistVel = [];
  const mistLife = new Float32Array(MIST_COUNT);
  const mistMax = new Float32Array(MIST_COUNT);

  const resetParticle = (i, age = 0) => {
    mistPos[i * 3] = nozzleTipX;
    mistPos[i * 3 + 1] = nozzleTipY;
    mistPos[i * 3 + 2] = nozzleTipZ;

    // Tight silky jet fanning smoothly into a broad feathered veil
    const spread = Math.pow(Math.random(), 1.35);
    const angle = (Math.random() - 0.44) * 0.92 * spread;
    const spd = 2.6 + Math.random() * 5.2;
    mistVel[i] = {
      x: Math.cos(angle) * spd,
      y: Math.sin(angle) * spd + 0.24,
      z: (Math.random() - 0.5) * 1.55 * spread,
      seed: Math.random() * Math.PI * 2,
      size: 2.0 + Math.random() * 4.4,
    };
    mistLife[i] = age;
    mistMax[i] = 0.55 + Math.random() * 1.1;
    mistAlpha[i] = 0;
    mistSize[i] = mistVel[i].size;
  };
  for (let i = 0; i < MIST_COUNT; i++) resetParticle(i, Math.random() * 1.4);

  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute("position", new THREE.BufferAttribute(mistPos, 3));
  mistGeo.setAttribute("aAlpha", new THREE.BufferAttribute(mistAlpha, 1));
  mistGeo.setAttribute("aSize", new THREE.BufferAttribute(mistSize, 1));

  const mistShaderMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPower: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uColorCore: { value: new THREE.Color("#fff5d6") },
      uColorRim: { value: new THREE.Color("#ecc466") },
    },
    vertexShader: `
      attribute float aAlpha;
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (18.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uPower;
      uniform vec3 uColorCore;
      uniform vec3 uColorRim;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
        if (d > 1.0) discard;
        float soft = pow(1.0 - d, 2.3);
        vec3 col = mix(uColorCore, uColorRim, smoothstep(0.0, 0.85, d));
        gl_FragColor = vec4(col, soft * vAlpha * uPower * 0.42);
      }
    `,
  });

  const mistPoints = new THREE.Points(mistGeo, mistShaderMat);
  mistPoints.renderOrder = 8;
  bottleGroup.add(mistPoints);

  /* ---------- Responsive Camera Framing (Full Box + Bottle + Cap + Clean Claim Sky!) ---------- */
  const targetCam = { d: 15.8, lookY: 4.0 };
  const updateTargetCam = () => {
    const w = mountEl.clientWidth;
    const h = Math.max(1, mountEl.clientHeight);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (aspect < 0.7) {
      targetCam.d = 19.2;
      targetCam.lookY = 4.25;
    } else if (aspect < 1.15) {
      targetCam.d = 17.0;
      targetCam.lookY = 4.05;
    } else {
      targetCam.d = 15.6;
      targetCam.lookY = 4.0;
    }
  };
  updateTargetCam();
  window.addEventListener("resize", updateTargetCam);

  /* ---------- Scroll Progress & Opening Choreography ---------- */
  const getScrollProgress = () => {
    const rect = heroEl.getBoundingClientRect();
    const max = Math.max(1, heroEl.offsetHeight - window.innerHeight);
    return clamp01(-rect.top / max);
  };

  let curCamD = targetCam.d;
  let curLookY = targetCam.lookY;
  let elapsed = 0;
  let lastT = performance.now();
  const DEMO_END = 7.6;

  const animate = (now) => {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    elapsed += dt;

    const scrollP = getScrollProgress();

    // 1) Box drops from above with crisp bounce (0 -> 0.85s)
    const dropT = range(elapsed, 0.0, 0.85);
    let boxY = 8.5 * (1 - dropT * dropT);
    let squash = 0;
    if (elapsed >= 0.85) {
      const bT = range(elapsed, 0.85, 1.32);
      boxY = 0.2 * Math.sin(Math.PI * bT) * (1 - bT);
      squash = Math.sin(Math.PI * range(elapsed, 0.85, 1.0));
    }

    assembly.position.y = boxY;
    boxGroup.scale.set(1 + squash * 0.032, 1 - squash * 0.055, 1 + squash * 0.032);
    bottleClip.constant = -(boxY + BOX.t);

    shadowMesh.scale.setScalar(1 + boxY * 0.08);
    shadowMesh.material.opacity = Math.max(0, 1 - boxY / 7.5);

    // 2) Lid opens & bottle rises fully out of box (1.15 -> 3.0s)
    const openIntro = easeOutBack(range(elapsed, 1.15, 1.95));
    const riseIntro = smooth(range(elapsed, 1.75, 2.95));

    // 3) Auto-preview cap twist + golden mist spray (3.4 -> 6.8s) before user even scrolls
    let autoCap = 0;
    let autoSpray = 0;
    if (scrollP < 0.03 && elapsed > 3.3 && elapsed < DEMO_END) {
      autoCap = smooth(range(elapsed, 3.3, 4.15)) - smooth(range(elapsed, 6.2, 7.1));
      autoSpray = smooth(range(elapsed, 4.1, 4.4)) - smooth(range(elapsed, 5.95, 6.5));
    }

    // 4) Scroll-driven choreography (ditto archair.in)
    const scrollOpenExtra = smooth(range(scrollP, 0.04, 0.22)) - smooth(range(scrollP, 0.86, 0.98));
    const capLift = Math.max(autoCap, smooth(range(scrollP, 0.08, 0.28)) - smooth(range(scrollP, 0.82, 0.96)));
    const sprayPower = Math.max(autoSpray, smooth(range(scrollP, 0.22, 0.34)) - smooth(range(scrollP, 0.72, 0.86)));
    const zoomIn = smooth(range(scrollP, 0.06, 0.32)) - smooth(range(scrollP, 0.80, 0.96));

    // Fold lid cleanly behind the box
    lidPivot.rotation.x = -Math.PI * 0.65 * Math.min(openIntro, 1) - 1.15 * scrollOpenExtra;
    flapPivot.rotation.x = lerp(Math.PI * 0.5, -Math.PI * 0.3, Math.min(openIntro, 1));

    // Bottle hovers clearly ABOVE the open box
    const settleAge = Math.max(0, elapsed - 2.95);
    const hover = Math.sin(settleAge * 1.3) * 0.05 * Math.min(1, settleAge / 1.0);
    bottleGroup.position.set(
      0,
      lerp(INSIDE_Y, EMERGED_Y, riseIntro) + hover,
      lerp(0, 0.16, riseIntro)
    );
    bottleGroup.rotation.set(
      0.04 * zoomIn,
      lerp(-0.45, 0, riseIntro) + Math.sin(settleAge * 0.48) * 0.14 * Math.min(1, settleAge / 1.0) * (1 - sprayPower * 0.85),
      0
    );

    // Glow halo tracks behind bottle
    glowSprite.position.set(0, bottleGroup.position.y + 1.0, bottleGroup.position.z - 1.1);
    glowSprite.quaternion.copy(camera.quaternion);
    glowSprite.material.opacity = riseIntro * (0.68 + 0.18 * sprayPower + 0.06 * Math.sin(settleAge * 1.1));

    // Cap twists & lifts cleanly above nozzle (leaves clean sky above for headline!)
    capGroup.position.y = BOTTLE.h + 0.06 + capLift * 0.72;
    capGroup.position.x = -capLift * 0.24;
    capGroup.rotation.set(-0.24 * capLift, capLift * Math.PI * 2.0, 0.16 * capLift);

    // Update Dual-Layer Luxury Volumetric Perfume Mist
    const emitting = sprayPower > 0.015;
    coneMat.opacity = sprayPower * (0.58 + 0.14 * Math.sin(elapsed * 9.0));
    sprayCone.scale.set(0.85 + 0.28 * sprayPower, 0.8 + 0.26 * sprayPower, 1);
    mistShaderMat.uniforms.uPower.value = sprayPower;

    if (emitting) {
      // Update silky billowing vapor puffs
      for (let i = 0; i < PUFF_COUNT; i++) {
        const p = puffs[i];
        p.life += dt * (0.95 + sprayPower * 0.65);
        if (p.life >= p.max) {
          resetPuff(p, 0);
        } else {
          const t = p.life / p.max;
          const drag = Math.pow(0.18, dt);
          p.vx *= drag;
          p.vy *= Math.pow(0.45, dt);
          p.vz *= drag;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += (p.vy + Math.sin(elapsed * 1.9 + p.seed) * 0.14) * dt;
          p.mesh.position.z += p.vz * dt;
          const s = p.baseScale + t * 2.15;
          p.mesh.scale.set(s * 1.25, s * 0.92, 1);
          p.mat.rotation += p.rotSpd * dt;
          // Smooth bell curve opacity: whisper-soft birth -> lush veil -> invisible dissolve
          p.mat.opacity = Math.sin(t * Math.PI) * 0.22 * sprayPower * (1 - t * 0.3);
        }
      }

      // Update ultra-fine champagne micro-shimmer particles
      const posArr = mistGeo.attributes.position.array;
      const alphaArr = mistGeo.attributes.aAlpha.array;
      const sizeArr = mistGeo.attributes.aSize.array;
      for (let i = 0; i < MIST_COUNT; i++) {
        mistLife[i] += dt * (1.0 + sprayPower * 0.7);
        if (mistLife[i] >= mistMax[i]) {
          resetParticle(i, 0);
        } else {
          const t = mistLife[i] / mistMax[i];
          const v = mistVel[i];
          const drag = Math.pow(0.16, dt);
          v.x *= drag;
          v.y *= Math.pow(0.55, dt);
          v.z *= drag;
          posArr[i * 3] += v.x * dt;
          posArr[i * 3 + 1] += (v.y + Math.sin(elapsed * 2.8 + v.seed) * 0.18 + t * 0.26) * dt;
          posArr[i * 3 + 2] += v.z * dt;
          const twinkle = 0.72 + 0.28 * Math.sin(elapsed * 14.0 + v.seed * 6.0);
          alphaArr[i] = Math.sin(Math.pow(t, 0.55) * Math.PI) * twinkle;
          sizeArr[i] = v.size * (0.55 + t * 1.2);
        }
      }
      mistGeo.attributes.position.needsUpdate = true;
      mistGeo.attributes.aAlpha.needsUpdate = true;
      mistGeo.attributes.aSize.needsUpdate = true;
    } else {
      for (let i = 0; i < PUFF_COUNT; i++) puffs[i].mat.opacity = 0;
    }

    // Smooth camera dolly
    const smoothRate = 1 - Math.exp(-dt * 5.5);
    curCamD = lerp(curCamD, targetCam.d * (1 - 0.08 * zoomIn), smoothRate);
    curLookY = lerp(curLookY, targetCam.lookY + 0.38 * zoomIn, smoothRate);
    camera.position.set(0, curLookY + curCamD * 0.09, curCamD);
    camera.lookAt(0, curLookY, 0);

    // Ditto archair.in claim line fades — pinned cleanly high above the lifted cap & mist!
    const in1 = smooth(range(scrollP, 0.10, 0.22));
    const out1 = smooth(range(scrollP, 0.38, 0.48));
    const in2 = smooth(range(scrollP, 0.50, 0.62));
    const out2 = smooth(range(scrollP, 0.80, 0.94));
    const hintAlpha = 1 - smooth(range(scrollP, 0.0, 0.12));

    heroEl.style.setProperty("--in1", in1.toFixed(3));
    heroEl.style.setProperty("--out1", out1.toFixed(3));
    heroEl.style.setProperty("--in2", in2.toFixed(3));
    heroEl.style.setProperty("--out2", out2.toFixed(3));
    heroEl.style.setProperty("--hint", hintAlpha.toFixed(3));

    if (claimsEl) {
      // Clean upper-center zone below topnav, comfortably above lifted black cap!
      claimsEl.style.setProperty("--cy", "clamp(84px, 11.5vh, 102px)");
    }

    renderer.render(scene, camera);
  };

  requestAnimationFrame(animate);
}

init();
