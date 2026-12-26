import { Color, Group, PerspectiveCamera } from "three";
import {
  block,
  drawing,
  paint,
  shade,
  sticker,
  type Look,
  type Model,
} from "../kit";

function drawScreen(
  width: number,
  height: number,
  columns: number,
  rows: number,
  look: Look,
) {
  return drawing(width, height, (pen) => {
    pen.fillStyle = look.brand;
    pen.fillRect(0, 0, width, height);
    const gap = Math.min(width / (columns + 1.4), height / (rows + 1.4));
    const left = (width - gap * columns) / 2;
    const top = (height - gap * rows) / 2;
    pen.fillStyle = look.onBrand;
    for (let row = 0; row < rows; row += 1) {
      for (let seat = 0; seat < columns; seat += 1) {
        pen.globalAlpha = (row * 5 + seat * 3) % 7 === 0 ? 1 : 0.3;
        pen.beginPath();
        pen.roundRect(
          left + seat * gap + gap * 0.12,
          top + row * gap + gap * 0.12,
          gap * 0.76,
          gap * 0.76,
          gap * 0.2,
        );
        pen.fill();
      }
    }
  });
}

export function makeDevices(look: Look): Model {
  const shell = () => paint("#c9cdd4", 0.35, 0.7);
  const dark = () => paint("#1b1d22", 0.5);

  const base = block(3.1, 0.14, 2, 0.06, shell());
  base.position.y = 0.07;
  const keys = block(2.6, 0.03, 0.95, 0.012, dark());
  keys.position.set(0, 0.145, -0.3);
  const pad = block(0.95, 0.02, 0.5, 0.008, paint("#aeb2ba", 0.4, 0.6));
  pad.position.set(0, 0.142, 0.6);

  const cover = block(3.1, 2, 0.09, 0.04, shell());
  cover.position.y = 1;
  const rim = block(2.96, 1.86, 0.02, 0.008, dark());
  rim.position.set(0, 1, 0.045);
  const screen = sticker(2.8, 1.7, drawScreen(1120, 680, 8, 4, look));
  screen.position.set(0, 1, 0.058);
  const lid = new Group();
  lid.add(cover, rim, screen);
  lid.position.set(0, 0.15, -0.98);
  lid.rotation.x = -0.28;
  const laptop = new Group();
  laptop.add(base, keys, pad, lid);
  laptop.position.x = -0.62;

  const shellOfPhone = block(0.94, 1.86, 0.12, 0.055, dark());
  const phoneScreen = sticker(0.82, 1.72, drawScreen(410, 860, 3, 6, look));
  phoneScreen.position.z = 0.063;
  const phone = new Group();
  phone.add(shellOfPhone, phoneScreen);
  phone.position.set(1.75, 0.96, 0.72);
  phone.rotation.set(-0.2, -0.3, 0);

  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(laptop, phone, floor);
  root.rotation.y = 0.28;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 3, 7.4);
  camera.lookAt(0, 0.86, 0);

  const off = new Color(0.12, 0.12, 0.14);

  return {
    root,
    camera,
    enter: (timeline) => {
      timeline
        .from(root.rotation, { y: -0.9, duration: 1 }, 0)
        .from(lid.rotation, { x: Math.PI / 2, duration: 0.8 }, 0.1)
        .from(phone.position, { y: 4.2, duration: 0.6 }, 0.35)
        .from(phone.rotation, { y: -3.4, duration: 0.6 }, 0.35);
    },
    wake: (timeline) => {
      timeline.to([screen.material.color, phoneScreen.material.color], {
        r: off.r,
        g: off.g,
        b: off.b,
        duration: 0.4,
        ease: "power2.out",
      });
    },
  };
}
