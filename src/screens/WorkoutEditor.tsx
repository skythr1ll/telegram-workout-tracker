import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  Copy,
  Flame,
  History,
  Layers,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { ExercisePicker } from '../components/ExercisePicker';
import { ConfirmDialog, Modal, PrimaryButton } from '../components/ui';
import { loadLabel } from '../data/exercises';
import { createWorkoutFromTemplate, templateSetsTotal } from '../lib/templates';
import { createId, formatDate, latestWorkoutExercise, parseDecimal, parseReps } from '../lib/utils';
import { hapticLight } from '../lib/telegram';
import type {
  Exercise,
  InputType,
  SetEntry,
  Workout,
  WorkoutExercise,
  WorkoutTemplate,
} from '../types';

interface WorkoutEditorProps {
  workout: Workout;
  exercises: Exercise[];
  workouts: Workout[];
  templates: WorkoutTemplate[];
  onToggleFavorite: (exerciseId: string) => void;
  onSaveAsTemplate: (workout: Workout, name: string) => void;
  onAppendTemplateExercises: (exercises: WorkoutExercise[]) => void;
  onOpenTemplates: () => void;
  onUpdate: (workout: Workout) => void;
  onBack: () => void;
  onDelete: () => void;
}

type ConfirmState =
  | { kind: 'workout' }
  | { kind: 'exercise'; exerciseId: string; name: string }
  | null;

function emptySet(): SetEntry {
  return { id: createId(), reps: null, load: null, warmup: false };
}

