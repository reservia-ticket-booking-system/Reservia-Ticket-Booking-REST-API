import {
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  PerspectiveCamera,
  TubeGeometry,
  Vector3,
} from "three";
import { block, paint, shade, solid, type Look, type Model } from "../kit";

const half = 0.52;

function bow() {
  const points = [new Vector3(-half, -0.5, 0), new Vector3(-half, 0.1, 0)];
  for (let step = 0; step <= 12; step += 1) {
    const angle = Math.PI - (Math.PI * step) / 12;
    points.push(
      new Vector3(Math.cos(angle) * half, 0.35 + Math.sin(angle) * half, 0),
    );
  }
  points.push(new Vector3(half, 0.1, 0), new Vector3(half, -0.5, 0));
  return new TubeGeometry(new CatmullRomCurve3(points), 80, 0.13, 20);
}

export function makeLock(look: Look): Model {
  const body = block(1.9, 1.5, 0.72, 0.22, paint(look.brand, 0.4));
  body.position.y = 0.75;

  const plate = solid(
    new CylinderGeometry(0.34, 0.34, 0.06, 48),
    paint(look.onBrand, 0.5),
  );
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, 0.78, 0.37);
  const hole = solid(
    new CylinderGeometry(0.1, 0.1, 0.06, 32),
    paint(look.brand, 0.6),
  );
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, 0.84, 0.385);
  const slot = block(0.09, 0.26, 0.06, 0.02, paint(look.brand, 0.6));
  slot.position.set(0, 0.7, 0.385);

  const shackle = solid(bow(), paint("#c9cdd4", 0.22, 1));
  shackle.position.x = half;
  const hinge = new Group();
  hinge.add(shackle);
  hinge.position.set(-half, 1.62, 0);

  const lock = new Group();
  lock.add(body, plate, hole, slot, hinge);

  const floor = shade(14, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(lock, floor);
  lock.rotation.y = -0.5;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 3.1, 7.8);
  camera.lookAt(0, 1.32, 0);

  return {
    root,
    camera,
    enter: (timeline) => {
      timeline
        .from(lock.rotation, { y: -3.9, duration: 1.1 }, 0)
        .from(lock.position, { y: 2.6, duration: 0.7, ease: "bounce.out" }, 0)
        .from(shackle.position, { y: 0.55, duration: 0.3 }, 0.7);
    },
    wake: (timeline) => {
      timeline
        .to(hinge.position, { y: 1.98, duration: 0.3, ease: "back.out(2)" })
        .to(hinge.rotation, { y: 0.75, duration: 0.35 }, "-=0.1");
    },
  };
}
