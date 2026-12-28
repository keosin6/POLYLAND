import * as THREE from "three";
import { lookFromItems } from "@/modules/avatar/catalog";
import { RESIDENTS } from "@/modules/folk/catalog";
import { buildLandmarks } from "../landmarks";
import { GROUND, HEDGES, inLake, LAMPS, OBSTACLES, paving, PLOTS, PROPS, reach, ZONES } from "../map";
import { blocked } from "../movement";
import { facade, flowers, paint, pixelTexture, PPU, roofTiles, speckled, stripes, tree, type WallStyle, type WindowSpec, worldGround } from "../pixels";
import type { Place, Stage, StageKit } from "../stage";

/** 저녁 햇살이 드는 바깥 세계. 자리는 map.ts가 정한다. */
export const plazaPlace: Place = {
  background: "#4a4a78", fog: ["#5d5480", 26, 52], sky: ["#93a4e6", "#6b4c44", 1.35], sun: ["#ffc185", 2.7], lamp: ["#ffac5c", 15, 8],
  start: { x: 0, z: 3.1 },
  blocked: (x, z) => blocked(x, z, OBSTACLES),
  build: buildPlaza,
};

function buildPlaza({ add, box, matte, flat, scene, random }: StageKit): Stage {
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
  house("duel", { roofH: 1.9, roof: ["#6f8a86", "#4b6767", "#30474c"], style: { kind: "plaster", colors: ["#f3e6cb", "#e2cfa8", "#c8b089", "#c8b089"], timber: "#6b4334" }, door: "#8a3f38", awning: ["#f1e2c0", "#43639a"] });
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
  for (const [x, z] of LAMPS) {
    add(box(0.42, 0.2, 0.42), stone, x, 0.1, z);
    add(box(0.13, 2.3, 0.13), iron, x, 1.3, z);
    add(box(0.5, 0.1, 0.5), iron, x, 2.45, z);
    add(box(0.32, 0.42, 0.32), lantern, x, 2.72, z).castShadow = false;
    add(new THREE.ConeGeometry(0.38, 0.28, 4), iron, x, 3.08, z).rotation.y = Math.PI / 4;
  }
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

  const dummy = new THREE.Object3D();

  return {
    folk: RESIDENTS.map(({ id, look, path }) => ({ id, look: lookFromItems(look), path })),
    lamps: LAMPS.map(([x, z]) => [x, 2.6, z + 0.1] as const),
    tick(elapsed, still) {
      if (!still) {
        waterTex.offset.set(Math.floor(elapsed * 6) / 64, Math.floor(elapsed * 3) / 64);
        lakeWater.map!.offset.set(Math.floor(elapsed * 4) / 64, Math.floor(elapsed * 2) / 64);
        // 한 번에 한 종류씩만 흔든다. 천천히 움직여 차이가 보이지 않고 계산은 넷으로 나뉜다.
        swayTrees[Math.floor(elapsed * 30) % swayTrees.length]!((i) => Math.sin(elapsed * 0.9 + i) * 0.012);
      }
      animate(elapsed);
      dropSeeds.forEach(([phase, angle, spread], i) => {
        const t = (phase + (still ? 0 : elapsed * 0.75)) % 1;
        const r = 0.1 + t * (0.75 + spread * 0.6);
        dummy.position.set(Math.cos(angle) * r, Math.max(0.58, 1.75 + t * 2.6 - t * t * 4.1), FZ + Math.sin(angle) * r);
        dummy.updateMatrix();
        drops.setMatrixAt(i, dummy.matrix);
      });
      drops.instanceMatrix.needsUpdate = true;
    },
  };
}
