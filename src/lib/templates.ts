import type {
  Exercise,
  SetEntry,
  Workout,
  WorkoutExercise,
  WorkoutTemplate,
} from '../types';
import { createId, todayISO } from './utils';

export interface SkippedTemplateItem {
  exerciseId: string;
  name: string;
  reason: 'missing' | 'archived';
}

export interface TemplateConversion {
  workout: Workout;
  skipped: SkippedTemplateItem[];
}

function emptyPlannedSet(warmup: boolean): SetEntry {
  return { id: createId(), reps: null, load: null, warmup };
}

/** Items of a template whose exercise is missing from the catalog or archived. */
export function getSkippedTemplateItems(
  template: WorkoutTemplate,
  exercises: Exercise[],
): SkippedTemplateItem[] {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const skipped: SkippedTemplateItem[] = [];
  for (const item of template.items) {
    const exercise = byId.get(item.exerciseId);
    if (!exercise) {
      skipped.push({ exerciseId: item.exerciseId, name: 'Неизвестное упражнение', reason: 'missing' });
    } else if (exercise.archived) {
      skipped.push({ exerciseId: item.exerciseId, name: exercise.name, reason: 'archived' });
    }
  }
  return skipped;
}

/** Build an independent workout from a template, skipping unavailable exercises. */
export function createWorkoutFromTemplate(
  template: WorkoutTemplate,
  exercises: Exercise[],
  date: string = todayISO(),
): TemplateConversion {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const skipped: SkippedTemplateItem[] = [];
  const workoutExercises: WorkoutExercise[] = [];

  for (const item of template.items) {
    const exercise = byId.get(item.exerciseId);
    if (!exercise) {
      skipped.push({ exerciseId: item.exerciseId, name: 'Неизвестное упражнение', reason: 'missing' });
      continue;
    }
    if (exercise.archived) {
      skipped.push({ exerciseId: item.exerciseId, name: exercise.name, reason: 'archived' });
      continue;
    }
    const setsCount = Math.min(20, Math.max(1, Math.trunc(item.setsCount) || 1));
    workoutExercises.push({
      id: createId(),
      exerciseId: exercise.id,
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      inputType: exercise.inputType,
      comment: '',
      sets: Array.from({ length: setsCount }, (_, index) =>
        emptyPlannedSet(item.warmupFlags[index] === true),
      ),
    });
  }

  const now = new Date().toISOString();
  return {
    workout: {
      id: createId(),
      date,
      comment: template.comment,
      exercises: workoutExercises,
      createdAt: now,
      updatedAt: now,
    },
    skipped,
  };
}

/** Build a template skeleton from an existing workout (values are not copied). */
export function templateFromWorkout(workout: Workout, name: string): WorkoutTemplate | null {
  const items = workout.exercises
    .filter((exercise) => exercise.exerciseId)
    .map((exercise) => ({
      exerciseId: exercise.exerciseId,
      setsCount: Math.min(20, Math.max(1, exercise.sets.length)),
      warmupFlags: exercise.sets.map((set) => set.warmup),
    }));
  if (items.length === 0) return null;
  const now = new Date().toISOString();
  return {
    id: createId(),
    name: name.trim() || 'Новая тренировка',
    comment: '',
    items,
    createdAt: now,
    updatedAt: now,
  };
}

export function templateSetsTotal(template: WorkoutTemplate): number {
  return template.items.reduce((sum, item) => sum + Math.max(1, item.setsCount), 0);
}
