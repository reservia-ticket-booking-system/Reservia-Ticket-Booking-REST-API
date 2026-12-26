import { Group, MathUtils, PerspectiveCamera } from "three";
import { shade, type Look, type Model } from "../kit";
import { makeCoach } from "./bus";
import { makeSpeaker } from "./concert";
import { makeClapper } from "./movie";
import { makeTicket } from "./other";
import { makeBoard } from "./seminar";

const lap = 26;

function centred(part: Group, middle: number, size: number) {
  part.position.y = -middle * size;
  part.scale.setScalar(size);
  const holder = new Group();
  holder.add(part);
  return holder;
}

export function makeTrip(look: Look): Model {
  const ticket = makeTicket(look, "C7", look.brand, look.onBrand);
  ticket.rotation.set(0.06, -0.4, -0.1);
  const { group: coach, wheels } = makeCoach(look);
  const { group: speaker, cones } = makeSpeaker(look);
  const { group: clapper, arm } = makeClapper(look);
  const { group: board } = makeBoard(look);

  const around = [
    centred(coach, 1.1, 0.36),
    centred(speaker, 0, 0.36),
    centred(clapper, 1.3, 0.4),
    centred(board, 1.7, 0.36),
  ];
  const ring = new Group();
  around.forEach((thing, index) => {
    const angle = (index / around.length) * Math.PI * 2 + 0.5;
    thing.position.set(Math.sin(angle) * 2.9, 0, Math.cos(angle) * 2.9);
    ring.add(thing);
  });
  const tilted = new Group();
  tilted.rotation.set(0.42, 0, -0.1);
  tilted.add(ring);

  const floor = shade(16, look);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.75;
  const root = new Group();
  root.add(ticket, tilted, floor);

  const camera = new PerspectiveCamera(30, 1, 1, 30);
  camera.position.set(0, 1.4, 11);
  camera.lookAt(0, -0.1, 0);

  return {
    root,
    camera,
    roomNeeded: 1.55,
    arrive: (timeline) => {
      timeline
        .from(ticket.rotation, {
          y: -Math.PI * 2 - 0.4,
          duration: 1.6,
          ease: "power3.out",
        })
        .from(
          ticket.scale,
          { x: 0.001, y: 0.001, z: 0.001, duration: 0.9, ease: "back.out(1.6)" },
          0,
        )
        .from(
          around.map(({ scale }) => scale),
          {
            x: 0.001,
            y: 0.001,
            z: 0.001,
            duration: 0.7,
            stagger: 0.12,
            ease: "back.out(1.8)",
          },
          0.4,
        );
    },
    idle: (timeline) => {
      const forever = { repeat: -1, ease: "none" };
      const sway = { repeat: -1, yoyo: true, ease: "sine.inOut" };
      timeline
        .to(ring.rotation, { y: MathUtils.degToRad(360), duration: lap, ...forever }, 0)
        .to(
          around.map(({ rotation }) => rotation),
          { y: -MathUtils.degToRad(360), duration: lap, ...forever },
          0,
        )
        .to(ticket.position, { y: 0.16, duration: 2.2, ...sway }, 0)
        .to(ticket.rotation, { z: 0.08, duration: 3.1, ...sway }, 0)
        .to(
          wheels.flatMap(({ children }) =>
            children.map(({ rotation }) => rotation),
          ),
          { y: Math.PI * 2, duration: 1.6, ...forever },
          0,
        )
        .to(
          cones.map(({ position }) => position),
          { z: 0.09, duration: 0.28, ...sway },
          0,
        )
        .to(
          arm.rotation,
          { z: 0, duration: 0.22, repeat: -1, yoyo: true, repeatDelay: 1.6 },
          1,
        );
    },
    wake: (timeline) => {
      timeline.to(ticket.scale, {
        x: 1.1,
        y: 1.1,
        z: 1.1,
        duration: 0.35,
        ease: "back.out(2)",
      });
    },
  };
}
