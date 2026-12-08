import type { Exercise } from '../types';

/** Lowercase, unify е/ё and collapse whitespace so search feels forgiving. */
export function normalizeSearchText(text: string): string {
  return text
    .toLocaleLowerCase('ru-RU')
    .replaceAll('ё', 'е')
    .trim()
    .replace(/\s+/g, ' ');
}

export function searchTokens(query: string): string[] {
  const normalized = normalizeSearchText(query);
  return normalized ? normalized.split(' ') : [];
}

/** Every query word must appear somewhere in the haystack. */
export function matchesSearch(query: string, haystack: string): boolean {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return true;
  const normalizedHaystack = normalizeSearchText(haystack);
  return tokens.every((token) => normalizedHaystack.includes(token));
}

/** Search exercises by name and muscle group. */
export function exerciseMatchesQuery(exercise: Exercise, query: string): boolean {
  return matchesSearch(query, `${exercise.name} ${exercise.muscleGroup}`);
}
