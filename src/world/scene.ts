import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { createRandom } from "@/games/sdk/rng";
import { BODY_H, composeAvatar, FACINGS, FRAME_COUNT, FRAME_H, FRAME_W, GROUND_Y, IDLE_FRAMES, loadSheets, WALK_FRAMES, type AvatarLook, type Facing } from "@/modules/avatar/sprite";
import { mergeStill } from "./merge";
import { stepToward, type Vec2 } from "./movement";
import { pixelTexture } from "./pixels";
import { createParticles, type Dressed } from "./particles";
import { createPlates } from "./plateMesh";
import { createPace, isSoftware, qualityFor, resolutionFor, tooSoon, type Quality } from "./quality";
import type { Place } from "./stage";
import { createWalker, type TrailPoint } from "./walker";

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  place: Place;
  /** 내 캐릭터의 모습. null이면 주민만 있는 광장을 그린다. */
  look: AvatarLook | null;
  reducedMotion: boolean;
  /** 처음 서는 곳. 막힌 자리면 장소의 첫 자리에서 시작한다. */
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
  /** 말을 나누는 주민이나 보고 있는 전시. 멈춰 서서 나를 보고, 아래쪽 창에 가리지 않게 화면이 올라간다. null이면 돌아간다. lift는 화면을 더 올리는 정도로, 화면 높이의 비율이다. */
  talkTo(residentId: string | null, lift?: number): void;
  /** 내 캐릭터의 모습을 그 자리에서 바꾸고 앞을 보게 한다. PNG 파츠는 먼저 내려받아 둔다. */
  wear(look: AvatarLook): void;
  /** 제자리에서 옆, 뒤, 옆, 앞으로 돌아선다. */
  spin(): void;
  /** 화면을 덮는 연출이 나오는 동안 그리기를 쉰다. */
  setPaused(paused: boolean): void;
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

