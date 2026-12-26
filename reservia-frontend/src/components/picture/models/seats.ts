import gsap from "gsap";
import {
  Color,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import { shade, type Facts, type Look, type Model } from "../kit";
import { closedSeat, seatShapes } from "../seat-shape";

const columns = 6;
const rows = 4;
const count = columns * rows;
const lifted = 0.34;
const secondsPerHop = 2.6;
const spread = [15, 8, 21, 3, 12, 18, 0, 10, 23, 5, 16, 7, 20, 2, 13, 9, 22, 4];

type Colours = { free: Color; chosen: Color };

function seatBlock({ free, chosen }: Colours, picks: number[]) {
  const { frame, cushion } = seatShapes();
  const cloth = new MeshStandardMaterial({ roughness: 0.6 });
  const frames = new InstancedMesh(frame, cloth, count);
  const cushions = new InstancedMesh(cushion, cloth, count);
  for (const mesh of [frames, cushions]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  }

  const seats = Array.from({ length: count }, (_, index) => ({
    chosen: picks.includes(index) ? 1 : 0,
  }));
  const place = new Matrix4();
  const tilt = new Matrix4();
  const turn = new Quaternion();
  const angle = new Euler();
  const size = new Vector3(1, 1, 1);
  const spot = new Vector3();
  const colour = new Color();

  function update(time = 0) {
    seats.forEach((seat, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const swell =
        Math.sin(time * 1.4 - column * 0.55 - row * 0.8) * 0.5 + 0.5;
      spot.set(
        (column - (columns - 1) / 2) * 0.86,
        row * 0.42 + seat.chosen * lifted + swell * 0.07,
        row * 1.12 - 1.4,
      );
      place.compose(spot, turn.identity(), size);
      frames.setMatrixAt(index, place);
      const open = Math.max(seat.chosen, swell ** 6 * 0.55);
      turn.setFromEuler(angle.set(closedSeat * (1 - open), 0, 0));
      tilt.compose(spot.set(0, 0.5, 0.2), turn, size);
      cushions.setMatrixAt(index, place.multiply(tilt));
      colour.lerpColors(free, chosen, Math.min(seat.chosen, 1));
      frames.setColorAt(index, colour);
      cushions.setColorAt(index, colour);
    });
    for (const { instanceMatrix, instanceColor } of [frames, cushions]) {
      instanceMatrix.needsUpdate = true;
      if (instanceColor) instanceColor.needsUpdate = true;
    }
  }

  update();
  const group = new Group();
  group.add(frames, cushions);
  return { group, seats, update };
}

function makeModel(
  look: Look,
  colours: Colours,
  picks: number[],
  isRestless: boolean,
): Model {
  const { group, seats, update } = seatBlock(colours, picks);
  const floor = shade(18, look);
  floor.rotation.x = -Math.PI / 2;
  const root = new Group();
  root.add(group, floor);
  group.rotation.y = Math.PI + 0.42;

  const camera = new PerspectiveCamera(30, 1, 1, 40);
  camera.position.set(0, 4.7, 9.4);
  camera.lookAt(0, 0.95, 0);

  let taken = [...picks];
  let turn = 0;

  function hop() {
    const [old, ...others] = taken;
    while (taken.includes(spread[turn % spread.length])) turn += 1;
    const next = spread[turn % spread.length];
    turn += 1;
    taken = [...others, next];
    gsap.to(seats[old], { chosen: 0, duration: 0.6, ease: "power2.inOut" });
    gsap.to(seats[next], { chosen: 1, duration: 0.8, ease: "back.out(2.4)" });
  }

  return {
    root,
    camera,
    roomNeeded: 1.15,
    enter: (timeline) => {
      timeline
        .from(group.rotation, { y: Math.PI - 0.9, duration: 1.5 }, 0)
        .from(
          group.position,
          { y: -2.6, duration: 1, ease: "back.out(1.4)" },
          0,
        );
    },
    idle: (timeline) => {
      const clock = { time: 0 };
      timeline.to(clock, {
        time: 1000,
        duration: 1000,
        ease: "none",
        repeat: -1,
        onUpdate: () => update(clock.time),
      });
      if (isRestless) {
        timeline.to(
          {},
          { duration: secondsPerHop, repeat: -1, onRepeat: hop },
          0,
        );
      }
    },
    wake: (timeline) => {
      timeline.to(root.rotation, {
        y: -0.22,
        duration: 0.6,
        ease: "power2.out",
      });
    },
  };
}

export function makeSeats(look: Look, { share }: Facts): Model {
  const colours = {
    free: new Color(look.taken),
    chosen: new Color(look.brand),
  };
  const filled = Math.round(share * count);
  const picks = share
    ? [...spread, 1, 6, 11, 14, 17, 19].slice(0, filled)
    : [8, 9];
  return makeModel(look, colours, picks, !share);
}

export function makeSeatWall(look: Look): Model {
  const chosen = new Color(look.onBrand);
  const free = new Color(look.brand).lerp(chosen, 0.3);
  return makeModel(look, { free, chosen }, [8, 9], true);
}
