import { useState } from "react";

/**
 * Counts the times a sheet has opened, and 0 before the first. As the key of the form that
 * draws the sheet, it starts each visit afresh and still lets the last one slide away.
 */
export function useVisit(open: boolean): number {
  const [visit, setVisit] = useState({ open, count: open ? 1 : 0 });
  if (visit.open !== open) setVisit({ open, count: visit.count + (open ? 1 : 0) });
  return visit.count;
}
