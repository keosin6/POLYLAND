import type * as THREE from "three";
import type { createRandom } from "@/games/sdk/rng";
import type { AvatarLook } from "@/modules/avatar/sprite";
import type { Vec2 } from "./movement";

/** 장소를 지을 때 빌려주는 연장 */
export interface StageKit {
  scene: THREE.Scene;
  random: ReturnType<typeof createRandom>;
  add(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent?: THREE.Object3D): THREE.Mesh;
  box(w: number, h: number, d: number): THREE.BufferGeometry;
  matte(map: THREE.Texture, extra?: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial;
  flat(color: string): THREE.MeshStandardMaterial;
}
/** 제자리에 있거나 path를 오가는 사람. y는 딛고 선 받침의 높이다. */
export interface Standing { id: string; look: AvatarLook; path: readonly (readonly [x: number, z: number])[]; y?: number }

/** 지어진 장소. 광장이든 건물 안이든 캐릭터, 효과, 화질, 카메라는 scene.ts가 똑같이 다룬다. */
export interface Stage {
  folk: readonly Standing[];
  /** 등불의 자리. 가까운 네 개만 실제로 비춘다. */
  lamps: readonly (readonly [x: number, y: number, z: number])[];
  /** 뒷벽의 거울. 앞에 서면 벽 너머 depth 안에 내 비친 모습이 선다. */
  mirror?: { x: number; z: number; w: number; depth: number };
  /** 매 프레임 움직이는 것. 움직임 줄이기를 켠 사람에게는 elapsed가 늘 0.6이다. */
  tick(elapsed: number, still: boolean): void;
}
export interface Place {
  background: string;
  fog: readonly [color: string, near: number, far: number];
  sky: readonly [above: string, below: string, strength: number];
  sun: readonly [color: string, strength: number];
  lamp: readonly [color: string, strength: number, reach: number];
  start: Vec2;
  /** 처음 들어왔을 때 등을 보이고 안쪽을 바라본다. */
  facingIn?: boolean;
  /** 카메라가 이 밖을 비추지 않는다. 건물 안에서만 쓴다. */
  room?: { x0: number; x1: number; z0: number; z1: number };
  blocked(x: number, z: number): boolean;
  build(kit: StageKit): Stage;
}
