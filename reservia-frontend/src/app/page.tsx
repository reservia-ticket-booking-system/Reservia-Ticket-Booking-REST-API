import { Mail, OctagonX, Search, Ticket } from "lucide-react";
import { EventCard, type EventSummary } from "@/components/events/event-card";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";

const sampleEvents: EventSummary[] = [
  {
    id: 1,
    name: "Night Frequencies Live",
    type: "concert",
    startsAt: "2027-01-08T13:30:00.000Z",
    location: { name: "Meghna Hall", city: "Dhaka" },
    pricePerTicket: 1500,
    availableSeats: 44,
    isAvailable: true,
  },
  {
    id: 2,
    name: "The Long Monsoon",
    type: "movie",
    startsAt: "2027-01-13T12:00:00.000Z",
    location: { name: "Screen 2, Lalbagh Cinema", city: "Dhaka" },
    pricePerTicket: 450,
    availableSeats: 24,
    isAvailable: true,
  },
  {
    id: 3,
    name: "Dhaka to Cox's Bazar",
    type: "bus",
    startsAt: "2027-01-19T16:30:00.000Z",
    location: { name: "Arambagh Counter", city: "Dhaka" },
    pricePerTicket: 1200,
    availableSeats: 0,
    isAvailable: true,
  },
  {
    id: 4,
    name: "Startup Pitch Night",
    type: "seminar",
    startsAt: "2027-01-23T10:00:00.000Z",
    location: { name: "Riverside Centre", city: "Dhaka" },
    pricePerTicket: 300,
    availableSeats: 89,
    isAvailable: true,
  },
  {
    id: 5,
    name: "Rooftop Comedy Hour",
    type: "other",
    startsAt: "2027-01-28T14:00:00.000Z",
    location: { name: "Gulshan Rooftop", city: "Dhaka" },
    pricePerTicket: 800,
    availableSeats: 80,
    isAvailable: false,
  },
  {
    id: 6,
    name: "বসন্ত উৎসব: গান আর কবিতার রাত",
    type: "concert",
    startsAt: "2027-01-30T13:00:00.000Z",
    location: { name: "Meghna Hall", city: "Dhaka" },
    pricePerTicket: 1000,
    availableSeats: 680,
    isAvailable: true,
  },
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

      <section className="flex flex-col gap-6">
        <h2 className="text-section font-semibold">Events</h2>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sampleEvents.map((event) => (
            <li key={event.id} className="rise-3d">
              <EventCard event={event} />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-section font-semibold">Buttons</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="large">
            <Search size={20} aria-hidden />
            Find an event
          </Button>
          <Button>
            <Ticket size={20} aria-hidden />
            Show ticket
          </Button>
          <Button variant="secondary">Details</Button>
          <Button variant="plain">Forgot password?</Button>
          <Button loading>Sending</Button>
          <Button disabled>Sold out</Button>
          <Dialog
            tone="danger"
            title="Cancel this booking?"
            description="Seats C6 and C7 are free for everybody again. We send ৳ 3,000 back to the bKash number you paid from."
            trigger={
              <Button variant="danger-outline">
                <OctagonX size={20} aria-hidden />
                Cancel booking
              </Button>
            }
          >
            <DialogClose>
              <Button variant="secondary">Keep my seats</Button>
            </DialogClose>
            <DialogClose>
              <Button variant="danger">
                <OctagonX size={20} aria-hidden />
                Yes, cancel
              </Button>
            </DialogClose>
          </Dialog>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-5">
          <h2 className="text-card font-semibold">Fields</h2>
          <TextField
            label="Email"
            type="email"
            icon={Mail}
            placeholder="nadia@example.com"
            hint="We send the code here."
          />
          <TextField
            label="Transaction ID"
            defaultValue="DAB8K2"
            error="8 to 12 letters and numbers."
          />
        </Card>
        <Card className="flex flex-col gap-5">
          <h2 className="text-card font-semibold">States</h2>
          <div className="flex flex-wrap gap-3">
            <Badge tone="success">Confirmed</Badge>
            <Badge tone="warning">In review</Badge>
            <Badge tone="danger">Cancelled</Badge>
            <Badge tone="neutral">Expired</Badge>
            <Badge tone="brand">Held by you</Badge>
          </div>
        </Card>
      </section>
    </main>
  );
}
