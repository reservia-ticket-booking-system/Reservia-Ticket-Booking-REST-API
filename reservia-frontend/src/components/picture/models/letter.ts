import {
  ExtrudeGeometry,
  Group,
  PerspectiveCamera,
  Shape,
  type Vector2Tuple,
} from "three";
import {
  block,
  drawing,
  paint,
  shade,
  solid,
  sticker,
  white,
  type Look,
  type Model,
} from "../kit";

const width = 2.9;
const height = 1.8;

function panel(corners: Vector2Tuple[], color: string) {
  const shape = new Shape();
  corners.forEach(([x, y], index) =>
    index ? shape.lineTo(x, y) : shape.moveTo(x, y),
  );
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.01,
    bevelSegments: 2,
  });
  return solid(geometry, paint(color, 0.55));
}

function writing(look: Look) {
  return drawing(800, 480, (pen) => {
    pen.fillStyle = look.brand;
    pen.font = `800 92px ${look.font}`;
    pen.fillText("Hello,", 60, 130);
    pen.fillStyle = "#b9b4a8";
    [560, 640, 420].forEach((long, index) => {
      pen.beginPath();
      pen.roundRect(60, 200 + index * 74, long, 26, 13);
      pen.fill();
    });
  });
}

export function makeLetter(look: Look): Model {
  const x = width / 2;
  const back = block(width, height, 0.05, 0.02, paint(look.brand, 0.55));
  back.position.y = height / 2;
  const pocket = panel(
    [
      [-x, 0],
      [x, 0],
      [x, height],
      [0, height * 0.42],
      [-x, height],
    ],
    look.brand,
  );
  pocket.position.z = 0.16;
  const seam = panel(
    [
      [-x, 0],
      [x, 0],
      [0, height * 0.6],
    ],
    look.isDark ? "#ff8a65" : "#e0562a",
  );
  seam.position.z = 0.19;

  const paper = block(width - 0.3, height - 0.2, 0.03, 0.012, paint(white, 0.7));
  const words = sticker(width - 0.5, height - 0.4, writing(look));
  words.position.z = 0.018;
  const letter = new Group();
  letter.add(paper, words);
  letter.position.set(0, height * 0.98, 0.09);

  const flap = panel(
    [
      [-x, 0],
      [x, 0],
      [0, -height * 0.62],
    ],
    look.brand,
  );
  const hinge = new Group();
  hinge.add(flap);
  hinge.position.set(0, height, -0.01);
  hinge.rotation.x = Math.PI * 0.96;

  const mail = new Group();
  mail.add(back, pocket, seam, letter, hinge);
  mail.position.y = 0.35;
  mail.rotation.set(-0.1, -0.42, 0);
  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(mail, floor);

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 2.6, 9);
  camera.lookAt(0, 1.65, 0);

  return {
    root,
    camera,
    roomNeeded: 1.1,
    enter: (timeline) => {
      timeline
        .from(mail.position, { x: -7, y: 2.6, duration: 1, ease: "power3.out" }, 0)
        .from(mail.rotation, { y: 2.6, z: 0.5, duration: 1.1 }, 0)
        .from(hinge.rotation, { x: 0.06, duration: 0.6 }, 0.9)
        .from(
          letter.position,
          { y: height / 2, duration: 0.8, ease: "back.out(1.6)" },
          1.3,
        );
    },
    idle: (timeline) => {
      const sway = { repeat: -1, yoyo: true, ease: "sine.inOut" };
      timeline
        .to(mail.position, { y: 0.6, duration: 1.9, ...sway }, 0)
        .to(mail.rotation, { y: 0.2, duration: 3, ...sway }, 0)
        .to(letter.position, { y: height * 1.18, duration: 2.4, ...sway }, 0);
    },
  };
}
