import type { Validator } from './types';

const isBlank = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

export function required<V>(message = 'This field is required.'): Validator<V> {
  return (value) => {
    if (typeof value === 'boolean') return value ? null : message;
    if (typeof value === 'number') return Number.isFinite(value) ? null : message;
    return isBlank(value) ? message : null;
  };
}

export function minLength(length: number, message?: string): Validator<string> {
  return (value) =>
    typeof value === 'string' && value.trim().length >= length
      ? null
      : (message ?? `Use at least ${length} characters.`);
}

export function maxLength(length: number, message?: string): Validator<string> {
  return (value) =>
    typeof value === 'string' && value.trim().length <= length
      ? null
      : (message ?? `Keep this under ${length + 1} characters.`);
}

export function pattern(regex: RegExp, message: string): Validator<string> {
  return (value) => (typeof value === 'string' && regex.test(value) ? null : message);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export function email(message = 'That does not look like an email address.'): Validator<string> {
  return (value) => (typeof value === 'string' && EMAIL.test(value.trim()) ? null : message);
}

export function oneOf<V extends string>(allowed: readonly V[], message?: string): Validator<V> {
  return (value) =>
    allowed.includes(value) ? null : (message ?? `Choose one of: ${allowed.join(', ')}.`);
}

export function must<V>(check: (value: V) => boolean, message: string): Validator<V> {
  return (value) => (check(value) ? null : message);
}

/**
 * Run rules in order and stop at the first failure. One message per field is
 * deliberate: a field that lists five problems is a field nobody reads.
 */
export function firstFailure<V>(value: V, rules: Validator<V>[]): string | null {
  for (const rule of rules) {
    const message = rule(value);
    if (message) return message;
  }
  return null;
}
