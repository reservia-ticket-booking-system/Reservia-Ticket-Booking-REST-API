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

const heights = [0.45, 0.8, 0.62, 1.15];

export function makeBoard(look: Look) {
  const rail = rod(0.09, 3.3, paint(coal, 0.5));
  rail.rotation.z = Math.PI / 2;
  rail.position.y = 3.1;
  const sheet = block(3, 1.9, 0.07, 0.03, paint(white, 0.6));
  sheet.position.y = 2.1;
  const weight = block(3.04, 0.1, 0.1, 0.04, paint(coal, 0.5));
  weight.position.y = 1.13;
  const group = new Group();
  group.add(rail, sheet, weight);

  const pole = rod(0.055, 1.2, paint(coal, 0.5));
  pole.position.set(0, 0.62, -0.05);
  group.add(pole);
  for (const turn of [0, 2.1, 4.2]) {
    const leg = rod(0.045, 1.05, paint(coal, 0.5));
    leg.position.set(Math.sin(turn) * 0.4, 0.28, Math.cos(turn) * 0.4 - 0.05);
    leg.rotation.set(-Math.cos(turn) * 0.95, 0, Math.sin(turn) * 0.95);
    group.add(leg);
  }

  const bars = heights.map((height, index) => {
    const bar = block(
      0.42,
      1,
      0.24,
      0.05,
      paint(index === 3 ? look.brand : look.accent, 0.4),
    );
    bar.position.y = 0.5;
    const grow = new Group();
    grow.add(bar);
    grow.scale.y = height;
    grow.position.set(-0.95 + index * 0.63, 1.34, 0.17);
    return grow;
  });
  group.add(...bars);
  return { group, bars };
}

export function makeSeminar(look: Look): Model {
  const { group: board, bars } = makeBoard(look);
  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(board, floor);
  board.rotation.y = 0.42;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 2.5, 9.2);
  camera.lookAt(0, 1.68, 0);

  return {
    root,
    camera,
    roomNeeded: 1.1,
    enter: (timeline) => {
      timeline
        .from(board.rotation, { y: 3.3, duration: 1 }, 0)
        .from(board.position, { y: -3.6, duration: 0.8 }, 0)
        .from(
          bars.map(({ scale }) => scale),
          { y: 0.02, duration: 0.6, stagger: 0.1, ease: "back.out(1.8)" },
          0.6,
        );
    },
    idle: (timeline) => {
      bars.forEach(({ scale }, index) => {
        timeline.to(
          scale,
          {
            y: heights[(index + 2) % 4],
            duration: 1.6,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            repeatDelay: 0.5,
          },
          index * 0.18,
        );
      });
      timeline.to(
        board.rotation,
        { y: 0.1, duration: 3.6, ease: "sine.inOut", repeat: -1, yoyo: true },
        0,
      );
    },
    wake: (timeline) => {
      timeline.to(root.scale, {
        x: 1.07,
        y: 1.07,
        z: 1.07,
        duration: 0.35,
        ease: "back.out(2.5)",
      });
    },
  };
}
