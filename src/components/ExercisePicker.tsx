import { useMemo, useState } from 'react';
import { Check, Search, Star, X } from 'lucide-react';
import { MUSCLE_GROUPS } from '../data/exercises';
import { exerciseMatchesQuery } from '../lib/search';
import { hapticLight } from '../lib/telegram';
import type { Exercise } from '../types';
import { Modal, PrimaryButton } from './ui';

interface ExercisePickerProps {
  exercises: Exercise[];
  alreadyAddedIds: Set<string>;
  onAdd: (exerciseIds: string[]) => void;
  onToggleFavorite: (exerciseId: string) => void;
  onClose: () => void;
}

export function ExercisePicker({
  exercises,
  alreadyAddedIds,
  onAdd,
  onToggleFavorite,
  onClose,
}: ExercisePickerProps) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string>('Все');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const available = useMemo(() => exercises.filter((exercise) => !exercise.archived), [exercises]);

  const filtered = useMemo(
    () =>
      available.filter((exercise) => {
        if (group !== 'Все' && exercise.muscleGroup !== group) return false;
        if (onlyFavorites && !exercise.favorite) return false;
        return exerciseMatchesQuery(exercise, query);
      }),
    [available, group, onlyFavorites, query],
  );

  const favoriteFiltered = useMemo(
    () => filtered.filter((exercise) => exercise.favorite),
    [filtered],
  );
  const restFiltered = useMemo(
    () => filtered.filter((exercise) => !exercise.favorite),
    [filtered],
  );
  const showSections = !onlyFavorites && favoriteFiltered.length > 0 && restFiltered.length > 0;

  const presentGroups = useMemo(() => {
    const present = new Set(available.map((exercise) => exercise.muscleGroup));
    const ordered = MUSCLE_GROUPS.filter((item) => present.has(item));
    const custom = [...present].filter(
      (item) => !(MUSCLE_GROUPS as readonly string[]).includes(item),
    );
    return ['Все', ...ordered, ...custom];
  }, [available]);

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderExercise = (exercise: Exercise) => {
    const alreadyAdded = alreadyAddedIds.has(exercise.id);
    const isSelected = selected.has(exercise.id);
    return (
      <article
        key={exercise.id}
        className={`surface-strong flex items-stretch rounded-2xl ${alreadyAdded ? 'opacity-55' : ''}`}
      >
        <button
          type="button"
          disabled={alreadyAdded}
          onClick={() => toggle(exercise.id)}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3.5 py-2 text-left"
          aria-pressed={isSelected}
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
              isSelected ? 'accent-bg border-transparent' : 'hint-text border-current'
            }`}
          >
            {isSelected ? <Check size={15} strokeWidth={3} /> : null}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{exercise.name}</span>
            <span className="hint-text block text-xs">
              {exercise.muscleGroup} ·{' '}
              {exercise.inputType === 'weight'
                ? 'вес'
                : exercise.inputType === 'plates'
                  ? 'плитки'
                  : 'повторения'}
            </span>
          </span>
          {alreadyAdded ? (
            <span className="hint-text shrink-0 text-xs font-semibold">Добавлено</span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onToggleFavorite(exercise.id);
          }}
          aria-pressed={exercise.favorite}
          aria-label={
            exercise.favorite
              ? `Убрать упражнение ${exercise.name} из избранного`
              : `Добавить упражнение ${exercise.name} в избранное`
          }
          title={exercise.favorite ? 'В избранном' : 'В избранное'}
          className="flex w-11 shrink-0 items-center justify-center"
        >
          <Star
            size={19}
            className={exercise.favorite ? 'fill-amber-400 text-amber-500' : 'hint-text'}
          />
        </button>
      </article>
    );
  };

  return (
    <Modal title="Добавить упражнения" onClose={onClose}>
      <div className="surface flex min-h-11 items-center gap-2 rounded-xl px-3">
        <Search size={18} className="hint-text shrink-0" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск по названию или группе мышц"
          className="w-full bg-transparent outline-none"
          aria-label="Поиск упражнения по названию или группе мышц"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Очистить поиск"
            className="hint-text flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          >
            <X size={16} />
          </button>
        ) : null}
      </div>

      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
        {presentGroups.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setGroup(item)}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold ${
              group === item ? 'accent-bg' : 'surface'
            }`}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setOnlyFavorites((value) => !value)}
          aria-pressed={onlyFavorites}
          className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${
            onlyFavorites ? 'accent-bg' : 'surface'
          }`}
        >
          <Star size={15} className={onlyFavorites ? 'fill-current' : 'fill-amber-400 text-amber-500'} />
          Избранное
        </button>
      </div>

      <div className="mt-3 space-y-2">
        {filtered.length === 0 ? (
          <p className="hint-text px-1 py-6 text-center text-sm">
            {onlyFavorites
              ? 'В избранном пока ничего не найдено. Нажмите звёздочку у упражнения.'
              : 'Ничего не найдено. Измените запрос или группу мышц.'}
          </p>
        ) : showSections ? (
          <>
            <h3 className="hint-text px-1 pt-1 text-xs font-bold uppercase tracking-wide">Избранное</h3>
            {favoriteFiltered.map(renderExercise)}
            <h3 className="hint-text px-1 pt-3 text-xs font-bold uppercase tracking-wide">Остальные</h3>
            {restFiltered.map(renderExercise)}
          </>
        ) : (
          filtered.map(renderExercise)
        )}
      </div>

      <PrimaryButton
        className="mt-5 w-full"
        onClick={() => onAdd([...selected])}
        // Disabled state is conveyed by the label; the button remains focusable on purpose.
      >
        {selected.size > 0 ? `Добавить выбранные (${selected.size})` : 'Выберите упражнения выше'}
      </PrimaryButton>
      {selected.size === 0 ? (
        <p className="hint-text mt-2 text-center text-xs">Нажимайте на строки, чтобы выбрать одно или несколько упражнений.</p>
      ) : null}
    </Modal>
  );
}
