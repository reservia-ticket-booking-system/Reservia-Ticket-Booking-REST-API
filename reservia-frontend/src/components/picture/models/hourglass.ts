import {
  ConeGeometry,
  Group,
  LatheGeometry,
  MeshStandardMaterial,
  PerspectiveCamera,
  Vector2,
} from "three";
import { paint, rod, shade, solid, type Look, type Model } from "../kit";

const secondsToRun = 7;
const sandColor = "#f2b134";

function bulb() {
  const edge = [
    [0.07, 0],
    [0.12, 0.12],
    [0.5, 0.52],
    [0.72, 0.92],
    [0.74, 1.22],
  ].map(([x, y]) => new Vector2(x, y));
  return new LatheGeometry(edge, 48);
}

export function makeHourglass(look: Look): Model {
  const glass = new MeshStandardMaterial({
    color: look.isDark ? "#cfe3f5" : "#9dbbd4",
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    metalness: 0.1,
    side: 2,
    depthWrite: false,
  });
  const upper = solid(bulb(), glass);
  const lower = solid(bulb(), glass);
  lower.rotation.x = Math.PI;
  upper.castShadow = false;
  lower.castShadow = false;

  const sand = () => paint(sandColor, 0.9);
  const top = new Group();
  const topSand = solid(new ConeGeometry(0.62, 0.86, 48), sand());
  topSand.rotation.x = Math.PI;
  topSand.position.y = 0.43;
  top.add(topSand);
  top.position.y = 0.08;
  const heap = new Group();
  const heapSand = solid(new ConeGeometry(0.66, 0.74, 48), sand());
  heapSand.position.y = 0.37;
  heap.add(heapSand);
  heap.position.y = -1.2;
  const stream = rod(0.03, 1.1, sand());
  stream.position.y = -0.55;

  const wood = () => paint(look.brand, 0.4);
  const lids = [1.32, -1.32].map((y) => {
    const lid = rod(0.98, 0.2, wood());
    lid.position.y = y;
    return lid;
  });
  const posts = [0.6, 2.69, 4.79].map((angle) => {
    const post = rod(0.065, 2.5, wood());
    post.position.set(Math.sin(angle) * 0.84, 0, Math.cos(angle) * 0.84);
    return post;
  });

  const body = new Group();
  body.add(upper, lower, top, heap, stream, ...lids, ...posts);
  const glassAndAll = new Group();
  glassAndAll.add(body);
  glassAndAll.position.y = 1.72;
  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(glassAndAll, floor);
  root.rotation.y = -0.3;

  const camera = new PerspectiveCamera(28, 1, 1, 30);
  camera.position.set(0, 2.9, 8.6);
  camera.lookAt(0, 1.62, 0);

  heap.scale.set(0.3, 0.12, 0.3);

  return {
    root,
    camera,
    roomNeeded: 0.9,
    enter: (timeline) => {
      timeline
        .from(glassAndAll.position, { y: 5.4, duration: 0.8, ease: "bounce.out" }, 0)
        .from(glassAndAll.rotation, { y: -3.6, duration: 1 }, 0);
    },
    idle: (timeline) => {
      const run = { duration: secondsToRun, ease: "none" };
      const flip = secondsToRun + 0.2;
      timeline
        .fromTo(
          top.scale,
          { x: 1, y: 1, z: 1 },
          { x: 0.02, y: 0.02, z: 0.02, ...run },
          0,
        )
        .fromTo(
          heap.scale,
          { x: 0.3, y: 0.12, z: 0.3 },
          { x: 1, y: 1, z: 1, ...run },
          0,
        )
        .fromTo(
          stream.scale,
          { x: 1, z: 1 },
          { x: 0.001, z: 0.001, duration: 0.2 },
          secondsToRun - 0.2,
        )
        .fromTo(
          body.rotation,
          { z: 0 },
          { z: Math.PI, duration: 1, ease: "back.inOut(1.3)" },
          flip,
        )
        .to(
          glassAndAll.position,
          { y: 2.05, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: 1 },
          flip,
        )
        .to(root.rotation, { y: 0.3, duration: 4.1, ease: "sine.inOut" }, 0)
        .to(root.rotation, { y: -0.3, duration: 4.1, ease: "sine.inOut" }, 4.1);
      timeline.repeat(-1);
    },
  };
}
