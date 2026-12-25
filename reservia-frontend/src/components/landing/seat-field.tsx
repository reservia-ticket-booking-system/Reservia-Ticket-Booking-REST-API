import styles from "./landing.module.css";

const seats = Array.from({ length: 48 }, (_, index) => index);
const yours = 27;

export function SeatField() {
  return (
    <div
      aria-hidden
      className={`grid h-64 place-items-center perspective-[900px] sm:h-80 lg:h-96 ${styles.ground}`}
    >
      <div
        className={`grid grid-cols-8 gap-3 transform-[rotateX(52deg)_rotateZ(-24deg)] transform-3d md:gap-4 ${styles.field}`}
      >
        {seats.map((seat) =>
          seat === yours ? (
            <span
              key={seat}
              className="size-9 rounded-lg bg-on-accent/25 transform-3d md:size-12"
            >
              <span
                className={`block size-full transform-[translateZ(2.5rem)] rounded-lg bg-brand shadow-[0_0.6rem_0_rgb(0_0_0/0.3)] ${styles.yours}`}
              />
            </span>
          ) : (
            <span
              key={seat}
              className="size-9 rounded-lg bg-on-accent/25 shadow-[0_0.35rem_0_rgb(0_0_0/0.2)] md:size-12"
            />
          ),
        )}
      </div>
    </div>
  );
}
