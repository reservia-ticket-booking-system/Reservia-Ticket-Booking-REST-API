import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const closedSeat = 1.3;

export function seatShapes() {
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
