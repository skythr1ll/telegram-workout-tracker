import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { MUSCLE_GROUPS } from '../data/exercises';
import type { Exercise } from '../types';
import { Modal, PrimaryButton } from './ui';

interface ExercisePickerProps {
  exercises: Exercise[];
  alreadyAddedIds: Set<string>;
  onAdd: (exerciseIds: string[]) => void;
  onClose: () => void;
}

export function ExercisePicker({ exercises, alreadyAddedIds, onAdd, onClose }: ExercisePickerProps) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string>('Все');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const available = useMemo(() => exercises.filter((exercise) => !exercise.archived), [exercises]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('ru-RU');
    return available.filter((exercise) => {
      if (group !== 'Все' && exercise.muscleGroup !== group) return false;
      if (!normalizedQuery) return true;
      return (
        exercise.name.toLocaleLowerCase('ru-RU').includes(normalizedQuery) ||
        exercise.muscleGroup.toLocaleLowerCase('ru-RU').includes(normalizedQuery)
      );
    });
  }, [available, group, query]);

  const presentGroups = useMemo(
    () => ['Все', ...MUSCLE_GROUPS.filter((item) => available.some((exercise) => exercise.muscleGroup === item))],
    [available],
  );

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Modal title="Добавить упражнения" onClose={onClose}>
      <label className="surface flex min-h-11 items-center gap-2 rounded-xl px-3">
        <Search size={18} className="hint-text shrink-0" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск упражнения"
          className="w-full bg-transparent outline-none"
          aria-label="Поиск упражнения"
        />
      </label>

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
      </div>

      <div className="mt-3 space-y-2">
        {filtered.length === 0 ? (
          <p className="hint-text px-1 py-6 text-center text-sm">Ничего не найдено. Измените запрос или группу мышц.</p>
        ) : (
          filtered.map((exercise) => {
            const alreadyAdded = alreadyAddedIds.has(exercise.id);
            const isSelected = selected.has(exercise.id);
            return (
              <button
                key={exercise.id}
                type="button"
                disabled={alreadyAdded}
                onClick={() => toggle(exercise.id)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-3.5 text-left ${
                  alreadyAdded ? 'surface opacity-55' : 'surface-strong'
                }`}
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
                    {exercise.muscleGroup} · {exercise.inputType === 'weight' ? 'вес' : exercise.inputType === 'plates' ? 'плитки' : 'повторения'}
                  </span>
                </span>
                {alreadyAdded ? <span className="hint-text shrink-0 text-xs font-semibold">Добавлено</span> : null}
              </button>
            );
          })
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
