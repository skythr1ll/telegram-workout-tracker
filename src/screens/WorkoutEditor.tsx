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
  const loadName = inputType === 'weight' ? 'Вес, кг' : 'Плитки';

  return (
    <div className="surface flex items-end gap-2 rounded-2xl px-2.5 py-2">
      <div className="flex w-8 shrink-0 flex-col items-center pb-2.5">
        <span className="text-sm font-bold">{index + 1}</span>
        <button
          type="button"
          onClick={onDuplicate}
          aria-label={`Дублировать подход ${index + 1}`}
          title="Дублировать подход"
          className="hint-text mt-1 flex h-7 w-7 items-center justify-center rounded-full"
        >
          <Copy size={14} />
        </button>
      </div>

      <label className="min-w-0 flex-1">
        <span className="hint-text mb-1 block text-[11px] font-semibold uppercase tracking-wide">Повт.</span>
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
          className="field px-2 text-center font-semibold"
        />
      </label>

      {inputType !== 'reps' ? (
        <label className="min-w-0 flex-1">
          <span className="hint-text mb-1 block text-[11px] font-semibold uppercase tracking-wide">{loadName}</span>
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
            className="field px-2 text-center font-semibold"
          />
        </label>
      ) : (
        <div className="flex-1 pb-3 pt-6 text-center">
          <span className="hint-text text-xs">без веса</span>
        </div>
      )}

      <div className="flex shrink-0 items-center gap-0.5 pb-1.5">
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onChange({ warmup: !set.warmup });
          }}
          aria-pressed={set.warmup}
          aria-label={set.warmup ? 'Убрать отметку разминочного подхода' : 'Отметить как разминочный подход'}
          title="Разминочный подход"
          className={`flex h-10 w-9 items-center justify-center rounded-full ${
            set.warmup ? 'accent-bg' : 'hint-text'
          }`}
        >
          <Flame size={18} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Удалить подход ${index + 1}`}
          title="Удалить подход"
          className="flex h-10 w-9 items-center justify-center rounded-full text-red-600"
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
          <h1 className="truncate text-xl font-bold">Тренировка</h1>
          <p className="hint-text text-xs">Изменения сохраняются автоматически</p>
        </div>
      </header>

      <section className="surface-strong mt-4 rounded-3xl p-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Дата</span>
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
          <span className="mb-1.5 block text-sm font-semibold">Комментарий</span>
          <textarea
            className="field min-h-11 resize-none"
            rows={2}
            value={workout.comment}
            onChange={(event) => patchWorkout({ comment: event.target.value })}
            placeholder="Самочувствие, заметки, планы…"
          />
        </label>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={workout.exercises.length === 0}
            onClick={openSaveTemplate}
            className="surface flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold disabled:opacity-45"
          >
            <Save size={17} /> Как шаблон
          </button>
          <button
            type="button"
            disabled={templates.length === 0}
            onClick={() => {
              hapticLight();
              setTemplatePickerOpen(true);
            }}
            className="surface flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold disabled:opacity-45"
            title={templates.length === 0 ? 'Сначала создайте шаблон' : 'Добавить упражнения из шаблона'}
          >
            <Layers size={17} /> Из шаблона
          </button>
        </div>
        {templates.length === 0 ? (
          <button
            type="button"
            onClick={onOpenTemplates}
            className="accent-text mt-2 min-h-9 w-full text-sm font-semibold"
          >
            Создать первый шаблон
          </button>
        ) : null}
      </section>

      {templateNotice ? (
        <p role="status" className="mt-3 rounded-xl bg-emerald-600/10 px-3 py-2 text-sm font-medium text-emerald-600">
          {templateNotice}
        </p>
      ) : null}

      <div className="mt-5 space-y-4">
        {workout.exercises.length === 0 ? (
          <div className="surface-strong rounded-3xl px-5 py-8 text-center">
            <p className="font-bold">Упражнений пока нет</p>
            <p className="hint-text mt-1 text-sm">Добавьте первое упражнение из каталога.</p>
          </div>
        ) : null}

        {workout.exercises.map((exerciseRow) => {
          const previous = latestWorkoutExercise(workouts, exerciseRow.exerciseId, workout.id);
          return (
            <section key={exerciseRow.id} className="surface-strong rounded-3xl p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold leading-snug">{exerciseRow.name}</h2>
                  <p className="hint-text mt-0.5 text-xs">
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
                  className="surface flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-red-600"
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="mt-3 space-y-2">
                <div className="hint-text flex items-center px-2 text-[11px] font-semibold uppercase tracking-wide">
                  <span className="w-8 text-center">#</span>
                  <span className="flex-1 text-center">Повторения</span>
                  {exerciseRow.inputType !== 'reps' ? (
                    <span className="flex-1 text-center">{exerciseRow.inputType === 'weight' ? 'Вес, кг' : 'Плитки'}</span>
                  ) : (
                    <span className="flex-1 text-center">Нагрузка</span>
                  )}
                  <span className="w-[72px]" />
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

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => addSet(exerciseRow)}
                  className="surface flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold"
                >
                  <Plus size={17} /> Подход
                </button>
                <button
                  type="button"
                  disabled={!previous || previous.exercise.sets.length === 0}
                  onClick={() => fillFromPrevious(exerciseRow)}
                  className="surface flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold disabled:opacity-45"
                  title={previous ? 'Заполнить подходами прошлой тренировки' : 'Нет прошлой тренировки с этим упражнением'}
                >
                  <History size={17} /> Как в прошлый раз
                </button>
              </div>

              <label className="mt-3 block">
                <span className="sr-only">Комментарий к упражнению {exerciseRow.name}</span>
                <input
                  className="field"
                  value={exerciseRow.comment}
                  onChange={(event) => patchExercise(exerciseRow.id, { comment: event.target.value })}
                  placeholder="Комментарий к упражнению (необязательно)"
                />
              </label>
            </section>
          );
        })}
      </div>

      <PrimaryButton className="mt-5 w-full" onClick={() => setPickerOpen(true)}>
        <Plus size={19} /> Добавить упражнение
      </PrimaryButton>

      <button
        type="button"
        onClick={() => setConfirm({ kind: 'workout' })}
        className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-600/30 px-4 font-semibold text-red-600"
      >
        <Trash2 size={17} /> Удалить тренировку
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
                className="surface-strong w-full rounded-2xl px-4 py-3 text-left"
              >
                <span className="block font-bold">{template.name}</span>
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