export function createWorld({ canvas, place, look, reducedMotion, start, quality: firstQuality, adaptive: firstAdaptive, onQuality, onFrame }: WorldOptions): World {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(place.background);
  scene.fog = new THREE.Fog(...place.fog);
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 120);
  const random = createRandom("polyland-plaza");

  // 빛: 낮은 저녁 해가 왼쪽 앞에서 들어오고, 하늘의 푸른빛이 그늘을 채운다.
  scene.add(new THREE.HemisphereLight(...place.sky));
  const sun = new THREE.DirectionalLight(...place.sun);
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

  // ---- 장소 ----
  const stage = place.build({ scene, random, add, box, matte, flat });
  const lamps = Array.from({ length: 4 }, () => new THREE.PointLight(place.lamp[0], 0, place.lamp[2], 1.9));
  scene.add(...lamps);
  /** 조명은 비싸서 네 개만 둔다. 보고 있는 곳에서 가까운 등을 옮겨 다니며 비추고, 멀어지면 먼저 어두워진다. */
  const lightLamps = (x: number, z: number, flicker: (i: number) => number) => {
    const near = stage.lamps.map(([lx, ly, lz], i) => ({ lx, ly, lz, i, d: Math.hypot(lx - x, lz - z) })).sort((a, b) => a.d - b.d);
    // 다섯 번째로 가까운 등과 거리가 같아지는 순간 밝기가 0이 되어, 등이 바뀌는 것이 보이지 않는다.
    const limit = Math.min(20, near[4]?.d ?? 20);
    lamps.forEach((light, k) => { const { lx, ly, lz, i, d } = near[k]!; light.position.set(lx, ly, lz); light.intensity = Math.min(1, Math.max(0, (limit - d) / 2.5)) * (place.lamp[1] + flicker(i)); });
  };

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
  const actor = (look: AvatarLook, x: number, z: number, y = 0) => {
    const texture = pixelTexture(composeAvatar(look), [1 / FRAME_COUNT, 1 / FACINGS.length]);
    // 시트의 칸이 서로 번지지 않도록 밉맵을 끈다.
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    const mesh = add(new THREE.PlaneGeometry(CW, CH), matte(texture, { alphaTest: 0.5, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: 0.14 }), x, STAND + y, z);
    mesh.rotation.x = -0.12;
    const dressed: Dressed = { effects: look.effects ?? [], x, y, z, facing: "front", flip: false, vx: 0, vz: 0, phase: random.next() * 9 };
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
      mesh.position.set(toX, STAND + y, toZ);
    };
    return { mesh, show, remove, place, dressed };
  };
  /** 걷는 방향으로 몸을 돌리고 걸음을 옮긴다. */
  const turn = (dx: number, dz: number): { facing: Facing; flip: boolean } => (Math.abs(dx) > Math.abs(dz) * 0.8 ? { facing: "side", flip: dx < 0 } : { facing: dz > 0 ? "front" : "back", flip: false });
  const pose = (who: ReturnType<typeof actor>, { facing, flip }: ReturnType<typeof turn>, moving: boolean, clock: number) => {
    const frames = moving ? WALK_FRAMES : IDLE_FRAMES;
    who.show(facing, frames[Math.floor(clock * (moving ? 8 : 1.6)) % frames.length]!, flip);
  };
  const position: Vec2 = start && !place.blocked(start.x, start.z) ? { ...start } : { ...place.start };
  let player = look && actor(look, position.x, position.z);
  /** 거울에 비친 나. 앞뒤가 바뀌어 보인다. */
  const { mirror } = stage;
  const reflect = (look: AvatarLook) => {
    if (!mirror) return null;
    const twin = actor(look, position.x, mirror.z - 1);
    if (player) twin.dressed.phase = player.dressed.phase;
    return twin;
  };
  let twin = look && reflect(look);
  interface Other { nickname: string; key: string; actor: ReturnType<typeof actor>; walker: ReturnType<typeof createWalker>; heading: ReturnType<typeof turn>; x: number; z: number; phase: number }
  const others = new Map<string, Other>();
  /** 아직 그리지 않은 사람. 여럿이 한꺼번에 보여도 화면이 멈추지 않게 한 장면에 한 명씩 그린다. */
  const coming = new Map<string, WorldPerson>();
  // ---- 주민 ----
  /** 주민은 가까이 갔을 때 처음 그리고, 멀어지면 그리지 않는다. 자리는 path 사이를 오간다. */
  const folk = stage.folk.map(({ id, look, path, y }) => ({
    id, path, y, look, loaded: false, actor: null as ReturnType<typeof actor> | null,
    x: path[0]![0] as number, z: path[0]![1] as number, goal: 0, rest: random.next() * 4, phase: random.next() * 9, heading: { facing: "front", flip: false } as ReturnType<typeof turn>,
  }));
  let talking: string | null = null, raised = 0, shift = 0;
  const liveFolk = (dt: number) => {
    let drawn = false;
    for (const who of folk) {
      const near = Math.abs(who.x - focus.x) < 24 && who.z - focus.z > -26 && who.z - focus.z < 14;
      if (who.actor) who.actor.mesh.visible = near;
      else if (near && who.loaded && !drawn) { drawn = true; who.actor = actor(who.look, who.x, who.z, who.y); }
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
  function* everyone() { if (player) yield player.dressed; if (twin?.mesh.visible) yield twin.dressed; for (const who of folk) if (who.actor?.mesh.visible && who.actor.dressed.effects.length) yield who.actor.dressed; for (const o of others.values()) yield o.actor.dressed; }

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
  let heading: ReturnType<typeof turn> = { facing: place.facingIn ? "back" : "front", flip: false };
  let raf = 0, last = 0, elapsed = 0, measured = false, fps = 0, paused = false;
  const focus = new THREE.Vector3(0, 0, 0);
  const v = new THREE.Vector3();
  const project = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera);
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, visible: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 };
  };

  const placeCamera = (ease: number) => {
    const portrait = Math.max(0, 1.25 - camera.aspect);
    let toX = position.x, toZ = position.z - (talking ? -0.6 : 3.1);
    if (place.room) {
      const { x0, x1, z0, z1 } = place.room, wide = Math.min((x1 - x0) / 2, 5.4 * camera.aspect * (1 + portrait * 0.35));
      toX = THREE.MathUtils.clamp(toX, x0 + wide, x1 - wide);
      toZ = THREE.MathUtils.clamp(toZ, z0, talking ? z1 + 4 : z1);
    }
    focus.x += (toX - focus.x) * ease;
    focus.z += (toZ - focus.z) * ease;
    placeSun(focus.x, focus.z);
    const dist = 1 + portrait * 0.35;
    camera.position.set(focus.x, 8.6 * dist, focus.z + 17.6 * dist);
    camera.lookAt(focus.x, 1.55, focus.z - 1.6);
    const up = talking ? raised : 0;
    if (up || shift) {
      shift = Math.abs(up - shift) < 0.002 ? up : shift + (up - shift) * ease;
      if (shift) camera.setViewOffset(width, height, 0, shift * height, width, height); else camera.clearViewOffset();
    }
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
      const next = stepToward(position, wish, dt * 5.4, place.blocked);
      moving = Math.hypot(next.x - position.x, next.z - position.z) > dt * 0.6;
      if (!moving) target = null;
      Object.assign(position, next);
      heading = turn(wish.x, wish.z);
    }
    const [arrival] = coming.values();
    if (arrival) { coming.delete(arrival.nickname); welcome(arrival); }
    player?.place(position.x, position.z, dt);
    if (player) pose(player, heading, moving, elapsed);
    if (twin && mirror) {
      twin.mesh.visible = Math.abs(position.x - mirror.x) < mirror.w / 2 + 1;
      // 멀리서는 실제보다 거울에 붙여 얼굴이 잘 보이게 하고, 바로 앞에서는 내 몸에 가리지 않게 조금 물려 세운다.
      twin.place(position.x, mirror.z - Math.min(mirror.depth - 0.6, 1.7 + (position.z - mirror.z) * 0.45), dt);
      const { facing, flip } = heading;
      pose(twin, { facing: facing === "front" ? "back" : facing === "back" ? "front" : "side", flip }, moving, elapsed);
    }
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
      motesMesh.position.set(focus.x, 0, focus.z);
      const motes = moteGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < MOTES; i++) motes.setXYZ(i, moteBase[i * 3]! + Math.sin(elapsed * 0.3 + i) * 0.7, moteBase[i * 3 + 1]! + Math.sin(elapsed * 0.5 + i * 2) * 0.35, moteBase[i * 3 + 2]!);
      motes.needsUpdate = true;
    }
    if (!reducedMotion) stage.tick(elapsed, false);
    placeCamera(Math.min(1, dt * 4));
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const focused = document.hasFocus(), gap = now - last;
    if (paused) { last = now; pace.reset(); return; }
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
    talkTo(id, lift = 0) { talking = id; raised = lift; },
    wear(next) {
      if (!player) return;
      player.remove();
      player = actor(next, position.x, position.z);
      twin?.remove();
      twin = reflect(next);
      heading = { facing: "front", flip: false };
    },
    spin() {
      const { facing, flip } = heading;
      heading = facing === "front" ? { facing: "side", flip: false } : facing === "back" ? { facing: "side", flip: true } : { facing: flip ? "front" : "back", flip: false };
    },
    setPaused(next) { paused = next; },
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
  if (reducedMotion) stage.tick(0.6, true);
  applyQuality(quality);
  last = performance.now();
  raf = requestAnimationFrame(frame);
  return world;
}
