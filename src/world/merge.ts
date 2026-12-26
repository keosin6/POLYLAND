import * as THREE from "three";

/** 움직이는 물건. 한 덩어리로 합치지 않는다. */
export const moves = <T extends THREE.Object3D>(object: T): T => { object.userData.moves = true; return object; };

const CELL = 24;
/**
 * 움직이지 않는 물건을 재질과 자리(24칸)마다 한 덩어리로 합친다. 물건 수백 개를 하나씩 그리라고 시키는 일이 느린 컴퓨터에서 가장 무겁다.
 * 자리로 나누는 것은 화면 밖의 덩어리를 통째로 건너뛰기 위해서다.
 */
export function mergeStill(scene: THREE.Scene) {
  scene.updateMatrixWorld(true);
  interface Part { mesh: THREE.Mesh; from: number; count: number }
  const heaps = new Map<string, { material: THREE.Material; shadow: boolean; parts: Part[] }>(), merged: THREE.Mesh[] = [];
  const walk = (object: THREE.Object3D) => {
    if (object.userData.moves) return;
    if (object instanceof THREE.Mesh && !(object instanceof THREE.InstancedMesh)) {
      const mesh = object as THREE.Mesh, { index, groups } = mesh.geometry, all = index!.count, { elements: m } = mesh.matrixWorld;
      const cell = `${Math.floor(m[12]! / CELL)},${Math.floor(m[14]! / CELL)}`;
      const sides = Array.isArray(mesh.material) ? groups.map((g) => ({ material: (mesh.material as THREE.Material[])[g.materialIndex!]!, from: g.start, count: g.count })) : [{ material: mesh.material, from: 0, count: all }];
      for (const { material, from, count } of sides) {
        const key = `${material.uuid} ${cell} ${mesh.castShadow}`, heap = heaps.get(key) ?? { material, shadow: mesh.castShadow, parts: [] };
        heap.parts.push({ mesh, from, count });
        heaps.set(key, heap);
      }
      merged.push(mesh);
    }
    object.children.forEach(walk);
  };
  walk(scene);

  const p = new THREE.Vector3(), n = new THREE.Vector3(), turn = new THREE.Matrix3();
  const made = [...heaps.values()].map(({ material, shadow, parts }) => {
    const size = parts.reduce((sum, part) => sum + part.count, 0);
    const position = new Float32Array(size * 3), normal = new Float32Array(size * 3), uv = new Float32Array(size * 2);
    let at = 0;
    for (const { mesh, from, count } of parts) {
      const { index, attributes } = mesh.geometry, ps = attributes.position!, ns = attributes.normal!, us = attributes.uv!;
      turn.getNormalMatrix(mesh.matrixWorld);
      for (let i = from; i < from + count; i++, at++) {
        const k = index!.getX(i);
        p.fromBufferAttribute(ps, k).applyMatrix4(mesh.matrixWorld).toArray(position, at * 3);
        n.fromBufferAttribute(ns, k).applyMatrix3(turn).normalize().toArray(normal, at * 3);
        uv[at * 2] = us.getX(k); uv[at * 2 + 1] = us.getY(k);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    return mesh;
  });
  for (const mesh of merged) { mesh.removeFromParent(); mesh.geometry.dispose(); }
  scene.add(...made);
}
