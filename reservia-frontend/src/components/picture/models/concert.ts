import {
  CylinderGeometry,
  Group,
  PerspectiveCamera,
  SphereGeometry,
  TorusGeometry,
} from "three";
import {
  block,
  coal,
  paint,
  rod,
  shade,
  solid,
  white,
  type Look,
  type Model,
} from "../kit";

function cone(radius: number, color: string) {
  const ring = solid(
    new TorusGeometry(radius, radius * 0.13, 16, 48),
    paint(color, 0.4),
  );
  const paper = solid(
    new CylinderGeometry(radius, radius * 0.4, radius * 0.4, 48, 1, true),
    paint("#2a2d34", 0.85),
  );
  paper.material.side = 2;
  paper.rotation.x = Math.PI / 2;
  paper.position.z = -radius * 0.18;
  const middle = solid(
    new SphereGeometry(radius * 0.42, 32, 16),
    paint(color, 0.35),
  );
  middle.scale.z = 0.5;
  middle.position.z = -radius * 0.28;
  const moving = new Group();
  moving.add(paper, middle);
  const speaker = new Group();
  speaker.add(ring, moving);
  return { speaker, moving };
}

export function makeSpeaker(look: Look) {
  const body = block(1.9, 3, 1.4, 0.16, paint(white, 0.45));
  const face = block(1.66, 2.76, 0.08, 0.03, paint(coal, 0.7));
  face.position.z = 0.7;
  const low = cone(0.6, look.brand);
  low.speaker.position.set(0, -0.5, 0.78);
  const high = cone(0.32, look.brand);
  high.speaker.position.set(0, 0.76, 0.78);
  const group = new Group();
  group.add(body, face, low.speaker, high.speaker);
  return { group, cones: [low.moving, high.moving] };
}

function note(color: string, isPair: boolean) {
  const group = new Group();
  const stems = isPair ? [0, 0.62] : [0];
  for (const x of stems) {
    const head = solid(new SphereGeometry(0.2, 24, 16), paint(color, 0.35));
    head.scale.set(1.15, 0.8, 0.6);
    head.rotation.z = 0.4;
    head.position.x = x;
    const stem = rod(0.045, 0.95, paint(color, 0.35));
    stem.position.set(x + 0.19, 0.48, 0);
    group.add(head, stem);
  }
  const flag = block(
    isPair ? 0.72 : 0.36,
    0.17,
    0.1,
    0.04,
    paint(color, 0.35),
  );
  flag.position.set(isPair ? 0.5 : 0.34, 0.92, 0);
  flag.rotation.z = isPair ? 0 : -0.5;
  group.add(flag);
  return group;
}

export function makeConcert(look: Look): Model {
  const { group: speaker, cones } = makeSpeaker(look);
  speaker.position.y = 1.5;

  const notes = [note(look.brand, true), note(white, false), note(white, true)];
  const starts = [
    [-1.95, 1.2, 0.5],
    [1.35, 1.9, 0.4],
    [1.5, 0.4, 0.9],
  ];
  notes.forEach((one, index) => {
    const [x, y, z] = starts[index];
    one.position.set(x, y, z);
    one.rotation.y = index % 2 ? -0.4 : 0.4;
  });

  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(speaker, ...notes, floor);
  speaker.rotation.y = -0.45;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 2.6, 9);
  camera.lookAt(0, 1.55, 0);

  return {
    root,
    camera,
    roomNeeded: 1.05,
    enter: (timeline) => {
      timeline
        .from(speaker.position, { y: 5, duration: 0.8, ease: "bounce.out" }, 0)
        .from(speaker.rotation, { y: -3.2, duration: 1 }, 0)
        .from(
          notes.map(({ scale }) => scale),
          {
            x: 0.001,
            y: 0.001,
            z: 0.001,
            duration: 0.5,
            stagger: 0.12,
            ease: "back.out(2)",
          },
          0.6,
        );
    },
    idle: (timeline) => {
      const beat = { duration: 0.16, repeat: -1, yoyo: true, repeatDelay: 0.12 };
      timeline.to(
        cones.map(({ position }) => position),
        { z: 0.09, ease: "power2.out", ...beat },
        0,
      );
      notes.forEach(({ position, rotation }, index) => {
        const sway = { repeat: -1, yoyo: true, ease: "sine.inOut" };
        timeline
          .to(position, { y: "+=0.45", duration: 1.5 + index * 0.4, ...sway }, 0)
          .to(rotation, { z: 0.3, duration: 1.1 + index * 0.3, ...sway }, 0);
      });
    },
    wake: (timeline) => {
      timeline.to(root.scale, {
        x: 1.08,
        y: 1.08,
        z: 1.08,
        duration: 0.35,
        ease: "back.out(2.5)",
      });
    },
  };
}
