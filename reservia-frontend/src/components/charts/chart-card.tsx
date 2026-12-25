import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

type ChartCardProps = {
  title: string;
  text: string;
  heads: string[];
  rows: (string | number)[][];
  className?: string;
  children: ReactNode;
};

export function ChartCard({
  title,
  text,
  heads,
  rows,
  className = "",
  children,
}: ChartCardProps) {
  return (
    <Card className={`flex min-w-0 flex-col gap-5 ${className}`}>
      <div>
        <h2 className="text-card font-semibold">{title}</h2>
        <p className="text-label text-ink-muted">{text}</p>
      </div>
      {rows.length > 0 ? (
        <>
          <div className="flex flex-1 flex-col justify-center">{children}</div>
          <details className="group border-t border-line pt-2">
            <summary className="flex h-12 cursor-pointer items-center gap-1 text-label font-semibold text-ink-muted hover:text-ink">
              See the numbers
              <ChevronDown
                size={16}
                aria-hidden
                className="transition-transform duration-150 group-open:rotate-180"
              />
            </summary>
            <div
              tabIndex={0}
              role="region"
              aria-label={`Numbers: ${title}`}
              className="max-h-72 overflow-auto"
            >
              <table className="w-full text-label">
                <thead>
                  <tr>
                    {heads.map((head, index) => (
                      <th
                        key={head}
                        scope="col"
                        className={`sticky top-0 bg-surface px-2 py-2 font-semibold text-ink-muted ${index > 0 ? "text-right" : "text-left"}`}
                      >
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((cells, line) => (
                    <tr key={line} className="border-t border-line">
                      {cells.map((cell, index) => (
                        <td
                          key={heads[index]}
                          className={`px-2 py-2 ${index > 0 ? "text-right tabular-nums" : "break-words"}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <p className="grid min-h-40 flex-1 place-items-center rounded-control bg-surface-raised p-6 text-center text-label text-ink-muted">
          Nothing to show yet.
        </p>
      )}
    </Card>
  );
}
