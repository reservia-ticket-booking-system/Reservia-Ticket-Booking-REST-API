const sideAngle = 40;
const farthest = 2.6;

export function wrap(value: number, count: number) {
  return ((value % count) + count) % count;
}

export function placeSlide(index: number, position: number, count: number) {
  const half = count / 2;
  const offset = wrap(index - position + half, count) - half;
  const distance = Math.abs(offset);
  const near = Math.min(distance, 1);
  const beyond = Math.max(distance - 1, 0);
  const side = Math.sign(offset);
  const visible = Math.min(farthest, half);

  return {
    transform: `translateX(${side * (near * 64 + beyond * 40)}%) translateZ(${-near * 170 - beyond * 130}px) rotateY(${-side * near * sideAngle}deg)`,
    opacity: Math.min(Math.max((visible - distance) * 2, 0), 1),
    zIndex: 100 - Math.round(distance * 10),
    veil: near * 0.4 + beyond * 0.15,
  };
}
