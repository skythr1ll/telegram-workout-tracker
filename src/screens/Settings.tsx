import { useRef, useState } from 'react';
import { ArchiveRestore, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from '../components/ui';
import { hapticLight } from '../lib/telegram';

interface SettingsProps {
  workoutsCount: number;
  exercisesCount: number;
  archivedCount: number;
  templatesCount: number;
  bodyWeightsCount: number;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onResetCatalog: () => void;
  onClearData: () => void;
}

type ConfirmKind = 'reset' | 'clear' | null;

export function Settings({
  workoutsCount,
  exercisesCount,
  archivedCount,
  templatesCount,
  bodyWeightsCount,
  onExport,
  onImportFile,
  onResetCatalog,
  onClearData,
}: SettingsProps) {
  const [confirm, setConfirm] = useState<ConfirmKind>(null);
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-28 pt-5">
      <h1 className="text-2xl font-bold">Настройки</h1>
      <p className="hint-text mt-1 text-sm leading-relaxed">
        Данные хранятся локально на этом устройстве. Экспортируйте резервную копию, чтобы не потерять тренировки
        при очистке данных Telegram или браузера.
      </p>

      <section className="surface-strong mt-4 rounded-3xl p-4" aria-label="Сводка данных">
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div>
            <dt className="hint-text text-xs font-semibold uppercase tracking-wide">Тренировок</dt>
            <dd className="mt-1 text-xl font-bold">{workoutsCount}</dd>
          </div>
          <div>
            <dt className="hint-text text-xs font-semibold uppercase tracking-wide">Упражнений</dt>
            <dd className="mt-1 text-xl font-bold">{exercisesCount}</dd>
          </div>
          <div>
            <dt className="hint-text text-xs font-semibold uppercase tracking-wide">В архиве</dt>
            <dd className="mt-1 text-xl font-bold">{archivedCount}</dd>
          </div>
        </dl>
        <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-current/10 pt-4 text-center">
          <div>
            <dt className="hint-text text-xs font-semibold uppercase tracking-wide">Шаблонов</dt>
            <dd className="mt-1 text-xl font-bold">{templatesCount}</dd>
          </div>
          <div>
            <dt className="hint-text text-xs font-semibold uppercase tracking-wide">Записей веса</dt>
            <dd className="mt-1 text-xl font-bold">{bodyWeightsCount}</dd>
          </div>
        </dl>
      </section>

      <section className="surface-strong mt-3 rounded-3xl p-4">
        <h2 className="font-bold">Резервная копия</h2>
        <p className="hint-text mt-1 text-sm leading-relaxed">
          Файл JSON содержит тренировки, каталог упражнений, избранное, шаблоны и записи веса тела, включая архивные упражнения.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onExport();
              setNotice('Резервная копия сохранена в загрузки устройства.');
            }}
            className="accent-bg flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 font-semibold"
          >
            <Download size={18} /> Экспорт
          </button>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              fileInputRef.current?.click();
            }}
            className="surface flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 font-semibold"
          >
            <Upload size={18} /> Импорт
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Выбрать JSON-файл резервной копии"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onImportFile(file);
            event.target.value = '';
          }}
        />
        {notice ? <p className="mt-3 rounded-xl bg-emerald-600/10 px-3 py-2 text-sm font-medium text-emerald-600">{notice}</p> : null}
      </section>

      <section className="surface-strong mt-3 rounded-3xl p-4">
        <h2 className="font-bold">Каталог упражнений</h2>
        <p className="hint-text mt-1 text-sm leading-relaxed">
          Восстанавливает начальный список из 24 упражнений. История тренировок сохранится, а добавленные вручную
          упражнения исчезнут из каталога; шаблоны с такими упражнениями будут их пропускать. Избранное для
          начальных упражнений сохранится.
        </p>
        <button
          type="button"
          onClick={() => setConfirm('reset')}
          className="surface mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 font-semibold"
        >
          <ArchiveRestore size={18} /> Восстановить начальный каталог
        </button>

        <div className="mt-5 border-t border-current/10 pt-4">
          <h3 className="font-bold text-red-600">Опасная зона</h3>
          <p className="hint-text mt-1 text-sm leading-relaxed">
            Полная очистка удалит все тренировки и вернёт каталог к начальному состоянию.
          </p>
          <button
            type="button"
            onClick={() => setConfirm('clear')}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-600/30 px-4 font-semibold text-red-600"
          >
            <Trash2 size={18} /> Очистить все данные
          </button>
        </div>
      </section>

      <section className="surface-strong mt-3 rounded-3xl p-4">
        <h2 className="flex items-center gap-2 font-bold">
          <RotateCcw size={18} /> О приложении
        </h2>
        <p className="hint-text mt-1 text-sm leading-relaxed">
          «Дневник тренировок» — персональный журнал упражнений, подходов, повторений, веса и плиток тренажёров,
          с шаблонами тренировок, календарём и отслеживанием веса тела. В следующей версии можно будет добавить
          серверную синхронизацию и графики прогресса по упражнениям.
        </p>
      </section>

      {confirm === 'reset' ? (
        <ConfirmDialog
          title="Восстановить каталог?"
          message="Каталог будет заменён начальным списком из 24 упражнений. Тренировки останутся без изменений."
          confirmLabel="Восстановить"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            onResetCatalog();
            setConfirm(null);
            setNotice('Начальный каталог восстановлен.');
          }}
        />
      ) : null}

      {confirm === 'clear' ? (
        <ConfirmDialog
          title="Очистить все данные?"
          message="Все тренировки будут удалены, а каталог упражнений вернётся к начальному состоянию. Действие нельзя отменить."
          confirmLabel="Очистить"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            onClearData();
            setConfirm(null);
            setNotice('Данные очищены. Создана новая база с начальным каталогом.');
          }}
        />
      ) : null}
    </main>
  );
}
