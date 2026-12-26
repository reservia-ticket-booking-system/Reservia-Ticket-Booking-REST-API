import {
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  PerspectiveCamera,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import {
  block,
  paint,
  shade,
  solid,
  white,
  type Look,
  type Model,
} from "../kit";

function hook() {
  const points: Vector3[] = [];
  for (let step = 0; step <= 14; step += 1) {
    const angle = Math.PI * 0.95 - (step / 14) * Math.PI * 1.35;
    points.push(
      new Vector3(Math.cos(angle) * 0.72, 2.25 + Math.sin(angle) * 0.72, 0),
    );
  }
  points.push(
    new Vector3(0.12, 1.42, 0),
    new Vector3(0, 1.12, 0),
    new Vector3(0, 0.82, 0),
  );
  return new CatmullRomCurve3(points);
}

function bubble(color: string, dots: string, side: 1 | -1) {
  const group = new Group();
  const body = block(1.3, 0.86, 0.34, 0.16, paint(color, 0.45));
  const tail = solid(
    new CylinderGeometry(0.2, 0.001, 0.42, 4),
    paint(color, 0.45),
  );
  tail.position.set(-side * 0.38, -0.5, 0);
  tail.rotation.z = -side * 0.35;
  group.add(body, tail);
  const points = [-0.32, 0, 0.32].map((x) => {
    const point = solid(new SphereGeometry(0.095, 20, 14), paint(dots, 0.4));
    point.position.set(x, 0, 0.18);
    return point;
  });
  group.add(...points);
  return { group, points };
}

export function makeQuestion(look: Look): Model {
  const cloth = () => paint(look.brand, 0.35);
  const curve = hook();
  const mark = new Group();
  const line = solid(new TubeGeometry(curve, 96, 0.24, 24), cloth());
  const ends = [curve.getPoint(0), curve.getPoint(1)].map((point) => {
    const cap = solid(new SphereGeometry(0.24, 24, 16), cloth());
    cap.position.copy(point);
    return cap;
  });
  const dot = solid(new SphereGeometry(0.3, 32, 20), cloth());
  dot.position.y = 0.3;
  mark.add(line, ...ends, dot);

  const left = bubble(look.accent, look.onAccent, -1);
  left.group.position.set(-1.55, 1.45, 0.3);
  const right = bubble(look.isDark ? look.raised : white, look.brand, 1);
  right.group.position.set(1.6, 2.35, -0.2);

  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(mark, left.group, right.group, floor);
  mark.rotation.y = -0.25;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 2.5, 9);
  camera.lookAt(0, 1.5, 0);

  return {
    root,
    camera,
    roomNeeded: 1.1,
    enter: (timeline) => {
      const nothing = { x: 0.001, y: 0.001, z: 0.001 };
      timeline
        .from(mark.position, { y: 4, duration: 0.9, ease: "bounce.out" }, 0)
        .from(mark.rotation, { y: -4, duration: 1.1 }, 0)
        .from(
          [left.group.scale, right.group.scale],
          { ...nothing, duration: 0.5, stagger: 0.2, ease: "back.out(2)" },
          0.7,
        );
    },
    idle: (timeline) => {
      const sway = { repeat: -1, yoyo: true, ease: "sine.inOut" };
      timeline
        .to(mark.rotation, { y: 0.35, duration: 2.6, ...sway }, 0)
        .to(dot.position, { y: 0.44, duration: 0.7, ...sway }, 0)
        .to(left.group.position, { y: 1.65, duration: 1.8, ...sway }, 0)
        .to(right.group.position, { y: 2.15, duration: 2.2, ...sway }, 0);
      for (const { points } of [left, right]) {
        timeline.to(
          points.map(({ position }) => position),
          {
            y: 0.13,
            duration: 0.28,
            stagger: { each: 0.14, repeat: -1, yoyo: true, repeatDelay: 0.6 },
            ease: "sine.inOut",
          },
          0,
        );
      }
    },
  };
}