function SetRow({
  set,
  index,
  inputType,
  onChange,
  onDelete,
  onDuplicate,
}: {
  set: SetEntry;
  index: number;
  inputType: InputType;
  onChange: (patch: Partial<SetEntry>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const [repsText, setRepsText] = useState(set.reps === null ? '' : String(set.reps));
  const [loadText, setLoadText] = useState(set.load === null ? '' : String(set.load));

  return (
    <div className="flex items-end gap-2 py-1.5">
      <div className="flex w-7 shrink-0 flex-col items-center pb-0.5">
        <span className="hint-text text-sm font-medium tabular-nums">{index + 1}</span>
        <button
          type="button"
          onClick={onDuplicate}
          aria-label={`Дублировать подход ${index + 1}`}
          title="Дублировать подход"
          className="hint-text mt-0.5 flex h-8 w-8 items-center justify-center rounded-full"
        >
          <Copy size={13} />
        </button>
      </div>

      <label className="min-w-0 flex-1">
        <span className="sr-only">Повторения</span>
        <input
          value={repsText}
          onChange={(event) => {
            setRepsText(event.target.value);
            onChange({ reps: parseReps(event.target.value) });
          }}
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="0"
          aria-label={`Подход ${index + 1}, количество повторений`}
          className="field px-2 text-center font-medium tabular-nums"
        />
      </label>

      {inputType !== 'reps' ? (
        <label className="min-w-0 flex-1">
          <span className="sr-only">{inputType === 'weight' ? 'Вес, кг' : 'Плитки'}</span>
          <input
            value={loadText}
            onChange={(event) => {
              setLoadText(event.target.value);
              onChange({ load: parseDecimal(event.target.value) });
            }}
            inputMode="decimal"
            pattern="[0-9]*[.,]?[0-9]*"
            step={inputType === 'weight' ? '0.5' : '1'}
            min="0"
            placeholder="0"
            aria-label={`Подход ${index + 1}, ${inputType === 'weight' ? 'вес в килограммах' : 'количество плиток'}`}
            className="field px-2 text-center font-medium tabular-nums"
          />
        </label>
      ) : (
        <div className="flex flex-1 items-center justify-center pb-3.5">
          <span className="hint-text text-xs">без веса</span>
        </div>
      )}

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onChange({ warmup: !set.warmup });
          }}
          aria-pressed={set.warmup}
          aria-label={set.warmup ? 'Убрать отметку разминочного подхода' : 'Отметить как разминочный подход'}
          title="Разминочный подход"
          className={`flex h-11 w-10 items-center justify-center rounded-full ${
            set.warmup ? 'accent-bg' : 'surface hint-text'
          }`}
        >
          <Flame size={18} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Удалить подход ${index + 1}`}
          title="Удалить подход"
          className="flex h-11 w-10 items-center justify-center rounded-full text-red-600/75"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  );
}

export function WorkoutEditor({
  workout,
  exercises,
  workouts,
  templates,
  onToggleFavorite,
  onSaveAsTemplate,
  onAppendTemplateExercises,
  onOpenTemplates,
  onUpdate,
  onBack,
  onDelete,
}: WorkoutEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateNotice, setTemplateNotice] = useState('');

  const addedIds = useMemo(
    () => new Set(workout.exercises.map((exercise) => exercise.exerciseId)),
    [workout.exercises],
  );

  const patchWorkout = (patch: Partial<Workout>) =>
    onUpdate({ ...workout, ...patch, updatedAt: new Date().toISOString() });

  const patchExercise = (exerciseId: string, patch: Partial<WorkoutExercise>) =>
    patchWorkout({
      exercises: workout.exercises.map((exercise) =>
        exercise.id === exerciseId ? { ...exercise, ...patch } : exercise,
      ),
    });

  const patchSet = (exerciseRowId: string, setId: string, patch: Partial<SetEntry>) => {
    const exercise = workout.exercises.find((item) => item.id === exerciseRowId);
    if (!exercise) return;
    patchExercise(exerciseRowId, {
      sets: exercise.sets.map((set) => (set.id === setId ? { ...set, ...patch } : set)),
    });
  };

  const addExercises = (exerciseIds: string[]) => {
    if (exerciseIds.length === 0) return;
    const additions: WorkoutExercise[] = exerciseIds
      .map((id) => exercises.find((exercise) => exercise.id === id))
      .filter((exercise): exercise is Exercise => Boolean(exercise))
      .filter((exercise) => !addedIds.has(exercise.id))
      .map((exercise) => {
        const previous = latestWorkoutExercise(workouts, exercise.id, workout.id);
        const lastSet = previous?.exercise.sets[previous.exercise.sets.length - 1];
        return {
          id: createId(),
          exerciseId: exercise.id,
          name: exercise.name,
          muscleGroup: exercise.muscleGroup,
          inputType: exercise.inputType,
          comment: '',
          sets: [lastSet ? { ...lastSet, id: createId(), warmup: false } : emptySet()],
        };
      });
    if (additions.length > 0) {
      patchWorkout({ exercises: [...workout.exercises, ...additions] });
    }
    setPickerOpen(false);
  };

  const addSet = (exerciseRow: WorkoutExercise) => {
    const last = exerciseRow.sets[exerciseRow.sets.length - 1];
    const previous = latestWorkoutExercise(workouts, exerciseRow.exerciseId, workout.id);
    const historicalLast = previous?.exercise.sets[previous.exercise.sets.length - 1];
    const template = last ?? historicalLast;
    const next: SetEntry = template
      ? { ...template, id: createId(), warmup: false }
      : emptySet();
    patchExercise(exerciseRow.id, { sets: [...exerciseRow.sets, next] });
  };

  const duplicateSet = (exerciseRow: WorkoutExercise, setId: string) => {
    const index = exerciseRow.sets.findIndex((set) => set.id === setId);
    if (index < 0) return;
    const source = exerciseRow.sets[index];
    const next = { ...source, id: createId() };
    const sets = [...exerciseRow.sets];
    sets.splice(index + 1, 0, next);
    patchExercise(exerciseRow.id, { sets });
  };

  const fillFromPrevious = (exerciseRow: WorkoutExercise) => {
    const previous = latestWorkoutExercise(workouts, exerciseRow.exerciseId, workout.id);
    if (!previous) return;
    patchExercise(exerciseRow.id, {
      sets: previous.exercise.sets.map((set) => ({ ...set, id: createId() })),
    });
  };

  const openSaveTemplate = () => {
    hapticLight();
    setTemplateName(`Тренировка ${formatDate(workout.date)}`);
    setSaveTemplateOpen(true);
  };

  const saveAsTemplate = () => {
    const name = templateName.trim();
    if (!name || workout.exercises.length === 0) return;
    onSaveAsTemplate(workout, name);
    setSaveTemplateOpen(false);
    setTemplateNotice(`Шаблон «${name}» сохранён.`);
  };

  const applyTemplate = (template: WorkoutTemplate) => {
    const conversion = createWorkoutFromTemplate(template, exercises, workout.date);
    const toAdd = conversion.workout.exercises.filter(
      (exercise) => !addedIds.has(exercise.exerciseId),
    );
    const alreadyCount = conversion.workout.exercises.length - toAdd.length;
    if (toAdd.length > 0) onAppendTemplateExercises(toAdd);

    const parts: string[] = [];
    if (toAdd.length > 0) parts.push(`Добавлено упражнений: ${toAdd.length}.`);
    if (conversion.skipped.length > 0) {
      parts.push(`Пропущено: ${conversion.skipped.map((item) => item.name).join(', ')}.`);
    }
    if (alreadyCount > 0) parts.push(`Уже в тренировке: ${alreadyCount}.`);
    if (parts.length === 0) parts.push('В шаблоне нет доступных упражнений.');
    setTemplateNotice(parts.join(' '));
    setTemplatePickerOpen(false);
  };

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-10 pt-4">
      <header className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="surface flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          aria-label="Назад"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold">Тренировка</h1>
          <p className="hint-text text-xs">Автоматически сохраняется</p>
        </div>
      </header>

      <section className="mt-7">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Дата</span>
          <input
            type="date"
            className="field"
            value={workout.date}
            max="9999-12-31"
            onChange={(event) => {
              if (event.target.value) patchWorkout({ date: event.target.value });
            }}
          />
        </label>
        <label className="mt-3 block">
          <span className="mb-1.5 block text-sm font-medium">Комментарий</span>
          <textarea
            className="field min-h-11 resize-none"
            rows={2}
            value={workout.comment}
            onChange={(event) => patchWorkout({ comment: event.target.value })}
            placeholder="Самочувствие, заметки, планы…"
          />
        </label>

        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
          <button
            type="button"
            disabled={workout.exercises.length === 0}
            onClick={openSaveTemplate}
            className="accent-text flex min-h-11 items-center gap-1.5 text-sm font-medium disabled:opacity-40"
          >
            <Save size={16} /> Как шаблон
          </button>
          <button
            type="button"
            disabled={templates.length === 0}
            onClick={() => {
              hapticLight();
              setTemplatePickerOpen(true);
            }}
            className="accent-text flex min-h-11 items-center gap-1.5 text-sm font-medium disabled:opacity-40"
            title={templates.length === 0 ? 'Сначала создайте шаблон' : 'Добавить упражнения из шаблона'}
          >
            <Layers size={16} /> Из шаблона
          </button>
          {templates.length === 0 ? (
            <button
              type="button"
              onClick={onOpenTemplates}
              className="accent-text flex min-h-11 items-center text-sm font-medium"
            >
              Создать первый шаблон
            </button>
          ) : null}
        </div>
      </section>

      {templateNotice ? (
        <p
          role="status"
          className="mt-4 border-l-2 pl-3 text-sm leading-relaxed"
          style={{ borderColor: 'var(--tg-button)' }}
        >
          {templateNotice}
        </p>
      ) : null}

      <div className="mt-9 space-y-9">
        {workout.exercises.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="font-semibold">Упражнений пока нет</p>
            <p className="hint-text mt-1 text-sm">Добавьте первое упражнение из каталога.</p>
          </div>
        ) : null}

        {workout.exercises.map((exerciseRow) => {
          const previous = latestWorkoutExercise(workouts, exerciseRow.exerciseId, workout.id);
          return (
            <section key={exerciseRow.id} className="section-separator pt-5">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] font-semibold leading-snug">{exerciseRow.name}</h2>
                  <p className="hint-text mt-1 text-xs">
                    {exerciseRow.muscleGroup}
                    {exerciseRow.inputType !== 'reps' ? ` · ${loadLabel(exerciseRow.inputType)}` : ' · без веса'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Убрать упражнение из тренировки"
                  title="Убрать упражнение"
                  onClick={() => {
                    hapticLight();
                    setConfirm({ kind: 'exercise', exerciseId: exerciseRow.id, name: exerciseRow.name });
                  }}
                  className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-red-600/75"
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="mt-2">
                <div className="hint-text flex items-center text-[11px] font-medium">
                  <span className="w-7 text-center">#</span>
                  <span className="flex-1 text-center">Повторения</span>
                  {exerciseRow.inputType !== 'reps' ? (
                    <span className="flex-1 text-center">{exerciseRow.inputType === 'weight' ? 'Вес, кг' : 'Плитки'}</span>
                  ) : (
                    <span className="flex-1 text-center">Нагрузка</span>
                  )}
                  <span className="w-[84px]" />
                </div>

                {exerciseRow.sets.map((set, index) => (
                  <SetRow
                    key={set.id}
                    set={set}
                    index={index}
                    inputType={exerciseRow.inputType}
                    onChange={(patch) => patchSet(exerciseRow.id, set.id, patch)}
                    onDelete={() =>
                      patchExercise(exerciseRow.id, {
                        sets: exerciseRow.sets.filter((item) => item.id !== set.id),
                      })
                    }
                    onDuplicate={() => duplicateSet(exerciseRow, set.id)}
                  />
                ))}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-6">
                <button
                  type="button"
                  onClick={() => addSet(exerciseRow)}
                  className="accent-text flex min-h-11 items-center gap-1.5 text-sm font-medium"
                >
                  <Plus size={16} /> Подход
                </button>
                <button
                  type="button"
                  disabled={!previous || previous.exercise.sets.length === 0}
                  onClick={() => fillFromPrevious(exerciseRow)}
                  className="hint-text flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-medium disabled:opacity-40"
                  title={previous ? 'Заполнить подходами прошлой тренировки' : 'Нет прошлой тренировки с этим упражнением'}
                >
                  <History size={16} /> Как в прошлый раз
                </button>
              </div>

              <label className="mt-1 block">
                <span className="sr-only">Комментарий к упражнению {exerciseRow.name}</span>
                <input
                  className="field-quiet"
                  value={exerciseRow.comment}
                  onChange={(event) => patchExercise(exerciseRow.id, { comment: event.target.value })}
                  placeholder="Комментарий к упражнению (необязательно)"
                />
              </label>
            </section>
          );
        })}
      </div>

      <PrimaryButton className="mt-9 min-h-12 w-full text-base" onClick={() => setPickerOpen(true)}>
        <Plus size={19} /> Добавить упражнение
      </PrimaryButton>

      <button
        type="button"
        onClick={() => setConfirm({ kind: 'workout' })}
        className="mx-auto mt-5 flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-medium text-red-600/80"
      >
        <Trash2 size={16} /> Удалить тренировку
      </button>

      {pickerOpen ? (
        <ExercisePicker
          exercises={exercises}
          alreadyAddedIds={addedIds}
          onAdd={addExercises}
          onToggleFavorite={onToggleFavorite}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}

      {templatePickerOpen ? (
        <Modal title="Добавить из шаблона" onClose={() => setTemplatePickerOpen(false)}>
          <div className="space-y-2">
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => applyTemplate(template)}
                className="section-separator w-full px-1 py-3.5 text-left"
              >
                <span className="block font-medium">{template.name}</span>
                <span className="hint-text mt-0.5 block text-xs">
                  {template.items.length} упражнений · {templateSetsTotal(template)} подходов
                </span>
              </button>
            ))}
          </div>
          <p className="hint-text mt-3 text-center text-xs">
            Уже добавленные и архивные упражнения будут пропущены.
          </p>
        </Modal>
      ) : null}

      {saveTemplateOpen ? (
        <Modal title="Сохранить как шаблон" onClose={() => setSaveTemplateOpen(false)}>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Название шаблона</span>
            <input
              className="field"
              value={templateName}
              onChange={(event) => setTemplateName(event.target.value)}
              placeholder="Например, Спина + бицепс"
              aria-label="Название нового шаблона"
              autoFocus
            />
          </label>
          <p className="hint-text mt-3 text-sm leading-relaxed">
            В шаблон попадут упражнения, порядок, количество подходов и разминочные отметки.
            Повторения и вес заполняются в каждой тренировке заново.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSaveTemplateOpen(false)}
              className="surface min-h-11 rounded-xl px-4 font-semibold"
            >
              Отмена
            </button>
            <PrimaryButton onClick={saveAsTemplate}>Сохранить</PrimaryButton>
          </div>
        </Modal>
      ) : null}

      {confirm?.kind === 'exercise' ? (
        <ConfirmDialog
          title="Убрать упражнение?"
          message={`«${confirm.name}» будет удалено из этой тренировки вместе с подходами.`}
          confirmLabel="Убрать"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            patchWorkout({
              exercises: workout.exercises.filter((item) => item.id !== confirm.exerciseId),
            });
            setConfirm(null);
          }}
        />
      ) : null}

      {confirm?.kind === 'workout' ? (
        <ConfirmDialog
          title="Удалить тренировку?"
          message="Тренировка и все её упражнения с подходами будут удалены безвозвратно."
          confirmLabel="Удалить"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={onDelete}
        />
      ) : null}
    </main>
  );
}
