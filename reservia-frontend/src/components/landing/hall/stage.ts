import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Points,
  PointsMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import type { ReadColour } from "./create-hall";
import { beamLight, glowLight } from "./soft-light";

const stageHeight = 0.9;
const barCount = 45;
const barArc = 1.15;
const barRadius = 5.6;
const beamHeight = 15;
const dustCount = 260;

function createBars(colour: ReadColour) {
  const bars = new InstancedMesh(
    new BoxGeometry(0.2, 1, 0.1).translate(0, 0.5, 0),
    new MeshBasicMaterial({ fog: false }),
    barCount,
  );
  const tones = ["type-other", "type-seminar", "brand", "warning"].map(colour);
  const mixed = new Color();
  const bar = new Object3D();

  function move(seconds: number, show: number) {
    for (let index = 0; index < barCount; index += 1) {
      const across = index / (barCount - 1);
      const angle = Math.PI + (across * 2 - 1) * barArc;
      const middle = 1 - Math.abs(across * 2 - 1);
      const beat =
        0.5 +
        0.3 * Math.sin(seconds * 3.1 + index * 0.7) +
        0.2 * Math.sin(seconds * 5.3 + index * 1.9);
      const height = 0.35 + show * (1.2 + middle * 3.4) * (0.45 + beat * 0.65);
      bar.position.set(
        Math.sin(angle) * barRadius,
        stageHeight,
        Math.cos(angle) * barRadius + 2.4,
      );
      bar.rotation.y = angle;
      bar.scale.y = height;
      bar.updateMatrix();
      bars.setMatrixAt(index, bar.matrix);

      const place = across * (tones.length - 1);
      const from = Math.min(Math.floor(place), tones.length - 2);
      mixed
        .lerpColors(tones[from], tones[from + 1], place - from)
        .multiplyScalar(0.12 + show * (0.5 + beat * 0.5));
      bars.setColorAt(index, mixed);
    }
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
  }

  move(0, 1);
  bars.computeBoundingSphere();
  return { bars, move };
}

function createBeams(colour: ReadColour) {
  const tones = ["type-other", "type-seminar", "brand", "type-seminar", "type-other"];
  return tones.map((tone, index) => {
    const beam = new Mesh(
      new ConeGeometry(2, beamHeight, 40, 1, true).translate(
        0,
        -beamHeight / 2,
        0,
      ),
      beamLight(colour(tone)),
    );
    beam.position.set((index - 2) * 2.3, 9.5, -2.6);
    return beam;
  });
}

function createDust(colour: ReadColour) {
  const spots = new Float32Array(dustCount * 3);
  for (let index = 0; index < dustCount; index += 1) {
    const angle = index * 2.39996;
    const radius = 2 + Math.sqrt(index / dustCount) * 15;
    spots[index * 3] = Math.sin(angle) * radius;
    spots[index * 3 + 1] = 1 + ((index * 0.7549) % 1) * 8;
    spots[index * 3 + 2] = Math.cos(angle) * radius + 5;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(spots, 3));
  return new Points(
    geometry,
    new PointsMaterial({
      color: colour("ink"),
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.35,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
}

export function createStage(colour: ReadColour) {
  const group = new Group();

  const floor = new Mesh(
    new CylinderGeometry(4.6, 4.8, stageHeight, 72),
    new MeshStandardMaterial({
      color: colour("surface-raised"),
      roughness: 0.62,
      metalness: 0.2,
    }),
  );
  floor.position.y = stageHeight / 2;

  const rim = new Mesh(
    new TorusGeometry(4.62, 0.035, 8, 96),
    new MeshBasicMaterial({ color: colour("brand") }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = stageHeight;

  const halo = new Mesh(
    new TorusGeometry(2.7, 0.07, 12, 96),
    new MeshBasicMaterial({ color: colour("brand"), fog: false }),
  );
  halo.rotation.x = Math.PI / 2 - 0.45;
  halo.position.set(0, 6.6, -1.2);

  const glow = new Mesh(
    new CircleGeometry(13, 48),
    glowLight(colour("brand")),
  );
  glow.position.set(0, 3.6, -5.2);

  const steel = new MeshStandardMaterial({
    color: colour("ink-muted"),
    roughness: 0.3,
    metalness: 0.7,
  });
  const microphone = new Group();
  const foot = new Mesh(new CylinderGeometry(0.28, 0.3, 0.05, 32), steel);
  const pole = new Mesh(new CylinderGeometry(0.022, 0.022, 1.5, 12), steel);
  pole.position.y = 0.75;
  const head = new Mesh(new SphereGeometry(0.085, 20, 16), steel);
  head.position.y = 1.55;
  microphone.add(foot, pole, head);
  microphone.position.set(0, stageHeight, 0.6);

  const { bars, move } = createBars(colour);
  const beams = createBeams(colour);
  const dust = createDust(colour);
  const brand = colour("brand");
  const white = colour("ink");

  group.add(floor, rim, halo, glow, microphone, bars, ...beams, dust);

  return {
    group,
    play(seconds: number, show: number) {
      move(seconds, show);
      halo.material.color.lerpColors(brand, white, show * 0.6);
      halo.rotation.z = seconds * 0.2;
      glow.material.uniforms.strength.value = 0.1 + show * 0.55;
      dust.rotation.y = seconds * 0.012;
      beams.forEach((beam, index) => {
        const side = index - 2;
        beam.material.uniforms.strength.value = show * 0.6;
        beam.rotation.z =
          side * 0.14 + Math.sin(seconds * 0.7 + index * 1.3) * 0.22 * show;
        beam.rotation.x = -0.55 + Math.cos(seconds * 0.5 + index) * 0.16;
      });
    },
  };
}
