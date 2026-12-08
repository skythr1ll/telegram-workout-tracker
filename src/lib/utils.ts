import type { SetEntry, Workout, WorkoutExercise } from '../types';

export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Local YYYY-MM-DD (not UTC, so evening workouts keep the right date). */
export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  weekday: 'short',
});

const shortDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function formatDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return dateFormatter.format(parseISODate(iso));
}

export function formatShortDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return shortDateFormatter.format(parseISODate(iso));
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 2,
  }).format(value);
}

/** Parse user input allowing a comma as the decimal separator. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(',', '.').replace(/\s+/g, '');
  if (normalized === '') return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function parseReps(text: string): number | null {
  const normalized = text.trim();
  if (normalized === '') return null;
  const value = Math.trunc(Number(normalized));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function cloneSets(sets: SetEntry[]): SetEntry[] {
  return sets.map((set) => ({ ...set, id: createId() }));
}

export function cloneWorkoutExercise(source: WorkoutExercise): WorkoutExercise {
  return {
    ...source,
    id: createId(),
    sets: cloneSets(source.sets),
  };
}

export function cloneWorkout(source: Workout, date: string): Workout {
  const now = new Date().toISOString();
  return {
    ...source,
    id: createId(),
    date,
    comment: source.comment,
    exercises: source.exercises.map(cloneWorkoutExercise),
    createdAt: now,
    updatedAt: now,
  };
}

export function workoutVolume(workout: Workout): number {
  let volume = 0;
  for (const exercise of workout.exercises) {
    if (exercise.inputType !== 'weight') continue;
    for (const set of exercise.sets) {
      if (set.reps !== null && set.load !== null) volume += set.reps * set.load;
    }
  }
  return volume;
}

export function exerciseVolume(exercise: WorkoutExercise): number {
  if (exercise.inputType !== 'weight') return 0;
  return exercise.sets.reduce(
    (sum, set) => sum + (set.reps !== null && set.load !== null ? set.reps * set.load : 0),
    0,
  );
}

export function totalReps(exercise: WorkoutExercise): number {
  return exercise.sets.reduce((sum, set) => sum + (set.reps ?? 0), 0);
}

export function setSummary(set: SetEntry, inputType: WorkoutExercise['inputType']): string {
  const reps = set.reps === null ? '—' : String(set.reps);
  if (inputType === 'reps') return `${reps} повтор.`;
  const load = set.load === null ? '—' : formatNumber(set.load);
  return inputType === 'weight' ? `${load} кг × ${reps}` : `${load} плит. × ${reps}`;
}

export function setsSummary(exercise: WorkoutExercise): string {
  if (exercise.sets.length === 0) return 'Подходы не добавлены';
  return exercise.sets.map((set) => setSummary(set, exercise.inputType)).join(' · ');
}

export function sortWorkoutsDesc(workouts: Workout[]): Workout[] {
  return [...workouts].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.updatedAt < b.updatedAt ? 1 : -1;
  });
}

export function latestWorkoutExercise(
  workouts: Workout[],
  exerciseId: string,
  excludeWorkoutId?: string,
): { workout: Workout; exercise: WorkoutExercise } | null {
  for (const workout of sortWorkoutsDesc(workouts)) {
    if (workout.id === excludeWorkoutId) continue;
    const exercise = workout.exercises.find((item) => item.exerciseId === exerciseId);
    if (exercise) return { workout, exercise };
  }
  return null;
}

const monthFormatter = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' });

export function formatMonthYear(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const label = monthFormatter.format(parseISODate(iso));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** First day of the month containing `iso`. */
export function startOfMonthISO(iso: string): string {
  const date = parseISODate(iso);
  return toISODate(new Date(date.getFullYear(), date.getMonth(), 1));
}

/** Shift a date by whole months, always landing on the 1st to avoid overflow. */
export function addMonthsISO(iso: string, delta: number): string {
  const date = parseISODate(iso);
  return toISODate(new Date(date.getFullYear(), date.getMonth() + delta, 1));
}

/**
 * Calendar cells for the month containing `iso`, Monday-first.
 * Leading/trailing cells outside the month are null.
 */
export function monthGridDates(iso: string): Array<string | null> {
  const date = parseISODate(iso);
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  // JS: Sun=0..Sat=6 -> convert to Mon=0..Sun=6.
  const leading = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7;
  return Array.from({ length: totalCells }, (_, index) => {
    const day = index - leading + 1;
    return day >= 1 && day <= daysInMonth ? toISODate(new Date(year, month, day)) : null;
  });
}

export function groupWorkoutsByDate(workouts: Workout[]): Map<string, Workout[]> {
  const grouped = new Map<string, Workout[]>();
  for (const workout of sortWorkoutsDesc(workouts)) {
    const list = grouped.get(workout.date);
    if (list) list.push(workout);
    else grouped.set(workout.date, [workout]);
  }
  return grouped;
}

/** Consecutive workout days ending today or yesterday. */
export function currentStreakDays(workouts: Workout[]): number {
  const days = new Set(workouts.map((workout) => workout.date));
  let cursor = todayISO();
  if (!days.has(cursor)) cursor = addDaysISO(cursor, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}
