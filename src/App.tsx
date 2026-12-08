import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  Copy,
  Dumbbell,
  Flame,
  Home,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
} from 'lucide-react';
import { ExerciseForm, type ExerciseFormValues } from './components/ExerciseForm';
import { WorkoutCard } from './components/WorkoutCard';
import { ConfirmDialog, EmptyState, Modal, PrimaryButton } from './components/ui';
import { MUSCLE_GROUPS, inputTypeLabel, seedExercises } from './data/exercises';
import {
  addDaysISO,
  cloneWorkout,
  createId,
  currentStreakDays,
  formatDate,
  sortWorkoutsDesc,
  todayISO,
} from './lib/utils';
import {
  createInitialData,
  exportFileName,
  loadData,
  normalizeAppData,
  saveData,
} from './lib/storage';
import { hapticLight } from './lib/telegram';
import { ExerciseDetail } from './screens/ExerciseDetail';
import { Settings } from './screens/Settings';
import { WorkoutEditor } from './screens/WorkoutEditor';
import type { AppData, Exercise, Screen, Workout } from './types';

type ExerciseView = 'active' | 'archived' | 'all';
type EditingExercise = { mode: 'create' } | { mode: 'edit'; exercise: Exercise } | null;

function pruneEmptyWorkouts(data: AppData): AppData {
  return {
    ...data,
    workouts: data.workouts.filter(
      (workout) => workout.exercises.length > 0 || workout.comment.trim() !== '',
    ),
  };
}

function newWorkout(date = todayISO()): Workout {
  const now = new Date().toISOString();
  return {
    id: createId(),
    date,
    comment: '',
    exercises: [],
    createdAt: now,
    updatedAt: now,
  };
}

