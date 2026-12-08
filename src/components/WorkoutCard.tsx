import { Copy } from 'lucide-react';
import type { Workout } from '../types';
import { formatDate, formatNumber, setsSummary, workoutVolume } from '../lib/utils';
import { hapticLight } from '../lib/telegram';

interface WorkoutCardProps {
  workout: Workout;
  onOpen: () => void;
  onRepeat: () => void;
}

export function WorkoutCard({ workout, onOpen, onRepeat }: WorkoutCardProps) {
  const setsCount = workout.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0);
  const volume = workoutVolume(workout);
  const preview = workout.exercises.slice(0, 3).map((exercise) => exercise.name).join(', ');

  return (
    <article className="surface-strong rounded-3xl px-4 py-3.5">
      <div className="flex items-start gap-2">
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span className="block font-bold capitalize">{formatDate(workout.date)}</span>
          <span className="hint-text mt-0.5 block text-sm">
            {workout.exercises.length} упр. · {setsCount} подход.· {workout.exercises.length === 0 ? 'пустая' : ''}
            {volume > 0 ? ` · объём ${formatNumber(volume)} кг` : ''}
          </span>
          {preview ? <span className="mt-1 block truncate text-sm">{preview}</span> : null}
          {workout.comment ? <span className="hint-text mt-1 block truncate text-sm">{workout.comment}</span> : null}
        </button>
        <button
          type="button"
          aria-label="Повторить тренировку в новой дате"
          title="Повторить тренировку"
          onClick={() => {
            hapticLight();
            onRepeat();
          }}
          className="surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <Copy size={18} />
        </button>
      </div>
      {workout.exercises.length > 0 ? (
        <button type="button" onClick={onOpen} className="mt-2 w-full text-left">
          <span className="hint-text block truncate text-xs">
            {workout.exercises[0] ? setsSummary(workout.exercises[0]) : ''}
          </span>
        </button>
      ) : null}
    </article>
  );
}
