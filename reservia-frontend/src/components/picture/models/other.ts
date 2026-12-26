import {
  ExtrudeGeometry,
  Group,
  Mesh,
  PerspectiveCamera,
  Shape,
  ShapeGeometry,
} from "three";
import {
  coal,
  drawing,
  paint,
  shade,
  solid,
  white,
  type Look,
  type Model,
} from "../kit";

const width = 3.2;
const height = 1.6;
const corner = 0.18;
const notch = 0.17;
const tear = 0.72;
const thickness = 0.1;

function outline() {
  const x = width / 2;
  const y = height / 2;
  const shape = new Shape();
  shape.moveTo(-x + corner, -y);
  shape.lineTo(tear - notch, -y);
  shape.absarc(tear, -y, notch, Math.PI, 0, true);
  shape.lineTo(x - corner, -y);
  shape.absarc(x - corner, -y + corner, corner, -Math.PI / 2, 0, false);
  shape.absarc(x - corner, y - corner, corner, 0, Math.PI / 2, false);
  shape.lineTo(tear + notch, y);
  shape.absarc(tear, y, notch, 0, Math.PI, true);
  shape.absarc(-x + corner, y - corner, corner, Math.PI / 2, Math.PI, false);
  shape.absarc(
    -x + corner,
    -y + corner,
    corner,
    Math.PI,
    Math.PI * 1.5,
    false,
  );
  return shape;
}

function print(look: Look, seat: string, paper: string, ink: string) {
  return drawing(1024, 512, (pen) => {
    pen.fillStyle = paper;
    pen.fillRect(0, 0, 1024, 512);
    pen.fillStyle = ink;
    pen.font = `800 104px ${look.font}`;
    pen.fillText("Every seat,", 76, 196);
    pen.fillText("a story.", 76, 306);
    pen.font = `600 40px ${look.font}`;
    pen.globalAlpha = 0.75;
    pen.fillText("Reservia", 78, 424);
    pen.globalAlpha = 1;
    pen.strokeStyle = ink;
    pen.lineWidth = 6;
    pen.setLineDash([18, 16]);
    const line = (tear / width + 0.5) * 1024;
    pen.beginPath();
    pen.moveTo(line, 70);
    pen.lineTo(line, 442);
    pen.stroke();
    pen.textAlign = "center";
    pen.font = `800 116px ${look.font}`;
    pen.fillText(seat, (line + 1024) / 2, 300);
  });
}

export function makeTicket(
  look: Look,
  seat: string,
  paper: string,
  ink: string,
) {
  const shape = outline();
  const body = solid(
    new ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: false,
      curveSegments: 20,
    }).translate(0, 0, -thickness / 2),
    paint(paper, 0.5),
  );
  const group = new Group();
  group.add(body);
  for (const side of [1, -1]) {
    const geometry = new ShapeGeometry(shape, 20);
    const { uv } = geometry.attributes;
    for (let index = 0; index < uv.count; index += 1) {
      uv.setXY(
        index,
        uv.getX(index) / width + 0.5,
        uv.getY(index) / height + 0.5,
      );
    }
    const material = paint(white, 0.5);
    material.map = print(look, seat, paper, ink);
    const face = new Mesh(geometry, material);
    face.receiveShadow = true;
    face.position.z = side * (thickness / 2 + 0.002);
    if (side < 0) face.rotation.y = Math.PI;
    group.add(face);
  }
  return group;
}

export function makeOther(look: Look): Model {
  const front = makeTicket(look, "C7", look.brand, look.onBrand);
  front.position.set(-0.12, -0.35, 0.35);
  front.rotation.z = -0.12;
  const back = makeTicket(look, "C8", white, coal);
  back.position.set(0.25, 0.55, -0.35);
  back.rotation.z = 0.16;
  const pair = new Group();
  pair.add(front, back);
  const wall = shade(16, look);
  wall.position.z = -1.3;
  const root = new Group();
  root.add(pair, wall);
  pair.rotation.y = -0.35;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 0.2, 8.2);
  camera.lookAt(0, 0.08, 0);

  return {
    root,
    camera,
    roomNeeded: 1.15,
    enter: (timeline) => {
      timeline
        .from(pair.rotation, { y: -Math.PI * 2, duration: 1.4 }, 0)
        .from(pair.position, { y: 3.4, duration: 0.9, ease: "power3.out" }, 0)
        .from(back.rotation, { z: -0.12, duration: 0.8 }, 0.7);
    },
    idle: (timeline) => {
      const sway = { ease: "sine.inOut", repeat: -1, yoyo: true };
      timeline
        .to(pair.rotation, { y: 0.4, duration: 3, ...sway }, 0)
        .to(front.position, { y: -0.2, duration: 1.7, ...sway }, 0)
        .to(back.position, { y: 0.4, duration: 2.1, ...sway }, 0);
    },
    wake: (timeline) => {
      timeline
        .to(front.rotation, { z: -0.3, duration: 0.35, ease: "back.out(2)" })
        .to(back.rotation, { z: 0.38, duration: 0.35, ease: "back.out(2)" }, 0);
    },
  };
}
