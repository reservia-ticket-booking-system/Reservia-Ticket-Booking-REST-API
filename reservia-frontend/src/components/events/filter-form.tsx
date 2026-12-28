"use client";

import { ListFilter, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type SubmitEvent,
} from "react";
import { DayRange } from "@/components/time/day-field";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import {
  filterLink,
  readFilters,
  sorts,
  type EventFilters,
} from "@/lib/event-filters";

type FilterFormProps = { filters: EventFilters; cities: string[] };

export function FilterForm({ filters, cities }: FilterFormProps) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const { city, from, to, minPrice, maxPrice } = filters;
  const [isOpen, setIsOpen] = useState(
    Boolean(city || from || to || minPrice || maxPrice),
  );

  function show(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const next = readFilters(values as Record<string, string>);
    startTransition(() => router.push(filterLink(next), { scroll: false }));
  }

  function showAtOnce(event: ChangeEvent<HTMLElement>) {
    if (event.target instanceof HTMLSelectElement) form.current?.requestSubmit();
  }

  return (
    <form
      ref={form}
      action="/events"
      onSubmit={show}
      onChange={showAtOnce}
      className="grid gap-4 rounded-card bg-surface p-4 shadow-card sm:grid-cols-2 md:p-6 lg:grid-cols-12"
    >
      <input type="hidden" name="type" value={filters.type} />
      <TextField
        label="Event name"
        name="search"
        type="search"
        icon={Search}
        maxLength={100}
        placeholder="Name, place or organizer"
        defaultValue={filters.search}
        className="sm:col-span-2 lg:col-span-6"
      />
      <Button
        variant="secondary"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="sm:hidden"
      >
        <ListFilter size={20} aria-hidden />
        {isOpen ? "Fewer filters" : "More filters"}
      </Button>
      <div className={isOpen ? "contents" : "hidden sm:contents"}>
        <SelectField
          label="City"
          name="city"
          defaultValue={city}
          className="lg:col-span-3"
        >
          <option value="">Every city</option>
          {cities.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </SelectField>
        <SelectField
          label="Sort"
          name="sort"
          defaultValue={filters.sort}
          className="lg:col-span-3"
        >
          {Object.entries(sorts).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <DayRange from={from} to={to} isFuture className="lg:col-span-3" />
        <TextField
          label="Price from, ৳"
          name="minPrice"
          inputMode="numeric"
          defaultValue={minPrice}
          className="lg:col-span-2"
        />
        <TextField
          label="Price up to, ৳"
          name="maxPrice"
          inputMode="numeric"
          defaultValue={maxPrice}
          className="lg:col-span-2"
        />
      </div>
      <Button
        type="submit"
        loading={isPending}
        className="h-13! self-end sm:col-span-2"
      >
        {!isPending && <Search size={20} aria-hidden />}
        Search
      </Button>
    </form>
  );
}
