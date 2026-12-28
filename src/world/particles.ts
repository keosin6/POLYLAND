import * as THREE from "three";
import { playEffects, type Stage } from "@/modules/avatar/effects";
import { CELL, GLYPH_NAMES, GLYPHS, SOLID } from "@/modules/avatar/glyphs";
import type { Facing } from "@/modules/avatar/sprite";
import type { Quality } from "./quality";

/** 한 장면에 그리는 입자의 상한과, 이보다 먼 사람의 효과를 그리지 않는 거리 */
const LIMITS: Readonly<Record<Quality, readonly [count: number, reach: number]>> = { high: [7000, 17], medium: [4000, 13], low: [1400, 7] };
const MOST = LIMITS.high[0];
const DOT = -1, GLOW = -2;

const VERTEX = `
attribute vec4 tint; attribute vec3 kind; uniform float uScale;
varying vec4 vTint; varying vec2 vKind;
void main() {
  vTint = tint; vKind = kind.yz;
  vec4 at = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * at;
  gl_PointSize = max(1.0, kind.x * uScale / -at.z);
}`;
const FRAGMENT = `
uniform sampler2D uGlyphs; uniform float uBoost;
varying vec4 vTint; varying vec2 vKind;
void main() {
  vec3 color = vTint.rgb; float a = vTint.a;
  if (vKind.x < -1.5) { float d = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0); a *= d * d * 0.5; }
  else if (vKind.x > -0.5) {
    vec2 cell = min(floor(gl_PointCoord * ${CELL}.0), ${CELL - 1}.0);
    float ink = texture2D(uGlyphs, vec2((cell.x + 0.5) / ${CELL}.0, (vKind.x * ${CELL}.0 + cell.y + 0.5) / ${CELL * GLYPH_NAMES.length}.0)).r;
    if (ink < 0.1) discard;
    color = ink > 0.9 ? mix(color, vec3(1.0), 0.45) : ink < 0.5 ? color * 0.45 : color;
  }
  // 빛무리는 겹칠수록 밝아지고, 꽃잎이나 깃털은 뒤를 가리며, 불티는 그 사이다.
  gl_FragColor = vec4(color * a * mix(uBoost, 0.82, vKind.y), a * vKind.y);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function atlas() {
  const data = new Uint8Array(CELL * CELL * GLYPH_NAMES.length);
  GLYPH_NAMES.forEach((name, i) => GLYPHS[name].forEach((row, y) => [...row].forEach((key, x) => { data[(i * CELL + y) * CELL + x] = key === " " ? 0 : key === "o" ? 255 : key === "." ? 90 : 180; })));
  const texture = new THREE.DataTexture(data, CELL, CELL * GLYPH_NAMES.length, THREE.RedFormat);
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

/** 효과를 두른 한 사람 */
export interface Dressed { effects: readonly string[]; x: number; /** 딛고 선 곳의 높이 */ y: number; z: number; facing: Facing; flip: boolean; /** 초마다 걷는 거리. 오래된 입자가 뒤에 남는다. */ vx: number; vz: number; phase: number }

/** 광장에 있는 모든 사람의 효과를 그리기 명령 하나로 그린다. unit은 캐릭터의 점 하나의 크기다. */
export function createParticles(scene: THREE.Scene, unit: number) {
  const at = new Float32Array(MOST * 3), tint = new Float32Array(MOST * 4), kind = new Float32Array(MOST * 3);
  const geometry = new THREE.BufferGeometry();
  const attributes = [["position", at, 3], ["tint", tint, 4], ["kind", kind, 3]].map(([name, array, size]) => { const a = new THREE.BufferAttribute(array as Float32Array, size as number).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name as string, a); return a; });
  geometry.setDrawRange(0, 0);
  const glyphs = atlas();
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uScale: { value: 1 }, uBoost: { value: 0.95 }, uGlyphs: { value: glyphs } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  scene.add(points);

  const colors = new Map<string, THREE.Color>(), numbers = new Map<string, number>([["dot", DOT], ["glow", GLOW], ...GLYPH_NAMES.map((n, i) => [n, i] as const)]);
  const colorOf = (hex: string) => { let c = colors.get(hex); if (!c) colors.set(hex, (c = new THREE.Color(hex))); return c; };
  return {
    /** people은 먼저 그릴 사람부터 준다. 상한에 닿으면 나머지는 그리지 않는다. */
    draw(people: Iterable<Dressed>, focus: { x: number; z: number }, t: number, quality: Quality) {
      const [limit, reach] = LIMITS[quality];
      let n = 0;
      for (const p of people) {
        if (!p.effects.length || Math.hypot(p.x - focus.x, p.z - focus.z) > reach) continue;
        const mirror = p.flip ? -1 : 1;
        let turn = 0;
        const emit: Stage["emit"] = (shape, color, x, y, z, alpha = 1, size = 1, age = 0) => {
          // 낮은 화질에서는 작은 점을 반만 그린다.
          if (shape === "dot" && quality === "low" && ++turn % 2) return;
          if (n >= limit || alpha <= 0.02) return;
          const c = colorOf(color), i = n++;
          at[i * 3] = p.x + x * mirror * unit - p.vx * age * 0.6; at[i * 3 + 1] = p.y + Math.max(0.03, y * unit); at[i * 3 + 2] = p.z + z * unit - p.vz * age * 0.6;
          tint[i * 4] = c.r; tint[i * 4 + 1] = c.g; tint[i * 4 + 2] = c.b; tint[i * 4 + 3] = Math.min(1, alpha);
          kind[i * 3] = (shape === "dot" || shape === "glow" ? size : size * CELL) * unit; kind[i * 3 + 1] = numbers.get(shape)!; kind[i * 3 + 2] = shape === "glow" ? 0 : SOLID.has(shape) ? 1 : 0.88;
        };
        playEffects(p.effects, { t: t + p.phase, facing: p.facing, emit });
      }
      geometry.setDrawRange(0, n);
      for (const a of attributes) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
      points.visible = n > 0;
    },
    /** 화면 높이(점)와 시야각으로 입자의 크기를 맞춘다. */
    resize(pixels: number, fov: number) { material.uniforms.uScale!.value = pixels / 2 / Math.tan((fov * Math.PI) / 360); },
    dispose() { glyphs.dispose(); },
  };
}
