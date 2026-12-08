export type InputType = 'weight' | 'plates' | 'reps';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  inputType: InputType;
  archived: boolean;
  favorite: boolean;
  builtin: boolean;
  createdAt: string;
}

export interface SetEntry {
  id: string;
  /** Number of repetitions, or null when not filled yet. */
  reps: number | null;
  /** Weight in kg for `weight`, plate-stack level for `plates`, null for `reps`. */
  load: number | null;
  warmup: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  /** Snapshot of the catalog entry at the time of the workout. */
  name: string;
  muscleGroup: string;
  inputType: InputType;
  comment: string;
  sets: SetEntry[];
}

export interface Workout {
  id: string;
  /** Local date, yyyy-mm-dd. */
  date: string;
  comment: string;
  exercises: WorkoutExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface TemplateItem {
  exerciseId: string;
  /** Number of planned sets (>= 1). Reps/load stay empty until a workout is created. */
  setsCount: number;
  /** Warmup flags, padded/truncated to setsCount during normalization. */
  warmupFlags: boolean[];
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  comment: string;
  items: TemplateItem[];
  createdAt: string;
  updatedAt: string;
}

export interface BodyWeightEntry {
  id: string;
  /** Local date, yyyy-mm-dd. At most one entry per date. */
  date: string;
  weightKg: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  version: 1;
  exercises: Exercise[];
  workouts: Workout[];
  templates: WorkoutTemplate[];
  bodyWeights: BodyWeightEntry[];
}

export type Screen =
  | { name: 'home' }
  | { name: 'history' }
  | { name: 'exercises' }
  | { name: 'settings' }
  | { name: 'workout'; workoutId: string }
  | { name: 'exercise'; exerciseId: string }
  | { name: 'templates' }
  | { name: 'template'; templateId: string | null }
  | { name: 'body-weight' };
