import { useMemo, useState } from 'react';
import { ChevronLeft, Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import { ConfirmDialog, EmptyState, Modal, PrimaryButton, Segmented } from '../components/ui';
import {
  getBodyWeightStats,
  isPlausibleBodyWeight,
  sortBodyWeightsAsc,
  sortBodyWeightsDesc,
} from '../lib/bodyWeight';
import { createId, formatDate, formatNumber, formatShortDate, parseDecimal, todayISO } from '../lib/utils';
import { hapticLight } from '../lib/telegram';
import type { BodyWeightEntry } from '../types';

type Period = '30' | '90' | '180' | 'all';

interface BodyWeightProps {
  entries: BodyWeightEntry[];
  onBackHome: () => void;
  onSave: (entry: BodyWeightEntry) => void;
  onDelete: (entryId: string) => void;
}

function signedDelta(value: number | null): string {
  if (value === null) return '—';
  if (value === 0) return '0';
  return `${value > 0 ? '+' : '−'}${formatNumber(Math.abs(value))}`;
}

function BodyWeightChart({ entries }: { entries: BodyWeightEntry[] }) {
  const chart = useMemo(() => {
    if (entries.length === 0) return null;
    const width = 320;
    const height = 132;
    const padding = { top: 12, right: 10, bottom: 20, left: 10 };
    const values = entries.map((entry) => entry.weightKg);
    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);
    const range = Math.max(1, dataMax - dataMin);
    const domainMin = dataMin - range * 0.18;
    const domainMax = dataMax + range * 0.18;
    const innerWidth = width - padding.left - padding.right;
    const innerHeight = height - padding.top - padding.bottom;
    const points = entries.map((entry, index) => {
      const x =
        entries.length === 1
          ? padding.left + innerWidth / 2
          : padding.left + (index / (entries.length - 1)) * innerWidth;
      const y =
        padding.top +
        (1 - (entry.weightKg - domainMin) / (domainMax - domainMin)) * innerHeight;
      return { x, y, entry };
    });
    const line = points.map((point) => `${point.x},${point.y}`).join(' ');
    return { width, height, points, line, dataMin, dataMax };
  }, [entries]);

  if (!chart) {
    return (
      <p className="hint-text px-2 py-8 text-center text-sm">
        Добавьте записи веса, чтобы увидеть график прогресса.
      </p>
    );
  }

  const first = chart.points[0].entry;
  const last = chart.points[chart.points.length - 1].entry;

  return (
    <div>
      <svg
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="hint-text h-auto w-full"
        role="img"
        aria-label={`График веса тела от ${formatNumber(first.weightKg)} до ${formatNumber(last.weightKg)} килограммов`}
      >
        <line x1="10" x2="310" y1="24" y2="24" stroke="currentColor" strokeOpacity="0.16" />
        <line x1="10" x2="310" y1="112" y2="112" stroke="currentColor" strokeOpacity="0.16" />
        {chart.points.length > 1 ? (
          <polyline
            points={chart.line}
            fill="none"
            stroke="var(--tg-theme-button-color, #2481cc)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}
        {chart.points.map((point) => (
          <circle
            key={point.entry.id}
            cx={point.x}
            cy={point.y}
            r="4"
            fill="var(--tg-theme-button-color, #2481cc)"
            stroke="var(--tg-theme-bg-color, #fff)"
            strokeWidth="1.5"
          />
        ))}
        <text x="10" y="18" fontSize="10" fill="currentColor">
          {formatNumber(chart.dataMax)}
        </text>
        <text x="10" y="124" fontSize="10" fill="currentColor">
          {formatNumber(chart.dataMin)}
        </text>
        <text x="310" y="124" fontSize="10" fill="currentColor" textAnchor="end">
          {formatShortDate(last.date)}
        </text>
        <text x="250" y="18" fontSize="10" fill="currentColor" textAnchor="end">
          {formatShortDate(first.date)}
        </text>
      </svg>
      <p className="hint-text mt-1 text-center text-xs">
        Мин. {formatNumber(chart.dataMin)} кг · Макс. {formatNumber(chart.dataMax)} кг
      </p>
    </div>
  );
}

export function BodyWeight({ entries, onBackHome, onSave, onDelete }: BodyWeightProps) {
  const today = todayISO();
  const [period, setPeriod] = useState<Period>('30');
  const [formEntry, setFormEntry] = useState<BodyWeightEntry | null | undefined>(undefined);
  const [formDate, setFormDate] = useState(today);
  const [formWeight, setFormWeight] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formError, setFormError] = useState('');
  const [replaceTarget, setReplaceTarget] = useState<BodyWeightEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BodyWeightEntry | null>(null);

  const periodDays = period === 'all' ? null : Number(period);
  const stats = useMemo(
    () => getBodyWeightStats(entries, periodDays, today),
    [entries, periodDays, today],
  );
  const descEntries = useMemo(() => sortBodyWeightsDesc(entries), [entries]);

  const deltaById = useMemo(() => {
    const asc = sortBodyWeightsAsc(entries);
    const map = new Map<string, number | null>();
    asc.forEach((entry, index) => {
      const previous = asc[index - 1];
      map.set(entry.id, previous ? Math.round((entry.weightKg - previous.weightKg) * 10) / 10 : null);
    });
    return map;
  }, [entries]);

  const statCards = [
    {
      label: 'Сейчас',
      value: stats.latest ? `${formatNumber(stats.latest.weightKg)} кг` : '—',
      hint: stats.latest ? formatDate(stats.latest.date) : 'нет записей',
    },
    {
      label: period === 'all' ? 'Изменение всего' : 'Изменение за период',
      value: stats.changeInPeriod === null ? '—' : `${signedDelta(stats.changeInPeriod)} кг`,
      hint: 'первое → последнее',
    },
    {
      label: 'К предыдущему',
      value:
        stats.changeFromPrevious === null ? '—' : `${signedDelta(stats.changeFromPrevious)} кг`,
      hint: 'между двумя записями',
    },
    {
      label: 'Среднее',
      value: stats.average === null ? '—' : `${formatNumber(stats.average)} кг`,
      hint: period === 'all' ? 'за всё время' : 'за выбранный период',
    },
  ];

  const openForm = (entry: BodyWeightEntry | null) => {
    hapticLight();
    setFormError('');
    setReplaceTarget(null);
    setFormEntry(entry);
    setFormDate(entry?.date ?? today);
    setFormWeight(entry ? String(entry.weightKg).replace('.', ',') : '');
    setFormNote(entry?.note ?? '');
  };

  const finalizeSave = (existingSameDate: BodyWeightEntry | null) => {
    const weightKg = parseDecimal(formWeight);
    if (!isPlausibleBodyWeight(weightKg)) return;
    const now = new Date().toISOString();
    const base = formEntry ?? existingSameDate;
    onSave({
      id: base?.id ?? createId(),
      date: formDate,
      weightKg,
      note: formNote.trim(),
      createdAt: base?.createdAt ?? now,
      updatedAt: now,
    });
    setReplaceTarget(null);
    setFormEntry(undefined);
  };

  const submitForm = () => {
    const weightKg = parseDecimal(formWeight);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(formDate)) {
      setFormError('Проверьте дату измерения');
      return;
    }
    if (formDate > today) {
      setFormError('Дата веса тела не может быть в будущем');
      return;
    }
    if (!isPlausibleBodyWeight(weightKg)) {
      setFormError('Введите вес больше нуля, например 82,5');
      return;
    }
    const sameDate = entries.find(
      (entry) => entry.date === formDate && entry.id !== formEntry?.id,
    );
    if (sameDate) {
      setReplaceTarget(sameDate);
      return;
    }
    finalizeSave(null);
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
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Scale size={24} /> Вес тела
          </h1>
          <p className="hint-text mt-1 text-sm">
            {entries.length === 0
              ? 'Отслеживание прогресса'
              : `${entries.length} записей · одна в день`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openForm(null)}
          aria-label="Добавить вес тела"
          title="Добавить вес"
          className="accent-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        >
          <Plus size={22} />
        </button>
      </header>

      <Segmented<Period>
        ariaLabel="Период графика веса тела"
        value={period}
        onChange={setPeriod}
        options={[
          { value: '30', label: '30 дн.' },
          { value: '90', label: '3 мес.' },
          { value: '180', label: '6 мес.' },
          { value: 'all', label: 'Всё' },
        ]}
      />

      <section className="mt-3 grid grid-cols-2 gap-2" aria-label="Статистика веса тела">
        {statCards.map((card) => (
          <div key={card.label} className="surface-strong rounded-3xl px-4 py-3.5">
            <p className="hint-text text-xs font-semibold uppercase tracking-wide">{card.label}</p>
            <p className="mt-1 text-lg font-bold">{card.value}</p>
            <p className="hint-text mt-0.5 truncate text-xs">{card.hint}</p>
          </div>
        ))}
      </section>

      <section className="surface-strong mt-3 rounded-3xl p-4" aria-label="График веса тела">
        <BodyWeightChart entries={stats.periodEntries} />
      </section>

      <h2 className="mb-2 mt-6 text-base font-bold">Записи</h2>
      {descEntries.length === 0 ? (
        <EmptyState
          title="Записей веса пока нет"
          text="Добавьте сегодняшнее значение — здесь будут храниться история и прогресс."
          action={
            <PrimaryButton onClick={() => openForm(null)}>
              <Plus size={18} /> Добавить вес
            </PrimaryButton>
          }
        />
      ) : (
        <div className="space-y-2">
          {descEntries.map((entry) => {
            const delta = deltaById.get(entry.id) ?? null;
            return (
              <article key={entry.id} className="surface-strong flex items-center gap-2 rounded-3xl py-3 pl-4 pr-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold capitalize">{formatDate(entry.date)}</p>
                  <p className="mt-0.5 text-sm">
                    <span className="font-semibold">{formatNumber(entry.weightKg)} кг</span>
                    {delta !== null ? (
                      <span className="hint-text"> · {signedDelta(delta)} кг</span>
                    ) : null}
                  </p>
                  {entry.note ? <p className="hint-text mt-0.5 truncate text-xs">{entry.note}</p> : null}
                </div>
                <button
                  type="button"
                  onClick={() => openForm(entry)}
                  aria-label={`Изменить запись веса за ${formatDate(entry.date)}`}
                  title="Изменить"
                  className="surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                >
                  <Pencil size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setDeleteTarget(entry);
                  }}
                  aria-label={`Удалить запись веса за ${formatDate(entry.date)}`}
                  title="Удалить"
                  className="surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-red-600"
                >
                  <Trash2 size={17} />
                </button>
              </article>
            );
          })}
        </div>
      )}

      {formEntry !== undefined ? (
        <Modal
          title={formEntry ? 'Изменить вес тела' : 'Добавить вес тела'}
          onClose={() => {
            setReplaceTarget(null);
            setFormEntry(undefined);
          }}
        >
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Дата</span>
              <input
                type="date"
                className="field"
                value={formDate}
                max={today}
                onChange={(event) => {
                  setFormDate(event.target.value);
                  setFormError('');
                }}
                aria-label="Дата измерения веса"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Вес, кг</span>
              <input
                className="field"
                value={formWeight}
                onChange={(event) => {
                  setFormWeight(event.target.value);
                  setFormError('');
                }}
                inputMode="decimal"
                pattern="[0-9]*[.,]?[0-9]*"
                placeholder="Например, 82,5"
                aria-label="Вес тела в килограммах"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Заметка</span>
              <input
                className="field"
                value={formNote}
                onChange={(event) => setFormNote(event.target.value)}
                placeholder="Необязательно"
                aria-label="Заметка к записи веса"
              />
            </label>

            {formError ? (
              <p role="alert" className="rounded-xl bg-red-600/10 px-3 py-2 text-sm font-medium text-red-600">
                {formError}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setReplaceTarget(null);
                  setFormEntry(undefined);
                }}
                className="surface min-h-11 rounded-xl px-4 font-semibold"
              >
                Отмена
              </button>
              <PrimaryButton onClick={submitForm}>Сохранить</PrimaryButton>
            </div>
          </div>
        </Modal>
      ) : null}

      {replaceTarget ? (
        <ConfirmDialog
          title="Вес за этот день уже есть"
          message={`За ${formatDate(replaceTarget.date)} уже записано ${formatNumber(replaceTarget.weightKg)} кг. Заменить значение новым?`}
          confirmLabel="Заменить"
          onCancel={() => setReplaceTarget(null)}
          onConfirm={() => finalizeSave(replaceTarget)}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Удалить запись веса?"
          message={`${formatDate(deleteTarget.date)} — ${formatNumber(deleteTarget.weightKg)} кг. Запись будет удалена безвозвратно.`}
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
