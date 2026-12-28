import * as THREE from "three";
import { ART_NAMES, paintArt, type ArtName } from "@/modules/avatar/plateArt";
import { onPlate, FAINT, playPlates, SOLID, TONES, type V3 } from "@/modules/avatar/plates";
import type { Dressed } from "./particles";

const CELL = 128, COLUMNS = 8, PAD = 2, MOST = 2600;
const VERTEX = `
attribute vec4 shade; attribute vec2 grid; varying vec2 vUv; varying vec4 vShade; varying vec2 vGrid;
void main() { vUv = uv; vShade = shade; vGrid = grid; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAGMENT = `
uniform sampler2D uArt; uniform vec2 uCell; varying vec2 vUv; varying vec4 vShade; varying vec2 vGrid;
void main() {
  // 캐릭터의 점과 같은 격자로 끌어당겨, 돌고 휘어도 한 칸이 한 색인 도트로 보이게 한다.
  vec2 gx = dFdx(vGrid), gy = dFdy(vGrid), ux = dFdx(vUv), uy = dFdy(vUv);
  float area = gx.x * gy.y - gx.y * gy.x;
  vec2 off = floor(vGrid) + 0.5 - vGrid, to = abs(area) < 1e-7 ? vec2(0.0) : vec2(off.x * gy.y - off.y * gy.x, off.y * gx.x - off.x * gx.y) / area;
  vec2 at = vUv + ux * to.x + uy * to.y;
  // 칸 밖의 다른 그림은 읽지 않는다.
  vec2 low = vShade.zw, high = low + uCell;
  if (any(lessThan(at, low)) || any(greaterThan(at, high))) discard;
  vec4 art = texture2D(uArt, at);
  float a = vShade.y > 0.5 ? floor(art.a * 5.0 + 0.5) / 5.0 : art.a >= ${SOLID.toFixed(2)} ? 1.0 : art.a < ${FAINT.toFixed(2)} ? 0.0 : floor(art.a * 4.0 + 0.5) / 4.0;
  a *= vShade.x;
  if (a < 0.02) discard;
  vec3 color = art.rgb / max(art.a, 0.004);
  float top = max(max(color.r, color.g), max(color.b, 0.004));
  color *= max(0.5, floor(top * ${TONES}.0 + 0.5)) / (${TONES}.0 * top);
  // 빛나는 그림은 겹칠수록 밝아지고 나머지는 뒤를 가린다.
  gl_FragColor = vec4(pow(min(color, 1.0), vec3(2.2)) * a * 0.8, a * (1.0 - vShade.y));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** 앞뒤로 떨어진 거리가 화면에서 위아래로 보이는 정도. 바닥에 누운 그림도 점의 격자를 갖는다. */
const LEAN = 0.42;

interface Quad { depth: number; cell: number; from: number; to: number; alpha: number; light: boolean; corners: readonly [V3, V3, V3, V3]; who: Dressed }

/** 광장에 있는 모든 사람의 그림판을 그리기 명령 하나로 그린다. 그림은 처음 쓰일 때 큰 그림 한 장의 칸에 그린다. */
export function createPlates(scene: THREE.Scene, unit: number) {
  const rows = Math.ceil(ART_NAMES.length / COLUMNS), canvas = document.createElement("canvas");
  canvas.width = CELL * COLUMNS; canvas.height = CELL * rows;
  const ctx = canvas.getContext("2d")!, texture = new THREE.CanvasTexture(canvas), cells = new Map<ArtName, number>();
  // 투명한 가장자리가 검게 번지지 않게 투명도를 곱해 올리고, 셰이더에서 되돌린 뒤 선형 색으로 바꾼다.
  texture.colorSpace = THREE.NoColorSpace;
  texture.premultiplyAlpha = true;
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const cellOf = (name: ArtName) => {
    let cell = cells.get(name);
    if (cell === undefined) { cell = cells.size; cells.set(name, cell); ctx.drawImage(paintArt(name, CELL - PAD * 2), (cell % COLUMNS) * CELL + PAD, Math.floor(cell / COLUMNS) * CELL + PAD); texture.needsUpdate = true; }
    return cell;
  };
  const at = new Float32Array(MOST * 12), uv = new Float32Array(MOST * 8), shade = new Float32Array(MOST * 16), grid = new Float32Array(MOST * 8), index = new Uint16Array(MOST * 6);
  for (let i = 0; i < MOST; i++) index.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
  const geometry = new THREE.BufferGeometry();
  const attributes = ([["position", at, 3], ["uv", uv, 2], ["shade", shade, 4], ["grid", grid, 2]] as const).map(([name, array, size]) => { const a = new THREE.BufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return a; });
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uArt: { value: texture }, uCell: { value: new THREE.Vector2((CELL - PAD * 2) / canvas.width, (CELL - PAD * 2) / canvas.height) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
  const quads: Quad[] = [];
  return {
    /** 등 장식은 이 그림이 전부라, 화질이 낮아도 화면에 보이는 사람이면 모두 그린다. */
    draw(people: Iterable<Dressed>, focus: { x: number; z: number }, t: number) {
      quads.length = 0;
      for (const who of people) {
        if (!who.effects.length || Math.hypot(who.x - focus.x, who.z - focus.z) > 20) continue;
        const push = (art: ArtName, from: number, to: number, corners: Quad["corners"], alpha: number, light: boolean) => { if (alpha > 0.02 && quads.length < MOST) quads.push({ who, corners, from, to, alpha: Math.min(1, alpha), light, cell: cellOf(art), depth: who.z + ((corners[0][2] + corners[1][2] + corners[2][2] + corners[3][2]) / 4) * unit }); };
        playPlates(who.effects, {
          t: t + who.phase, facing: who.facing,
          plate: (art, p) => push(art, 0, 1, [onPlate(p, -0.5, 0.5), onPlate(p, 0.5, 0.5), onPlate(p, -0.5, -0.5), onPlate(p, 0.5, -0.5)], p.alpha ?? 1, p.light ?? false),
          ribbon: (art, path, alpha = 1, light = false) => { const n = path.length - 1; for (let i = 0; i < n; i++) push(art, i / n, (i + 1) / n, [path[i]![0], path[i + 1]![0], path[i]![1], path[i + 1]![1]], alpha, light); },
        });
      }
      // 먼 것부터 그려야 겹친 자리가 바르게 섞인다.
      quads.sort((a, b) => a.depth - b.depth);
      quads.forEach(({ corners, cell, from, to, alpha, light, who }, i) => {
        const inner = CELL - PAD * 2, left = (cell % COLUMNS) * CELL + PAD, top = Math.floor(cell / COLUMNS) * CELL + PAD;
        corners.forEach(([x, y, z], k) => {
          at.set([who.x + x * (who.flip ? -1 : 1) * unit, who.y + Math.max(0.03, y * unit), who.z + z * unit], (i * 4 + k) * 3);
          uv.set([(left + (k % 2 ? to : from) * inner) / canvas.width, (top + (k > 1 ? inner : 0)) / canvas.height], (i * 4 + k) * 2);
          shade.set([alpha, light ? 1 : 0, left / canvas.width, top / canvas.height], (i * 4 + k) * 4);
          grid.set([x, y - z * LEAN], (i * 4 + k) * 2);
        });
      });
      geometry.setDrawRange(0, quads.length * 6);
      for (const a of attributes) { a.clearUpdateRanges(); a.addUpdateRange(0, quads.length * 4 * a.itemSize); a.needsUpdate = true; }
      mesh.visible = quads.length > 0;
    },
    dispose() { texture.dispose(); },
  };
}
