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
    <article className="flex items-start gap-2 py-4">
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className="block text-[15px] font-semibold capitalize leading-snug">
          {formatDate(workout.date)}
        </span>
        <span className="hint-text mt-1 block text-[13px] leading-snug">
          {workout.exercises.length} упр. · {setsCount} подход.
          {workout.exercises.length === 0 ? ' · пустая' : ''}
          {volume > 0 ? ` · объём ${formatNumber(volume)} кг` : ''}
        </span>
        {preview ? <span className="mt-1.5 block truncate text-sm">{preview}</span> : null}
        {workout.comment ? (
          <span className="hint-text mt-1 block truncate text-sm">{workout.comment}</span>
        ) : null}
        {workout.exercises.length > 0 && workout.exercises[0] ? (
          <span className="hint-text mt-1.5 block truncate text-xs">
            {setsSummary(workout.exercises[0])}
          </span>
        ) : null}
      </button>
      <button
        type="button"
        aria-label="Повторить тренировку в новой дате"
        title="Повторить тренировку"
        onClick={() => {
          hapticLight();
          onRepeat();
        }}
        className="hint-text -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      >
        <Copy size={18} />
      </button>
    </article>
  );
}
