import { ThemeToggle } from "@/components/layout/theme-toggle";

const eventTypes = [
  { name: "Concert", color: "bg-type-concert" },
  { name: "Movie", color: "bg-type-movie" },
  { name: "Bus", color: "bg-type-bus" },
  { name: "Seminar", color: "bg-type-seminar" },
  { name: "Other", color: "bg-type-other" },
];

const states = [
  { name: "Confirmed", style: "bg-success-soft text-success" },
  { name: "In review", style: "bg-warning-soft text-warning" },
  { name: "Cancelled", style: "bg-danger-soft text-danger" },
  { name: "Expired", style: "bg-neutral-soft text-ink-muted" },
  { name: "Held by you", style: "bg-brand-soft text-brand-ink" },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-4 py-6 md:gap-16 md:px-16">
      <header className="flex items-center justify-between gap-4">
        <span className="font-display text-2xl font-bold">Reservia</span>
        <ThemeToggle />
      </header>

      <section className="flex flex-col gap-6">
        <h1 className="font-display text-hero font-extrabold tracking-tight">
          Every seat, <br />a story.
        </h1>
        <p className="max-w-xl text-ink-muted">
          Pick a seat on the map, pay with bKash and carry the ticket on your
          phone.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-section font-semibold">Event types</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {eventTypes.map((type) => (
            <li
              key={type.name}
              className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 font-semibold"
            >
              <span className={`size-8 shrink-0 rounded-full ${type.color}`} />
              {type.name}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-section font-semibold">States</h2>
        <ul className="flex flex-wrap gap-3">
          {states.map((state) => (
            <li
              key={state.name}
              className={`rounded-full px-4 py-2 text-label font-semibold ${state.style}`}
            >
              {state.name}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4 rounded-card bg-surface p-4 md:p-6">
        <h2 className="font-display text-title font-bold">Page title</h2>
        <p className="text-card font-semibold">Card title</p>
        <p lang="bn">আপনার আসন বেছে নিন, বিকাশে টাকা দিন।</p>
        <p className="font-display text-title font-bold">৳ 1,500</p>
        <p className="font-mono font-semibold">RSV-7K2M-9QXA</p>
      </section>
    </main>
  );
}
