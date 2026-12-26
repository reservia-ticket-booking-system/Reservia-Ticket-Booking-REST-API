import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  Points,
  Scene,
  WebGLRenderer,
} from "three";
import { createCrowd } from "./crowd";
import { createSeats } from "./seats";
import { createStage } from "./stage";

export type ReadColour = (token: string) => Color;

const smallScreen = 768;

export function createHall(canvas: HTMLCanvasElement, colour: ReadColour) {
  const isSmall = window.innerWidth < smallScreen;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NeutralToneMapping;

  const scene = new Scene();
  scene.background = colour("bg");
  scene.fog = new Fog(colour("bg"), 12, 34);
  const camera = new PerspectiveCamera(45, 1, 0.1, 60);

  const seats = createSeats(isSmall ? 10 : 13, colour);
  const stage = createStage(colour);
  const crowd = createCrowd(seats.takenSpots, colour);
  const house = new HemisphereLight(colour("ink"), colour("bg"), 0.9);
  const front = new DirectionalLight(colour("ink"), 1.6);
  front.position.set(-3, 9, -7);
  front.target.position.set(0, 1, 11);
  const colourful = new DirectionalLight(colour("brand"), 0);
  colourful.position.set(5, 5, -8);
  colourful.target.position.set(0, 1, 9);
  scene.add(
    seats.group,
    stage.group,
    crowd.people,
    house,
    front,
    front.target,
    colourful,
    colourful.target,
  );

  const { yourSeat } = seats;
  const view = {
    angle: Math.PI * 0.86,
    distance: 12.5,
    height: 2.6,
    x: 0,
    y: 1.8,
    z: 11.5,
    reveal: 0,
    picked: 0,
    crowd: 0,
    show: 0,
    sideways: 0,
    upward: 0,
  };

  function draw(time = 0) {
    const seconds = time / 1000;
    seats.reveal(view.reveal);
    seats.pick(view.picked, view.show);
    stage.play(seconds, view.show);
    crowd.move(seconds, view.crowd);
    house.intensity = 0.9 - view.show * 0.45;
    front.intensity = 1.6 - view.show * 0.9;
    colourful.intensity = view.show * 2.4;

    const angle = view.angle + view.sideways * 0.06;
    camera.position.set(
      view.x + Math.sin(angle) * view.distance,
      view.y + view.height + view.upward * 0.25,
      view.z + Math.cos(angle) * view.distance,
    );
    camera.lookAt(view.x, view.y, view.z);
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, isSmall ? 1.5 : 1.75),
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width > height ? 45 : 66;
    camera.updateProjectionMatrix();
    draw(performance.now());
  }

  return {
    view,
    yourSeat,
    resize,
    run(isOn: boolean) {
      renderer.setAnimationLoop(isOn ? draw : null);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      scene.traverse((object) => {
        if (!(object instanceof Mesh || object instanceof Points)) return;
        object.geometry.dispose();
        [object.material].flat().forEach((material) => material.dispose());
        if (object instanceof InstancedMesh) object.dispose();
      });
      renderer.dispose();
    },
  };
}
