import { Group, PerspectiveCamera } from "three";
import {
  block,
  coal,
  drawing,
  paint,
  rod,
  shade,
  sticker,
  white,
  type Look,
  type Model,
} from "../kit";

const width = 3;

function stripes(color: string) {
  return drawing(960, 128, (pen) => {
    pen.fillStyle = coal;
    pen.fillRect(0, 0, 960, 128);
    pen.fillStyle = color;
    for (let x = -128; x < 960; x += 192) {
      pen.beginPath();
      pen.moveTo(x, 128);
      pen.lineTo(x + 96, 128);
      pen.lineTo(x + 192, 0);
      pen.lineTo(x + 96, 0);
      pen.fill();
    }
  });
}

function writing(look: Look) {
  return drawing(960, 512, (pen) => {
    pen.fillStyle = white;
    pen.font = `800 116px ${look.font}`;
    pen.fillText("Take 1", 60, 170);
    pen.globalAlpha = 0.45;
    pen.fillRect(60, 232, 840, 6);
    pen.fillRect(480, 232, 6, 220);
    pen.globalAlpha = 1;
    pen.font = `600 52px ${look.font}`;
    pen.fillText("Row C", 60, 330);
    pen.fillText("Seat 7", 540, 330);
    pen.fillStyle = look.brand;
    pen.beginPath();
    pen.roundRect(60, 380, 340, 56, 28);
    pen.roundRect(540, 380, 200, 56, 28);
    pen.fill();
  });
}

function bar(color: string) {
  const group = new Group();
  const wood = block(width, 0.4, 0.16, 0.04, paint(coal, 0.6));
  const front = sticker(width - 0.04, 0.36, stripes(color));
  front.position.z = 0.082;
  group.add(wood, front);
  group.children.forEach(({ position }) => {
    position.x = width / 2;
  });
  return group;
}

export function makeClapper(look: Look) {
  const board = block(width, 1.75, 0.16, 0.06, paint(coal, 0.6));
  board.position.y = 0.88;
  const words = sticker(width - 0.1, 1.6, writing(look));
  words.position.set(0, 0.85, 0.084);
  const low = bar(white);
  low.position.set(-width / 2, 1.96, 0);
  const arm = bar(white);
  arm.position.set(-width / 2, 2.38, 0);
  arm.rotation.z = 0.42;
  const pin = rod(0.12, 0.24, paint(look.brand, 0.35));
  pin.rotation.x = Math.PI / 2;
  pin.position.set(-width / 2 + 0.16, 2.17, 0);
  const group = new Group();
  group.add(board, words, low, arm, pin);
  return { group, arm };
}

export function makeMovie(look: Look): Model {
  const { group: clapper, arm } = makeClapper(look);
  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(clapper, floor);
  clapper.rotation.set(-0.08, -0.45, 0);

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 2.5, 8.6);
  camera.lookAt(0, 1.5, 0);

  return {
    root,
    camera,
    roomNeeded: 1.1,
    enter: (timeline) => {
      timeline
        .from(clapper.position, { y: 4.4, duration: 0.8, ease: "bounce.out" }, 0)
        .from(clapper.rotation, { y: -3.5, duration: 1 }, 0);
    },
    idle: (timeline) => {
      const take = { repeat: -1, repeatDelay: 2.6 };
      timeline
        .to(
          clapper.rotation,
          { y: 0.1, duration: 3.2, ease: "sine.inOut", repeat: -1, yoyo: true },
          0,
        )
        .to(
          arm.rotation,
          {
            keyframes: [
              { z: 0.62, duration: 0.45, ease: "power2.out" },
              { z: 0, duration: 0.12, ease: "power3.in" },
              { z: 0.05, duration: 0.08 },
              { z: 0, duration: 0.08 },
              { z: 0.42, duration: 0.7, delay: 0.5, ease: "power2.inOut" },
            ],
            ...take,
          },
          0.6,
        );
    },
    wake: (timeline) => {
      timeline
        .to(root.rotation, { x: 0.08, duration: 0.25, ease: "power2.out" })
        .to(
          root.scale,
          { x: 1.07, y: 1.07, z: 1.07, duration: 0.35, ease: "back.out(2.5)" },
          0,
        );
    },
  };
}
