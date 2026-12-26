import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShadowMaterial,
  SRGBColorSpace,
  type BufferGeometry,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const names = {
  surface: "--surface",
  raised: "--surface-raised",
  ink: "--ink",
  muted: "--ink-muted",
  line: "--line-strong",
  brand: "--brand",
  onBrand: "--on-brand",
  accent: "--accent",
  onAccent: "--on-accent",
  taken: "--seat-unavailable",
  dark: "--seat-blocked",
  success: "--success",
  warning: "--warning",
  danger: "--danger",
} as const;

export const white = "#ffffff";
export const coal = "#1b1d22";

export type Look = Record<keyof typeof names, string> & {
  font: string;
  isDark: boolean;
};

export type Facts = { name: string; role: string; share: number };

export type Model = {
  root: Object3D;
  camera: PerspectiveCamera;
  roomNeeded?: number;
  arrive?: (timeline: gsap.core.Timeline) => void;
  enter?: (timeline: gsap.core.Timeline) => void;
  leave?: (timeline: gsap.core.Timeline) => void;
  idle?: (timeline: gsap.core.Timeline) => void;
  wake?: (timeline: gsap.core.Timeline) => void;
};

export function readLook(canvas: HTMLElement): Look {
  const page = getComputedStyle(document.documentElement);
  const colors = Object.fromEntries(
    Object.entries(names).map(([key, name]) => [
      key,
      page.getPropertyValue(name).trim(),
    ]),
  ) as Record<keyof typeof names, string>;
  return {
    ...colors,
    font: getComputedStyle(canvas).fontFamily,
    isDark: document.documentElement.dataset.theme === "dark",
  };
}

export function paint(color: string, roughness = 0.5, metalness = 0) {
  return new MeshStandardMaterial({
    color: new Color(color),
    roughness,
    metalness,
  });
}

export function solid(
  geometry: BufferGeometry,
  material: MeshStandardMaterial,
) {
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function block(
  width: number,
  height: number,
  depth: number,
  radius: number,
  material: MeshStandardMaterial,
) {
  return solid(
    new RoundedBoxGeometry(width, height, depth, 5, radius),
    material,
  );
}

export function rod(
  radius: number,
  height: number,
  material: MeshStandardMaterial,
  topRadius = radius,
) {
  return solid(new CylinderGeometry(topRadius, radius, height, 40), material);
}

export function shade(size: number, look: Look) {
  const mesh = new Mesh(
    new PlaneGeometry(size, size),
    new ShadowMaterial({ opacity: look.isDark ? 0.5 : 0.2 }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

export function drawing(
  width: number,
  height: number,
  draw: (pen: CanvasRenderingContext2D) => void,
) {
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  const pen = sheet.getContext("2d");
  if (pen) draw(pen);
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function sticker(width: number, height: number, texture: CanvasTexture) {
  return new Mesh(
    new PlaneGeometry(width, height),
    new MeshBasicMaterial({ map: texture, transparent: true }),
  );
}
