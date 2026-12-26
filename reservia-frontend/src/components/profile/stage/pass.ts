import {
  BoxGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Path,
  PerspectiveCamera,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  type CanvasTexture,
} from "three";
import { initials } from "@/lib/user";
import {
  block,
  drawing,
  paint,
  shade,
  solid,
  type Look,
  type Model,
  type Person,
} from "./kit";

const width = 2.2;
const height = 3.1;
const corner = 0.17;
const notch = 0.12;
const tear = -0.32;
const thickness = 0.07;
const scale = 320;
const hook = 5;

function outline() {
  const x = width / 2;
  const y = height / 2;
  const shape = new Shape();
  shape.moveTo(-x + corner, -y);
  shape.lineTo(x - corner, -y);
  shape.absarc(x - corner, -y + corner, corner, -Math.PI / 2, 0, false);
  shape.lineTo(x, tear - notch);
  shape.absarc(x, tear, notch, -Math.PI / 2, Math.PI / 2, true);
  shape.lineTo(x, y - corner);
  shape.absarc(x - corner, y - corner, corner, 0, Math.PI / 2, false);
  shape.lineTo(-x + corner, y);
  shape.absarc(-x + corner, y - corner, corner, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, tear + notch);
  shape.absarc(-x, tear, notch, Math.PI / 2, -Math.PI / 2, true);
  shape.lineTo(-x, -y + corner);
  shape.absarc(-x + corner, -y + corner, corner, Math.PI, Math.PI * 1.5, false);

  const hole = new Path();
  const top = y - 0.2;
  hole.moveTo(-0.2, top - 0.05);
  hole.absarc(0.2, top, 0.05, -Math.PI / 2, Math.PI / 2, false);
  hole.absarc(-0.2, top, 0.05, Math.PI / 2, Math.PI * 1.5, false);
  shape.holes.push(hole);
  return shape;
}

