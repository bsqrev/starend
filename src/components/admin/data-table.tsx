import type { TableHTMLAttributes } from "react";
import { cn } from "@/components/evacor-ui/cn";
import { Table } from "@/components/evacor-ui/table";

/**
 * A table for a flush SuitePanel: it scrolls sideways inside the panel (never the page) and
 * insets its first and last columns to the panel's padding. Layout only; the table is the system's.
 */
export function DataTable({
  minWidth = 720,
  label = "Table",
  className,
  style,
  ...props
}: TableHTMLAttributes<HTMLTableElement> & { minWidth?: number; label?: string }) {
  return (
    // Focusable and named so a keyboard user can scroll it sideways (WCAG 2.1.1).
    <div className="overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
      <Table
        className={cn(
          "[&_th]:pt-3.5",
          "[&_td:first-child]:pl-7 [&_th:first-child]:pl-7 [&_td:last-child]:pr-7 [&_th:last-child]:pr-7",
          "[@media(max-width:720px)]:[&_td:first-child]:pl-[18px] [@media(max-width:720px)]:[&_th:first-child]:pl-[18px]",
          "[@media(max-width:720px)]:[&_td:last-child]:pr-[18px] [@media(max-width:720px)]:[&_th:last-child]:pr-[18px]",
          className,
        )}
        style={{ minWidth, ...style }}
        {...props}
      />
    </div>
  );
}
