import type { AsyncRules, Errors, FieldName, Rules } from './types';
import { firstFailure } from './validators';

export type FormSchema<T> = {
  /** Synchronous check for one field. */
  validateField: <K extends FieldName<T>>(name: K, values: T) => string | null;
  /** Synchronous check for every field, returning only the failures. */
  validate: (values: T) => Errors<T>;
  /** The async rule for one field, run after its sync rules pass. */
  validateFieldAsync: <K extends FieldName<T>>(name: K, values: T) => Promise<string | null>;
  hasAsync: (name: FieldName<T>) => boolean;
  fieldNames: FieldName<T>[];
};

export function createSchema<T extends Record<string, unknown>>(
  rules: Rules<T>,
  asyncRules: AsyncRules<T> = {},
): FormSchema<T> {
  const fieldNames = Object.keys(rules) as FieldName<T>[];

  return {
    fieldNames,

    validateField(name, values) {
      return firstFailure(values[name], rules[name]);
    },

    validate(values) {
      const errors: Errors<T> = {};
      for (const name of fieldNames) {
        const message = firstFailure(values[name], rules[name]);
        if (message) errors[name] = message;
      }
      return errors;
    },

    async validateFieldAsync(name, values) {
      const syncMessage = firstFailure(values[name], rules[name]);
      if (syncMessage) return syncMessage;

      const asyncRule = asyncRules[name];
      if (!asyncRule) return null;
      return asyncRule(values[name], values);
    },

    hasAsync(name) {
      return typeof asyncRules[name] === 'function';
    },
  };
}
