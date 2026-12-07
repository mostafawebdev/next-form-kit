'use client';

import { useCallback, useState } from 'react';
import type { Form } from './use-form';
import type { FieldName } from './types';

export type Step<T> = {
  id: string;
  title: string;
  /** The fields this step owns. Nothing else is validated when moving on. */
  fields: FieldName<T>[];
};

export type Wizard<T extends Record<string, unknown>> = {
  index: number;
  step: Step<T>;
  isFirst: boolean;
  isLast: boolean;
  progress: number;
  next: () => Promise<boolean>;
  back: () => void;
  goTo: (index: number) => void;
};

export function useWizard<T extends Record<string, unknown>>(
  steps: Step<T>[],
  form: Pick<Form<T>, 'validateFields'>,
): Wizard<T> {
  const [index, setIndex] = useState(0);

  const next = useCallback(async () => {
    const current = steps[index];
    const ok = await form.validateFields(current.fields);
    if (!ok) return false;
    if (index < steps.length - 1) setIndex(index + 1);
    return true;
  }, [form, index, steps]);

  const back = useCallback(() => setIndex((current) => Math.max(0, current - 1)), []);
  const goTo = useCallback(
    (target: number) => setIndex(Math.min(Math.max(0, target), steps.length - 1)),
    [steps.length],
  );

  return {
    index,
    step: steps[index],
    isFirst: index === 0,
    isLast: index === steps.length - 1,
    progress: (index + 1) / steps.length,
    next,
    back,
    goTo,
  };
}
