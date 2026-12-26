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

const angles = [0.34, 0.16, -0.05];

function page(look: Look, title: string) {
  return drawing(560, 760, (pen) => {
    pen.fillStyle = coal;
    pen.font = `800 74px ${look.font}`;
    pen.fillText(title, 54, 120);
    pen.fillStyle = "#c4bfb3";
    for (let line = 0; line < 7; line += 1) {
      pen.beginPath();
      pen.roundRect(54, 178 + line * 58, line % 3 === 2 ? 270 : 450, 20, 10);
      pen.fill();
    }
  });
}

function seal(look: Look) {
  return drawing(256, 256, (pen) => {
    pen.strokeStyle = look.brand;
    pen.fillStyle = look.brand;
    pen.lineWidth = 14;
    pen.beginPath();
    pen.arc(128, 128, 112, 0, Math.PI * 2);
    pen.stroke();
    pen.lineWidth = 22;
    pen.lineCap = "round";
    pen.lineJoin = "round";
    pen.beginPath();
    pen.moveTo(76, 132);
    pen.lineTo(114, 168);
    pen.lineTo(182, 92);
    pen.stroke();
  });
}

export function makePapers(look: Look): Model {
  const sheets = angles.map((angle, index) => {
    const sheet = new Group();
    const paper = block(2, 0.03, 2.7, 0.012, paint(white, 0.75));
    const text = sticker(1.96, 2.66, page(look, "Terms"));
    text.rotation.x = -Math.PI / 2;
    text.position.y = 0.017;
    sheet.add(paper, text);
    sheet.position.set(0.12 - index * 0.1, 0.03 + index * 0.05, 0);
    sheet.rotation.y = angle;
    return sheet;
  });

  const mark = sticker(0.72, 0.72, seal(look));
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(0.5, 0.16, 0.85);
  const handle = rod(0.2, 0.62, paint(look.brand, 0.35), 0.13);
  handle.position.y = 0.62;
  const knob = rod(0.27, 0.22, paint(look.brand, 0.35), 0.24);
  knob.position.y = 1.02;
  const plate = rod(0.4, 0.2, paint(coal, 0.5));
  plate.position.y = 0.1;
  const stamp = new Group();
  stamp.add(plate, handle, knob);
  stamp.position.set(0.95, 1.35, 0.55);
  stamp.rotation.z = -0.22;

  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const table = new Group();
  table.add(...sheets, mark, stamp);
  table.rotation.y = -0.35;
  const root = new Group();
  root.add(table, floor);

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 6, 7);
  camera.lookAt(0, 0.45, 0);

  const press = {
    keyframes: [
      { x: 0.5, y: 0.85, z: 0.85, duration: 0.55, ease: "power2.inOut" },
      { y: 0.17, duration: 0.14, ease: "power3.in" },
      { y: 0.17, duration: 0.18 },
      { x: 0.95, y: 1.35, z: 0.55, duration: 0.7, ease: "power2.out" },
    ],
  };
  const upright = {
    keyframes: [
      { z: 0, duration: 0.55, ease: "power2.inOut" },
      { z: 0, duration: 0.32 },
      { z: -0.22, duration: 0.7, ease: "power2.out" },
    ],
  };

  return {
    root,
    camera,
    roomNeeded: 1.1,
    enter: (timeline) => {
      sheets.forEach(({ position, rotation }, index) => {
        timeline
          .from(position, { x: -6, y: 1.6, duration: 0.7 }, index * 0.14)
          .from(rotation, { y: 2.4, duration: 0.8 }, index * 0.14);
      });
      timeline
        .from(stamp.position, { y: 5, duration: 0.6 }, 0.5)
        .to(stamp.position, press, 1.1)
        .to(stamp.rotation, upright, 1.1)
        .from(
          mark.scale,
          { x: 0.001, y: 0.001, duration: 0.12, ease: "none" },
          1.7,
        );
    },
    idle: (timeline) => {
      const sway = { repeat: -1, yoyo: true, ease: "sine.inOut" };
      timeline
        .to(stamp.position, { ...press, repeat: -1, repeatDelay: 3 }, 2.6)
        .to(stamp.rotation, { ...upright, repeat: -1, repeatDelay: 3 }, 2.6)
        .to(table.rotation, { y: 0.05, duration: 4, ...sway }, 0);
    },
  };
}
