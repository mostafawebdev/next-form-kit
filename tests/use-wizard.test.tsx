// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createSchema } from '@/formkit/schema';
import { useForm } from '@/formkit/use-form';
import { useWizard, type Step } from '@/formkit/use-wizard';
import { email, minLength, required } from '@/formkit/validators';

type Values = { name: string; email: string; project: string };

const steps: Step<Values>[] = [
  { id: 'account', title: 'Your account', fields: ['name', 'email'] },
  { id: 'project', title: 'The project', fields: ['project'] },
];

const schema = createSchema<Values>({
  name: [required<string>(), minLength(2)],
  email: [required<string>(), email()],
  project: [required<string>(), minLength(4)],
});

function setup() {
  return renderHook(() => {
    const form = useForm<Values>({
      initialValues: { name: '', email: '', project: '' },
      schema,
      onSubmit: vi.fn(),
    });
    const wizard = useWizard(steps, form);
    return { form, wizard };
  });
}

describe('useWizard', () => {
  it('starts on the first step', () => {
    const { result } = setup();
    expect(result.current.wizard.index).toBe(0);
    expect(result.current.wizard.isFirst).toBe(true);
    expect(result.current.wizard.isLast).toBe(false);
    expect(result.current.wizard.progress).toBe(0.5);
  });

  it('will not move on while the step has an invalid field', async () => {
    const { result } = setup();
    let ok = true;
    await act(async () => {
      ok = await result.current.wizard.next();
    });
    expect(ok).toBe(false);
    expect(result.current.wizard.index).toBe(0);
    expect(result.current.form.errorFor('name')).toBeTruthy();
  });

  it('validates only the fields on the current step', async () => {
    const { result } = setup();
    act(() => {
      result.current.form.setValue('name', 'Sam Rivera');
      result.current.form.setValue('email', 'sam@northwind.example');
    });

    let ok = false;
    await act(async () => {
      ok = await result.current.wizard.next();
    });

    expect(ok).toBe(true);
    expect(result.current.wizard.index).toBe(1);
    expect(result.current.form.errorFor('project')).toBeUndefined();
    expect(result.current.wizard.isLast).toBe(true);
  });

  it('goes back without losing values', async () => {
    const { result } = setup();
    act(() => {
      result.current.form.setValue('name', 'Sam Rivera');
      result.current.form.setValue('email', 'sam@northwind.example');
    });
    await act(async () => {
      await result.current.wizard.next();
    });
    act(() => result.current.wizard.back());

    expect(result.current.wizard.index).toBe(0);
    expect(result.current.form.values.name).toBe('Sam Rivera');
  });

  it('clamps goTo to the ends of the list', () => {
    const { result } = setup();
    act(() => result.current.wizard.goTo(9));
    expect(result.current.wizard.index).toBe(1);
    act(() => result.current.wizard.goTo(-3));
    expect(result.current.wizard.index).toBe(0);
  });

  it('does not advance past the last step', async () => {
    const { result } = setup();
    act(() => {
      result.current.form.setValue('name', 'Sam Rivera');
      result.current.form.setValue('email', 'sam@northwind.example');
    });
    await act(async () => {
      await result.current.wizard.next();
    });
    act(() => {
      result.current.form.setValue('project', 'A landing page');
    });

    let ok = false;
    await act(async () => {
      ok = await result.current.wizard.next();
    });

    expect(ok).toBe(true);
    expect(result.current.wizard.index).toBe(1);
  });
});
