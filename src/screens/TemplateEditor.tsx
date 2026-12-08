import { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronUp, Flame, Minus, Plus, Trash2 } from 'lucide-react';
import { ExercisePicker } from '../components/ExercisePicker';
import { PrimaryButton } from '../components/ui';
import { inputTypeLabel } from '../data/exercises';
import { createId } from '../lib/utils';
import { hapticLight } from '../lib/telegram';
import type { Exercise, TemplateItem, WorkoutTemplate } from '../types';

interface TemplateEditorProps {
  template: WorkoutTemplate | null;
  exercises: Exercise[];
  onToggleFavorite: (exerciseId: string) => void;
  onSave: (template: WorkoutTemplate) => void;
  onCancel: () => void;
}

function pluralSets(count: number): string {
  if (count === 1) return 'подход';
  if (count >= 2 && count <= 4) return 'подхода';
  return 'подходов';
}

function normalizeFlags(flags: boolean[], setsCount: number): boolean[] {
  const next = flags.slice(0, setsCount);
  while (next.length < setsCount) next.push(false);
  return next;
}

export function TemplateEditor({
  template,
  exercises,
  onToggleFavorite,
  onSave,
  onCancel,
}: TemplateEditorProps) {
  const [name, setName] = useState(template?.name ?? '');
  const [comment, setComment] = useState(template?.comment ?? '');
  const [items, setItems] = useState<TemplateItem[]>(
    () =>
      template?.items.map((item) => ({
        exerciseId: item.exerciseId,
        setsCount: Math.min(20, Math.max(1, item.setsCount)),
        warmupFlags: normalizeFlags(item.warmupFlags, Math.min(20, Math.max(1, item.setsCount))),
      })) ?? [],
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');

  const exerciseById = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );
  const addedIds = useMemo(() => new Set(items.map((item) => item.exerciseId)), [items]);

  const setSetsCount = (exerciseId: string, setsCount: number) => {
    const clamped = Math.min(20, Math.max(1, setsCount));
    setItems((current) =>
      current.map((item) =>
        item.exerciseId === exerciseId
          ? { ...item, setsCount: clamped, warmupFlags: normalizeFlags(item.warmupFlags, clamped) }
          : item,
      ),
    );
  };

  const toggleWarmup = (exerciseId: string, index: number) => {
    setItems((current) =>
      current.map((item) => {
        if (item.exerciseId !== exerciseId) return item;
        const flags = normalizeFlags(item.warmupFlags, item.setsCount);
        flags[index] = !flags[index];
        return { ...item, warmupFlags: flags };
      }),
    );
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    hapticLight();
    setItems((current) => {
      const next = [...current];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const addExercises = (exerciseIds: string[]) => {
    if (exerciseIds.length > 0) {
      setError('');
      setItems((current) => [
        ...current,
        ...exerciseIds
          .filter((id) => !current.some((item) => item.exerciseId === id))
          .map((exerciseId) => ({ exerciseId, setsCount: 1, warmupFlags: [false] })),
      ]);
    }
    setPickerOpen(false);
  };

  const save = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Введите название шаблона');
      return;
    }
    if (items.length === 0) {
      setError('Добавьте хотя бы одно упражнение');
      return;
    }
    const now = new Date().toISOString();
    onSave({
      id: template?.id ?? createId(),
      name: trimmedName,
      comment: comment.trim(),
      items: items.map((item) => ({
        exerciseId: item.exerciseId,
        setsCount: item.setsCount,
        warmupFlags: normalizeFlags(item.warmupFlags, item.setsCount),
      })),
      createdAt: template?.createdAt ?? now,
      updatedAt: now,
    });
  };

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-10 pt-4">
      <header className="flex items-center gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="surface flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          aria-label="Назад к шаблонам"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{template ? 'Изменить шаблон' : 'Новый шаблон'}</h1>
          <p className="hint-text text-xs">Упражнения, подходы и разминочные</p>
        </div>
      </header>

      <section className="surface-strong mt-4 rounded-3xl p-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Название шаблона</span>
          <input
            className="field"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError('');
            }}
            placeholder="Например, Спина + бицепс"
            aria-label="Название шаблона"
          />
        </label>
        <label className="mt-3 block">
          <span className="mb-1.5 block text-sm font-semibold">Комментарий</span>
          <textarea
            className="field min-h-11 resize-none"
            rows={2}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Необязательно"
            aria-label="Комментарий к шаблону"
          />
        </label>
      </section>

      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <div className="surface-strong rounded-3xl px-5 py-8 text-center">
            <p className="font-bold">Упражнений пока нет</p>
            <p className="hint-text mt-1 text-sm">Добавьте упражнения кнопкой ниже.</p>
          </div>
        ) : null}

        {items.map((item, index) => {
          const exercise = exerciseById.get(item.exerciseId);
          const unavailable = !exercise || exercise.archived;
          return (
            <section key={item.exerciseId} className="surface-strong rounded-3xl p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold leading-snug">
                    {exercise ? exercise.name : 'Неизвестное упражнение'}
                  </h2>
                  <p className="hint-text mt-0.5 text-xs">
                    {exercise
                      ? `${exercise.muscleGroup} · ${inputTypeLabel(exercise.inputType).toLocaleLowerCase('ru-RU')}`
                      : 'Упражнение недоступно'}
                  </p>
                  {unavailable ? (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      {exercise ? 'В архиве — не попадёт в новую тренировку' : 'Нет в каталоге — не попадёт в новую тренировку'}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveItem(index, -1)}
                    aria-label="Переместить упражнение выше"
                    className="surface flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <ChevronUp size={17} />
                  </button>
                  <button
                    type="button"
                    disabled={index === items.length - 1}
                    onClick={() => moveItem(index, 1)}
                    aria-label="Переместить упражнение ниже"
                    className="surface flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <ChevronDown size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hapticLight();
                      setItems((current) => current.filter((entry) => entry.exerciseId !== item.exerciseId));
                    }}
                    aria-label={`Убрать упражнение ${exercise?.name ?? ''} из шаблона`}
                    title="Убрать из шаблона"
                    className="surface flex h-9 w-9 items-center justify-center rounded-full text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">Подходы</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={item.setsCount <= 1}
                    onClick={() => setSetsCount(item.exerciseId, item.setsCount - 1)}
                    aria-label="Уменьшить количество подходов"
                    className="surface flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <Minus size={17} />
                  </button>
                  <span className="min-w-16 text-center text-sm font-bold">
                    {item.setsCount} {pluralSets(item.setsCount)}
                  </span>
                  <button
                    type="button"
                    disabled={item.setsCount >= 20}
                    onClick={() => setSetsCount(item.exerciseId, item.setsCount + 1)}
                    aria-label="Увеличить количество подходов"
                    className="surface flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <Plus size={17} />
                  </button>
                </div>
              </div>

              <div className="mt-3">
                <p className="hint-text flex items-center gap-1.5 text-xs font-semibold">
                  <Flame size={14} /> Разминочные подходы — нажмите номера нужных
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Array.from({ length: item.setsCount }, (_, setIndex) => {
                    const warmup = item.warmupFlags[setIndex] === true;
                    return (
                      <button
                        key={setIndex}
                        type="button"
                        onClick={() => toggleWarmup(item.exerciseId, setIndex)}
                        aria-pressed={warmup}
                        aria-label={`Подход ${setIndex + 1}${warmup ? '' : ' не'} разминочный`}
                        className={`min-h-9 min-w-10 rounded-full px-2.5 text-sm font-bold ${
                          warmup ? 'accent-bg' : 'surface'
                        }`}
                      >
                        {setIndex + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <PrimaryButton className="mt-5 w-full" onClick={() => setPickerOpen(true)}>
        <Plus size={19} /> Добавить упражнение
      </PrimaryButton>

      {error ? (
        <p role="alert" className="mt-3 rounded-xl bg-red-600/10 px-3 py-2 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="surface min-h-11 rounded-xl px-4 font-semibold"
        >
          Отмена
        </button>
        <PrimaryButton onClick={save}>Сохранить</PrimaryButton>
      </div>

      {pickerOpen ? (
        <ExercisePicker
          exercises={exercises}
          alreadyAddedIds={addedIds}
          onAdd={addExercises}
          onToggleFavorite={onToggleFavorite}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}
    </main>
  );
}
