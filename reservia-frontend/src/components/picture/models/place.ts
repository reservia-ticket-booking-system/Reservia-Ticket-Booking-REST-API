import {
  Color,
  ConeGeometry,
  Group,
  MeshBasicMaterial,
  Mesh,
  PerspectiveCamera,
  RingGeometry,
  SphereGeometry,
} from "three";
import {
  block,
  paint,
  rod,
  shade,
  solid,
  white,
  type Look,
  type Model,
} from "../kit";

const blocks = [
  [-2.6, -1.4, 0.9, 1.5],
  [-1.5, -1.5, 0.8, 2.3],
  [1.45, -1.5, 0.85, 1.9],
  [2.55, -1.4, 0.8, 1.2],
  [-2.65, 0.95, 0.85, 1.1],
  [-1.55, 1.15, 0.75, 0.8],
  [1.5, 1.15, 0.75, 1],
  [2.6, 1.05, 0.85, 1.7],
] as const;

export function makePlace(look: Look): Model {
  const ground = block(7, 0.24, 4.6, 0.11, paint(look.surface, 0.9));
  ground.position.y = -0.12;
  const street = () => paint(look.raised, 0.95);
  const long = block(7.02, 0.02, 0.62, 0.009, street());
  long.position.set(0, 0.004, -0.2);
  const cross = [-0.75, 0.75].map((x) => {
    const road = block(0.42, 0.02, 4.62, 0.009, street());
    road.position.set(x * 1.02, 0.005, 0);
    return road;
  });

  const wall = new Color(look.taken).lerp(new Color(white), 0.45);
  const houses = blocks.map(([x, z, size, height], index) => {
    const house = new Group();
    const body = block(
      size,
      1,
      size * 0.9,
      0.05,
      paint(`#${wall.clone().multiplyScalar(1 - (index % 3) * 0.07).getHexString()}`, 0.8),
    );
    body.position.y = 0.5;
    house.add(body);
    house.scale.y = height;
    house.position.set(x, 0, z);
    return house;
  });
  const trees = [
    [-0.2, 1.3],
    [0.25, 1.75],
    [-3.2, 0.2],
    [3.2, -0.65],
  ].map(([x, z]) => {
    const tree = new Group();
    const trunk = rod(0.04, 0.2, paint("#8a6a4a", 0.9));
    trunk.position.y = 0.1;
    const leaves = solid(
      new SphereGeometry(0.21, 20, 14),
      paint(look.accent, 0.8),
    );
    leaves.position.y = 0.36;
    tree.add(trunk, leaves);
    tree.position.set(x, 0, z);
    return tree;
  });

  const hall = block(0.95, 0.7, 1.1, 0.08, paint(look.brand, 0.45));
  hall.position.set(0, 0.35, -1.35);

  const head = solid(
    new SphereGeometry(0.42, 36, 24),
    paint(look.brand, 0.3),
  );
  head.position.y = 1.02;
  const tip = solid(new ConeGeometry(0.36, 0.85, 36), paint(look.brand, 0.3));
  tip.rotation.x = Math.PI;
  tip.position.y = 0.42;
  const eye = solid(new SphereGeometry(0.19, 24, 16), paint(white, 0.4));
  eye.position.set(0, 1.04, 0.3);
  const pin = new Group();
  pin.add(head, tip, eye);
  pin.position.set(0, 0.95, -1.35);

  const rings = [0, 1].map(() => {
    const ring = new Mesh(
      new RingGeometry(0.62, 0.72, 56),
      new MeshBasicMaterial({
        color: look.brand,
        transparent: true,
        opacity: 0.8,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.03, -1.35);
    ring.scale.setScalar(1.1);
    return ring;
  });

  const city = new Group();
  city.add(ground, long, ...cross, ...houses, ...trees, hall, pin, ...rings);
  const floor = shade(24, look);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.25;
  const root = new Group();
  root.add(city, floor);
  city.rotation.y = -0.35;

  const camera = new PerspectiveCamera(24, 1, 1, 40);
  camera.position.set(0, 5.4, 9.4);
  camera.lookAt(0, 0.7, -0.2);

  return {
    root,
    camera,
    roomNeeded: 1.75,
    enter: (timeline) => {
      timeline
        .from(city.rotation, { y: -1.5, duration: 1.4 }, 0)
        .from(
          houses.map(({ scale }) => scale),
          { y: 0.01, duration: 0.6, stagger: 0.06, ease: "back.out(1.7)" },
          0.1,
        )
        .from(
          trees.map(({ scale }) => scale),
          {
            x: 0.001,
            y: 0.001,
            z: 0.001,
            duration: 0.4,
            stagger: 0.07,
            ease: "back.out(2.2)",
          },
          0.6,
        )
        .from(pin.position, { y: 6, duration: 0.8, ease: "bounce.out" }, 0.7);
    },
    idle: (timeline) => {
      const sway = { repeat: -1, yoyo: true, ease: "sine.inOut" };
      timeline
        .to(city.rotation, { y: 0.35, duration: 7, ...sway }, 0)
        .to(pin.position, { y: 1.2, duration: 0.9, ...sway }, 0)
        .to(pin.rotation, { y: 0.7, duration: 3.5, ...sway }, 0);
      rings.forEach(({ scale, material }, index) => {
        const at = index * 0.9;
        timeline
          .fromTo(
            scale,
            { x: 0.6, y: 0.6 },
            { x: 2.1, y: 2.1, duration: 1.8, ease: "power1.out", repeat: -1 },
            at,
          )
          .fromTo(
            material,
            { opacity: 0.8 },
            { opacity: 0, duration: 1.8, ease: "power1.out", repeat: -1 },
            at,
          );
      });
    },
  };
}
