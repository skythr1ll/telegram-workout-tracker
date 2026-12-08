import type { BodyWeightEntry } from '../types';
import { addDaysISO } from './utils';

export function sortBodyWeightsAsc(entries: BodyWeightEntry[]): BodyWeightEntry[] {
  return [...entries].sort((a, b) =>
    a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.updatedAt.localeCompare(b.updatedAt),
  );
}

export function sortBodyWeightsDesc(entries: BodyWeightEntry[]): BodyWeightEntry[] {
  return sortBodyWeightsAsc(entries).reverse();
}

/** Insert or replace the entry for the same date (one entry per day). */
export function upsertBodyWeight(
  entries: BodyWeightEntry[],
  entry: BodyWeightEntry,
): BodyWeightEntry[] {
  const withoutSameDate = entries.filter((item) => item.date !== entry.date);
  return [...withoutSameDate, entry];
}

export interface BodyWeightStats {
  latest: BodyWeightEntry | null;
  previous: BodyWeightEntry | null;
  /** latest minus the previous chronological entry, null when unavailable. */
  changeFromPrevious: number | null;
  /** latest minus the first entry inside the period. */
  changeInPeriod: number | null;
  min: number | null;
  max: number | null;
  /** Mean of the entries inside the selected period. */
  average: number | null;
  periodEntries: BodyWeightEntry[];
}

export function getBodyWeightStats(
  entries: BodyWeightEntry[],
  periodDays: number | null,
  today: string,
): BodyWeightStats {
  const sorted = sortBodyWeightsAsc(entries);
  const latest = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  const previous = sorted.length > 1 ? sorted[sorted.length - 2] : null;
  const periodEntries =
    periodDays === null
      ? sorted
      : sorted.filter((entry) => entry.date >= addDaysISO(today, -(periodDays - 1)));
  const firstInPeriod = periodEntries.length > 0 ? periodEntries[0] : null;

  const values = periodEntries.map((entry) => entry.weightKg);
  return {
    latest,
    previous,
    changeFromPrevious:
      latest && previous ? round1(latest.weightKg - previous.weightKg) : null,
    changeInPeriod:
      latest && firstInPeriod && periodEntries.length > 1
        ? round1(latest.weightKg - firstInPeriod.weightKg)
        : null,
    min: values.length > 0 ? Math.min(...values) : null,
    max: values.length > 0 ? Math.max(...values) : null,
    average:
      values.length > 0
        ? round1(values.reduce((sum, value) => sum + value, 0) / values.length)
        : null,
    periodEntries,
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Plausible body-weight validation used by the form. */
export function isPlausibleBodyWeight(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value > 0 && value <= 500;
}
