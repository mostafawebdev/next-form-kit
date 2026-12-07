'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { FormSchema } from './schema';
import type { Errors, FieldName, Touched } from './types';

export type UseFormOptions<T extends Record<string, unknown>> = {
  initialValues: T;
  schema: FormSchema<T>;
  onSubmit: (values: T) => void | Promise<void>;
  /** How long to wait after the last keystroke before an async rule runs. */
  debounceMs?: number;
};

type InputElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export type FieldBinding<K extends string, V> = {
  id: string;
  name: K;
  value: V;
  onChange: (event: ChangeEvent<InputElement>) => void;
  onBlur: () => void;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
};

export type CheckboxBinding<K extends string> = {
  id: string;
  name: K;
  checked: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
};

export type Form<T extends Record<string, unknown>> = {
  values: T;
  errors: Errors<T>;
  touched: Touched<T>;
  submitting: boolean;
  submitted: boolean;
  isValidating: (name: FieldName<T>) => boolean;
  errorFor: (name: FieldName<T>) => string | undefined;
  setValue: <K extends FieldName<T>>(name: K, value: T[K]) => void;
  handleBlur: (name: FieldName<T>) => void;
  register: <K extends FieldName<T>>(name: K) => FieldBinding<K, T[K]>;
  /** Checkboxes bind to `checked`, not `value`, so they get their own helper. */
  registerCheckbox: <K extends FieldName<T>>(name: K) => CheckboxBinding<K>;
  /** Validate only these fields, sync then async. Used by a wizard step. */
  validateFields: (names: FieldName<T>[]) => Promise<boolean>;
  submit: () => Promise<boolean>;
  reset: () => void;
};

export function useForm<T extends Record<string, unknown>>({
  initialValues,
  schema,
  onSubmit,
  debounceMs = 350,
}: UseFormOptions<T>): Form<T> {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [touched, setTouched] = useState<Touched<T>>({});
  const [validating, setValidating] = useState<Partial<Record<FieldName<T>, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // One counter per field: an answer that arrives after a newer request for the
  // same field is dropped, so a slow reply cannot overwrite a fresh one.
  const sequence = useRef<Partial<Record<FieldName<T>, number>>>({});
  const timers = useRef<Partial<Record<FieldName<T>, ReturnType<typeof setTimeout>>>>({});
  const valuesRef = useRef(values);
  valuesRef.current = values;

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of Object.values(pending)) if (timer) clearTimeout(timer);
    };
  }, []);

  const setError = useCallback((name: FieldName<T>, message: string | null) => {
    setErrors((previous) => {
      if (message === null) {
        if (previous[name] === undefined) return previous;
        const next = { ...previous };
        delete next[name];
        return next;
      }
      if (previous[name] === message) return previous;
      return { ...previous, [name]: message };
    });
  }, []);

  const runAsync = useCallback(
    async (name: FieldName<T>) => {
      if (!schema.hasAsync(name)) return null;
      const id = (sequence.current[name] ?? 0) + 1;
      sequence.current[name] = id;

      setValidating((previous) => ({ ...previous, [name]: true }));
      let message: string | null = null;
      try {
        message = await schema.validateFieldAsync(name, valuesRef.current);
      } catch {
        message = 'That check could not be completed. Try again.';
      }

      // A newer request for this field started while we were waiting.
      if (sequence.current[name] !== id) return null;

      setValidating((previous) => ({ ...previous, [name]: false }));
      setError(name, message);
      return message;
    },
    [schema, setError],
  );

  const setValue = useCallback(
    <K extends FieldName<T>>(name: K, value: T[K]) => {
      const nextValues = { ...valuesRef.current, [name]: value } as T;
      valuesRef.current = nextValues;
      setValues(nextValues);

      // Re-check a field that is already showing a problem, and keep an async
      // answer honest while the person types.
      const syncMessage = schema.validateField(name, nextValues);
      if (errors[name] || syncMessage === null) setError(name, syncMessage);

      if (schema.hasAsync(name)) {
        if (timers.current[name]) clearTimeout(timers.current[name]);
        timers.current[name] = setTimeout(() => {
          void runAsync(name);
        }, debounceMs);
      }
    },
    [debounceMs, errors, runAsync, schema, setError],
  );

  const handleBlur = useCallback(
    (name: FieldName<T>) => {
      setTouched((previous) => ({ ...previous, [name]: true }));
      const syncMessage = schema.validateField(name, valuesRef.current);
      setError(name, syncMessage);
      if (syncMessage === null && schema.hasAsync(name)) {
        if (timers.current[name]) clearTimeout(timers.current[name]);
        void runAsync(name);
      }
    },
    [runAsync, schema, setError],
  );

  const validateFields = useCallback(
    async (names: FieldName<T>[]) => {
      const syncErrors: Errors<T> = {};
      for (const name of names) {
        const message = schema.validateField(name, valuesRef.current);
        if (message) syncErrors[name] = message;
      }

      setTouched((previous) => {
        const next = { ...previous };
        for (const name of names) next[name] = true;
        return next;
      });
      setErrors((previous) => {
        const next = { ...previous };
        for (const name of names) {
          if (syncErrors[name]) next[name] = syncErrors[name];
          else delete next[name];
        }
        return next;
      });

      if (Object.keys(syncErrors).length > 0) return false;

      for (const name of names) {
        if (!schema.hasAsync(name)) continue;
        const message = await runAsync(name);
        if (message) return false;
      }
      return true;
    },
    [runAsync, schema],
  );

  const submit = useCallback(async () => {
    const ok = await validateFields(schema.fieldNames);
    if (!ok) return false;

    setSubmitting(true);
    try {
      await onSubmit(valuesRef.current);
      setSubmitted(true);
      return true;
    } finally {
      setSubmitting(false);
    }
  }, [onSubmit, schema.fieldNames, validateFields]);

  const reset = useCallback(() => {
    valuesRef.current = initialValues;
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setValidating({});
    setSubmitted(false);
  }, [initialValues]);

  const register = useCallback(
    <K extends FieldName<T>>(name: K): FieldBinding<K, T[K]> => ({
      id: name,
      name,
      value: values[name],
      onChange: (event) => {
        const target = event.target;
        const nextValue = (
          target instanceof HTMLInputElement && target.type === 'checkbox' ? target.checked : target.value
        ) as T[K];
        setValue(name, nextValue);
      },
      onBlur: () => handleBlur(name),
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    }),
    [errors, handleBlur, setValue, values],
  );

  const registerCheckbox = useCallback(
    <K extends FieldName<T>>(name: K): CheckboxBinding<K> => ({
      id: name,
      name,
      checked: Boolean(values[name]),
      onChange: (event) => setValue(name, event.target.checked as T[K]),
      onBlur: () => handleBlur(name),
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    }),
    [errors, handleBlur, setValue, values],
  );

  return {
    values,
    errors,
    touched,
    submitting,
    submitted,
    isValidating: (name) => validating[name] === true,
    errorFor: (name) => errors[name],
    setValue,
    handleBlur,
    register,
    registerCheckbox,
    validateFields,
    submit,
    reset,
  };
}
