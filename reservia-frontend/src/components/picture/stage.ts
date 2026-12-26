import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  DirectionalLight,
  Group,
  InstancedMesh,
  MathUtils,
  Material,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  Scene,
  Texture,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { readLook, type Facts, type Look, type Model } from "./kit";

gsap.registerPlugin(ScrollTrigger);

type Maker = (look: Look, facts: Facts) => Model;

const models = {
  pass: () => import("./models/pass").then((file) => file.makePass),
  details: () => import("./models/details").then((file) => file.makeKeys),
  lock: () => import("./models/lock").then((file) => file.makeLock),
  devices: () => import("./models/devices").then((file) => file.makeDevices),
  concert: () => import("./models/concert").then((file) => file.makeConcert),
  movie: () => import("./models/movie").then((file) => file.makeMovie),
  bus: () => import("./models/bus").then((file) => file.makeBus),
  seminar: () => import("./models/seminar").then((file) => file.makeSeminar),
  other: () => import("./models/other").then((file) => file.makeOther),
  trip: () => import("./models/trip").then((file) => file.makeTrip),
  seats: () => import("./models/seats").then((file) => file.makeSeats),
  seatWall: () => import("./models/seats").then((file) => file.makeSeatWall),
  question: () => import("./models/question").then((file) => file.makeQuestion),
  letter: () => import("./models/letter").then((file) => file.makeLetter),
  papers: () => import("./models/papers").then((file) => file.makePapers),
  coins: () => import("./models/coins").then((file) => file.makeCoins),
  hourglass: () =>
    import("./models/hourglass").then((file) => file.makeHourglass),
  compass: () => import("./models/compass").then((file) => file.makeCompass),
  place: () => import("./models/place").then((file) => file.makePlace),
} satisfies Record<string, () => Promise<Maker>>;

export type PictureName = keyof typeof models;

type View = {
  canvas: HTMLCanvasElement;
  scene: Scene;
  model: Model;
  slide: Element | null;
  isSeen: boolean;
  idle: gsap.core.Timeline | null;
  needsDrawing: boolean;
  onDrawn: () => void;
};

type Studio = {
  renderer: WebGLRenderer;
  light: ReturnType<PMREMGenerator["fromScene"]>;
};

const sharpest = 2;
const patience = 1000;
const views = new Set<View>();
let studio: Studio | null = null;
let closing: ReturnType<typeof setTimeout> | undefined;

function openStudio() {
  clearTimeout(closing);
  if (studio) return studio;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setScissorTest(true);
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const light = generator.fromScene(room, 0.04);
  room.dispose();
  generator.dispose();
  renderer.domElement.addEventListener("webglcontextrestored", drawAll);
  studio = { renderer, light };
  gsap.ticker.add(drawWaiting);
  return studio;
}

function closeStudio() {
  if (!studio || views.size > 0) return;
  gsap.ticker.remove(drawWaiting);
  studio.light.dispose();
  studio.renderer.dispose();
  studio.renderer.forceContextLoss();
  studio = null;
}

function mayPlay({ isSeen, slide }: View) {
  return isSeen && !slide?.hasAttribute("inert");
}

function drawAll() {
  for (const view of views) view.needsDrawing = true;
}

function drawWaiting() {
  for (const view of views) {
    if (view.needsDrawing && view.isSeen) draw(view);
  }
}

function draw(view: View) {
  if (!studio) return;
  const { canvas, scene, model } = view;
  const { width, height } = canvas;
  const pen = canvas.getContext("2d");
  if (!pen || !canvas.clientWidth || !canvas.clientHeight) return;
  view.needsDrawing = false;

  const { renderer } = studio;
  const { domElement } = renderer;
  if (domElement.width < width || domElement.height < height) {
    renderer.setSize(
      Math.max(domElement.width, width),
      Math.max(domElement.height, height),
      false,
    );
  }
  renderer.setViewport(0, 0, width, height);
  renderer.setScissor(0, 0, width, height);
  renderer.render(scene, model.camera);
  pen.clearRect(0, 0, width, height);
  pen.drawImage(
    domElement,
    0,
    domElement.height - height,
    width,
    height,
    0,
    0,
    width,
    height,
  );
  view.onDrawn();
}

function throwAway(scene: Scene) {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (object instanceof InstancedMesh) object.dispose();
    object.geometry.dispose();
    const material: unknown = object.material;
    if (!(material instanceof Material)) return;
    if ("map" in material && material.map instanceof Texture) {
      material.map.dispose();
    }
    material.dispose();
  });
}

