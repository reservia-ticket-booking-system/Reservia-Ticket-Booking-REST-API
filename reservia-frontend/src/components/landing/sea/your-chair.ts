import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  RingGeometry,
} from "three";
import { seatShapes } from "@/components/picture/seat-shape";

const pulses = 3;
const pulseSeconds = 3.6;

function flatRing(inner: number, outer: number) {
  const ring = new Mesh(
    new RingGeometry(inner, outer, 96).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ transparent: true, depthWrite: false }),
  );
  ring.position.y = 0.02;
  return ring;
}

export function createYourChair() {
  const { frame, cushion } = seatShapes();
  const cloth = new MeshStandardMaterial({ roughness: 0.5 });
  const pad = new Mesh(cushion, cloth);
  pad.position.set(0, 0.5, 0.2);
  const chair = new Group();
  chair.add(new Mesh(frame, cloth), pad);
  chair.traverse((part) => {
    part.castShadow = true;
    part.receiveShadow = true;
  });
  const rings = Array.from({ length: pulses }, () => flatRing(0.94, 1));
  const lamp = new PointLight("#ffffff", 0, 6, 1.4);
  const group = new Group();
  group.add(chair, lamp, ...rings);

  return {
    group,
    paint(brand: Color, bright: Color) {
      cloth.color.copy(brand).multiplyScalar(0.72);
      cloth.emissive.copy(brand);
      cloth.emissiveIntensity = 0.06;
      lamp.color.copy(brand);
      rings.forEach(({ material }) => material.color.copy(bright));
    },
    move(time: number, { risen, hop }: { risen: number; hop: number }) {
      const jump = Math.sin(Math.PI * hop);
      const height =
        risen * (1.05 + Math.sin(time * 1.5) * 0.1) + jump * 0.9;
      chair.position.y = height;
      chair.rotation.y =
        (1 - risen) * -Math.PI * 1.5 +
        Math.sin(time * 0.7) * 0.22 +
        hop * Math.PI * 2;
      chair.scale.setScalar(0.4 + risen * 0.85);
      lamp.position.set(0, height + 1.9, -0.5);
      lamp.intensity = risen * 8;
      rings.forEach((ring, index) => {
        const age = (time / pulseSeconds + index / pulses) % 1;
        const reach = 0.6 + age * 4.4;
        ring.scale.set(reach, 1, reach);
        ring.material.opacity = risen * (1 - age) ** 2 * 0.75;
      });
    },
  };
}
