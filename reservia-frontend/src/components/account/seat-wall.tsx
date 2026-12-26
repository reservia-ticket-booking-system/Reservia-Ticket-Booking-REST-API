const seats = Array.from({ length: 24 }, (_, index) => index);
const picked = [8, 9];

export function SeatWall() {
  return (
    <div aria-hidden className="w-fit perspective-[700px]">
      <div className="grid rotate-x-30 -rotate-z-6 grid-cols-6 gap-2.5 transform-3d">
        {seats.map((seat) => (
          <span
            key={seat}
            style={{ animationDelay: `${seat * 35}ms` }}
            className={`size-9 rounded-lg motion-safe:animate-seat-rise xl:size-11 2xl:size-14 ${picked.includes(seat) ? "translate-z-10 bg-on-brand shadow-raised" : "bg-on-brand/25"}`}
          />
        ))}
      </div>
    </div>
  );
}
