import { Clock3 } from "lucide-react";
import { Notice } from "@/components/ui/notice";
import { dayOf, formatDuration, minutesBetween } from "@/lib/input-time";

const longest = 24 * 60;

export function LengthNote({ start, end }: { start: string; end: string }) {
  if (!start || !end) return null;

  const minutes = minutesBetween(start, end);
  if (minutes <= 0) {
    return (
      <Notice tone="danger" title="The end is not after the start">
        Change one of them.
      </Notice>
    );
  }
  if (minutes >= longest) {
    return (
      <Notice
        tone="warning"
        title={`Takes ${formatDuration(minutes)}. Is that right?`}
      >
        Look at the days and at AM and PM again.
      </Notice>
    );
  }
  return (
    <Notice tone="success" icon={Clock3} title={`Takes ${formatDuration(minutes)}`}>
      {dayOf(start) !== dayOf(end) && "It ends on the next day."}
    </Notice>
  );
}
