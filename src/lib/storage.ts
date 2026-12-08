import { seedExercises } from '../data/exercises';
import type { AppData, Exercise, InputType, Workout } from '../types';

export const STORAGE_KEY = 'workout-diary-twa:v1';

const INPUT_TYPES: InputType[] = ['weight', 'plates', 'reps'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

function normalizeExercises(raw: unknown): Exercise[] {
  if (!Array.isArray(raw)) return seedExercises();
  const exercises: Exercise[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const id = asString(item.id);
    const name = asString(item.name).trim();
    if (!id || !name) continue;
    const inputType = INPUT_TYPES.includes(item.inputType as InputType)
      ? (item.inputType as InputType)
      : 'reps';
    exercises.push({
      id,
      name,
      muscleGroup: asString(item.muscleGroup, 'Другое') || 'Другое',
      inputType,
      archived: item.archived === true,
      builtin: item.builtin === true,
      createdAt: asString(item.createdAt, new Date().toISOString()),
    });
  }
  return exercises.length > 0 ? exercises : seedExercises();
}

function normalizeWorkouts(raw: unknown): Workout[] {
  if (!Array.isArray(raw)) return [];
  const workouts: Workout[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const id = asString(item.id);
    const date = asString(item.date);
    if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const rawExercises = Array.isArray(item.exercises) ? item.exercises : [];
    const exercises = rawExercises
      .filter(isRecord)
      .map((exercise, exerciseIndex) => {
        const rawSets = Array.isArray(exercise.sets) ? exercise.sets : [];
        const inputType = INPUT_TYPES.includes(exercise.inputType as InputType)
          ? (exercise.inputType as InputType)
          : 'reps';
        return {
          id: asString(exercise.id, `restored-exercise-${exerciseIndex}`),
          exerciseId: asString(exercise.exerciseId),
          name: asString(exercise.name, 'Упражнение'),
          muscleGroup: asString(exercise.muscleGroup, 'Другое'),
          inputType,
          comment: asString(exercise.comment),
          sets: rawSets.filter(isRecord).map((set, setIndex) => ({
            id: asString(set.id, `restored-set-${setIndex}`),
            reps: asNullableNumber(set.reps),
            load: asNullableNumber(set.load),
            warmup: set.warmup === true,
          })),
        };
      })
      .filter((exercise) => exercise.exerciseId !== '');
    workouts.push({
      id,
      date,
      comment: asString(item.comment),
      exercises,
      createdAt: asString(item.createdAt, new Date().toISOString()),
      updatedAt: asString(item.updatedAt, new Date().toISOString()),
    });
  }
  return workouts;
}

/**
 * Validate/normalize data coming from localStorage or from an imported backup.
 * Throws only when the top-level shape is completely unusable.
 */
export function normalizeAppData(raw: unknown): AppData {
  if (!isRecord(raw)) {
    throw new Error('Некорректный файл данных');
  }
  return {
    version: 1,
    exercises: normalizeExercises(raw.exercises),
    workouts: normalizeWorkouts(raw.workouts),
  };
}

export function createInitialData(): AppData {
  return {
    version: 1,
    exercises: seedExercises(),
    workouts: [],
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialData();
    return normalizeAppData(JSON.parse(raw) as unknown);
  } catch {
    return createInitialData();
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage can be unavailable/full in rare WebView cases; the in-memory
    // state still keeps the app usable for the current session.
  }
}

export function exportFileName(): string {
  const date = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `workout-diary-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}
