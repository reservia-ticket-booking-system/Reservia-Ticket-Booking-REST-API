import {
  Color,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { ReadColour } from "./create-hall";
import type { Spot } from "./crowd";

const firstRow = 7.5;
const rowDepth = 1.25;
const rowRise = 0.42;
const seatWidth = 0.78;
const hallAngle = 0.95;
const aisleAngle = 0.34;
const yourRow = 4;
const yourPlace = 2;
const closed = 1.3;
const waveLength = 1.4;

type Place = { row: number; angle: number; isFree: boolean };

const radiusOf = (row: number) => firstRow + row * rowDepth;
const heightOf = (row: number) => row * rowRise;

function placeAt(target: Object3D, { row, angle }: Omit<Place, "isFree">) {
  const radius = radiusOf(row);
  target.position.set(
    Math.sin(angle) * radius,
    heightOf(row),
    Math.cos(angle) * radius,
  );
  target.rotation.set(0, angle, 0);
}

function scatter(value: number) {
  const wide = Math.sin(value * 127.1) * 43758.5453;
  return wide - Math.floor(wide);
}

function listPlaces(rows: number) {
  const places: Place[] = [];
  for (let row = 0; row < rows; row += 1) {
    const step = seatWidth / radiusOf(row);
    const half = Math.floor(hallAngle / step);
    for (let place = -half; place <= half; place += 1) {
      const angle = place * step;
      const isAisle = Math.abs(Math.abs(angle) - aisleAngle) < step * 0.75;
      const isYours = row === yourRow && place === yourPlace;
      if (isAisle || isYours) continue;
      places.push({
        row,
        angle,
        isFree: scatter(row * 57 + place) > 0.52,
      });
    }
  }
  return places;
}

function seatShapes() {
  const back = new RoundedBoxGeometry(0.62, 0.78, 0.14, 1, 0.05)
    .rotateX(0.16)
    .translate(0, 0.82, 0.27);
  const arms = [-0.35, 0.35].map((x) =>
    new RoundedBoxGeometry(0.08, 0.56, 0.5, 1, 0.03).translate(x, 0.32, 0.05),
  );
  const frame = mergeGeometries([back, ...arms]);
  [back, ...arms].forEach((part) => part.dispose());
  const cushion = new RoundedBoxGeometry(0.58, 0.16, 0.52, 1, 0.05).translate(
    0,
    0,
    -0.26,
  );
  return { frame, cushion };
}

function floorShape(rows: number) {
  const edges = [new Vector2(firstRow - 1.6, -0.25)];
  edges.push(new Vector2(firstRow - rowDepth / 2, -0.25));
  for (let row = 0; row < rows; row += 1) {
    edges.push(new Vector2(radiusOf(row) - rowDepth / 2, heightOf(row)));
    edges.push(new Vector2(radiusOf(row) + rowDepth / 2, heightOf(row)));
  }
  const angle = hallAngle + 0.08;
  return new LatheGeometry(edges, 72, -angle, angle * 2);
}

function stepLights(rows: number) {
  const angle = hallAngle + 0.08;
  const lines = Array.from({ length: rows }, (_, row) => {
    const radius = radiusOf(row) - rowDepth / 2 - 0.012;
    const height = heightOf(row);
    return new LatheGeometry(
      [new Vector2(radius, height - 0.06), new Vector2(radius, height - 0.02)],
      72,
      -angle,
      angle * 2,
    );
  });
  const merged = mergeGeometries(lines);
  lines.forEach((line) => line.dispose());
  return merged;
}

export function createSeats(rows: number, colour: ReadColour) {
  const group = new Group();
  const places = listPlaces(rows);
  const { frame, cushion } = seatShapes();
  const cloth = new MeshStandardMaterial({ roughness: 0.72 });

  const frames = new InstancedMesh(frame, cloth, places.length);
  const cushions = new InstancedMesh(cushion, cloth, places.length);
  const seat = new Object3D();
  const pad = new Object3D();
  pad.position.set(0, 0.5, 0.2);
  seat.add(pad);

  const dark = colour("line");
  const free = colour("success");
  const taken = colour("neutral").multiplyScalar(0.8);
  const mixed = new Color();

  const takenSpots: Spot[] = [];

  places.forEach((place, index) => {
    placeAt(seat, place);
    seat.updateMatrix();
    frames.setMatrixAt(index, seat.matrix);
    const { x, y, z } = seat.position;
    if (!place.isFree) takenSpots.push({ x, y, z, angle: place.angle });
  });

  let shown = -1;

  function reveal(amount: number) {
    if (amount === shown) return;
    shown = amount;
    places.forEach((place, index) => {
      const wait = (place.row / rows) * waveLength;
      const own = Math.min(
        Math.max(amount * (1 + waveLength) - wait, 0),
        1,
      );
      mixed.lerpColors(dark, place.isFree ? free : taken, own);
      frames.setColorAt(index, mixed);
      cushions.setColorAt(index, mixed);
      placeAt(seat, place);
      pad.rotation.x = place.isFree ? closed * (1 - own) : closed;
      seat.updateMatrixWorld(true);
      cushions.setMatrixAt(index, pad.matrixWorld);
    });
    cushions.instanceMatrix.needsUpdate = true;
    [frames, cushions].forEach(({ instanceColor }) => {
      if (instanceColor) instanceColor.needsUpdate = true;
    });
  }

  reveal(0);
  frames.computeBoundingSphere();
  cushions.computeBoundingSphere();

  const floor = new Mesh(
    floorShape(rows),
    new MeshStandardMaterial({
      color: colour("surface"),
      roughness: 0.9,
      flatShading: true,
    }),
  );
  const lines = new Mesh(
    stepLights(rows),
    new MeshBasicMaterial({ color: colour("warning").multiplyScalar(0.7) }),
  );

  const angle = (yourPlace * seatWidth) / radiusOf(yourRow);
  const yours = new Group();
  placeAt(yours, { row: yourRow, angle });
  const yourCloth = new MeshStandardMaterial({
    color: colour("brand"),
    emissive: colour("brand"),
    emissiveIntensity: 0,
    roughness: 0.55,
  });
  const body = new Group();
  const yourPad = new Mesh(cushion, yourCloth);
  yourPad.position.copy(pad.position);
  body.add(new Mesh(frame, yourCloth), yourPad);
  const lamp = new PointLight(colour("brand"), 0, 7);
  lamp.position.set(0, 2.2, -0.4);
  yours.add(body, lamp);

  function pick(amount: number, seated: number) {
    body.position.y = Math.sin(Math.PI * amount) * 1.5;
    body.rotation.y = amount * Math.PI * 2;
    yourPad.rotation.x = closed * (1 - amount);
    yourCloth.color.lerpColors(dark, colour("brand"), Math.min(amount * 3, 1));
    yourCloth.emissiveIntensity = amount * 0.35 * (1 - seated);
    lamp.intensity = amount * 14 * (1 - seated * 0.8);
  }

  pick(0, 0);
  group.add(frames, cushions, floor, lines, yours);

  return {
    group,
    reveal,
    pick,
    takenSpots,
    yourSeat: {
      position: new Vector3().copy(yours.position),
      angle,
      radius: radiusOf(yourRow),
    },
  };
}
