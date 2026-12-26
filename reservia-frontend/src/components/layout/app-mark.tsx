import { brandOrange } from "@/styles/colors";

const ticket =
  "M20 9h24a5 5 0 0 1 5 5v13a5 5 0 0 0 0 10v13a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5V37a5 5 0 0 0 0-10V14a5 5 0 0 1 5-5z";
const letter = "M26 43V21h7a6.5 6.5 0 0 1 0 13h-7M33.5 34l5 9";

export function AppMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <rect width="64" height="64" fill={brandOrange} />
      <g transform="translate(32 32) rotate(-10) scale(0.92) translate(-32 -32)">
        <path d={ticket} fill="#ffffff" />
        <path
          d={letter}
          fill="none"
          stroke={brandOrange}
          strokeWidth="5.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
