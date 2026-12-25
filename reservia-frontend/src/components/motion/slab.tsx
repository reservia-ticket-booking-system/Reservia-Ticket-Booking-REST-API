import type { ReactNode } from "react";

const depths = [-3, -1, 1, 3];

type SlabProps = {
  front: ReactNode;
  back: ReactNode;
  edge: string;
  shape?: string;
  className?: string;
};

export function Slab({
  front,
  back,
  edge,
  shape = "",
  className = "",
}: SlabProps) {
  const face = `absolute inset-0 overflow-hidden rounded-card ${shape}`;

  return (
    <div className={`relative transform-3d ${className}`}>
      {depths.map((depth) => (
        <span
          key={depth}
          style={{ transform: `translateZ(${depth}px)` }}
          className={`${face} ${edge}`}
        />
      ))}
      <div className={`${face} translate-z-1 backface-hidden`}>{front}</div>
      <div className={`${face} -translate-z-1 rotate-y-180 backface-hidden`}>
        {back}
      </div>
    </div>
  );
}