function makeScene(model: Model, follower: Group, light: Studio["light"]) {
  const scene = new Scene();
  scene.environment = light.texture;
  scene.environmentIntensity = 0.55;
  const sun = new DirectionalLight("#ffffff", 2.1);
  sun.position.set(-3, 6, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -4;
  sun.shadow.camera.right = 4;
  sun.shadow.camera.top = 4;
  sun.shadow.camera.bottom = -4;
  sun.shadow.camera.far = 20;
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.02;
  follower.add(model.root);
  scene.add(sun, follower);
  return scene;
}

function addMotion(view: View, follower: Group) {
  const { canvas, model } = view;
  const ask = () => {
    view.needsDrawing = true;
  };
  const media = gsap.matchMedia();

  media.add("(prefers-reduced-motion: no-preference)", (_, contextSafe) => {
    const rest = () => {
      if (!model.idle) return;
      view.idle = gsap.timeline({ paused: !mayPlay(view), onUpdate: ask });
      model.idle(view.idle);
    };
    const onComplete = contextSafe?.(rest) as () => void;
    if (model.arrive) {
      model.arrive(gsap.timeline({ onUpdate: ask, onComplete }));
    }
    const entering = gsap.timeline({
      paused: true,
      defaults: { ease: "power2.out" },
      onUpdate: ask,
    });
    if (model.enter) {
      model.enter(entering);
      entering.eventCallback("onComplete", onComplete);
    }
    const arrival = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        entering.play();
        arrival.disconnect();
      },
      { threshold: 0.4 },
    );
    arrival.observe(canvas);
    model.leave?.(
      gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: ask,
        scrollTrigger: { start: 0, end: 600, scrub: 0.6 },
      }),
    );

    const card = canvas.closest("[data-picture-card]");
    const area = card?.querySelector("[data-wakes-picture]") ?? card ?? canvas;
    const waking = gsap.timeline({ paused: true, onUpdate: ask });
    model.wake?.(waking);
    const wake = () => void waking.play();
    const sleep = () => {
      if (area.matches(":hover, :focus-within")) return;
      waking.reverse();
    };
    area.addEventListener("pointerenter", wake);
    area.addEventListener("focusin", wake);
    area.addEventListener("pointerleave", sleep);
    area.addEventListener("focusout", sleepSoon);
    function sleepSoon() {
      requestAnimationFrame(sleep);
    }

    return () => {
      arrival.disconnect();
      view.idle = null;
      area.removeEventListener("pointerenter", wake);
      area.removeEventListener("focusin", wake);
      area.removeEventListener("pointerleave", sleep);
      area.removeEventListener("focusout", sleepSoon);
      ask();
    };
  });

  media.add(
    "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
    () => {
      const settings = { duration: 0.7, ease: "power3", onUpdate: ask };
      const turnX = gsap.quickTo(follower.rotation, "x", settings);
      const turnY = gsap.quickTo(follower.rotation, "y", settings);
      const follow = ({ clientX, clientY }: PointerEvent) => {
        if (!mayPlay(view)) return;
        const box = canvas.getBoundingClientRect();
        const x = (clientX - box.left - box.width / 2) / window.innerWidth;
        const y = (clientY - box.top - box.height / 2) / window.innerHeight;
        turnX(y * 0.35);
        turnY(x * 0.8);
      };
      window.addEventListener("pointermove", follow, { passive: true });
      return () => window.removeEventListener("pointermove", follow);
    },
  );

  return () => media.revert();
}

export async function openView(
  canvas: HTMLCanvasElement,
  picture: PictureName,
  facts: Facts,
  onDrawn: () => void,
) {
  const { font } = readLook(canvas);
  const [make] = await Promise.all([
    models[picture]() as Promise<Maker>,
    document.fonts
      .load(`800 40px ${font}`, `${facts.name} Reservia ৳`)
      .catch(() => null),
  ]);

  const { light } = openStudio();
  let follower = new Group();
  let model = make(readLook(canvas), facts);
  const view: View = {
    canvas,
    model,
    scene: makeScene(model, follower, light),
    slide: canvas.closest("[data-slide]"),
    isSeen: false,
    idle: null,
    needsDrawing: true,
    onDrawn,
  };
  views.add(view);
  let stopMotion = addMotion(view, follower);

  function build() {
    stopMotion();
    throwAway(view.scene);
    follower = new Group();
    model = make(readLook(canvas), facts);
    view.model = model;
    view.scene = makeScene(model, follower, light);
    fit();
    stopMotion = addMotion(view, follower);
  }

  function fit() {
    const sharpness = Math.min(window.devicePixelRatio, sharpest);
    const width = Math.round(canvas.clientWidth * sharpness);
    const height = Math.round(canvas.clientHeight * sharpness);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const { camera, roomNeeded = 0 } = view.model;
    camera.userData.fov ??= camera.fov;
    camera.aspect = width / height;
    const tightness = Math.max(roomNeeded / camera.aspect, 1);
    const half = MathUtils.degToRad(camera.userData.fov / 2);
    camera.fov = MathUtils.radToDeg(
      Math.atan(Math.tan(half) * tightness) * 2,
    );
    camera.updateProjectionMatrix();
    view.needsDrawing = true;
    if (view.isSeen) draw(view);
  }

  const resizer = new ResizeObserver(fit);
  resizer.observe(canvas);
  const rest = () => view.idle?.paused(!mayPlay(view));
  const watcher = new IntersectionObserver(([entry]) => {
    view.isSeen = entry.isIntersecting;
    rest();
  });
  watcher.observe(canvas);
  const turns = new MutationObserver(rest);
  if (view.slide) turns.observe(view.slide, { attributeFilter: ["inert"] });
  const theme = new MutationObserver(build);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  return () => {
    resizer.disconnect();
    watcher.disconnect();
    turns.disconnect();
    theme.disconnect();
    stopMotion();
    throwAway(view.scene);
    views.delete(view);
    if (views.size === 0) closing = setTimeout(closeStudio, patience);
  };
}
