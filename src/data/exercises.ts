import type { Exercise, InputType } from '../types';

export const MUSCLE_GROUPS = [
  'Пресс',
  'Спина',
  'Бицепс',
  'Трицепс',
  'Грудь',
  'Плечи',
  'Ноги',
  'Икры',
  'Другое',
] as const;

type SeedRow = [name: string, muscleGroup: string, inputType: InputType];

const SEED: SeedRow[] = [
  ['Пресс', 'Пресс', 'reps'],
  ['Тяга верхнего блока', 'Спина', 'plates'],
  ['Тяга нижнего блока', 'Спина', 'plates'],
  ['Тяга с упором в грудь', 'Спина', 'weight'],
  ['Подъём гантелей на трапеции', 'Спина', 'weight'],
  ['Гиперэкстензия', 'Спина', 'weight'],
  ['Сгибание рук с грифом', 'Бицепс', 'weight'],
  ['Сгибание рук с гантелями сидя', 'Бицепс', 'weight'],
  ['Молотки', 'Бицепс', 'weight'],
  ['Разведение рук в тренажёре', 'Плечи', 'plates'],
  ['Жим лёжа штангой', 'Грудь', 'weight'],
  ['Жим гантелей на скамье под наклоном', 'Грудь', 'weight'],
  ['Бабочка', 'Грудь', 'plates'],
  ['Разгибание рук с канатом', 'Трицепс', 'plates'],
  ['Французский жим', 'Трицепс', 'weight'],
  ['Разгибание рук обычным хватом', 'Трицепс', 'weight'],
  ['Махи с гантелями', 'Плечи', 'weight'],
  ['Жим ногами', 'Ноги', 'weight'],
  ['Разгибание ног в тренажёре', 'Ноги', 'plates'],
  ['Сгибание ног в тренажёре', 'Ноги', 'plates'],
  ['Присед в гаке', 'Ноги', 'weight'],
  ['Подъём на икры в тренажёре', 'Икры', 'weight'],
  ['Подъём на икры в смите', 'Икры', 'weight'],
  ['Подъём рук вперёд в кроссовере с канатом', 'Плечи', 'plates'],
];

export function seedExercises(createdAt = new Date().toISOString()): Exercise[] {
  return SEED.map(([name, muscleGroup, inputType], index) => ({
    id: `seed-${String(index + 1).padStart(2, '0')}`,
    name,
    muscleGroup,
    inputType,
    archived: false,
    favorite: false,
    builtin: true,
    createdAt,
  }));
}

export function inputTypeLabel(inputType: InputType): string {
  switch (inputType) {
    case 'weight':
      return 'Вес, кг';
    case 'plates':
      return 'Плитки';
    case 'reps':
      return 'Только повторения';
  }
}

export function loadLabel(inputType: InputType): string {
  switch (inputType) {
    case 'weight':
      return 'кг';
    case 'plates':
      return 'плиток';
    case 'reps':
      return '';
  }
}
