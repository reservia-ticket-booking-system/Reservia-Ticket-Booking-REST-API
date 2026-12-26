import {
  ConeGeometry,
  Group,
  PerspectiveCamera,
  SphereGeometry,
  TorusGeometry,
} from "three";
import {
  drawing,
  paint,
  rod,
  shade,
  solid,
  sticker,
  type Look,
  type Model,
} from "../kit";

const lostWay = [2.4, 1.1, 4.6, 3.2, 6.9, 5.2, 0.6];

function dial(look: Look) {
  return drawing(768, 768, (pen) => {
    pen.translate(384, 384);
    pen.fillStyle = look.ink;
    pen.strokeStyle = look.ink;
    for (let step = 0; step < 48; step += 1) {
      const isLong = step % 4 === 0;
      pen.save();
      pen.rotate((step / 48) * Math.PI * 2);
      pen.globalAlpha = isLong ? 0.9 : 0.35;
      pen.fillRect(-4, -354, 8, isLong ? 46 : 26);
      pen.restore();
    }
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = `800 108px ${look.font}`;
    ["N", "E", "S", "W"].forEach((letter, index) => {
      const angle = (index * Math.PI) / 2;
      pen.fillStyle = index ? look.ink : look.brand;
      pen.fillText(letter, Math.sin(angle) * 244, -Math.cos(angle) * 244 + 8);
    });
  });
}

export function makeCompass(look: Look): Model {
  const shell = rod(1.62, 0.42, paint(look.brand, 0.35));
  shell.position.y = 0.21;
  const plate = rod(1.46, 0.04, paint(look.surface, 0.7));
  plate.position.y = 0.43;
  const face = sticker(2.86, 2.86, dial(look));
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.455;
  const rim = solid(
    new TorusGeometry(1.54, 0.1, 20, 72),
    paint("#c9cdd4", 0.22, 1),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.46;
  const loop = solid(
    new TorusGeometry(0.3, 0.07, 16, 40),
    paint("#c9cdd4", 0.22, 1),
  );
  loop.rotation.x = Math.PI / 2;
  loop.position.set(0, 0.22, -1.88);

  const needle = new Group();
  [look.brand, look.muted].forEach((color, index) => {
    const half = solid(new ConeGeometry(0.17, 1.1, 4), paint(color, 0.4));
    half.scale.z = 0.4;
    half.rotation.x = index ? Math.PI / 2 : -Math.PI / 2;
    half.position.z = index ? 0.55 : -0.55;
    needle.add(half);
  });
  const pin = solid(
    new SphereGeometry(0.13, 24, 16),
    paint("#c9cdd4", 0.22, 1),
  );
  pin.position.y = 0.06;
  needle.add(pin);
  needle.position.y = 0.62;
  needle.rotation.y = lostWay.at(-1) ?? 0;

  const compass = new Group();
  compass.add(shell, plate, face, rim, loop, needle);
  compass.rotation.set(0.12, 0, -0.06);
  compass.position.y = 0.25;
  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(compass, floor);

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 6.6, 6.4);
  camera.lookAt(0, 0.3, 0.1);

  return {
    root,
    camera,
    roomNeeded: 1,
    enter: (timeline) => {
      timeline
        .from(compass.position, { y: 4.6, duration: 0.8, ease: "bounce.out" }, 0)
        .from(compass.rotation, { y: 3, duration: 1 }, 0)
        .from(needle.rotation, { y: -16, duration: 1.8, ease: "power3.out" }, 0);
    },
    idle: (timeline) => {
      timeline
        .to(needle.rotation, {
          keyframes: lostWay.map((y) => ({
            y,
            duration: 1.3,
            delay: 0.35,
            ease: "elastic.out(1, 0.45)",
          })),
          repeat: -1,
        })
        .to(
          compass.rotation,
          { z: 0.08, duration: 2.4, ease: "sine.inOut", repeat: -1, yoyo: true },
          0,
        );
    },
  };
}
