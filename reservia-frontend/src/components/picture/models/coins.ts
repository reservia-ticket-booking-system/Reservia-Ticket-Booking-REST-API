import { CylinderGeometry, Group, PerspectiveCamera, TorusGeometry } from "three";
import {
  drawing,
  paint,
  shade,
  solid,
  sticker,
  type Look,
  type Model,
} from "../kit";

const gold = "#f2b134";
const deepGold = "#c98512";
const thickness = 0.2;

function coin(look: Look) {
  const group = new Group();
  const body = solid(
    new CylinderGeometry(0.82, 0.82, thickness, 64),
    paint(gold, 0.32, 0.45),
  );
  group.add(body);
  for (const side of [1, -1]) {
    const rim = solid(
      new TorusGeometry(0.74, 0.05, 12, 64),
      paint(deepGold, 0.35, 0.5),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = (side * thickness) / 2;
    const sign = sticker(
      1,
      1,
      drawing(256, 256, (pen) => {
        pen.fillStyle = "#7a4a00";
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        pen.font = `800 190px ${look.font}`;
        pen.fillText("৳", 128, 138);
      }),
    );
    sign.rotation.x = (-side * Math.PI) / 2;
    sign.position.y = side * (thickness / 2 + 0.006);
    group.add(rim, sign);
  }
  return group;
}

export function makeCoins(look: Look): Model {
  const piles = [
    { x: -1.25, z: -0.1, size: 5 },
    { x: 0.55, z: -0.75, size: 3 },
  ].map(({ x, z, size }) => {
    const pile = new Group();
    for (let index = 0; index < size; index += 1) {
      const one = coin(look);
      one.position.set(
        Math.sin(index * 2.4) * 0.05,
        thickness / 2 + index * (thickness + 0.05),
        Math.cos(index * 1.7) * 0.05,
      );
      one.rotation.y = index * 0.7;
      pile.add(one);
    }
    pile.position.set(x, 0, z);
    return pile;
  });

  const spin = coin(look);
  spin.rotation.x = Math.PI / 2;
  const flying = new Group();
  flying.add(spin);
  flying.position.set(1.25, 1.55, 0.75);

  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(...piles, flying, floor);
  root.rotation.y = -0.12;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 4, 8.2);
  camera.lookAt(0, 0.95, 0);

  return {
    root,
    camera,
    roomNeeded: 1.15,
    enter: (timeline) => {
      piles.forEach(({ children }, pile) => {
        timeline.from(
          children.map(({ position }) => position),
          { y: 5.5, duration: 0.5, stagger: 0.09, ease: "power2.in" },
          pile * 0.2,
        );
      });
      timeline
        .from(flying.position, { y: 5.5, duration: 0.9, ease: "back.out(1.3)" }, 0.6)
        .from(flying.rotation, { y: -7, duration: 1.2 }, 0.6);
    },
    idle: (timeline) => {
      timeline
        .to(
          flying.rotation,
          { y: Math.PI * 2, duration: 3.4, ease: "none", repeat: -1 },
          0,
        )
        .to(
          flying.position,
          { y: 1.95, duration: 1.7, ease: "sine.inOut", repeat: -1, yoyo: true },
          0,
        );
    },
  };
}
