import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { createRandom } from "@/games/sdk/rng";
import { lookFromItems } from "@/modules/avatar/catalog";
import { BODY_H, composeAvatar, FACINGS, FRAME_COUNT, FRAME_H, FRAME_W, GROUND_Y, IDLE_FRAMES, loadSheets, WALK_FRAMES, type AvatarLook, type Facing } from "@/modules/avatar/sprite";
import { RESIDENTS } from "@/modules/folk/catalog";
import { buildLandmarks } from "./landmarks";
import { GROUND, HEDGES, inLake, LAMPS, OBSTACLES, paving, PLOTS, PROPS, reach, ZONES } from "./map";
import { mergeStill } from "./merge";
import { blocked, stepToward, type Vec2 } from "./movement";
import { facade, flowers, paint, pixelTexture, PPU, roofTiles, speckled, stripes, tree, type WallStyle, type WindowSpec, worldGround } from "./pixels";
import { createParticles, type Dressed } from "./particles";
import { createPlates } from "./plateMesh";
import { createPace, isSoftware, qualityFor, resolutionFor, tooSoon, type Quality } from "./quality";
import { createWalker, type TrailPoint } from "./walker";

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  /** 내 캐릭터의 모습. null이면 주민만 있는 광장을 그린다. */
  look: AvatarLook | null;
  reducedMotion: boolean;
  /** 처음 서는 곳. 막힌 자리면 광장에서 시작한다. */
  start?: Vec2;
  /** 처음 화질. 없으면 이 기기에서 한 장면을 그려 보고 정한다. */
  quality?: Quality;
  /** 느리면 화질을 저절로 낮춘다. */
  adaptive: boolean;
  /** 화질이 정해지거나 저절로 바뀔 때 알려 준다. */
  onQuality(quality: Quality): void;
  /** 매 프레임 표지판과 캐릭터의 화면 좌표를 알려 준다. */
  onFrame(project: (x: number, y: number, z: number) => { x: number; y: number; visible: boolean }, player: Vec2, people: Iterable<{ nickname: string; x: number; z: number }>, residents: readonly { x: number; z: number }[]): void;
}

export interface WorldPerson { nickname: string; key: string; look: AvatarLook; trail: readonly TrailPoint[] }

export interface World {
  setDirection(dx: number, dz: number): void;
  walkTo(clientX: number, clientY: number): void;
  /** 지도에서 고른 곳으로 바로 옮긴다. */
  travel(x: number, z: number): void;
  /** 함께 있는 사람들. 목록에 없는 사람은 사라진다. */
  setPeople(people: readonly WorldPerson[]): void;
  /** 말을 나누는 주민. 멈춰 서서 나를 본다. null이면 다시 제 할 일을 한다. */
  talkTo(residentId: string | null): void;
  setQuality(quality: Quality, adaptive: boolean): void;
  /** 화질 창에 보여 줄 이 기기의 상태 */
  report(): { device: string; software: boolean; fps: number };
  resize(width: number, height: number): void;
  dispose(): void;
}

