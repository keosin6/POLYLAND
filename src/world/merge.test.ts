import * as THREE from "three";
import { expect, it } from "vitest";
import { mergeStill, moves } from "./merge";

it("가만히 있는 물건만 재질과 자리별로 합치고, 놓인 자리와 면의 재질을 지킨다", () => {
  const scene = new THREE.Scene(), red = new THREE.MeshStandardMaterial(), blue = new THREE.MeshStandardMaterial();
  const put = (material: THREE.Material | THREE.Material[], x: number, parent: THREE.Object3D = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material); m.position.set(x, 0, 1); parent.add(m); return m; };
  const house = new THREE.Group();
  house.position.x = 5;
  scene.add(house);
  put(red, 1); put(red, 3); put(red, 100);
  put([red, blue, red, red, red, red], 2, house);
  const boat = moves(new THREE.Group());
  scene.add(boat);
  const sail = put(red, 0, boat);
  mergeStill(scene);
  const merged = scene.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh);
  const about = merged.map((m) => { m.geometry.computeBoundingBox(); const { min, max } = m.geometry.boundingBox!; return [m.material === red ? "red" : "blue", m.geometry.getAttribute("position").count, min.x, max.x]; });
  // 상자 하나는 36점이고, 파란 면은 집(5) 안 상자(2)의 왼쪽 면이다.
  expect(about).toEqual([["red", 36 * 2 + 30, 0.5, 7.5], ["blue", 6, 6.5, 6.5], ["red", 36, 99.5, 100.5]]);
  expect(sail.parent).toBe(boat);
});
