import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { WorkoutCard } from './WorkoutCard';
import { PrimaryButton } from './ui';
import {
  addMonthsISO,
  formatDate,
  formatMonthYear,
  groupWorkoutsByDate,
  monthGridDates,
  startOfMonthISO,
  todayISO,
} from '../lib/utils';
import { hapticLight } from '../lib/telegram';
import type { Workout } from '../types';

interface WorkoutCalendarProps {
  workouts: Workout[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onOpenWorkout: (workout: Workout) => void;
  onRepeatWorkout: (workout: Workout) => void;
  onCreateOnDate: (date: string) => void;
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function WorkoutCalendar({
  workouts,
  selectedDate,
  onSelectDate,
  onOpenWorkout,
  onRepeatWorkout,
  onCreateOnDate,
}: WorkoutCalendarProps) {
  const today = todayISO();
  const [cursor, setCursor] = useState(() => startOfMonthISO(selectedDate || today));
  const cells = useMemo(() => monthGridDates(cursor), [cursor]);
  const byDate = useMemo(() => groupWorkoutsByDate(workouts), [workouts]);
  const selectedWorkouts = byDate.get(selectedDate) ?? [];

  const monthWorkouts = useMemo(() => {
    const prefix = cursor.slice(0, 7);
    return workouts.filter((workout) => workout.date.startsWith(prefix));
  }, [cursor, workouts]);
  const trainingDays = useMemo(
    () => new Set(monthWorkouts.map((workout) => workout.date)).size,
    [monthWorkouts],
  );

  const moveMonth = (delta: number) => {
    hapticLight();
    setCursor((current) => addMonthsISO(current, delta));
  };

  return (
    <div>
      <section className="surface-strong rounded-3xl p-4" aria-label="Календарь тренировок">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            aria-label="Предыдущий месяц"
            className="surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <ChevronLeft size={19} />
          </button>
          <div className="min-w-0 text-center">
            <h2 className="truncate font-bold">{formatMonthYear(cursor)}</h2>
            <p className="hint-text text-xs">
              {trainingDays} дн. · {monthWorkouts.length} тренировок
            </p>
          </div>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            aria-label="Следующий месяц"
            className="surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <ChevronRight size={19} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticLight();
            setCursor(startOfMonthISO(today));
            onSelectDate(today);
          }}
          className="accent-text mt-2 min-h-9 w-full text-sm font-semibold"
        >
          Сегодня
        </button>

        <div className="mt-2 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day) => (
            <span key={day} className="hint-text py-1 text-[11px] font-bold uppercase">
              {day}
            </span>
          ))}
          {cells.map((date, index) => {
            if (!date) return <span key={`empty-${index}`} aria-hidden="true" />;
            const dayWorkouts = byDate.get(date) ?? [];
            const isSelected = date === selectedDate;
            const isToday = date === today;
            return (
              <button
                key={date}
                type="button"
                onClick={() => {
                  hapticLight();
                  onSelectDate(date);
                }}
                aria-label={`${formatDate(date)}${dayWorkouts.length ? `, тренировок: ${dayWorkouts.length}` : ', тренировок нет'}`}
                aria-pressed={isSelected}
                className={`relative flex aspect-square min-h-10 flex-col items-center justify-center rounded-xl text-sm font-semibold ${
                  isSelected ? 'accent-bg' : isToday ? 'surface' : ''
                }`}
              >
                <span>{Number(date.slice(8, 10))}</span>
                {dayWorkouts.length > 0 ? (
                  <span
                    className={`mt-0.5 h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : 'accent-bg'}`}
                  />
                ) : (
                  <span className="mt-0.5 h-1.5 w-1.5" aria-hidden="true" />
                )}
                {dayWorkouts.length > 1 ? (
                  <span className="sr-only">Несколько тренировок</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-4" aria-label="Тренировки выбранного дня">
        <h2 className="mb-2 capitalize font-bold">{formatDate(selectedDate)}</h2>
        {selectedWorkouts.length === 0 ? (
          <div className="surface-strong rounded-3xl px-5 py-6 text-center">
            <p className="font-semibold">Тренировок в этот день нет</p>
            <p className="hint-text mt-1 text-sm">Можно создать тренировку прямо на выбранную дату.</p>
            <PrimaryButton className="mt-4" onClick={() => onCreateOnDate(selectedDate)}>
              <Plus size={18} /> Создать тренировку
            </PrimaryButton>
          </div>
        ) : (
          <div className="workout-list section-separator">
            {selectedWorkouts.map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                onOpen={() => onOpenWorkout(workout)}
                onRepeat={() => onRepeatWorkout(workout)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
