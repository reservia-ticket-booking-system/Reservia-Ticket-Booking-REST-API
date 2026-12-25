import type { ComponentProps, ReactNode } from "react";

type DataTableProps = {
  label: string;
  heads: { name: string; isNumber?: boolean; isHidden?: boolean }[];
  children: ReactNode;
};

export function DataTable({ label, heads, children }: DataTableProps) {
  return (
    <div className="@container overflow-hidden rounded-card bg-surface shadow-card">
      <table
        role="table"
        aria-label={label}
        className="block w-full @3xl:table"
      >
        <thead
          role="rowgroup"
          className="hidden bg-surface-raised @3xl:table-header-group"
        >
          <tr role="row">
            {heads.map(({ name, isNumber, isHidden }) => (
              <th
                key={name}
                role="columnheader"
                scope="col"
                className={`px-4 py-3 text-label font-semibold text-ink-muted first:pl-5 last:pr-5 ${isNumber ? "text-right" : "text-left"}`}
              >
                <span className={isHidden ? "sr-only" : ""}>{name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block @3xl:table-row-group">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function DataRow({ className = "", ...props }: ComponentProps<"tr">) {
  return (
    <tr
      role="row"
      className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line p-4 first:border-t-0 @3xl:table-row @3xl:first:border-t ${className}`}
      {...props}
    />
  );
}

type DataCellProps = ComponentProps<"td"> & {
  label?: string;
  isNumber?: boolean;
};

export function DataCell({
  label,
  isNumber = false,
  className = "",
  children,
  ...props
}: DataCellProps) {
  return (
    <td
      role="cell"
      className={`@3xl:px-4 @3xl:py-3 @3xl:align-middle @3xl:first:pl-5 @3xl:last:pr-5 ${isNumber ? "tabular-nums @3xl:text-right" : ""} ${className}`}
      {...props}
    >
      {label && (
        <span className="text-label text-ink-muted @3xl:hidden">{label} </span>
      )}
      {children}
    </td>
  );
}
