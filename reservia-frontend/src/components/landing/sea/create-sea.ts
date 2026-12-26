import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { ReadColour } from "../hall/create-hall";
import { createChairs, type Mood, type Ripple } from "./chairs";
import { createYourChair } from "./your-chair";

const smallScreen = 768;
const mostRipples = 4;
const rippleSeconds = 3.5;
const longestStep = 0.1;

export function createSea(canvas: HTMLCanvasElement, readColour: ReadColour) {
  const isSmall = window.innerWidth < smallScreen;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const fog = new Fog("#000000", 8, 24);
  scene.fog = fog;
  const camera = new PerspectiveCamera(38, 1, 0.1, 80);

  const chairs = isSmall ? createChairs(12, 14) : createChairs(24, 17);
  const yours = createYourChair();
  const floor = new Mesh(
    new PlaneGeometry(120, 120).rotateX(-Math.PI / 2),
    new ShadowMaterial({ opacity: 0.28 }),
  );
  floor.receiveShadow = true;
  const sky = new HemisphereLight("#ffffff", "#000000", 1.3);
  const sun = new DirectionalLight("#ffffff", 1.7);
  sun.position.set(-6, 10, -5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isSmall ? 1024 : 2048);
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 11;
  sun.shadow.camera.bottom = -11;
  sun.shadow.camera.far = 34;
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.03;
  scene.add(chairs.group, yours.group, floor, sky, sun);

  const view = {
    angle: Math.PI + 1.7,
    distance: 1.5,
    height: 21,
    lookAt: 0,
    risen: 0,
    yours: 0,
    hop: 0,
    sideways: 0,
    upward: 0,
  };
  const pointer = { x: 0, z: 0, strength: 0 };
  let ripples: Ripple[] = [];
  let time = 0;
  let last = 0;

  const water = new Plane(new Vector3(0, 1, 0), -0.6);
  const ray = new Raycaster();
  const aim = new Vector2();
  const spot = new Vector3();

  function paint(read: ReadColour) {
    const base = read("accent");
    const bright = read("on-accent");
    scene.background = base;
    fog.color.copy(base);
    sky.groundColor.copy(base);
    chairs.paint(
      new Color().lerpColors(base, bright, 0.1),
      new Color().lerpColors(base, bright, 0.34),
    );
    yours.paint(read("brand"), bright);
  }

  function draw(now = last) {
    const step = Math.min((now - last) / 1000, longestStep);
    last = now;
    time += step;
    ripples = ripples
      .map((ripple) => ({ ...ripple, age: ripple.age + step }))
      .filter(({ age }) => age < rippleSeconds);
    const mood: Mood = { time, risen: view.risen, pointer, ripples };
    chairs.move(mood);
    yours.move(time, { risen: view.yours, hop: view.hop });

    const away = camera.aspect < 1 ? 1.25 : 1;
    const angle = view.angle + view.sideways * 0.16 + Math.sin(time * 0.2) * 0.1;
    const distance = view.distance * away;
    const height = view.height * away + view.upward * 0.5;
    camera.position.set(
      Math.sin(angle) * distance,
      height,
      Math.cos(angle) * distance,
    );
    camera.lookAt(0, view.lookAt, 0);
    const reach = Math.hypot(distance, height);
    fog.near = reach + 1.5;
    fog.far = reach + (isSmall ? 12 : 17);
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
    camera.fov = width > height ? 38 : 52;
    const right = width >= 1024 ? 0.2 : 0;
    const down = width >= 1024 ? 0.02 : 0.14;
    camera.setViewOffset(
      width,
      height,
      -width * right,
      -height * down,
      width,
      height,
    );
    camera.updateProjectionMatrix();
    draw();
  }

  function find(x: number, y: number) {
    ray.setFromCamera(aim.set(x, y), camera);
    return ray.ray.intersectPlane(water, spot);
  }

  paint(readColour);

  return {
    view,
    pointer,
    paint,
    resize,
    find,
    splash(x: number, z: number) {
      ripples = [...ripples.slice(1 - mostRipples), { x, z, age: 0 }];
    },
    run(isOn: boolean) {
      last = performance.now();
      renderer.setAnimationLoop(isOn ? draw : null);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      sun.shadow.dispose();
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        [object.material].flat().forEach((material) => material.dispose());
        if (object instanceof InstancedMesh) object.dispose();
      });
      renderer.dispose();
    },
  };
}
