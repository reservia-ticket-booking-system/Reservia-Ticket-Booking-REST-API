import { Group, PerspectiveCamera } from "three";
import {
  block,
  coal,
  paint,
  rod,
  shade,
  white,
  type Look,
  type Model,
} from "../kit";

const length = 3.8;
const stripe = 1.3;
const glass = "#26384d";

function wheel() {
  const tyre = rod(0.36, 0.26, paint(coal, 0.8));
  const hub = rod(0.17, 0.28, paint("#d5d8de", 0.3, 0.6));
  const bolt = block(0.2, 0.29, 0.06, 0.02, paint(coal, 0.8));
  const group = new Group();
  group.add(tyre, hub, bolt);
  group.rotation.x = Math.PI / 2;
  const turning = new Group();
  turning.add(group);
  return turning;
}

export function makeCoach(look: Look) {
  const body = block(length, 1.6, 1.5, 0.24, paint(white, 0.35));
  body.position.y = 1.2;
  const belt = block(length + 0.03, 0.24, 1.53, 0.05, paint(look.brand, 0.4));
  belt.position.y = 0.82;
  const roof = block(length * 0.6, 0.18, 0.9, 0.08, paint("#dfe2e7", 0.5));
  roof.position.set(-0.2, 2.05, 0);
  const inside = new Group();
  inside.add(body, belt, roof);
  for (let index = 0; index < 4; index += 1) {
    const pane = block(0.62, 0.58, 1.54, 0.05, paint(glass, 0.12, 0.3));
    pane.position.set(-1.38 + index * 0.75, 1.48, 0);
    inside.add(pane);
  }
  const front = block(0.06, 0.82, 1.26, 0.03, paint(glass, 0.12, 0.3));
  front.position.set(length / 2, 1.42, 0);
  const sign = block(0.06, 0.16, 0.9, 0.03, paint(look.brand, 0.4));
  sign.position.set(length / 2 + 0.01, 1.9, 0);
  inside.add(front, sign);
  for (const z of [-0.52, 0.52]) {
    const lamp = rod(0.12, 0.07, paint("#ffd36b", 0.2));
    lamp.material.emissive.set("#ffb300");
    lamp.material.emissiveIntensity = 0.7;
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(length / 2 + 0.01, 0.72, z);
    inside.add(lamp);
  }

  const group = new Group();
  const wheels = [-1.15, 1.15].flatMap((x) =>
    [-0.66, 0.66].map((z) => {
      const one = wheel();
      one.position.set(x, 0.36, z);
      return one;
    }),
  );
  group.add(inside, ...wheels);
  return { group, inside, wheels };
}

export function makeBus(look: Look): Model {
  const { group: coach, inside, wheels } = makeCoach(look);
  const dashes = new Group();
  for (let index = -3; index <= 3; index += 1) {
    const dash = block(0.7, 0.02, 0.1, 0.009, paint(white, 0.8));
    dash.position.set(index * stripe, 0.012, 1.35);
    dashes.add(dash);
  }
  const floor = shade(18, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(coach, dashes, floor);
  root.rotation.y = -0.62;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 3, 8.8);
  camera.lookAt(0, 1, 0);

  return {
    root,
    camera,
    roomNeeded: 1.25,
    enter: (timeline) => {
      timeline
        .from(coach.position, { x: -9, duration: 1.3, ease: "power3.out" }, 0)
        .from(
          wheels.map(({ rotation }) => rotation),
          { z: 18, duration: 1.3, ease: "power3.out" },
          0,
        )
        .fromTo(
          inside.rotation,
          { z: 0 },
          {
            keyframes: [
              { z: -0.05, duration: 0.2 },
              { z: 0.02, duration: 0.2 },
              { z: 0, duration: 0.2 },
            ],
          },
          0.9,
        );
    },
    idle: (timeline) => {
      const forever = { repeat: -1, ease: "none" };
      timeline
        .to(dashes.position, { x: -stripe, duration: 0.75, ...forever }, 0)
        .to(
          wheels.flatMap(({ children }) =>
            children.map(({ rotation }) => rotation),
          ),
          { y: Math.PI * 2, duration: 1.4, ...forever },
          0,
        )
        .to(
          inside.position,
          { y: 0.045, duration: 0.24, repeat: -1, yoyo: true, ease: "sine.inOut" },
          0,
        );
    },
    wake: (timeline) => {
      timeline.to(coach.position, {
        x: 0.55,
        duration: 0.5,
        ease: "power2.out",
      });
    },
  };
}