const TiltShift = {
  uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2() }, uFocus: { value: 0.4 }, uStrength: { value: 1 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uFocus; uniform float uStrength; varying vec2 vUv;
    void main() {
      float amount = smoothstep(0.34, 0.8, abs(vUv.y - uFocus)) * 3.0 * uStrength;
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

export function createWorld({ canvas, look, reducedMotion, start, quality: firstQuality, adaptive: firstAdaptive, onQuality, onFrame }: WorldOptions): World {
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
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 16, bottom: -14, near: 1, far: 50 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  /** 그림자는 보고 있는 곳만 그린다. 그림자 점 크기에 맞춰 옮겨 떨리지 않게 한다. */
  const placeSun = (x: number, z: number) => {
    const step = 36 / sun.shadow.mapSize.x, sx = Math.round(x / step) * step, sz = Math.round(z / step) * step;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx - 13, 13, sz + 11);
  };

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
  const mine = ZONES.find((o) => o.id === "mine")!;
  const ground = worldGround(GROUND, paving, (x, z) => (Math.hypot(x - mine.x, (z - mine.z) * 1.3) < 15 + random.next() * 2 ? "scrub" : "grass"));
  const bump = new THREE.CanvasTexture(ground.bump);
  const floor = add(new THREE.PlaneGeometry(GROUND.x1 - GROUND.x0, GROUND.z1 - GROUND.z0), matte(pixelTexture(ground.color), { bumpMap: bump, bumpScale: 2.2, roughness: 0.78 }), (GROUND.x0 + GROUND.x1) / 2, 0, (GROUND.z0 + GROUND.z1) / 2);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;

  // ---- 건물 ----
  const wood = matte(pixelTexture(speckled(["#6f4a3c", "#5a3a34", "#825844"], 24, 6)));
  const darkWood = matte(pixelTexture(speckled(["#4d3436", "#3f2a30", "#5e403b"], 24, 6)));
  const stone = matte(pixelTexture(speckled(["#958d92", "#7d767f", "#aaa19e"], 32, 4)));

  interface House { roof: readonly [string, string, string]; roofH: number; style: WallStyle; door: string; awning?: readonly [string, string]; arch?: boolean }
  const house = (id: (typeof PLOTS)[number]["id"], { roof, roofH, style, door, awning, arch }: House) => {
    const { x, z, w, h, d } = PLOTS.find((p) => p.id === id)!;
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
    return group;
  };

  const plaster = (light: string, main: string, shade: string): WallStyle => ({ kind: "plaster", colors: [light, main, shade, shade], timber: "#5b3a37" });
  house("arcade", { roofH: 1.7, roof: ["#6d86ad", "#4c6690", "#33466d"], style: { kind: "brick", colors: ["#c07a5c", "#a65f4a", "#874a42", "#6b3b3c"] }, door: "#35527f", awning: ["#e9dcc0", "#43639a"] });
  house("avatar", { roofH: 1.8, roof: ["#c98a68", "#a8634d", "#7c4341"], style: plaster("#f3e2c0", "#e2c99f", "#c9aa82"), door: "#8a4b47", arch: true });
  house("collection", { roofH: 1.8, roof: ["#8b9c6b", "#66794f", "#46573f"], style: plaster("#e8dcc6", "#d3c3a6", "#b7a389"), door: "#4d6a4a", arch: true });
  house("shop", { roofH: 1.7, roof: ["#cd8262", "#ab5a49", "#7c3d40"], style: plaster("#f5e3bd", "#e6cb98", "#cbab78"), door: "#7c4a35", awning: ["#f1e2c0", "#b9574b"] });
  const hall = house("hall", { roofH: 1.5, roof: ["#7f8fb4", "#56688f", "#39466c"], style: { kind: "stone", colors: ["#cfc3b2", "#b5a89d", "#958a8a", "#776d74"] }, door: "#33466f", arch: true });

  house("boxes", { roofH: 1.8, roof: ["#b98fc4", "#8d68a4", "#5f4678"], style: plaster("#f7e6cf", "#e8cfae", "#cdae8c"), door: "#6a4b8c", awning: ["#f3e2c0", "#8d68a4"] });
  house("sudoku", { roofH: 1.7, roof: ["#9a7a5c", "#7c5d48", "#573f38"], style: { kind: "brick", colors: ["#b98a6a", "#9d6f56", "#7f5548", "#604340"] }, door: "#4d3a5c", arch: true });
  house("typing", { roofH: 1.6, roof: ["#7f9fa8", "#587a86", "#3c5562"], style: plaster("#ece4d2", "#d8ccb2", "#bcae93"), door: "#35606b", awning: ["#ece4d2", "#587a86"] });
  house("number-guess", { roofH: 1.6, roof: ["#c98a68", "#a8634d", "#7c4341"], style: { kind: "stone", colors: ["#c9bdb0", "#aa9f98", "#8c8285", "#6c646e"] }, door: "#7a4a3a", arch: true });
  house("casino", { roofH: 1.9, roof: ["#a65f6c", "#84434f", "#5a2f3e"], style: { kind: "brick", colors: ["#8d6a72", "#735360", "#5b414f", "#463340"] }, door: "#c4843f", awning: ["#f0cf8a", "#84434f"], arch: true });
  house("reaction", { roofH: 1.5, roof: ["#7d92bd", "#4c6690", "#33466d"], style: { kind: "stone", colors: ["#d5cabb", "#b9aea2", "#99908f", "#787079"] }, door: "#34508a", awning: ["#f1e2c0", "#34508a"] });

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
  const palettes = [["#b5c06a", "#7f9a50", "#567543", "#38543b"], ["#e8b45f", "#c98544", "#9a5b3c", "#683f39"], ["#94b06c", "#668a52", "#476b47", "#30503f"], ["#f3c3cc", "#dc94a6", "#b06a84", "#74486a"]] as const;
  const trees = palettes.map((p, i) => pixelTexture(tree(`tree${i}`, p)));
  const FLOWER = { w: 1.1, h: 0.75 };
  /** 같은 그림을 여러 곳에 세운다. 수백 그루도 종류마다 한 번에 그린다. */
  const stand = (geometry: THREE.BufferGeometry, material: THREE.Material, spots: readonly (readonly [x: number, y: number, z: number, scale: number])[]) => {
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
    const at = new THREE.Object3D();
    const place = (sway: (i: number) => number) => {
      spots.forEach(([x, y, z, k], i) => { at.position.set(x, y, z); at.rotation.set(-0.08, 0, sway(i)); at.scale.setScalar(k); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix); });
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(() => 0);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return place;
  };
  const groves: [number, number, number, number][][] = [[], [], [], []];
  const beds: [number, number, number, number][][] = [[], [], []];
  const grow = (x: number, z: number, kind: number, scale: number) => groves[kind]!.push([x, 2.25 * scale, z, scale]);
  // 광장 건물 사이의 나무
  grow(-2.6, -6.9, 2, 0.62);
  grow(2.6, -6.9, 1, 0.62);
  const onPlot = (x: number, z: number) => [...PLOTS, PROPS.cave, PROPS.windmill, PROPS.pavilion].some((p) => Math.abs(x - p.x) < p.w / 2 + 1.4 && z > p.z - p.d / 2 - 1 && z < p.z + p.d / 2 + 2);
  /** 북쪽 가까이에 걷는 땅이 있으면 그 사람을 가리므로 키 큰 나무를 심지 않는다. */
  const hidesPath = (x: number, z: number) => { for (let k = -1; k < 9; k++) if (reach(x - 1.5, z - k) > 0 || reach(x + 1.5, z - k) > 0) return true; return false; };
  for (let z = GROUND.z0 + 2; z < GROUND.z1; z += 2.2) for (let x = GROUND.x0 + 1; x < GROUND.x1; x += 2.5) {
    const px = x + random.next() * 1.6 - 0.8, pz = z + random.next() * 1.4 - 0.7;
    if (inLake(px, pz, 1.4) || onPlot(px, pz)) continue;
    const garden = Math.hypot(px - 15, pz - 26) < 16;
    if (!hidesPath(px, pz)) { if (random.next() < 0.62) grow(px, pz, garden && random.next() < 0.7 ? 3 : random.int(3), 0.95 + random.next() * 0.5); }
    else if (reach(px, pz) < 0.9 && random.next() < 0.75) for (let i = 0; i < 3; i++) {
      const fx = px + random.next() * 2 - 1, fz = pz + random.next() * 1.4 - 0.7;
      if (!paving(fx, fz) && !onPlot(fx, fz) && reach(fx, fz) < 1.4) beds[random.int(3)]!.push([fx, 0.34, fz, 0.85 + random.next() * 0.4]);
    }
  }
  const treeGeo = new THREE.PlaneGeometry(3.5, 4.5);
  const swayTrees = groves.map((spots, i) => stand(treeGeo, matte(trees[i]!, { alphaTest: 0.5, side: THREE.DoubleSide }), spots));
  const petals = [["#f0a07c", "#f6d59a"], ["#c98fc0", "#efc7d6"], ["#f3e3b0", "#e9b659"]] as const;
  beds.forEach((spots, i) => stand(new THREE.PlaneGeometry(FLOWER.w, FLOWER.h), matte(pixelTexture(flowers(`bed${i}`, petals[i]!)), { alphaTest: 0.5, side: THREE.DoubleSide }), spots));

  const hedgeTex = pixelTexture(speckled(["#5f7d48", "#4a673f", "#7b9a56", "#3a5338"], 48, 3));
  for (const [x, z, w] of HEDGES) {
    add(box(w, 0.62, 0.6), matte(hedgeTex), x, 0.31, z);
  }

  // ---- 가로등, 벤치, 상자 ----
  const lantern = new THREE.MeshStandardMaterial({ color: "#ffdf9c", emissive: "#ffb45a", emissiveIntensity: 3.2 });
  const iron = flat("#2f2c40");
  const lamps: THREE.PointLight[] = [];
  for (const [x, z] of LAMPS) {
    add(box(0.42, 0.2, 0.42), stone, x, 0.1, z);
    add(box(0.13, 2.3, 0.13), iron, x, 1.3, z);
    add(box(0.5, 0.1, 0.5), iron, x, 2.45, z);
    add(box(0.32, 0.42, 0.32), lantern, x, 2.72, z).castShadow = false;
    add(new THREE.ConeGeometry(0.38, 0.28, 4), iron, x, 3.08, z).rotation.y = Math.PI / 4;
  }
  for (let i = 0; i < 4; i++) {
    const light = new THREE.PointLight("#ffac5c", 0, 8, 1.9);
    scene.add(light);
    lamps.push(light);
  }
  /** 조명은 비싸서 네 개만 둔다. 보고 있는 곳에서 가까운 가로등을 옮겨 다니며 비추고, 멀어지면 먼저 어두워진다. */
  const lightLamps = (x: number, z: number, flicker: (i: number) => number) => {
    const near = LAMPS.map(([lx, lz], i) => ({ lx, lz, i, d: Math.hypot(lx - x, lz - z) })).sort((a, b) => a.d - b.d);
    // 다섯 번째로 가까운 등과 거리가 같아지는 순간 밝기가 0이 되어, 등이 바뀌는 것이 보이지 않는다.
    const limit = Math.min(20, near[4]!.d);
    lamps.forEach((light, k) => { const { lx, lz, i, d } = near[k]!; light.position.set(lx, 2.6, lz + 0.1); light.intensity = Math.min(1, Math.max(0, (limit - d) / 2.5)) * (15 + flicker(i)); });
  };
  for (const { x } of [PROPS.benchWest, PROPS.benchEast]) {
    add(box(1.7, 0.12, 0.55), wood, x, 0.48, 1.0);
    add(box(1.7, 0.5, 0.1), wood, x, 0.8, 0.74);
    for (const s of [-0.65, 0.65]) add(box(0.12, 0.45, 0.45), iron, x + s, 0.23, 1.0);
  }
  for (const [x, z, s] of [[11.5, -2.4, 0.7], [12, -2.2, 0.5], [10.75, -2.4, 0.45], [-11.4, -2.4, 0.65]] as const) add(box(s, s, s), wood, x, s / 2, z);

  // ---- 분수 ----
  const FZ = PROPS.fountain.z;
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
  const lakeWater = matte(pixelTexture(waterCanvas, [7, 4]), { roughness: 0.2, metalness: 0.15 });
  const animate = buildLandmarks({ add, box, matte, flat, scene, wood, darkWood, iron, water: lakeWater });
  const DROPS = 110;
  const drops = new THREE.InstancedMesh(box(0.06, 0.11, 0.06), new THREE.MeshStandardMaterial({ color: "#d5eef0", emissive: "#6d9fb0", emissiveIntensity: 0.5 }), DROPS);
  scene.add(drops);
  const dropSeeds = Array.from({ length: DROPS }, () => [random.next(), random.next() * Math.PI * 2, random.next()] as const);

  // ---- 빛 먼지 ----
  const MOTES = 70;
  const moteGeo = new THREE.BufferGeometry();
  const moteBase = Float32Array.from({ length: MOTES * 3 }, (_, i) => (i % 3 === 0 ? random.next() * 26 - 13 : i % 3 === 1 ? 0.6 + random.next() * 4.5 : random.next() * 14 - 7));
  moteGeo.setAttribute("position", new THREE.BufferAttribute(moteBase.slice(), 3));
  const motesMesh = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: "#ffdc9a", size: 0.07, transparent: true, opacity: 0.75, depthWrite: false }));
  scene.add(motesMesh);

  // 움직이지 않는 것은 여기까지다. 한 덩어리로 합쳐 그리기 명령을 줄인다.
  mergeStill(scene);

  // ---- 캐릭터 ----
  const UNIT = 2.2 / BODY_H, CH = UNIT * FRAME_H, CW = (CH * FRAME_W) / FRAME_H, STAND = (CH / 2) - (CH * (FRAME_H - GROUND_Y)) / FRAME_H;
  const actor = (look: AvatarLook, x: number, z: number) => {
    const texture = pixelTexture(composeAvatar(look), [1 / FRAME_COUNT, 1 / FACINGS.length]);
    // 시트의 칸이 서로 번지지 않도록 밉맵을 끈다.
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    const mesh = add(new THREE.PlaneGeometry(CW, CH), matte(texture, { alphaTest: 0.5, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: 0.14 }), x, STAND, z);
    mesh.rotation.x = -0.12;
    const dressed: Dressed = { effects: look.effects ?? [], x, z, facing: "front", flip: false, vx: 0, vz: 0, phase: random.next() * 9 };
    const show = (facing: Facing, frame: number, flip: boolean) => {
      Object.assign(dressed, { facing, flip });
      texture.offset.set(frame / FRAME_COUNT, 1 - (FACINGS.indexOf(facing) + 1) / FACINGS.length);
      mesh.scale.x = flip ? -1 : 1;
    };
    show("front", 0, false);
    const remove = () => { scene.remove(mesh); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); texture.dispose(); };
    /** 자리를 옮긴다. 효과가 따라올 수 있게 걷는 빠르기를 부드럽게 재 둔다. */
    const place = (toX: number, toZ: number, dt: number) => {
      const ease = Math.min(1, dt * 6), speed = (d: number) => THREE.MathUtils.clamp(d / Math.max(dt, 0.001), -8, 8);
      dressed.vx += (speed(toX - dressed.x) - dressed.vx) * ease; dressed.vz += (speed(toZ - dressed.z) - dressed.vz) * ease;
      dressed.x = toX; dressed.z = toZ;
      mesh.position.set(toX, STAND, toZ);
    };
    return { mesh, show, remove, place, dressed };
  };
  /** 걷는 방향으로 몸을 돌리고 걸음을 옮긴다. */
  const turn = (dx: number, dz: number): { facing: Facing; flip: boolean } => (Math.abs(dx) > Math.abs(dz) * 0.8 ? { facing: "side", flip: dx < 0 } : { facing: dz > 0 ? "front" : "back", flip: false });
  const pose = (who: ReturnType<typeof actor>, { facing, flip }: ReturnType<typeof turn>, moving: boolean, clock: number) => {
    const frames = moving ? WALK_FRAMES : IDLE_FRAMES;
    who.show(facing, frames[Math.floor(clock * (moving ? 8 : 1.6)) % frames.length]!, flip);
  };
  const position: Vec2 = start && !blocked(start.x, start.z, OBSTACLES) ? { ...start } : { x: 0, z: 3.1 };
  const player = look && actor(look, position.x, position.z);
  interface Other { nickname: string; key: string; actor: ReturnType<typeof actor>; walker: ReturnType<typeof createWalker>; heading: ReturnType<typeof turn>; x: number; z: number; phase: number }
  const others = new Map<string, Other>();
  /** 아직 그리지 않은 사람. 여럿이 한꺼번에 보여도 화면이 멈추지 않게 한 장면에 한 명씩 그린다. */
  const coming = new Map<string, WorldPerson>();
  // ---- 주민 ----
  /** 주민은 가까이 갔을 때 처음 그리고, 멀어지면 그리지 않는다. 자리는 path 사이를 오간다. */
  const folk = RESIDENTS.map(({ id, look: items, path }) => ({
    id, path, look: lookFromItems(items), loaded: false, actor: null as ReturnType<typeof actor> | null,
    x: path[0]![0] as number, z: path[0]![1] as number, goal: 0, rest: random.next() * 4, phase: random.next() * 9, heading: { facing: "front", flip: false } as ReturnType<typeof turn>,
  }));
  let talking: string | null = null;
  const liveFolk = (dt: number) => {
    let drawn = false;
    for (const who of folk) {
      const near = Math.abs(who.x - focus.x) < 24 && who.z - focus.z > -26 && who.z - focus.z < 14;
      if (who.actor) who.actor.mesh.visible = near;
      else if (near && who.loaded && !drawn) { drawn = true; who.actor = actor(who.look, who.x, who.z); }
      const dx = position.x - who.x, dz = position.z - who.z, [gx, gz] = who.path[who.goal]!;
      let moving = false;
      if (player && (talking === who.id || Math.hypot(dx, dz) < 2.1)) who.heading = turn(dx, dz);
      else if (who.path.length > 1 && !reducedMotion) {
        const wx = gx - who.x, wz = gz - who.z, left = Math.hypot(wx, wz);
        if (who.rest > 0) who.rest -= dt;
        else if (left < 0.05) { who.goal = (who.goal + 1) % who.path.length; who.rest = 2 + random.next() * 4; who.heading = { facing: "front", flip: false }; }
        else { const step = Math.min(left, dt * 1.5) / left; who.x += wx * step; who.z += wz * step; who.heading = turn(wx, wz); moving = true; }
      } else who.heading = { facing: "front", flip: false };
      if (!near || !who.actor) continue;
      who.actor.place(who.x, who.z, dt);
      pose(who.actor, who.heading, moving, reducedMotion ? 0 : elapsed + who.phase);
    }
  };
  for (const who of folk) void loadSheets(who.look).then(() => { who.loaded = true; });
  const particles = createParticles(scene, UNIT), plates = createPlates(scene, UNIT);
  function* everyone() { if (player) yield player.dressed; for (const who of folk) if (who.actor?.mesh.visible && who.actor.dressed.effects.length) yield who.actor.dressed; for (const o of others.values()) yield o.actor.dressed; }

  // ---- 후처리 ----
  let width = 1, height = 1;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 0.92);
  const tilt = new ShaderPass(TiltShift);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(tilt);
  // 계단 현상을 없애는 비싼 그림판은 장면을 그리는 데만 쓴다. 뒤 단계가 쓰는 그림판은 가볍게 둔다.
  composer.renderTarget1.samples = 0;

  // ---- 화질 ----
  const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info");
  const device = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), software = isSoftware(device);
  const pace = createPace();
  let quality: Quality = firstQuality ?? "high", adaptive = firstAdaptive, sharpness = 1, count = 0;
  renderer.shadowMap.autoUpdate = false;
  const draw = () => {
    // 그림자는 화질이 보통이면 두 장면에 한 번만 새로 그린다.
    renderer.shadowMap.needsUpdate = quality === "high" || (quality === "medium" && count % 2 === 0);
    count++;
    if (quality === "low") renderer.render(scene, camera); else composer.render();
  };
  const applyQuality = (next: Quality) => {
    quality = next;
    sharpness = 1;
    const size = next === "high" ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    sun.castShadow = next !== "low";
    for (const lamp of lamps) lamp.visible = next !== "low";
    tilt.uniforms.uStrength!.value = next === "high" ? 1 : 0;
    const samples = next === "high" ? 4 : 0;
    if (composer.renderTarget2.samples !== samples) { composer.renderTarget2.samples = samples; composer.renderTarget2.dispose(); }
    count = 0;
    pace.reset();
    fit();
  };
  /** 해상도를 낮출 여지가 있는지 */
  const canEase = (q: Quality) => resolutionFor(q, window.devicePixelRatio, width * height, true) < resolutionFor(q, window.devicePixelRatio, width * height, false) - 0.01;
  const fit = () => {
    const dpr = resolutionFor(quality, window.devicePixelRatio, width * height, sharpness < 1);
    // 화면 픽셀의 정수배로 늘어날 때는 뭉개지 않고 또렷하게 늘린다.
    const stretch = window.devicePixelRatio / dpr;
    canvas.style.imageRendering = stretch > 1.01 && Math.abs(stretch - Math.round(stretch)) < 0.01 ? "pixelated" : "auto";
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(dpr);
    composer.setSize(quality === "low" ? 1 : width, quality === "low" ? 1 : height);
    tilt.uniforms.uTexel!.value.set(1 / width, 1 / height);
    particles.resize(height * dpr, camera.fov);
  };
  /** 이 화질로 한 장면을 그리는 데 걸리는 시간. 첫 장면은 준비 시간이 섞여 버린다. */
  const pixel = new Uint8Array(4);
  const timeFrame = () => {
    const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    draw(); finish();
    const from = performance.now();
    draw(); draw(); finish();
    return (performance.now() - from) / 2;
  };

  // ---- 진행 ----
  let direction: Vec2 = { x: 0, z: 0 };
  let target: Vec2 | null = null;
  let heading: ReturnType<typeof turn> = { facing: "front", flip: false };
  let raf = 0, last = 0, elapsed = 0, measured = false, fps = 0;
  const focus = new THREE.Vector3(0, 0, 0);
  const isBlocked = (x: number, z: number) => blocked(x, z, OBSTACLES);
  const v = new THREE.Vector3();
  const project = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera);
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, visible: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 };
  };
  const dummy = new THREE.Object3D();

  const placeCamera = (ease: number) => {
    const portrait = Math.max(0, 1.25 - camera.aspect);
    focus.x += (position.x - focus.x) * ease;
    focus.z += (position.z - (talking ? -0.6 : 3.1) - focus.z) * ease;
    placeSun(focus.x, focus.z);
    const dist = 1 + portrait * 0.35;
    camera.position.set(focus.x, 8.6 * dist, focus.z + 17.6 * dist);
    camera.lookAt(focus.x, 1.55, focus.z - 1.6);
  };

  const welcome = (p: WorldPerson) => {
    others.get(p.nickname)?.actor.remove();
    const [, x, z] = p.trail.at(-1)!;
    others.set(p.nickname, { nickname: p.nickname, key: p.key, actor: actor(p.look, x, z), walker: createWalker(p.trail), heading: { facing: "front", flip: false }, x, z, phase: random.next() * 3 });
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
      const next = stepToward(position, wish, dt * 5.4, isBlocked);
      moving = Math.hypot(next.x - position.x, next.z - position.z) > dt * 0.6;
      if (!moving) target = null;
      Object.assign(position, next);
      heading = turn(wish.x, wish.z);
    }
    const [arrival] = coming.values();
    if (arrival) { coming.delete(arrival.nickname); welcome(arrival); }
    player?.place(position.x, position.z, dt);
    if (player) pose(player, heading, moving, elapsed);
    for (const other of others.values()) {
      const step = other.walker.step(dt * 1000);
      if (step.moving) other.heading = turn(step.dx, step.dz);
      other.x = step.x; other.z = step.z;
      other.actor.place(step.x, step.z - 0.01, dt);
      pose(other.actor, other.heading, step.moving, elapsed + other.phase);
    }
    liveFolk(dt);
    plates.draw(everyone(), position, reducedMotion ? 1.7 : elapsed);
    particles.draw(everyone(), position, reducedMotion ? 1.7 : elapsed, quality);
    lightLamps(focus.x, focus.z + 1, reducedMotion ? () => 0 : (i) => Math.sin(elapsed * 5 + i * 2) * 0.7);
    if (!reducedMotion) {
      waterTex.offset.set(Math.floor(elapsed * 6) / 64, Math.floor(elapsed * 3) / 64);
      lakeWater.map!.offset.set(Math.floor(elapsed * 4) / 64, Math.floor(elapsed * 2) / 64);
      animate(elapsed);
      // 한 번에 한 종류씩만 흔든다. 천천히 움직여 차이가 보이지 않고 계산은 넷으로 나뉜다.
      swayTrees[Math.floor(elapsed * 30) % swayTrees.length]!((i) => Math.sin(elapsed * 0.9 + i) * 0.012);
      motesMesh.position.set(focus.x, 0, focus.z);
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
    const focused = document.hasFocus(), gap = now - last;
    if (tooSoon(gap, focused)) return;
    // 느려도 걷는 빠르기는 같게 한다. 오래 멈췄다 돌아왔을 때만 조금만 움직인다.
    const dt = Math.min(0.15, gap / 1000 || 0);
    last = now;
    if (!measured) {
      measured = true;
      if (!firstQuality) { let found: Quality = software ? "low" : qualityFor(timeFrame());
        // 해상도만 낮춰도 높은 화질로 그릴 수 있으면 그렇게 한다.
        const eased = found === "medium" && canEase("high");
        if (eased) { sharpness = 0.67; fit(); found = qualityFor(timeFrame()); }
        if (!eased || found !== "high") applyQuality(found); onQuality(found); }
    } else if (!focused || gap > 1000) pace.reset();
    else {
      fps += (1000 / gap - fps) * 0.05;
      if (adaptive && pace.slow(gap)) {
        // 그림자와 빛을 끄기 전에 해상도부터 낮춰 본다.
        if (sharpness === 1 && canEase(quality)) { sharpness = 0.67; pace.reset(); fit(); }
        else if (quality !== "low") { applyQuality(quality === "high" ? "medium" : "low"); onQuality(quality); }
      }
    }
    update(dt);
    camera.updateMatrixWorld();
    tilt.uniforms.uFocus!.value = THREE.MathUtils.clamp(1 - project(position.x, 1, position.z).y / height + 0.07, 0.3, 0.62);
    draw();
    onFrame(project, position, others.values(), folk);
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
    travel(x, z) {
      Object.assign(position, { x, z });
      target = null;
      heading = { facing: "front", flip: false };
      placeCamera(1);
    },
    setPeople(people) {
      const names = new Set(people.map((p) => p.nickname));
      for (const name of coming.keys()) if (!names.has(name)) coming.delete(name);
      for (const [name, other] of others) if (!names.has(name)) { other.actor.remove(); others.delete(name); }
      for (const p of people) {
        const known = others.get(p.nickname);
        if (known?.key === p.key) known.walker.push(p.trail); else coming.set(p.nickname, p);
      }
    },
    talkTo(id) { talking = id; },
    setQuality(next, auto) {
      adaptive = auto;
      if (next !== quality) applyQuality(next);
    },
    report: () => ({ device, software, fps: Math.round(fps) }),
    resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      fit();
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
      particles.dispose();
      plates.dispose();
      sun.shadow.map?.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
  if (reducedMotion) animate(0.6);
  applyQuality(quality);
  last = performance.now();
  raf = requestAnimationFrame(frame);
  return world;
}
