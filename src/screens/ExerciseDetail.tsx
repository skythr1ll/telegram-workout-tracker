import { useMemo } from 'react';
import { Archive, ArchiveRestore, ChevronLeft, Pencil, Star } from 'lucide-react';
import { loadLabel } from '../data/exercises';
import {
  exerciseVolume,
  formatDate,
  formatNumber,
  setsSummary,
  sortWorkoutsDesc,
  totalReps,
} from '../lib/utils';
import { hapticLight } from '../lib/telegram';
import type { Exercise, Workout } from '../types';
import { EmptyState } from '../components/ui';

interface ExerciseDetailProps {
  exercise: Exercise;
  workouts: Workout[];
  onBack: () => void;
  onEdit: () => void;
  onToggleArchived: () => void;
  onToggleFavorite: () => void;
}

export function ExerciseDetail({
  exercise,
  workouts,
  onBack,
  onEdit,
  onToggleArchived,
  onToggleFavorite,
}: ExerciseDetailProps) {
  const entries = useMemo(() => {
    const result: { workout: Workout; exerciseName: string; sets: Workout['exercises'][number]['sets']; inputType: Workout['exercises'][number]['inputType']; volume: number; reps: number }[] = [];
    for (const workout of sortWorkoutsDesc(workouts)) {
      for (const item of workout.exercises) {
        if (item.exerciseId !== exercise.id) continue;
        result.push({
          workout,
          exerciseName: item.name,
          sets: item.sets,
          inputType: item.inputType,
          volume: exerciseVolume(item),
          reps: totalReps(item),
        });
      }
    }
    return result;
  }, [exercise.id, workouts]);

  const bestLoad = entries.reduce<number | null>((best, entry) => {
    for (const set of entry.sets) {
      if (set.load === null) continue;
      if (best === null || set.load > best) best = set.load;
    }
    return best;
  }, null);

  const bestReps = entries.reduce<number | null>((best, entry) => {
    for (const set of entry.sets) {
      if (set.reps === null) continue;
      if (best === null || set.reps > best) best = set.reps;
    }
    return best;
  }, null);

  const totalVolume = entries.reduce((sum, entry) => sum + entry.volume, 0);
  const totalRepsAll = entries.reduce((sum, entry) => sum + entry.reps, 0);
  const isWeight = exercise.inputType === 'weight';

  const stats = [
    {
      label: 'Тренировок',
      value: String(entries.length),
    },
    {
      label: exercise.inputType === 'weight' ? 'Лучший вес' : exercise.inputType === 'plates' ? 'Лучшие плитки' : 'Нагрузка',
      value:
        exercise.inputType === 'reps'
          ? 'без веса'
          : bestLoad === null
            ? '—'
            : `${formatNumber(bestLoad)} ${loadLabel(exercise.inputType)}`,
    },
    {
      label: 'Лучший подход',
      value: bestReps === null ? '—' : `${bestReps} повтор.`,
    },
    {
      label: isWeight ? 'Общий объём' : 'Всего повторений',
      value: isWeight ? `${formatNumber(totalVolume)} кг` : formatNumber(totalRepsAll),
    },
  ];

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-10 pt-4">
      <header className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="surface flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          aria-label="Назад к упражнениям"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{exercise.name}</h1>
          <p className="hint-text text-xs">
            {exercise.muscleGroup} · {exercise.inputType === 'weight' ? 'вес, кг' : exercise.inputType === 'plates' ? 'плитки' : 'только повторения'}
            {exercise.archived ? ' · в архиве' : ''}
          </p>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onToggleFavorite();
          }}
          aria-pressed={exercise.favorite}
          className="surface flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold"
        >
          <Star
            size={17}
            className={exercise.favorite ? 'fill-amber-400 text-amber-500' : 'hint-text'}
          />
          {exercise.favorite ? 'В избранном' : 'В избранное'}
        </button>
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onEdit();
          }}
          className="surface flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 font-semibold"
        >
          <Pencil size={17} /> Изменить
        </button>
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onToggleArchived();
          }}
          className="surface flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 font-semibold"
        >
          {exercise.archived ? <ArchiveRestore size={17} /> : <Archive size={17} />}
          {exercise.archived ? 'Восстановить' : 'В архив'}
        </button>
      </div>

      <section className="mt-4 grid grid-cols-2 gap-2" aria-label="Итоги по упражнению">
        {stats.map((stat) => (
          <div key={stat.label} className="surface-strong rounded-3xl px-4 py-3.5">
            <p className="hint-text text-xs font-semibold uppercase tracking-wide">{stat.label}</p>
            <p className="mt-1 text-lg font-bold">{stat.value}</p>
          </div>
        ))}
      </section>

      <h2 className="mb-2 mt-6 text-base font-bold">История</h2>
      {entries.length === 0 ? (
        <EmptyState
          title="Выполнений пока нет"
          text="Добавьте это упражнение в тренировку и заполните подходы — результат появится здесь."
        />
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <article key={entry.workout.id} className="surface-strong rounded-3xl px-4 py-3.5">
              <p className="font-bold capitalize">{formatDate(entry.workout.date)}</p>
              <p className="mt-1 text-sm leading-relaxed">
                {entry.sets.length === 0
                  ? 'Подходы не заполнены'
                  : setsSummary({
                      id: entry.workout.id,
                      exerciseId: exercise.id,
                      name: entry.exerciseName,
                      muscleGroup: exercise.muscleGroup,
                      inputType: entry.inputType,
                      comment: '',
                      sets: entry.sets,
                    })}
              </p>
              <p className="hint-text mt-1 text-xs">
                {isWeight ? `Объём: ${formatNumber(entry.volume)} кг · ` : ''}
                Повторений всего: {formatNumber(entry.reps)}
                {entry.workout.comment ? ` · ${entry.workout.comment}` : ''}
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
