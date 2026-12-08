export type InputType = 'weight' | 'plates' | 'reps';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  inputType: InputType;
  archived: boolean;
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

export interface AppData {
  version: 1;
  exercises: Exercise[];
  workouts: Workout[];
}

export type Screen =
  | { name: 'home' }
  | { name: 'history' }
  | { name: 'exercises' }
  | { name: 'settings' }
  | { name: 'workout'; workoutId: string }
  | { name: 'exercise'; exerciseId: string };