export default function App() {
  const [data, setData] = useState<AppData>(() => pruneEmptyWorkouts(loadData()));
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [editingExercise, setEditingExercise] = useState<EditingExercise>(null);
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);
  const [importError, setImportError] = useState('');

  const [historyQuery, setHistoryQuery] = useState('');
  const [exerciseQuery, setExerciseQuery] = useState('');
  const [exerciseGroup, setExerciseGroup] = useState('Все группы');
  const [exerciseView, setExerciseView] = useState<ExerciseView>('active');

  useEffect(() => {
    saveData(data);
  }, [data]);

  const sortedWorkouts = useMemo(() => sortWorkoutsDesc(data.workouts), [data.workouts]);

  const today = todayISO();
  const todayWorkout = useMemo(
    () => sortedWorkouts.find((workout) => workout.date === today),
    [sortedWorkouts, today],
  );
  const latestForRepeat = useMemo(
    () => sortedWorkouts.find((workout) => workout.id !== todayWorkout?.id),
    [sortedWorkouts, todayWorkout?.id],
  );

  const weekCount = useMemo(() => {
    const from = addDaysISO(today, -6);
    return data.workouts.filter((workout) => workout.date >= from && workout.date <= today).length;
  }, [data.workouts, today]);

  const streak = useMemo(() => currentStreakDays(data.workouts), [data.workouts]);

  const createWorkout = (date = today) => {
    const workout = newWorkout(date);
    setData((current) => ({ ...current, workouts: [workout, ...current.workouts] }));
    setScreen({ name: 'workout', workoutId: workout.id });
  };

  const repeatWorkout = (source: Workout) => {
    const workout = cloneWorkout(source, today);
    setData((current) => ({ ...current, workouts: [workout, ...current.workouts] }));
    setScreen({ name: 'workout', workoutId: workout.id });
  };

  const updateWorkout = (updated: Workout) => {
    setData((current) => ({
      ...current,
      workouts: current.workouts.map((workout) => (workout.id === updated.id ? updated : workout)),
    }));
  };

  const deleteWorkout = (workoutId: string) => {
    setData((current) => ({
      ...current,
      workouts: current.workouts.filter((workout) => workout.id !== workoutId),
    }));
    setScreen({ name: 'history' });
  };

  const closeEditor = (workout: Workout) => {
    if (workout.exercises.length === 0 && workout.comment.trim() === '') {
      setData((current) => ({
        ...current,
        workouts: current.workouts.filter((item) => item.id !== workout.id),
      }));
    }
    setScreen({ name: 'history' });
  };

  const saveExercise = (values: ExerciseFormValues) => {
    if (editingExercise?.mode === 'edit') {
      const targetId = editingExercise.exercise.id;
      setData((current) => ({
        ...current,
        exercises: current.exercises.map((exercise) =>
          exercise.id === targetId ? { ...exercise, ...values } : exercise,
        ),
      }));
    } else {
      const exercise: Exercise = {
        id: createId(),
        ...values,
        archived: false,
        builtin: false,
        createdAt: new Date().toISOString(),
      };
      setData((current) => ({ ...current, exercises: [...current.exercises, exercise] }));
    }
    setEditingExercise(null);
  };

  const toggleExerciseArchived = (exerciseId: string) => {
    setData((current) => ({
      ...current,
      exercises: current.exercises.map((exercise) =>
        exercise.id === exerciseId ? { ...exercise, archived: !exercise.archived } : exercise,
      ),
    }));
  };

  const exportData = () => {
    const payload = {
      app: 'workout-diary-twa',
      exportedAt: new Date().toISOString(),
      data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportFileName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const importFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const candidate =
        parsed !== null &&
        typeof parsed === 'object' &&
        'data' in parsed &&
        (parsed as { app?: unknown }).app === 'workout-diary-twa'
          ? (parsed as { data: unknown }).data
          : parsed;
      setPendingImport(normalizeAppData(candidate));
    } catch {
      setImportError(
        'Не удалось прочитать файл. Убедитесь, что это JSON-резервная копия, созданная этим приложением.',
      );
    }
  };

  const resetCatalog = () => {
    setData((current) => ({ ...current, exercises: seedExercises() }));
  };

  const clearAllData = () => {
    setData(createInitialData());
    setScreen({ name: 'settings' });
  };

  const filteredHistory = useMemo(() => {
    const query = historyQuery.trim().toLocaleLowerCase('ru-RU');
    if (!query) return sortedWorkouts;
    return sortedWorkouts.filter((workout) => {
      const haystack = [
        formatDate(workout.date),
        workout.comment,
        ...workout.exercises.map((exercise) => `${exercise.name} ${exercise.muscleGroup}`),
      ]
        .join(' ')
        .toLocaleLowerCase('ru-RU');
      return haystack.includes(query);
    });
  }, [historyQuery, sortedWorkouts]);

  const availableGroups = useMemo(() => {
    const present = new Set(data.exercises.map((exercise) => exercise.muscleGroup));
    const ordered = MUSCLE_GROUPS.filter((group) => present.has(group));
    const custom = [...present].filter(
      (group) => !(MUSCLE_GROUPS as readonly string[]).includes(group),
    );
    return ['Все группы', ...ordered, ...custom];
  }, [data.exercises]);

  const filteredExercises = useMemo(() => {
    const query = exerciseQuery.trim().toLocaleLowerCase('ru-RU');
    return data.exercises.filter((exercise) => {
      if (exerciseView === 'active' && exercise.archived) return false;
      if (exerciseView === 'archived' && !exercise.archived) return false;
      if (exerciseGroup !== 'Все группы' && exercise.muscleGroup !== exerciseGroup) return false;
      if (!query) return true;
      return (
        exercise.name.toLocaleLowerCase('ru-RU').includes(query) ||
        exercise.muscleGroup.toLocaleLowerCase('ru-RU').includes(query)
      );
    });
  }, [data.exercises, exerciseGroup, exerciseQuery, exerciseView]);

  const navItems: { screen: Screen['name']; label: string; icon: typeof Home }[] = [
    { screen: 'home', label: 'Главная', icon: Home },
    { screen: 'history', label: 'Тренировки', icon: CalendarDays },
    { screen: 'exercises', label: 'Упражнения', icon: Dumbbell },
    { screen: 'settings', label: 'Настройки', icon: SettingsIcon },
  ];

  const activeTab: Screen['name'] =
    screen.name === 'workout'
      ? 'history'
      : screen.name === 'exercise'
        ? 'exercises'
        : screen.name;

  const showBottomNav = screen.name === 'home' || screen.name === 'history' || screen.name === 'exercises' || screen.name === 'settings';

  let content: React.ReactNode;

  if (screen.name === 'workout') {
    const workout = data.workouts.find((item) => item.id === screen.workoutId);
    content = workout ? (
      <WorkoutEditor
        workout={workout}
        exercises={data.exercises}
        workouts={data.workouts}
        onUpdate={updateWorkout}
        onBack={() => closeEditor(workout)}
        onDelete={() => deleteWorkout(workout.id)}
      />
    ) : (
      <main className="mx-auto w-full max-w-md px-4 pt-6">
        <EmptyState
          title="Тренировка не найдена"
          text="Возможно, она была удалена."
          action={<PrimaryButton onClick={() => setScreen({ name: 'history' })}>К тренировкам</PrimaryButton>}
        />
      </main>
    );
  } else if (screen.name === 'exercise') {
    const exercise = data.exercises.find((item) => item.id === screen.exerciseId);
    content = exercise ? (
      <ExerciseDetail
        exercise={exercise}
        workouts={data.workouts}
        onBack={() => setScreen({ name: 'exercises' })}
        onEdit={() => setEditingExercise({ mode: 'edit', exercise })}
        onToggleArchived={() => toggleExerciseArchived(exercise.id)}
      />
    ) : (
      <main className="mx-auto w-full max-w-md px-4 pt-6">
        <EmptyState
          title="Упражнение не найдено"
          text="Возможно, каталог был восстановлен к начальному состоянию."
          action={<PrimaryButton onClick={() => setScreen({ name: 'exercises' })}>К упражнениям</PrimaryButton>}
        />
      </main>
    );
  } else if (screen.name === 'history') {
    content = (
      <main className="mx-auto w-full max-w-md px-4 pb-28 pt-5">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Тренировки</h1>
            <p className="hint-text mt-1 text-sm">
              {sortedWorkouts.length === 0
                ? 'Журнал пока пуст'
                : `Всего записей: ${sortedWorkouts.length}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              createWorkout();
            }}
            aria-label="Создать новую тренировку"
            title="Новая тренировка"
            className="accent-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          >
            <Plus size={22} />
          </button>
        </header>

        <label className="surface mt-4 flex min-h-11 items-center gap-2 rounded-xl px-3">
          <Search size={18} className="hint-text shrink-0" />
          <input
            value={historyQuery}
            onChange={(event) => setHistoryQuery(event.target.value)}
            placeholder="Поиск по упражнению или дате"
            className="w-full bg-transparent outline-none"
            aria-label="Поиск по тренировкам"
          />
        </label>

        <div className="mt-4 space-y-2.5">
          {filteredHistory.length === 0 ? (
            <EmptyState
              title={sortedWorkouts.length === 0 ? 'Тренировок пока нет' : 'Ничего не найдено'}
              text={
                sortedWorkouts.length === 0
                  ? 'Нажмите «+», чтобы создать первую тренировку.'
                  : 'Попробуйте изменить поисковый запрос.'
              }
              action={
                sortedWorkouts.length === 0 ? (
                  <PrimaryButton onClick={() => createWorkout()}>
                    <Plus size={18} /> Создать тренировку
                  </PrimaryButton>
                ) : undefined
              }
            />
          ) : (
            filteredHistory.map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                onOpen={() => setScreen({ name: 'workout', workoutId: workout.id })}
                onRepeat={() => repeatWorkout(workout)}
              />
            ))
          )}
        </div>
      </main>
    );
  } else if (screen.name === 'exercises') {
    content = (
      <main className="mx-auto w-full max-w-md px-4 pb-28 pt-5">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Упражнения</h1>
            <p className="hint-text mt-1 text-sm">
              {data.exercises.filter((item) => !item.archived).length} активных ·{' '}
              {data.exercises.filter((item) => item.archived).length} в архиве
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setEditingExercise({ mode: 'create' });
            }}
            aria-label="Добавить упражнение"
            title="Добавить упражнение"
            className="accent-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          >
            <Plus size={22} />
          </button>
        </header>

        <label className="surface mt-4 flex min-h-11 items-center gap-2 rounded-xl px-3">
          <Search size={18} className="hint-text shrink-0" />
          <input
            value={exerciseQuery}
            onChange={(event) => setExerciseQuery(event.target.value)}
            placeholder="Поиск упражнения"
            className="w-full bg-transparent outline-none"
            aria-label="Поиск упражнения"
          />
        </label>

        <div className="surface mt-3 grid grid-cols-3 gap-1 rounded-xl p-1" role="radiogroup" aria-label="Показывать упражнения">
          {(
            [
              ['active', 'Активные'],
              ['archived', 'Архив'],
              ['all', 'Все'],
            ] as [ExerciseView, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={exerciseView === value}
              onClick={() => {
                hapticLight();
                setExerciseView(value);
              }}
              className={`min-h-10 rounded-lg text-sm font-semibold ${exerciseView === value ? 'accent-bg' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          {availableGroups.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => {
                hapticLight();
                setExerciseGroup(group);
              }}
              className={`min-h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold ${
                exerciseGroup === group ? 'accent-bg' : 'surface'
              }`}
            >
              {group}
            </button>
          ))}
        </div>

        <div className="mt-3 space-y-2">
          {filteredExercises.length === 0 ? (
            <EmptyState
              title="Упражнения не найдены"
              text="Измените поиск или фильтр. Новое упражнение можно добавить кнопкой ниже."
              action={
                <PrimaryButton onClick={() => setEditingExercise({ mode: 'create' })}>
                  <Plus size={18} /> Добавить упражнение
                </PrimaryButton>
              }
            />
          ) : (
            filteredExercises.map((exercise) => (
              <article key={exercise.id} className="surface-strong flex items-center gap-1 rounded-3xl py-2 pl-4 pr-2">
                <button
                  type="button"
                  onClick={() => setScreen({ name: 'exercise', exerciseId: exercise.id })}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block truncate font-semibold">{exercise.name}</span>
                  <span className="hint-text mt-0.5 block text-xs">
                    {exercise.muscleGroup} · {inputTypeLabel(exercise.inputType).toLocaleLowerCase('ru-RU')}
                    {exercise.archived ? ' · архив' : ''}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Изменить упражнение ${exercise.name}`}
                  title="Изменить"
                  onClick={() => setEditingExercise({ mode: 'edit', exercise })}
                  className="surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                >
                  <Pencil size={17} />
                </button>
                <button
                  type="button"
                  aria-label={exercise.archived ? `Восстановить упражнение ${exercise.name}` : `Архивировать упражнение ${exercise.name}`}
                  title={exercise.archived ? 'Восстановить' : 'В архив'}
                  onClick={() => {
                    hapticLight();
                    toggleExerciseArchived(exercise.id);
                  }}
                  className="surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                >
                  {exercise.archived ? <ArchiveRestore size={17} /> : <Archive size={17} />}
                </button>
              </article>
            ))
          )}
        </div>

        <PrimaryButton className="mt-5 w-full" onClick={() => setEditingExercise({ mode: 'create' })}>
          <Plus size={19} /> Добавить своё упражнение
        </PrimaryButton>
      </main>
    );
  } else if (screen.name === 'settings') {
    content = (
      <Settings
        workoutsCount={data.workouts.length}
        exercisesCount={data.exercises.filter((item) => !item.archived).length}
        archivedCount={data.exercises.filter((item) => item.archived).length}
        onExport={exportData}
        onImportFile={importFile}
        onResetCatalog={resetCatalog}
        onClearData={clearAllData}
      />
    );
  } else {
    content = (
      <main className="mx-auto w-full max-w-md px-4 pb-28 pt-5">
        <header>
          <p className="hint-text text-sm capitalize">{formatDate(today)}</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">Дневник тренировок</h1>
            {streak > 0 ? (
              <span className="surface flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-bold">
                <Flame size={16} className="text-orange-500" /> {streak}
              </span>
            ) : null}
          </div>
        </header>

        <section className="surface-strong mt-4 rounded-3xl p-4">
          {todayWorkout ? (
            <>
              <h2 className="font-bold">Сегодняшняя тренировка уже создана</h2>
              <p className="hint-text mt-1 text-sm">
                {todayWorkout.exercises.length} упражнений · можно продолжить с того же места.
              </p>
              <PrimaryButton
                className="mt-3 w-full"
                onClick={() => setScreen({ name: 'workout', workoutId: todayWorkout.id })}
              >
                Продолжить тренировку
              </PrimaryButton>
            </>
          ) : (
            <>
              <h2 className="font-bold">Готовы к тренировке?</h2>
              <p className="hint-text mt-1 text-sm leading-relaxed">
                Выберите упражнения и записывайте повторения, вес или плитки для каждого подхода.
              </p>
              <PrimaryButton className="mt-3 w-full" onClick={() => createWorkout()}>
                <Plus size={19} /> Начать тренировку
              </PrimaryButton>
            </>
          )}
          {latestForRepeat ? (
            <button
              type="button"
              onClick={() => {
                hapticLight();
                repeatWorkout(latestForRepeat);
              }}
              className="surface mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 font-semibold"
            >
              <Copy size={17} /> Повторить последнюю тренировку
            </button>
          ) : null}
        </section>

        <section className="mt-3 grid grid-cols-3 gap-2" aria-label="Статистика">
          <div className="surface-strong rounded-3xl px-3 py-3 text-center">
            <p className="text-xl font-bold">{data.workouts.length}</p>
            <p className="hint-text mt-0.5 text-xs font-semibold uppercase tracking-wide">Всего</p>
          </div>
          <div className="surface-strong rounded-3xl px-3 py-3 text-center">
            <p className="text-xl font-bold">{weekCount}</p>
            <p className="hint-text mt-0.5 text-xs font-semibold uppercase tracking-wide">За 7 дней</p>
          </div>
          <div className="surface-strong rounded-3xl px-3 py-3 text-center">
            <p className="text-xl font-bold">{streak}</p>
            <p className="hint-text mt-0.5 text-xs font-semibold uppercase tracking-wide">Серия, дн.</p>
          </div>
        </section>

        <div className="mb-2 mt-6 flex items-center justify-between">
          <h2 className="text-base font-bold">Последние тренировки</h2>
          {sortedWorkouts.length > 0 ? (
            <button
              type="button"
              onClick={() => setScreen({ name: 'history' })}
              className="accent-text min-h-9 px-2 text-sm font-semibold"
            >
              Все
            </button>
          ) : null}
        </div>

        {sortedWorkouts.length === 0 ? (
          <EmptyState
            title="Пока нет ни одной тренировки"
            text="Создайте первую запись: выберите упражнения, добавьте подходы и укажите повторения."
            action={
              <PrimaryButton onClick={() => createWorkout()}>
                <Plus size={18} /> Создать тренировку
              </PrimaryButton>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {sortedWorkouts.slice(0, 5).map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                onOpen={() => setScreen({ name: 'workout', workoutId: workout.id })}
                onRepeat={() => repeatWorkout(workout)}
              />
            ))}
          </div>
        )}

        <p className="hint-text mt-5 text-center text-xs leading-relaxed">
          Данные первой версии хранятся на этом устройстве. Сделайте экспорт в разделе «Настройки», чтобы сохранить резервную копию.
        </p>
      </main>
    );
  }

  return (
    <div className="min-h-dvh">
      {content}

      {showBottomNav ? (
        <nav
          aria-label="Основная навигация"
          className="surface-strong fixed inset-x-0 bottom-0 z-40 border-x-0 border-b-0"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="mx-auto grid w-full max-w-md grid-cols-4 px-2 py-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.screen;
              return (
                <button
                  key={item.screen}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setScreen({ name: item.screen } as Screen);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold ${
                    active ? 'accent-text' : 'hint-text'
                  }`}
                >
                  <Icon size={21} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}

      {editingExercise ? (
        <Modal
          title={editingExercise.mode === 'edit' ? 'Изменить упражнение' : 'Новое упражнение'}
          onClose={() => setEditingExercise(null)}
        >
          <ExerciseForm
            key={editingExercise.mode === 'edit' ? editingExercise.exercise.id : 'new'}
            exercise={editingExercise.mode === 'edit' ? editingExercise.exercise : undefined}
            exercises={data.exercises}
            onSave={saveExercise}
            onCancel={() => setEditingExercise(null)}
          />
        </Modal>
      ) : null}

      {pendingImport ? (
        <ConfirmDialog
          title="Импортировать данные?"
          message="Текущие тренировки и каталог упражнений будут заменены данными из выбранного файла."
          confirmLabel="Импортировать"
          onCancel={() => setPendingImport(null)}
          onConfirm={() => {
            setData(pruneEmptyWorkouts(pendingImport));
            setPendingImport(null);
            setScreen({ name: 'settings' });
          }}
        />
      ) : null}

      {importError ? (
        <Modal title="Ошибка импорта" onClose={() => setImportError('')}>
          <p className="hint-text text-sm leading-relaxed">{importError}</p>
          <PrimaryButton className="mt-4 w-full" onClick={() => setImportError('')}>
            Понятно
          </PrimaryButton>
        </Modal>
      ) : null}
    </div>
  );
}