function face(shape: Shape, texture: CanvasTexture) {
  const geometry = new ShapeGeometry(shape, 24);
  const uv = geometry.attributes.uv;
  for (let index = 0; index < uv.count; index += 1) {
    uv.setXY(
      index,
      uv.getX(index) / width + 0.5,
      uv.getY(index) / height + 0.5,
    );
  }
  const material = paint("#ffffff", 0.55);
  material.map = texture;
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

function wrap(pen: CanvasRenderingContext2D, text: string, room: number) {
  const lines: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const last = lines.at(-1);
    if (last && pen.measureText(`${last} ${word}`).width <= room) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

function shorten(pen: CanvasRenderingContext2D, text: string, room: number) {
  if (pen.measureText(text).width <= room) return text;
  const letters = [...text];
  while (letters.length > 1) {
    letters.pop();
    const short = `${letters.join("").trimEnd()}…`;
    if (pen.measureText(short).width <= room) return short;
  }
  return text;
}

function drawFront(look: Look, { name, role }: Person) {
  const w = width * scale;
  const h = height * scale;
  const line = (height / 2 - tear) * scale;
  const side = 54;

  return drawing(w, h, (pen) => {
    pen.fillStyle = look.surface;
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = look.brand;
    pen.fillRect(0, 0, w, line);

    pen.fillStyle = look.onBrand;
    pen.globalAlpha = 0.14;
    for (let row = 0; row < 4; row += 1) {
      for (let seat = 0; seat < 6; seat += 1) {
        pen.beginPath();
        pen.roundRect(side + seat * 101, 132 + row * 108, 78, 78, 18);
        pen.fill();
      }
    }
    pen.globalAlpha = 1;

    const letters = initials(name);
    pen.textBaseline = "alphabetic";
    pen.font = `800 330px ${look.font}`;
    const size = Math.min(
      330,
      (330 * (w - side * 2)) / pen.measureText(letters).width,
    );
    pen.font = `800 ${size}px ${look.font}`;
    pen.fillText(letters, side - 8, line - 62);

    pen.strokeStyle = look.line;
    pen.lineWidth = 5;
    pen.setLineDash([16, 14]);
    pen.beginPath();
    pen.moveTo(side, line + 3);
    pen.lineTo(w - side, line + 3);
    pen.stroke();

    pen.fillStyle = look.ink;
    pen.font = `700 66px ${look.font}`;
    const lines = wrap(pen, name, w - side * 2);
    const shown =
      lines.length > 2 ? [lines[0], lines.slice(1).join(" ")] : lines;
    shown.forEach((text, index) => {
      pen.fillText(
        shorten(pen, text, w - side * 2),
        side,
        line + 104 + index * 74,
      );
    });

    pen.fillStyle = look.muted;
    pen.font = `600 38px ${look.font}`;
    pen.fillText(role, side, h - 52);
    pen.textAlign = "right";
    pen.fillText("Reservia", w - side, h - 52);
  });
}

function drawBack(look: Look) {
  const w = width * scale;
  const h = height * scale;
  return drawing(w, h, (pen) => {
    pen.fillStyle = look.accent;
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = look.onAccent;
    pen.font = `800 118px ${look.font}`;
    ["Every", "seat,", "a story."].forEach((text, index) => {
      pen.fillText(text, 56, 290 + index * 122);
    });
    pen.font = `600 38px ${look.font}`;
    pen.fillText("Reservia", 56, h - 52);
  });
}

export function makePass(look: Look, person: Person): Model {
  const shape = outline();
  const body = new ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 24,
  });
  body.translate(0, 0, -thickness / 2);

  const card = new Group();
  const front = face(shape, drawFront(look, person));
  front.position.z = thickness / 2 + 0.002;
  const back = face(shape, drawBack(look));
  back.position.z = -thickness / 2 - 0.002;
  back.rotation.y = Math.PI;
  card.add(solid(body, paint(look.brand, 0.5)), front, back);

  const metal = paint("#d9dce2", 0.25, 1);
  const ring = solid(new TorusGeometry(0.17, 0.028, 16, 40), metal);
  ring.rotation.y = Math.PI / 2;
  ring.position.y = height / 2 - 0.06;
  const clip = block(0.3, 0.2, 0.1, 0.04, metal);
  clip.position.y = height / 2 + 0.2;
  const strap = solid(
    new BoxGeometry(0.24, hook, 0.025),
    paint(look.accent, 0.8),
  );
  strap.position.y = height / 2 + 0.28 + hook / 2;

  const turn = new Group();
  turn.add(card, ring);
  const swing = new Group();
  swing.position.y = hook;
  const hanging = new Group();
  hanging.position.y = -hook;
  hanging.add(turn, clip, strap);
  swing.add(hanging);

  const wall = shade(16, look);
  wall.position.z = -0.45;
  const root = new Group();
  root.add(swing, wall);
  turn.rotation.y = -0.32;

  const camera = new PerspectiveCamera(30, 1, 1, 30);
  camera.position.set(0, 0.2, 9);
  camera.lookAt(0, 0.2, 0);

  return {
    root,
    camera,
    arrive: (timeline) => {
      timeline
        .from(swing.position, {
          y: hook + 5,
          duration: 0.9,
          ease: "power3.out",
        })
        .from(
          turn.rotation,
          { y: -Math.PI * 2 - 0.32, duration: 1.7, ease: "power3.out" },
          0,
        )
        .fromTo(
          swing.rotation,
          { z: 0.16 },
          { z: 0, duration: 2.6, ease: "elastic.out(1, 0.22)" },
          0.25,
        );
    },
    leave: (timeline) => {
      timeline
        .to(card.rotation, { y: Math.PI }, 0)
        .to(hanging.position, { y: -hook + 0.5 }, 0);
    },
    wake: (timeline) => {
      timeline.to(card.scale, { x: 1.04, y: 1.04, z: 1.04, duration: 0.3 });
    },
  };
}
