import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { closedSeat, seatShapes } from "@/components/picture/seat-shape";

const gapX = 0.92;
const gapZ = 1.2;
const detailReach = 7;
const hingeY = 0.5;
const hingeZ = 0.2;
const sunken = 2.4;
const riseSpread = 1.6;
const clearing = 0.35;

export type Ripple = { x: number; z: number; age: number };

export type Mood = {
  time: number;
  risen: number;
  pointer: { x: number; z: number; strength: number };
  ripples: Ripple[];
};

type Chair = { x: number; z: number; far: number; shade: number };

function scatter(value: number) {
  const wide = Math.sin(value * 127.1) * 43758.5453;
  return wide - Math.floor(wide);
}

function simpleShapes() {
  const back = new BoxGeometry(0.62, 0.78, 0.14)
    .rotateX(0.16)
    .translate(0, 0.82, 0.27);
  const arms = [-0.35, 0.35].map((x) =>
    new BoxGeometry(0.08, 0.56, 0.5).translate(x, 0.32, 0.05),
  );
  const frame = mergeGeometries([back, ...arms]);
  [back, ...arms].forEach((part) => part.dispose());
  const cushion = new BoxGeometry(0.58, 0.16, 0.52).translate(0, 0, -0.26);
  return { frame, cushion };
}

function listChairs(columns: number, rows: number) {
  const chairs: Chair[] = [];
  for (let row = -rows; row <= rows; row += 1) {
    for (let column = -columns; column <= columns; column += 1) {
      if (row === 0 && column === 0) continue;
      const x = column * gapX;
      const z = row * gapZ;
      chairs.push({
        x,
        z,
        far: Math.hypot(x, z),
        shade: scatter(row * 71 + column),
      });
    }
  }
  return chairs;
}

function put(
  matrices: Float32Array,
  index: number,
  { x, y, z, angle, size }: Record<"x" | "y" | "z" | "angle" | "size", number>,
) {
  const at = index * 16;
  const cos = Math.cos(angle) * size;
  const sin = Math.sin(angle) * size;
  matrices[at] = size;
  matrices[at + 5] = cos;
  matrices[at + 6] = sin;
  matrices[at + 9] = -sin;
  matrices[at + 10] = cos;
  matrices[at + 12] = x;
  matrices[at + 13] = y;
  matrices[at + 14] = z;
  matrices[at + 15] = 1;
}

function heightAt({ x, z, far }: Chair, mood: Mood) {
  const { pointer, ripples, time } = mood;
  const swell =
    Math.sin(far * 0.75 - time * 1.7) * 0.16 +
    Math.sin(x * 0.45 + z * 0.3 + time * 0.8) * 0.12;
  const near =
    Math.exp(-((x - pointer.x) ** 2 + (z - pointer.z) ** 2) / 2.4) *
    pointer.strength;
  let splash = 0;
  for (const ripple of ripples) {
    const front = Math.hypot(x - ripple.x, z - ripple.z) - ripple.age * 7;
    splash += Math.exp(-front * front * 0.9 - ripple.age * 1.3);
  }
  const room = Math.exp((-far * far) / 3) * clearing;
  return { swell, lift: near * 0.75 + splash * 0.9 - room };
}

function block(
  chairs: Chair[],
  shapes: { frame: BufferGeometry; cushion: BufferGeometry },
  cloth: MeshStandardMaterial,
) {
  const frames = new InstancedMesh(shapes.frame, cloth, chairs.length);
  const cushions = new InstancedMesh(shapes.cushion, cloth, chairs.length);
  const meshes = [frames, cushions];
  for (const mesh of meshes) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.array.fill(0);
  }

  return {
    meshes,
    paint(dark: Color, light: Color) {
      const colour = new Color();
      chairs.forEach(({ shade }, index) => {
        colour.lerpColors(dark, light, shade);
        frames.setColorAt(index, colour);
        cushions.setColorAt(index, colour);
      });
      for (const { instanceColor } of meshes) {
        if (instanceColor) instanceColor.needsUpdate = true;
      }
    },
    move(mood: Mood, farthest: number) {
      const frameSpots = frames.instanceMatrix.array as Float32Array;
      const cushionSpots = cushions.instanceMatrix.array as Float32Array;
      chairs.forEach((chair, index) => {
        const { x, z, far } = chair;
        const wait = (far / farthest) * riseSpread;
        const own = Math.min(
          Math.max(mood.risen * (1 + riseSpread) - wait, 0),
          1,
        );
        const { swell, lift } = heightAt(chair, mood);
        const size = own * own * (3 - 2 * own);
        const y = (size - 1) * sunken + (swell + lift) * size;
        const lean = -swell * 0.35;
        const open = Math.min(Math.max(lift * 1.6 + swell * 1.2, 0), 1);
        put(frameSpots, index, { x, y, z, angle: lean, size });
        const cos = Math.cos(lean) * size;
        const sin = Math.sin(lean) * size;
        put(cushionSpots, index, {
          x,
          y: y + hingeY * cos - hingeZ * sin,
          z: z + hingeY * sin + hingeZ * cos,
          angle: lean + closedSeat * (1 - open),
          size,
        });
      });
      for (const { instanceMatrix } of meshes) {
        instanceMatrix.needsUpdate = true;
      }
    },
  };
}

export function createChairs(columns: number, rows: number) {
  const chairs = listChairs(columns, rows);
  const farthest = Math.max(...chairs.map(({ far }) => far));
  const cloth = new MeshStandardMaterial({ roughness: 0.62 });
  const blocks = [
    block(
      chairs.filter(({ far }) => far < detailReach),
      seatShapes(),
      cloth,
    ),
    block(
      chairs.filter(({ far }) => far >= detailReach),
      simpleShapes(),
      cloth,
    ),
  ];
  const group = new Group();
  group.add(...blocks.flatMap(({ meshes }) => meshes));

  return {
    group,
    paint: (dark: Color, light: Color) =>
      blocks.forEach((one) => one.paint(dark, light)),
    move: (mood: Mood) => blocks.forEach((one) => one.move(mood, farthest)),
  };
}
