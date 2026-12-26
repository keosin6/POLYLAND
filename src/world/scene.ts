import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { createRandom } from "@/games/sdk/rng";
import { TOWNSFOLK_LOOKS } from "@/modules/avatar/catalog";
import { composeAvatar, FACINGS, FRAME_COUNT, FRAME_H, FRAME_W, GROUND_Y, IDLE_FRAMES, WALK_FRAMES, type AvatarLook, type Facing } from "@/modules/avatar/sprite";
import { blocked, stepToward, type Vec2 } from "./movement";
import { facade, flowers, paint, pixelTexture, plazaGround, PPU, roofTiles, speckled, stripes, tree, type WallStyle, type WindowSpec } from "./pixels";

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  /** 내 캐릭터의 모습. null이면 주민만 있는 광장을 그린다. */
  look: AvatarLook | null;
  reducedMotion: boolean;
  /** 매 프레임 표지판과 캐릭터의 화면 좌표를 알려 준다. */
  onFrame(project: (x: number, y: number, z: number) => { x: number; y: number; visible: boolean }, player: Vec2): void;
}

export interface World {
  setDirection(dx: number, dz: number): void;
  walkTo(clientX: number, clientY: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

const TiltShift = {
  uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2() }, uFocus: { value: 0.4 }, uStrength: { value: 1 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uFocus; uniform float uStrength; varying vec2 vUv;
    void main() {
      float amount = smoothstep(0.17, 0.62, abs(vUv.y - uFocus)) * 5.5 * uStrength;
      vec3 sum = texture2D(tDiffuse, vUv).rgb; float total = 1.0;
      if (amount > 0.2) for (int i = 1; i < 20; i++) {
        float a = float(i) * 2.39996; float d = sqrt(float(i) / 19.0);
        sum += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * d * amount * uTexel).rgb; total += 1.0;
      }
      vec3 c = sum / total;
      float v = distance(vUv, vec2(0.5, 0.52));
      c *= 1.0 - smoothstep(0.42, 0.95, v) * 0.5;
      c = mix(c, c * vec3(1.05, 0.99, 0.93), 0.6);
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export function createWorld({ canvas, look, reducedMotion, onFrame }: WorldOptions): World {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#4a4a78");
  scene.fog = new THREE.Fog("#5d5480", 26, 52);
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 120);
  const random = createRandom("polyland-plaza");

  // 빛: 낮은 저녁 해가 왼쪽 앞에서 들어오고, 하늘의 푸른빛이 그늘을 채운다.
  scene.add(new THREE.HemisphereLight("#93a4e6", "#6b4c44", 1.35));
  const sun = new THREE.DirectionalLight("#ffc185", 2.7);
  sun.position.set(-13, 13, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 16, bottom: -14, near: 1, far: 50 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const matte = (map: THREE.Texture, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, ...extra });
  const flat = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  // ---- 바닥 ----
  const GW = 44, GD = 30;
  const near = (x: number, z: number, ax: number, az: number, bx: number, bz: number, r: number) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return r - Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
  };
  const ground = plazaGround(GW, GD, (x, z) =>
    Math.max((1 - Math.hypot(x / 8.2, z / 4.9)) * 5, near(x, z, 0, 0, 0, 16, 1.7), near(x, z, -9, -0.6, 9, -0.6, 1.2), near(x, z, -5, -5.9, 5, -5.9, 1), near(x, z, 0, 0, 0, -6, 1.6)),
  );
  const bump = new THREE.CanvasTexture(ground.bump);
  const floor = add(new THREE.PlaneGeometry(GW, GD), matte(pixelTexture(ground.color), { bumpMap: bump, bumpScale: 2.2, roughness: 0.78 }), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;

  // ---- 건물 ----
  const wood = matte(pixelTexture(speckled(["#6f4a3c", "#5a3a34", "#825844"], 24, 6)));
  const darkWood = matte(pixelTexture(speckled(["#4d3436", "#3f2a30", "#5e403b"], 24, 6)));
  const stone = matte(pixelTexture(speckled(["#958d92", "#7d767f", "#aaa19e"], 32, 4)));
  const obstacles: { x: number; z: number; w: number; d: number }[] = [];

  interface House { x: number; z: number; w: number; h: number; d: number; roof: readonly [string, string, string]; roofH: number; style: WallStyle; door: string; awning?: readonly [string, string]; arch?: boolean }
  const house = ({ x, z, w, h, d, roof, roofH, style, door, awning, arch }: House) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    const pw = Math.round(w * PPU), ph = Math.round(h * PPU);
    const upper = Math.round(ph * 0.17), lower = Math.round(ph * 0.58);
    const columns = [0.17, 0.5, 0.83].map((f) => Math.round(pw * f));
    const windows: WindowSpec[] = columns.map((c) => ({ x: c - 6, y: upper, w: 12, h: 15, arch }));
    for (const c of [columns[0]!, columns[2]!]) windows.push({ x: c - 8, y: lower, w: 16, h: 16, arch });
    const front = facade(pw, ph, style, `${x}:${z}`, windows, { x: Math.round(pw / 2) - 9, w: 18, h: 33, color: door });
    const side = facade(Math.round(d * PPU), ph, style, `${x}s`, [{ x: Math.round((d * PPU) / 2) - 6, y: upper, w: 12, h: 15, arch }]);
    const wall = (f: typeof front) => matte(pixelTexture(f.wall), { emissiveMap: pixelTexture(f.glow), emissive: new THREE.Color("#ffb060"), emissiveIntensity: 1.25 });
    const sideMat = wall(side);
    add(box(w, h, d), [sideMat, sideMat, stone, stone, wall(front), stone], 0, h / 2, 0, group);

    // 박공지붕: 앞뒤 경사면과 양옆 삼각형
    const over = 0.35, half = d / 2 + over, len = Math.hypot(half, roofH);
    const tiles = pixelTexture(roofTiles(roof), [(w + over * 2) / 2, len / 2]);
    for (const s of [1, -1]) {
      const slope = add(box(w + over * 2, 0.16, len), [darkWood, darkWood, matte(tiles), darkWood, darkWood, darkWood], 0, h + roofH / 2, (s * half) / 2, group);
      slope.rotation.x = s * Math.atan2(roofH, half);
    }
    const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, roofH * 0.94)]);
    for (const s of [1, -1]) {
      const mesh = add(new THREE.ShapeGeometry(gable), flat(style.colors[1]), (s * w) / 2, h, 0, group);
      mesh.rotation.y = (s * Math.PI) / 2;
    }
    add(box(w + over * 2 + 0.1, 0.18, 0.24), darkWood, 0, h + roofH, 0, group);
    add(box(0.5, 1.1, 0.5), stone, w * 0.3, h + roofH * 0.8, -d * 0.12, group);
    add(box(0.62, 0.14, 0.62), darkWood, w * 0.3, h + roofH * 0.8 + 0.6, -d * 0.12, group);

    // 실제로 튀어나온 창턱과 화단이 벽에 그림자를 만든다.
    for (const c of [columns[0]!, columns[2]!]) {
      const wx = c / PPU - w / 2;
      add(box(0.95, 0.24, 0.26), wood, wx, h - (lower + 16) / PPU - 0.2, d / 2 + 0.13, group);
      const bloom = add(new THREE.PlaneGeometry(1, 0.6), matte(pixelTexture(flowers(`${x}${c}`, ["#e8856c", "#f3c9a0", "#d8647a"])), { alphaTest: 0.5, side: THREE.DoubleSide }), wx, h - (lower + 16) / PPU + 0.14, d / 2 + 0.2, group);
      bloom.castShadow = false;
    }
    if (awning) {
      const cloth = add(box(1.9, 0.08, 1), matte(pixelTexture(stripes(awning[0], awning[1], 48))), 0, 1.75, d / 2 + 0.42, group);
      cloth.rotation.x = 0.42;
    }
    add(box(1.5, 0.12, 0.6), stone, 0, 0.06, d / 2 + 0.3, group);
    obstacles.push({ x, z, w: w + 0.5, d: d + 0.5 });
    return group;
  };

  const plaster = (light: string, main: string, shade: string): WallStyle => ({ kind: "plaster", colors: [light, main, shade, shade], timber: "#5b3a37" });
  house({ x: -8.4, z: -3.2, w: 5, h: 3.2, d: 3.4, roofH: 1.7, roof: ["#6d86ad", "#4c6690", "#33466d"], style: { kind: "brick", colors: ["#c07a5c", "#a65f4a", "#874a42", "#6b3b3c"] }, door: "#35527f", awning: ["#e9dcc0", "#43639a"] });
  house({ x: -4.9, z: -8, w: 3.9, h: 3.1, d: 3, roofH: 1.8, roof: ["#c98a68", "#a8634d", "#7c4341"], style: plaster("#f3e2c0", "#e2c99f", "#c9aa82"), door: "#8a4b47", arch: true });
  house({ x: 4.9, z: -8, w: 3.9, h: 3.1, d: 3, roofH: 1.8, roof: ["#8b9c6b", "#66794f", "#46573f"], style: plaster("#e8dcc6", "#d3c3a6", "#b7a389"), door: "#4d6a4a", arch: true });
  house({ x: 8.4, z: -3.2, w: 5, h: 3.2, d: 3.4, roofH: 1.7, roof: ["#cd8262", "#ab5a49", "#7c3d40"], style: plaster("#f5e3bd", "#e6cb98", "#cbab78"), door: "#7c4a35", awning: ["#f1e2c0", "#b9574b"] });
  const hall = house({ x: 0, z: -9, w: 5, h: 4, d: 3.6, roofH: 1.5, roof: ["#7f8fb4", "#56688f", "#39466c"], style: { kind: "stone", colors: ["#cfc3b2", "#b5a89d", "#958a8a", "#776d74"] }, door: "#33466f", arch: true });

  // 명예의 전당 시계탑
  const towerWall = facade(48, 60, { kind: "stone", colors: ["#cfc3b2", "#b5a89d", "#958a8a", "#776d74"] }, "tower", []);
  const clock = paint(48, 60, (ctx) => {
    ctx.drawImage(towerWall.wall, 0, 0);
    for (const [r, c] of [[15, "#4a3438"], [13, "#d7a552"], [11, "#fff0c8"]] as const) {
      ctx.fillStyle = c;
      for (let y = -r; y <= r; y++) { const half = Math.round(Math.sqrt(r * r - y * y)); ctx.fillRect(24 - half, 24 + y, half * 2, 1); }
    }
    ctx.fillStyle = "#4a3438";
    ctx.fillRect(23, 16, 2, 9);
    ctx.fillRect(24, 24, 6, 2);
    for (const [x, y] of [[23, 14], [23, 33], [14, 23], [32, 23]] as const) ctx.fillRect(x, y, 2, 2);
  });
  const towerSide = matte(pixelTexture(towerWall.wall));
  add(box(2, 2.6, 2), [towerSide, towerSide, stone, stone, matte(pixelTexture(clock)), towerSide], 0, 5.9, 0.6, hall);
  add(box(2.3, 0.2, 2.3), darkWood, 0, 7.2, 0.6, hall);
  const spire = add(new THREE.ConeGeometry(1.65, 2.1, 4), matte(pixelTexture(roofTiles(["#7f8fb4", "#56688f", "#39466c"]), [4, 1])), 0, 8.3, 0.6, hall);
  spire.rotation.y = Math.PI / 4;

  // ---- 나무와 꽃 ----
  const palettes = [["#b5c06a", "#7f9a50", "#567543", "#38543b"], ["#e8b45f", "#c98544", "#9a5b3c", "#683f39"], ["#94b06c", "#668a52", "#476b47", "#30503f"]] as const;
  const trees = palettes.map((p, i) => pixelTexture(tree(`tree${i}`, p)));
  const plant = (x: number, z: number, kind: number, scale = 1) => {
    const mesh = add(new THREE.PlaneGeometry(3.5 * scale, 4.5 * scale), matte(trees[kind]!, { alphaTest: 0.5, side: THREE.DoubleSide }), x, 2.25 * scale, z);
    mesh.rotation.x = -0.08;
    return mesh;
  };
  const leaves = [plant(-12.4, -0.6, 1), plant(12.4, -0.8, 2, 1.05), plant(-2.6, -6.9, 2, 0.62), plant(2.6, -6.9, 1, 0.62), plant(-10.6, 4.2, 0, 0.92), plant(10.8, 4, 1, 0.95)];
  for (let i = 0; i < 17; i++) plant(-19 + i * 2.4 + random.next(), -11.8 - random.next() * 2, random.int(3), 1.1 + random.next() * 0.45);

  const petals = [["#f0a07c", "#f6d59a"], ["#c98fc0", "#efc7d6"], ["#f3e3b0", "#e9b659"]] as const;
  const flowerMats = petals.map((p, i) => matte(pixelTexture(flowers(`bed${i}`, p)), { alphaTest: 0.5, side: THREE.DoubleSide }));
  const flowerGeo = new THREE.PlaneGeometry(1.1, 0.75);
  for (let i = 0; i < 90; i++) {
    const a = random.next() * Math.PI * 2, x = Math.cos(a) * (9 + random.next() * 5), z = Math.sin(a) * (5.6 + random.next() * 2.6);
    if (z < -3 || Math.abs(x) < 2.6 || (Math.abs(z + 0.6) < 1.7 && Math.abs(x) < 10)) continue;
    add(flowerGeo, flowerMats[random.int(3)]!, x, 0.34, z);
  }

  const hedgeTex = pixelTexture(speckled(["#5f7d48", "#4a673f", "#7b9a56", "#3a5338"], 48, 3));
  for (const [x, z, w] of [[-5.6, 3.6, 2], [5.6, 3.6, 2], [-8, 1.9, 1.5], [8, 1.9, 1.5]] as const) {
    add(box(w, 0.62, 0.6), matte(hedgeTex), x, 0.31, z);
    obstacles.push({ x, z, w: w + 0.3, d: 0.8 });
  }

  // ---- 가로등, 벤치, 상자 ----
  const lantern = new THREE.MeshStandardMaterial({ color: "#ffdf9c", emissive: "#ffb45a", emissiveIntensity: 3.2 });
  const iron = flat("#2f2c40");
  const lamps: THREE.PointLight[] = [];
  for (const [x, z] of [[-3.7, 2.6], [3.7, 2.6], [-3.4, -4.4], [3.4, -4.4]] as const) {
    add(box(0.42, 0.2, 0.42), stone, x, 0.1, z);
    add(box(0.13, 2.3, 0.13), iron, x, 1.3, z);
    add(box(0.5, 0.1, 0.5), iron, x, 2.45, z);
    add(box(0.32, 0.42, 0.32), lantern, x, 2.72, z).castShadow = false;
    add(new THREE.ConeGeometry(0.38, 0.28, 4), iron, x, 3.08, z).rotation.y = Math.PI / 4;
    const light = new THREE.PointLight("#ffac5c", 15, 8, 1.9);
    light.position.set(x, 2.6, z + 0.1);
    scene.add(light);
    lamps.push(light);
    obstacles.push({ x, z, w: 0.6, d: 0.5 });
  }
  for (const x of [-6, 6]) {
    add(box(1.7, 0.12, 0.55), wood, x, 0.48, 1.0);
    add(box(1.7, 0.5, 0.1), wood, x, 0.8, 0.74);
    for (const s of [-0.65, 0.65]) add(box(0.12, 0.45, 0.45), iron, x + s, 0.23, 1.0);
    obstacles.push({ x, z: 1, w: 1.9, d: 0.8 });
  }
  for (const [x, z, s] of [[10.6, -1.0, 0.7], [11.2, -0.8, 0.55], [10.75, -1.0, 0.45], [-10.7, -1.0, 0.65]] as const) add(box(s, s, s), wood, x, s / 2 + (x === 10.75 ? 0.7 : 0), z);

  // ---- 분수 ----
  const FZ = -1.4;
  add(new THREE.CylinderGeometry(1.75, 1.9, 0.55, 12), stone, 0, 0.27, FZ);
  add(new THREE.CylinderGeometry(0.22, 0.34, 1.5, 8), stone, 0, 0.9, FZ);
  add(new THREE.CylinderGeometry(0.78, 0.4, 0.26, 10), stone, 0, 1.55, FZ);
  const waterCanvas = paint(64, 64, (ctx) => {
    ctx.fillStyle = "#4f83a6";
    ctx.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 3 ? "#6ea6bd" : "#c4e2dc";
      ctx.fillRect(random.int(64), random.int(64), 3 + random.int(6), 1);
    }
  });
  const waterTex = pixelTexture(waterCanvas, [1, 1]);
  const water = matte(waterTex, { roughness: 0.18, metalness: 0.15 });
  for (const [r, y] of [[1.55, 0.57], [0.68, 1.69]] as const) add(new THREE.CircleGeometry(r, 12), water, 0, y, FZ).rotation.x = -Math.PI / 2;
  const DROPS = 110;
  const drops = new THREE.InstancedMesh(box(0.06, 0.11, 0.06), new THREE.MeshStandardMaterial({ color: "#d5eef0", emissive: "#6d9fb0", emissiveIntensity: 0.5 }), DROPS);
  scene.add(drops);
  const dropSeeds = Array.from({ length: DROPS }, () => [random.next(), random.next() * Math.PI * 2, random.next()] as const);
  obstacles.push({ x: 0, z: FZ, w: 3.9, d: 3.5 });

  // ---- 빛 먼지 ----
  const MOTES = 70;
  const moteGeo = new THREE.BufferGeometry();
  const moteBase = Float32Array.from({ length: MOTES * 3 }, (_, i) => (i % 3 === 0 ? random.next() * 26 - 13 : i % 3 === 1 ? 0.6 + random.next() * 4.5 : random.next() * 14 - 7));
  moteGeo.setAttribute("position", new THREE.BufferAttribute(moteBase.slice(), 3));
  scene.add(new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: "#ffdc9a", size: 0.07, transparent: true, opacity: 0.75, depthWrite: false })));

  // ---- 캐릭터 ----
  const CH = 2.2, CW = (CH * FRAME_W) / FRAME_H, STAND = (CH / 2) - (CH * (FRAME_H - GROUND_Y)) / FRAME_H;
  const actor = (look: AvatarLook, x: number, z: number) => {
    const texture = pixelTexture(composeAvatar(look), [1 / FRAME_COUNT, 1 / FACINGS.length]);
    // 시트의 칸이 서로 번지지 않도록 밉맵을 끈다.
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    const mesh = add(new THREE.PlaneGeometry(CW, CH), matte(texture, { alphaTest: 0.5, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: 0.14 }), x, STAND, z);
    mesh.rotation.x = -0.12;
    const show = (facing: Facing, frame: number, flip: boolean) => {
      texture.offset.set(frame / FRAME_COUNT, 1 - (FACINGS.indexOf(facing) + 1) / FACINGS.length);
      mesh.scale.x = flip ? -1 : 1;
    };
    show("front", 0, false);
    return { mesh, show };
  };
  const player = look && actor(look, 0, 3.1);
  const folk = [actor(TOWNSFOLK_LOOKS[0]!, -4.7, 2.0), actor(TOWNSFOLK_LOOKS[1]!, 6.4, 2.3)];
  folk[0]!.show("side", 0, false);

  // ---- 후처리 ----
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 0.92);
  const tilt = new ShaderPass(TiltShift);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(tilt);

  // ---- 진행 ----
  const position: Vec2 = { x: 0, z: 3.1 };
  let direction: Vec2 = { x: 0, z: 0 };
  let target: Vec2 | null = null;
  let facing: Facing = "front";
  let flip = false;
  let width = 1, height = 1, raf = 0, last = 0, elapsed = 0;
  const focus = new THREE.Vector3(0, 0, 0);
  const isBlocked = (x: number, z: number) => blocked(x, z, obstacles);
  const v = new THREE.Vector3();
  const project = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera);
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, visible: v.z < 1 && Math.abs(v.x) < 1.1 };
  };
  const dummy = new THREE.Object3D();

  const placeCamera = (ease: number) => {
    const portrait = Math.max(0, 1.25 - camera.aspect);
    focus.x += (position.x * (0.3 + portrait * 0.7) - focus.x) * ease;
    focus.z += ((position.z - 3.1) * 0.28 - focus.z) * ease;
    const dist = 1 + portrait * 0.35;
    camera.position.set(focus.x * 0.9, 8.6 * dist, focus.z + 17.6 * dist);
    camera.lookAt(focus.x, 1.55, focus.z - 1.6);
  };

  const update = (dt: number) => {
    elapsed += dt;
    let moving = false;
    let wish = direction;
    if (!wish.x && !wish.z && target) {
      const dx = target.x - position.x, dz = target.z - position.z;
      if (Math.hypot(dx, dz) < 0.08) target = null;
      else wish = { x: dx, z: dz };
    }
    if (wish.x || wish.z) {
      const next = stepToward(position, wish, dt * 4.2, isBlocked);
      moving = Math.hypot(next.x - position.x, next.z - position.z) > dt * 0.6;
      if (!moving) target = null;
      Object.assign(position, next);
      if (Math.abs(wish.x) > Math.abs(wish.z) * 0.8) { facing = "side"; flip = wish.x < 0; }
      else { facing = wish.z > 0 ? "front" : "back"; flip = false; }
    }
    player?.mesh.position.set(position.x, STAND, position.z);
    const frames = moving ? WALK_FRAMES : IDLE_FRAMES;
    player?.show(facing, frames[Math.floor(elapsed * (moving ? 8 : 1.6)) % frames.length]!, flip);
    if (!reducedMotion) {
      folk[0]!.show("side", Math.floor(elapsed * 1.4 + 0.5) % 2, false);
      folk[1]!.show("front", Math.floor(elapsed * 1.5) % 2, false);
      waterTex.offset.set(Math.floor(elapsed * 6) / 64, Math.floor(elapsed * 3) / 64);
      lamps.forEach((l, i) => { l.intensity = 15 + Math.sin(elapsed * 5 + i * 2) * 0.7; });
      leaves.forEach((m, i) => { m.rotation.z = Math.sin(elapsed * 0.9 + i) * 0.012; });
      const motes = moteGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < MOTES; i++) motes.setXYZ(i, moteBase[i * 3]! + Math.sin(elapsed * 0.3 + i) * 0.7, moteBase[i * 3 + 1]! + Math.sin(elapsed * 0.5 + i * 2) * 0.35, moteBase[i * 3 + 2]!);
      motes.needsUpdate = true;
    }
    dropSeeds.forEach(([phase, angle, spread], i) => {
      const t = (phase + (reducedMotion ? 0 : elapsed * 0.75)) % 1;
      const r = 0.1 + t * (0.75 + spread * 0.6);
      dummy.position.set(Math.cos(angle) * r, Math.max(0.58, 1.75 + t * 2.6 - t * t * 4.1), FZ + Math.sin(angle) * r);
      dummy.updateMatrix();
      drops.setMatrixAt(i, dummy.matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
    placeCamera(Math.min(1, dt * 4));
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    update(dt);
    camera.updateMatrixWorld();
    tilt.uniforms.uFocus!.value = THREE.MathUtils.clamp(1 - project(position.x, 1, position.z).y / height + 0.07, 0.3, 0.62);
    composer.render();
    onFrame(project, position);
  };

  const world: World = {
    setDirection(dx, dz) {
      direction = { x: dx, z: dz };
      if (dx || dz) target = null;
    },
    walkTo(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2), camera);
      const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
      if (hit) target = { x: hit.x, z: hit.z };
    },
    resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);
      tilt.uniforms.uTexel!.value.set(1 / width, 1 / height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      placeCamera(1);
    },
    dispose() {
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
          for (const t of [m.map, m.emissiveMap, m.bumpMap]) t?.dispose();
          m.dispose();
        }
      });
      sun.shadow.map?.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
  raf = requestAnimationFrame(frame);
  return world;
}
