import * as THREE from "three";
import { LAKE, PIER, PROPS } from "./map";
import { moves } from "./merge";
import { boardFace, crateFace, paint, pixelTexture, speckled, stripes } from "./pixels";

/** 장면이 빌려주는 연장. 재질을 함께 써서 그리는 횟수와 메모리를 아낀다. */
export interface Kit {
  add(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent?: THREE.Object3D): THREE.Mesh;
  box(w: number, h: number, d: number): THREE.BufferGeometry;
  matte(map: THREE.Texture, extra?: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial;
  flat(color: string): THREE.MeshStandardMaterial;
  scene: THREE.Scene;
  wood: THREE.Material; darkWood: THREE.Material; iron: THREE.Material; water: THREE.Material;
}

/** 게임마다 어울리는 물건을 지역에 놓는다. 자리는 map.ts의 PROPS와 같다. 돌려주는 함수는 매 프레임 움직임을 그린다. */
export function buildLandmarks({ add, box, matte, flat, scene, wood, darkWood, iron, water }: Kit): (elapsed: number) => void {
  const colors = new Map<string, THREE.Material>();
  const paintOf = (c: string) => { let m = colors.get(c); if (!m) colors.set(c, (m = flat(c))); return m; };
  const block = (color: string, w: number, h: number, d: number, x: number, y: number, z: number, parent?: THREE.Object3D) => add(box(w, h, d), paintOf(color), x, y, z, parent);

  // ---- 호수: 물, 나무다리, 배, 비눗방울 기계 ----
  const lake = add(new THREE.CircleGeometry(1, 48), water, LAKE.x, 0.03, LAKE.z);
  lake.rotation.x = -Math.PI / 2;
  lake.scale.set(LAKE.rx, LAKE.rz, 1);
  lake.castShadow = false;
  for (let z = PIER.from - 0.6; z > PIER.to - 0.8; z -= 0.42) add(box(PIER.half * 2 + 0.5, 0.1, 0.36), wood, PIER.x, 0.1, z);
  for (let z = PIER.from - 1; z > PIER.to - 0.8; z -= 1.6) for (const s of [-1, 1]) add(box(0.16, 0.7, 0.16), darkWood, PIER.x + s * (PIER.half + 0.3), 0.3, z);
  add(new THREE.CylinderGeometry(0.26, 0.22, 0.42, 8), wood, PIER.x + 0.75, 0.35, PIER.to + 0.4);
  const boat = new THREE.Group();
  boat.position.set(36.5, 0.1, -10.4);
  scene.add(boat);
  add(box(2.6, 0.36, 1.1), wood, 0, 0.12, 0, boat);
  add(box(2.2, 0.08, 0.76), darkWood, 0, 0.31, 0, boat);
  add(box(0.09, 2.2, 0.09), darkWood, 0.2, 1.3, 0, boat);
  const sail = add(new THREE.PlaneGeometry(1.3, 1.5), matte(pixelTexture(stripes("#f3e2c0", "#c4694f", 48)), { side: THREE.DoubleSide }), -0.5, 1.5, 0, boat);
  sail.rotation.y = 0.35;

  const tub = PROPS.bubbles;
  add(new THREE.CylinderGeometry(0.75, 0.6, 0.7, 10), wood, tub.x, 0.35, tub.z);
  add(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 10), flat("#bfe3ea"), tub.x, 0.7, tub.z);
  add(box(0.1, 1.5, 0.1), iron, tub.x + 0.5, 1.2, tub.z);
  add(new THREE.TorusGeometry(0.3, 0.06, 6, 12), iron, tub.x + 0.5, 2.1, tub.z);
  const bubbleGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const bubbles = ["#f09fae", "#8fc7dd", "#f4cf7d", "#a9d39a", "#c5a7dd", "#8fc7dd", "#f09fae"].map((c) => {
    const mesh = add(bubbleGeo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.72 }), tub.x, 2, tub.z);
    mesh.castShadow = false;
    return mesh;
  });

  // ---- 서재 거리: 카드 탁자 ----
  const table = (x: number, z: number, w: number, top: THREE.Material) => {
    add(box(w, 0.1, 1.1), wood, x, 0.72, z);
    add(box(w - 0.3, 0.02, 0.9), top, x, 0.78, z);
    for (const s of [-1, 1]) add(box(0.12, 0.7, 0.8), darkWood, x + s * (w / 2 - 0.2), 0.35, z);
  };
  const { cards } = PROPS;
  table(cards.x, cards.z, 2.2, paintOf("#4d6a4a"));
  for (let i = 0; i < 8; i++) block(["#f6ead6", "#c4594f", "#43639a", "#e9b659"][(i * 3) % 4]!, 0.3, 0.03, 0.34, cards.x - 0.75 + (i % 4) * 0.5, 0.81, cards.z - 0.2 + Math.floor(i / 4) * 0.44);
  for (const [x, h] of [[-29.4, 0.9], [-29.1, 0.5], [-34.7, 0.7]] as const) for (let y = 0; y < h; y += 0.14) block(["#8a4b47", "#4d6a4a", "#35527f", "#c9973f"][Math.round(y * 50 + x * -2) % 4]!, 0.5, 0.12, 0.36, x, y + 0.06, -5.2);

  // ---- 옛 광산: 굴, 숫자 광차, 벽돌 더미 ----
  const rock = matte(pixelTexture(speckled(["#7f7680", "#6b636f", "#938a90", "#5b5464"], 48, 6), [2, 2]));
  const cave = PROPS.cave;
  for (const [dx, y, dz, w, h, d] of [[-3.3, 1.3, 0, 3.6, 2.6, 4], [3.4, 1.5, -0.2, 3.4, 3, 4.2], [0, 3.1, -0.5, 6.4, 1.8, 3.4], [-1.6, 4.3, -1, 3, 1.2, 2.4], [1.9, 4, -1.2, 2.2, 1, 2.2], [-4.6, 0.6, 1.4, 1.2, 1.2, 1.2], [4.7, 0.5, 1.5, 1, 1, 1]] as const) {
    add(box(w, h, d), rock, cave.x + dx, y, cave.z + dz).rotation.y = dx * 0.03;
  }
  add(box(3.2, 2.4, 0.2), flat("#17121f"), cave.x, 1.2, cave.z + 0.7);
  for (const s of [-1, 1]) add(box(0.3, 2.4, 0.3), wood, cave.x + s * 1.45, 1.2, cave.z + 2);
  add(box(3.5, 0.34, 0.36), wood, cave.x, 2.45, cave.z + 2);
  for (const s of [-0.5, 0.5]) add(box(0.09, 0.06, 5), iron, cave.x + s, 0.04, cave.z + 3.6);
  for (let i = 0; i < 6; i++) add(box(1.5, 0.05, 0.2), darkWood, cave.x, 0.03, cave.z + 1.6 + i * 0.8);
  // 깃발 꽂은 지뢰 표시
  for (const [x, z] of [[-47.4, 23.4], [-42.8, 23.2]] as const) { add(box(0.07, 1, 0.07), iron, x, 0.5, z); block("#c4513f", 0.42, 0.28, 0.04, x + 0.24, 0.85, z); }

  const { cart, bricks } = PROPS;
  add(box(2.5, 0.8, 1.2), wood, cart.x, 0.75, cart.z);
  for (const sx of [-0.8, 0.8]) add(new THREE.CylinderGeometry(0.32, 0.32, 1.4, 10), iron, cart.x + sx, 0.32, cart.z).rotation.x = Math.PI / 2;
  const crates = [["2", "#e9d6b0", "#6b4a3c", -0.75, 1.55], ["4", "#e2a94f", "#5a3324", 0.05, 1.55], ["8", "#c4694f", "#fff0d8", 0.85, 1.55], ["2", "#e9d6b0", "#6b4a3c", -0.3, 2.3]] as const;
  for (const [digit, base, ink, dx, y] of crates) add(box(0.74, 0.74, 0.74), matte(pixelTexture(crateFace(digit, base, ink))), cart.x + dx, y, cart.z);
  const wall = ["1100022", "1130222", "4133255", "4443655", "6666655"], tone: Record<string, string> = { "1": "#c4694f", "2": "#5b7fae", "3": "#e0a94a", "4": "#6f9a5a", "5": "#8f6fae", "6": "#4f9490" };
  wall.forEach((row, r) => [...row].forEach((c, i) => { if (c !== "0") block(tone[c]!, 0.42, 0.42, 0.5, bricks.x - 1.32 + i * 0.44, 0.22 + (wall.length - 1 - r) * 0.44, bricks.z); }));

  // ---- 텃밭 들판: 두더지 밭, 뱀 덤불, 풍차 ----
  const { molePlot, snakeGrass, windmill } = PROPS;
  const soil = matte(pixelTexture(speckled(["#6d4a38", "#5a3c30", "#7d5741"], 48, 4), [2, 1]));
  add(box(molePlot.w, 0.16, molePlot.d), soil, molePlot.x, 0.08, molePlot.z);
  const moles: THREE.Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const x = molePlot.x - 1.4 + (i % 3) * 1.4, z = molePlot.z - 0.5 + Math.floor(i / 3) * 1.05;
    add(new THREE.CylinderGeometry(0.46, 0.56, 0.14, 10), darkWood, x, 0.2, z);
    if (i % 2) continue;
    const mole = new THREE.Group();
    mole.position.set(x, 0, z);
    scene.add(mole);
    block("#7a5a4a", 0.5, 0.62, 0.42, 0, 0.3, 0, mole); block("#e7b7a0", 0.16, 0.12, 0.1, 0, 0.36, 0.24, mole);
    for (const s of [-0.13, 0.13]) block("#231a22", 0.07, 0.09, 0.04, s, 0.49, 0.22, mole);
    moles.push(mole);
  }
  const hedge = matte(pixelTexture(speckled(["#6f9a4a", "#5a8240", "#87b05a", "#476a38"], 48, 3)));
  add(box(snakeGrass.w, 0.3, snakeGrass.d), hedge, snakeGrass.x, 0.15, snakeGrass.z);
  const snake = Array.from({ length: 9 }, (_, i) => block(i ? (i % 2 ? "#e0a94a" : "#c98a3a") : "#f0c468", 0.4, 0.4, 0.4, snakeGrass.x, 0.5, snakeGrass.z));
  block("#c4513f", 0.34, 0.34, 0.34, snakeGrass.x + 1.6, 0.5, snakeGrass.z + 0.6);
  add(new THREE.CylinderGeometry(1, 1.5, 4.4, 8), matte(pixelTexture(speckled(["#e8dcc6", "#d3c3a6", "#f3ead6"], 48, 5), [3, 2])), windmill.x, 2.2, windmill.z);
  add(new THREE.ConeGeometry(1.35, 1.3, 8), paintOf("#a8634d"), windmill.x, 5.05, windmill.z);
  add(box(0.9, 1.5, 0.1), darkWood, windmill.x, 0.75, windmill.z + 1.42);
  const blades = new THREE.Group();
  blades.position.set(windmill.x, 4.1, windmill.z + 1.35);
  scene.add(blades);
  const cloth = matte(pixelTexture(stripes("#f3e2c0", "#e2c99f", 24)), { side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    blades.add(arm);
    add(box(0.12, 2.5, 0.08), darkWood, 0, 1.25, 0, arm);
    add(box(0.62, 1.7, 0.04), cloth, 0.32, 1.6, 0, arm);
  }
  for (const [x, z] of [[-23.6, 25.6], [-6.4, 25.4], [-22.9, 26.4]] as const) add(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 10), paintOf("#d9b056"), x, 0.5, z).rotation.z = Math.PI / 2;

  // ---- 놀이 정원: 오목, 틱택토, 카드 탁자 ----
  const { gomoku, ticTacToe, solitaire } = PROPS;
  const B = "#241f2c", W = "#fbf3e2";
  table(gomoku.x, gomoku.z, 1.9, matte(pixelTexture(boardFace(48, 9, "#d9a95c", "#7a5230", [[2, 3, W], [3, 3, B], [4, 4, B], [5, 5, B], [3, 5, W], [4, 5, W], [6, 6, B], [5, 3, W]], true))));
  table(solitaire.x, solitaire.z, 1.9, paintOf("#3f6b58"));
  for (let i = 0; i < 5; i++) for (let j = 0; j <= i % 3; j++) block(j === i % 3 ? "#fbf3e2" : "#8f4a5c", 0.24, 0.02, 0.32, solitaire.x - 0.64 + i * 0.32, 0.8 + j * 0.02, solitaire.z - 0.22 + j * 0.15);
  for (const [x, z] of [[gomoku.x - 1.35, 26.2], [gomoku.x + 1.35, 26.2], [solitaire.x - 1.35, 26.2], [solitaire.x + 1.35, 26.2]] as const) add(new THREE.CylinderGeometry(0.3, 0.24, 0.45, 8), wood, x, 0.22, z);
  const R = "#c4594f", U = "#43639a";
  add(box(2, 2, 0.12), [darkWood, darkWood, darkWood, darkWood, matte(pixelTexture(boardFace(48, 3, "#f3e2c0", "#6b4a3c", [[0, 0, R], [0, 2, U], [1, 1, R], [2, 0, U], [2, 2, R], [1, 2, U]]))), darkWood], ticTacToe.x, 1.5, ticTacToe.z);
  for (const s of [-1, 1]) add(box(0.14, 2.4, 0.14), wood, ticTacToe.x + s * 1.1, 1.2, ticTacToe.z);

  // ---- 순찰 훈련장: 허들, 과녁 ----
  const { hurdles, dummies } = PROPS;
  for (const dx of [-1.4, 0, 1.4]) { for (const s of [-0.45, 0.45]) add(box(0.1, 0.8, 0.1), iron, hurdles.x + dx + s, 0.4, hurdles.z); add(box(1.05, 0.2, 0.1), matte(pixelTexture(stripes("#f3e2c0", "#c4594f", 48))), hurdles.x + dx, 0.75, hurdles.z); }
  const target = matte(pixelTexture(paint(32, 32, (ctx) => {
    for (const [r, c] of [[16, "#f3e2c0"], [13, "#c4594f"], [9, "#f3e2c0"], [5, "#c4594f"], [2, "#e9b659"]] as const) { ctx.fillStyle = c; for (let y = -r; y < r; y++) { const half = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2)); ctx.fillRect(16 - half, 16 + y, half * 2, 1); } }
  })), { alphaTest: 0.5, side: THREE.DoubleSide });
  for (const dx of [-1.1, 0, 1.1]) { add(new THREE.PlaneGeometry(0.95, 0.95), target, dummies.x + dx, 1.25, dummies.z + 0.06); add(box(0.12, 1.3, 0.1), wood, dummies.x + dx, 0.6, dummies.z); }

  // ---- 놀이마당: 여럿이 둘러앉을 정자와 멍석. 함께 하는 놀이가 들어올 자리다. ----
  // ---- 대결장: 장기판과 오목판이 놓인 긴 탁자, 양쪽의 깃발 ----
  const { duelTable } = PROPS;
  for (const s of [-1, 1]) {
    const x = duelTable.x + s * 1.15;
    table(x, duelTable.z, 1.9, matte(pixelTexture(s < 0 ? boardFace(48, 9, "#e2b878", "#7a5230", [[4, 1, W], [2, 3, W], [6, 3, W], [4, 7, B], [2, 5, B], [6, 5, B]]) : boardFace(48, 8, "#5d8a50", "#35562f", [[3, 3, W], [4, 4, W], [4, 3, B], [3, 4, B]]))));
    add(box(0.08, 2.1, 0.08), wood, duelTable.x + s * 2.35, 1.05, duelTable.z - 0.7);
    block(s < 0 ? "#43639a" : "#c1483c", 0.62, 0.8, 0.05, duelTable.x + s * 2.0, 1.6, duelTable.z - 0.7);
  }
  const { pavilion, matWest, matEast } = PROPS;
  add(box(pavilion.w, 0.3, pavilion.d), wood, pavilion.x, 0.15, pavilion.z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.28, 3, 0.28), paintOf("#a8513a"), pavilion.x + sx * (pavilion.w / 2 - 0.4), 1.7, pavilion.z + sz * (pavilion.d / 2 - 0.4));
  const roof = add(new THREE.ConeGeometry(5.2, 1.9, 4, 1), new THREE.MeshStandardMaterial({ color: "#5d7d7c", roughness: 0.9, flatShading: true }), pavilion.x, 4.1, pavilion.z);
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.72;
  add(new THREE.CylinderGeometry(1, 1, 0.12, 16), wood, pavilion.x, 0.85, pavilion.z);
  add(new THREE.CylinderGeometry(0.3, 0.4, 0.5, 8), darkWood, pavilion.x, 0.55, pavilion.z);
  for (const s of [-1, 1]) block("#e8624a", 0.36, 0.46, 0.36, pavilion.x + s * (pavilion.w / 2 - 0.4), 2.75, pavilion.z + pavilion.d / 2 - 0.05);
  const straw = matte(pixelTexture(stripes("#d8bd84", "#c4a468", 48), [2, 1]));
  for (const m of [matWest, matEast]) {
    add(box(m.w, 0.08, m.d), straw, m.x, 0.05, m.z);
    for (const [dx, dz] of [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.6], [1.1, 0.6]] as const) block("#8f4a5c", 0.6, 0.14, 0.5, m.x + dx, 0.14, m.z + dz);
    for (let i = 0; i < 4; i++) block(i === 1 ? "#6b4a3c" : "#f0dcb0", 0.12, 0.1, 0.62, m.x - 0.36 + i * 0.24, 0.14, m.z + (i % 2) * 0.12);
  }

  // ---- 도박장: 풍등을 띄우는 대, 카드 탁자 둘, 화투 멍석 ----
  const { lanternStand, blackjack, seotda, poker, slots, wheel, track } = PROPS;
  add(box(lanternStand.w, 0.4, lanternStand.d), wood, lanternStand.x, 0.2, lanternStand.z);
  for (const s of [-1, 1]) add(box(0.14, 2.6, 0.14), darkWood, lanternStand.x + s * 1.1, 1.6, lanternStand.z);
  add(box(2.5, 0.14, 0.2), darkWood, lanternStand.x, 2.9, lanternStand.z);
  const paper = new THREE.MeshStandardMaterial({ color: "#f3b765", emissive: "#e8863c", emissiveIntensity: 0.9, roughness: 0.8 });
  const lanterns = [[0, 0.9], [-0.7, 1.3], [0.75, 1.5]].map(([dx, y]) => { const m = add(new THREE.CylinderGeometry(0.3, 0.22, 0.6, 8), paper, lanternStand.x + dx!, y!, lanternStand.z); m.castShadow = false; return m; });
  const felt = paintOf("#45603f"), wine = paintOf("#74384a");
  table(blackjack.x, blackjack.z, 2.3, felt);
  [["#f6ead6", -0.6], ["#f6ead6", -0.2], ["#4a5a94", 0.4]].forEach(([c, dx]) => block(c as string, 0.3, 0.03, 0.42, blackjack.x + (dx as number), 0.81, blackjack.z));
  const top = add(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 14), wood, poker.x, 0.72, poker.z), cloth2 = add(new THREE.CylinderGeometry(1.08, 1.08, 0.03, 14), wine, poker.x, 0.8, poker.z);
  top.scale.z = cloth2.scale.z = 0.7;
  add(new THREE.CylinderGeometry(0.3, 0.45, 0.7, 8), darkWood, poker.x, 0.35, poker.z);
  for (let i = 0; i < 5; i++) block("#f6ead6", 0.22, 0.03, 0.3, poker.x - 0.56 + i * 0.28, 0.83, poker.z);
  for (const [dx, dz, c, n] of [[-0.7, 0.4, "#c4594f", 3], [0.7, 0.36, "#e9b659", 4], [0.1, 0.5, "#43639a", 2]] as const) add(new THREE.CylinderGeometry(0.1, 0.1, n * 0.05, 8), paintOf(c), poker.x + dx, 0.83 + n * 0.025, poker.z + dz);
  add(box(seotda.w, 0.08, seotda.d), straw, seotda.x, 0.05, seotda.z);
  add(box(1.3, 0.1, 0.9), wine, seotda.x, 0.13, seotda.z);
  for (const [dx, dz] of [[-1.05, -0.4], [1.05, -0.4], [-1.05, 0.45], [1.05, 0.45]] as const) block("#d8a24e", 0.5, 0.14, 0.44, seotda.x + dx, 0.15, seotda.z + dz);
  for (let i = 0; i < 4; i++) block(i % 2 ? "#c4594f" : "#f0dcb0", 0.18, 0.04, 0.28, seotda.x - 0.4 + i * 0.27, 0.2, seotda.z + (i % 2) * 0.16 - 0.08);

  // 슬롯머신 세 대
  [["#a24a45", "#ffe3a0"], ["#4f6794", "#f0b95f"], ["#5f7d48", "#f3dca0"]].forEach(([body, lamp], i) => {
    const x = slots.x - 0.92 + i * 0.92;
    block(body!, 0.8, 1.7, 0.7, x, 0.85, slots.z);
    block(lamp!, 0.6, 0.24, 0.5, x, 1.82, slots.z);
    block("#2c2638", 0.62, 0.4, 0.04, x, 1.25, slots.z + 0.36);
    for (let k = 0; k < 3; k++) block(["#f6ead6", "#f0b95f", "#c4594f"][(k + i) % 3]!, 0.15, 0.26, 0.04, x - 0.19 + k * 0.19, 1.25, slots.z + 0.38);
    block("#3a2f3a", 0.5, 0.1, 0.3, x, 0.72, slots.z + 0.42);
    block("#d9b06a", 0.06, 0.4, 0.06, x + 0.44, 1.2, slots.z); block("#c4594f", 0.14, 0.14, 0.14, x + 0.44, 1.44, slots.z);
  });
  // 세워 둔 룰렛 바퀴
  for (const s of [-1, 1]) add(box(0.14, 1.5, 0.14), darkWood, wheel.x + s * 0.5, 0.75, wheel.z - 0.1);
  const dial = moves(new THREE.Group());
  dial.position.set(wheel.x, 1.55, wheel.z + 0.1);
  scene.add(dial);
  const rim = add(new THREE.CylinderGeometry(1, 1, 0.12, 20), wood, 0, 0, 0, dial);
  rim.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const slice = add(new THREE.CircleGeometry(0.88, 2, (i * Math.PI) / 6, Math.PI / 6), paintOf(i === 0 ? "#5f8a4f" : i % 2 ? "#b3453c" : "#2c2638"), 0, 0, 0.07, dial); slice.castShadow = false; }
  add(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10), paintOf("#d9b06a"), 0, 0, 0.1, dial).rotation.x = Math.PI / 2;
  // 경주로의 결승 깃발과 시상대
  for (const s of [-1, 1]) add(box(0.12, 2, 0.12), darkWood, track.x + s * 1, 1, track.z - 0.2);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) block((i + k) % 2 ? "#f6ead6" : "#3a2f3a", 0.24, 0.22, 0.06, track.x - 0.84 + i * 0.24, 1.75 + k * 0.22, track.z - 0.2);
  [["#d9b06a", 0.5, 0], ["#b9bfd2", 0.34, -0.6], ["#b07a52", 0.24, 0.6]].forEach(([c, h, dx]) => block(c as string, 0.56, h as number, 0.5, track.x + (dx as number), (h as number) / 2, track.z + 0.1));

  for (const object of [boat, blades, ...bubbles, ...moles, ...snake, ...lanterns]) moves(object);
  return (elapsed) => {
    lanterns.slice(1).forEach((m, i) => { const t = (elapsed * 0.07 + i * 0.5) % 1; m.position.set(lanternStand.x + (i ? 0.7 : -0.7) + Math.sin(elapsed * 0.7 + i * 3) * 0.3 * t, 1.2 + t * 7, lanternStand.z - t); m.scale.setScalar(t > 0.94 ? (1 - t) / 0.06 : 1); });
    blades.rotation.z = elapsed * 0.35;
    dial.rotation.z = Math.floor(elapsed * 6) * 0.05;
    boat.position.y = 0.1 + Math.sin(elapsed * 1.1) * 0.05;
    boat.rotation.z = Math.sin(elapsed * 0.8) * 0.03;
    bubbles.forEach((m, i) => { const t = (elapsed * 0.16 + i / bubbles.length) % 1; m.position.set(tub.x + 0.5 + Math.sin(t * 7 + i * 2) * 0.7 * t, 2 + t * 2.4, tub.z + Math.cos(t * 5 + i) * 0.4 * t); m.scale.setScalar(Math.min(1, t * 6) * (t > 0.92 ? 0.01 : 0.6 + (i % 3) * 0.25)); });
    moles.forEach((m, i) => { m.position.y = -0.5 + Math.max(0, Math.sin(elapsed * 1.3 + i * 2.1)) * 0.68; });
    snake.forEach((m, i) => { const a = elapsed * 0.7 - i * 0.29; m.position.x = snakeGrass.x + Math.cos(a) * 1.35; m.position.z = snakeGrass.z + Math.sin(a * 2) * 0.5; });
  };
}
