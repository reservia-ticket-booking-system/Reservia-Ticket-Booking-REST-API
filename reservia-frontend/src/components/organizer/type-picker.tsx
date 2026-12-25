import { eventTypes } from "@/components/events/event-types";
import { TypeMark } from "@/components/events/type-mark";
import type { EventType } from "@/lib/api/types";

type TypePickerProps = { value: EventType; onChange: (type: EventType) => void };

export function TypePicker({ value, onChange }: TypePickerProps) {
  return (
    <fieldset>
      <legend className="mb-4 text-card font-semibold">What is it?</legend>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {(Object.keys(eventTypes) as EventType[]).map((type) => (
          <label
            key={type}
            className="flex cursor-pointer flex-col items-center gap-2 rounded-card border border-line bg-surface py-4 text-label font-semibold transition-colors duration-150 hover:bg-surface-raised has-checked:border-brand has-checked:ring-1 has-checked:ring-brand has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
          >
            <input
              type="radio"
              name="type"
              value={type}
              defaultChecked={type === value}
              onChange={() => onChange(type)}
              className="sr-only"
            />
            <TypeMark type={type} size="large" />
            {eventTypes[type].name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
