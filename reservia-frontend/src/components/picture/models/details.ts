import { Group, PerspectiveCamera } from "three";
import {
  block,
  drawing,
  paint,
  shade,
  sticker,
  type Look,
  type Model,
} from "../kit";

const icons = [
  [
    "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2",
    "M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0",
  ],
  [
    "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7",
  ],
  [
    "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z",
    "M12 18h.01",
  ],
];

function drawIcon(paths: string[], color: string) {
  return drawing(256, 256, (pen) => {
    pen.scale(256 / 24, 256 / 24);
    pen.strokeStyle = color;
    pen.lineWidth = 2;
    pen.lineCap = "round";
    pen.lineJoin = "round";
    for (const path of paths) pen.stroke(new Path2D(path));
  });
}

export function makeKeys(look: Look): Model {
  const colors = [
    [look.brand, look.onBrand],
    look.isDark ? [look.ink, look.surface] : [look.surface, look.ink],
    [look.accent, look.onAccent],
  ];
  const lifts = [0.34, 0, 0.17];

  const plate = block(4.5, 0.2, 1.9, 0.1, paint(look.taken, 0.6));
  plate.position.y = -0.1;
  const caps = icons.map((paths, index) => {
    const [color, ink] = colors[index];
    const cap = new Group();
    const body = block(1.16, 0.42, 1.16, 0.12, paint(color, 0.45));
    body.position.y = 0.21;
    const icon = sticker(0.62, 0.62, drawIcon(paths, ink));
    icon.rotation.x = -Math.PI / 2;
    icon.position.y = 0.425;
    cap.add(body, icon);
    cap.position.set((index - 1) * 1.36, lifts[index], 0);
    return cap;
  });

  const floor = shade(14, look);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.2;
  const root = new Group();
  root.add(plate, ...caps, floor);
  root.rotation.y = 0.42;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 4.9, 6.2);
  camera.lookAt(0, 0.1, 0);

  return {
    root,
    camera,
    enter: (timeline) => {
      timeline.from(root.rotation, { y: -0.7, duration: 1.4 }, 0);
      caps.forEach((cap, index) => {
        timeline
          .from(cap.position, { y: 3.4, duration: 0.8 }, 0.1 + index * 0.25)
          .from(cap.rotation, { x: -1.6, duration: 0.8 }, 0.1 + index * 0.25)
          .from(
            cap.scale,
            { x: 0.01, y: 0.01, z: 0.01, duration: 0.3 },
            0.1 + index * 0.25,
          );
      });
    },
    wake: (timeline) => {
      caps.forEach((cap, index) => {
        timeline.to(
          cap.position,
          { y: lifts[2 - index], duration: 0.4, ease: "back.out(2)" },
          index * 0.06,
        );
      });
    },
  };
}
