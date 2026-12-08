import { useState } from 'react';
import { MUSCLE_GROUPS, inputTypeLabel } from '../data/exercises';
import type { Exercise, InputType } from '../types';
import { PrimaryButton, Segmented } from './ui';

export interface ExerciseFormValues {
  name: string;
  muscleGroup: string;
  inputType: InputType;
}

interface ExerciseFormProps {
  exercise?: Exercise;
  exercises: Exercise[];
  onSave: (values: ExerciseFormValues) => void;
  onCancel: () => void;
}

export function ExerciseForm({ exercise, exercises, onSave, onCancel }: ExerciseFormProps) {
  const [name, setName] = useState(exercise?.name ?? '');
  const [muscleGroup, setMuscleGroup] = useState(exercise?.muscleGroup ?? 'Спина');
  const [inputType, setInputType] = useState<InputType>(exercise?.inputType ?? 'weight');
  const [error, setError] = useState('');

  const duplicate = exercises.some(
    (item) =>
      item.id !== exercise?.id &&
      !item.archived &&
      item.name.trim().toLocaleLowerCase('ru-RU') === name.trim().toLocaleLowerCase('ru-RU'),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Введите название упражнения');
      return;
    }
    if (duplicate) {
      setError('Упражнение с таким названием уже есть в каталоге');
      return;
    }
    onSave({ name: trimmed, muscleGroup, inputType });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="exercise-name" className="mb-1.5 block text-sm font-semibold">
          Название
        </label>
        <input
          id="exercise-name"
          className="field"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
          placeholder="Например, Жим гантелей сидя"
          autoFocus
        />
      </div>

      <div>
        <label htmlFor="exercise-group" className="mb-1.5 block text-sm font-semibold">
          Группа мышц
        </label>
        <select
          id="exercise-group"
          className="field"
          value={muscleGroup}
          onChange={(event) => setMuscleGroup(event.target.value)}
        >
          {MUSCLE_GROUPS.map((group) => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
          {!MUSCLE_GROUPS.includes(muscleGroup as (typeof MUSCLE_GROUPS)[number]) && (
            <option value={muscleGroup}>{muscleGroup}</option>
          )}
        </select>
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-semibold">Что записываем в подходах</span>
        <Segmented<InputType>
          ariaLabel="Тип нагрузки упражнения"
          value={inputType}
          onChange={setInputType}
          options={[
            { value: 'weight', label: 'Вес' },
            { value: 'plates', label: 'Плитки' },
            { value: 'reps', label: 'Повторения' },
          ]}
        />
        <p className="hint-text mt-1.5 text-xs">{inputTypeLabel(inputType)} — будет использоваться при вводе подходов.</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3 py-2 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 pt-1">
        <button type="button" onClick={onCancel} className="surface min-h-11 rounded-xl px-4 font-semibold">
          Отмена
        </button>
        <PrimaryButton type="submit">{exercise ? 'Сохранить' : 'Добавить'}</PrimaryButton>
      </div>
    </form>
  );
}
