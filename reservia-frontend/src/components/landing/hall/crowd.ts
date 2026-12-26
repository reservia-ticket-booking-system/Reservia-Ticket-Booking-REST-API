import {
  CapsuleGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { ReadColour } from "./create-hall";

export type Spot = { x: number; y: number; z: number; angle: number };

function personShape() {
  const head = new SphereGeometry(0.125, 24, 16).translate(0, 1.5, 0.06);
  const body = new CapsuleGeometry(0.19, 0.34, 5, 20)
    .scale(1.2, 1, 0.8)
    .translate(0, 1.02, 0.08);
  const person = mergeGeometries([head, body]);
  head.dispose();
  body.dispose();
  return person;
}

export function createCrowd(spots: Spot[], colour: ReadColour) {
  const people = new InstancedMesh(
    personShape(),
    new MeshStandardMaterial({ color: colour("line"), roughness: 0.8 }),
    spots.length,
  );
  const person = new Object3D();

  function move(seconds: number, show: number) {
    people.visible = show > 0.01;
    if (!people.visible) return;
    spots.forEach(({ x, y, z, angle }, index) => {
      const size = 0.92 + ((index * 0.618) % 1) * 0.16;
      const sway = Math.sin(seconds * 3.1 + index * 0.9);
      person.position.set(x, y - (1 - show) * 0.9 + sway * 0.025 * show, z);
      person.rotation.set(0, angle, sway * 0.035 * show);
      person.scale.setScalar(size * show);
      person.updateMatrix();
      people.setMatrixAt(index, person.matrix);
    });
    people.instanceMatrix.needsUpdate = true;
  }

  move(0, 1);
  people.computeBoundingSphere();
  move(0, 0);
  return { people, move };
}
