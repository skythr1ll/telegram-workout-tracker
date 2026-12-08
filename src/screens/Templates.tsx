import { useMemo, useState } from 'react';
import { ChevronLeft, Copy, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog, EmptyState, PrimaryButton } from '../components/ui';
import { getSkippedTemplateItems, templateSetsTotal } from '../lib/templates';
import { hapticLight } from '../lib/telegram';
import type { Exercise, WorkoutTemplate } from '../types';

interface TemplatesProps {
  templates: WorkoutTemplate[];
  exercises: Exercise[];
  onBackHome: () => void;
  onCreate: () => void;
  onEdit: (templateId: string) => void;
  onDuplicate: (template: WorkoutTemplate) => void;
  onDelete: (templateId: string) => void;
  onUse: (template: WorkoutTemplate) => void;
}

export function Templates({
  templates,
  exercises,
  onBackHome,
  onCreate,
  onEdit,
  onDuplicate,
  onDelete,
  onUse,
}: TemplatesProps) {
  const [deleteTarget, setDeleteTarget] = useState<WorkoutTemplate | null>(null);
  const [useTarget, setUseTarget] = useState<WorkoutTemplate | null>(null);

  const exerciseById = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );

  const useSkipped = useMemo(
    () => (useTarget ? getSkippedTemplateItems(useTarget, exercises) : []),
    [exercises, useTarget],
  );

  const exerciseLabel = (exerciseId: string) => {
    const exercise = exerciseById.get(exerciseId);
    if (!exercise) return 'Неизвестное упражнение';
    return exercise.archived ? `${exercise.name} · в архиве` : exercise.name;
  };

  const requestUse = (template: WorkoutTemplate) => {
    hapticLight();
    if (getSkippedTemplateItems(template, exercises).length > 0) {
      setUseTarget(template);
    } else {
      onUse(template);
    }
  };

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-28 pt-5">
      <header className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onBackHome();
          }}
          className="surface flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          aria-label="Назад на главную"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">Шаблоны тренировок</h1>
          <p className="hint-text mt-1 text-sm">
            {templates.length === 0
              ? 'Программы для быстрого старта'
              : `${templates.length} шаблонов`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onCreate();
          }}
          aria-label="Создать шаблон"
          title="Создать шаблон"
          className="accent-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        >
          <Plus size={22} />
        </button>
      </header>

      <p className="hint-text mt-3 text-sm leading-relaxed">
        Шаблон хранит упражнения, количество подходов и разминочные подходы. Повторения и вес
        заполняются уже в конкретной тренировке.
      </p>

      {templates.length === 0 ? (
        <EmptyState
          title="Шаблоны пока не созданы"
          text="Создайте программу с нуля или сохраните готовую тренировку как шаблон из её редактора."
          action={
            <PrimaryButton onClick={onCreate}>
              <Plus size={18} /> Создать шаблон
            </PrimaryButton>
          }
        />
      ) : (
        <div className="mt-4 space-y-3">
          {templates.map((template) => (
            <article key={template.id} className="surface-strong rounded-3xl p-4">
              <h2 className="font-bold leading-snug">{template.name}</h2>
              <p className="hint-text mt-0.5 text-xs">
                {template.items.length} упражнений · {templateSetsTotal(template)} подходов
              </p>
              {template.comment ? (
                <p className="hint-text mt-2 text-sm">{template.comment}</p>
              ) : null}
              <p className="mt-2 text-sm leading-relaxed">
                {template.items.map((item) => exerciseLabel(item.exerciseId)).join(', ')}
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => requestUse(template)}
                  className="accent-bg flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold"
                >
                  <Play size={17} /> Начать тренировку
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    onEdit(template.id);
                  }}
                  aria-label={`Изменить шаблон ${template.name}`}
                  title="Изменить"
                  className="surface flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                >
                  <Pencil size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    onDuplicate(template);
                  }}
                  aria-label={`Дублировать шаблон ${template.name}`}
                  title="Дублировать"
                  className="surface flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                >
                  <Copy size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setDeleteTarget(template);
                  }}
                  aria-label={`Удалить шаблон ${template.name}`}
                  title="Удалить"
                  className="surface flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-red-600"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <PrimaryButton className="mt-5 w-full" onClick={onCreate}>
        <Plus size={19} /> Создать шаблон с нуля
      </PrimaryButton>

      {useTarget ? (
        <ConfirmDialog
          title="Не все упражнения доступны"
          message={
            useSkipped.length > 0
              ? `Будут пропущены: ${useSkipped.map((item) => item.name).join(', ')}. Остальные упражнения попадут в тренировку.`
              : 'Остальные упражнения попадут в тренировку.'
          }
          confirmLabel="Создать тренировку"
          onCancel={() => setUseTarget(null)}
          onConfirm={() => {
            const target = useTarget;
            setUseTarget(null);
            onUse(target);
          }}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Удалить шаблон?"
          message={`Шаблон «${deleteTarget.name}» будет удалён. Уже созданные по нему тренировки не изменятся.`}
          confirmLabel="Удалить"
          danger
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            onDelete(deleteTarget.id);
            setDeleteTarget(null);
          }}
        />
      ) : null}
    </main>
  );
}
