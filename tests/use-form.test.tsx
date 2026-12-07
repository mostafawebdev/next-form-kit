// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createSchema } from '@/formkit/schema';
import { useForm } from '@/formkit/use-form';
import { email, minLength, required } from '@/formkit/validators';

type Values = { name: string; email: string; username: string };

const initialValues: Values = { name: '', email: '', username: '' };

function makeSchema(usernameRule: (value: string) => Promise<string | null>) {
  return createSchema<Values>(
    {
      name: [required<string>(), minLength(2)],
      email: [required<string>(), email()],
      username: [required<string>(), minLength(3)],
    },
    { username: (value) => usernameRule(value) },
  );
}

const noAsync = async () => null;

function setup(options: { usernameRule?: (value: string) => Promise<string | null>; onSubmit?: (values: Values) => void } = {}) {
  const onSubmit = options.onSubmit ?? vi.fn();
  return renderHook(() =>
    useForm<Values>({
      initialValues,
      schema: makeSchema(options.usernameRule ?? noAsync),
      onSubmit,
      debounceMs: 10,
    }),
  );
}

describe('useForm', () => {
  it('starts empty and untouched', () => {
    const { result } = setup();
    expect(result.current.values).toEqual(initialValues);
    expect(result.current.errors).toEqual({});
    expect(result.current.submitting).toBe(false);
  });

  it('shows an error when a field is blurred while empty', () => {
    const { result } = setup();
    act(() => result.current.handleBlur('name'));
    expect(result.current.touched.name).toBe(true);
    expect(result.current.errorFor('name')).toBe('This field is required.');
    expect(result.current.register('name')['aria-invalid']).toBe(true);
    expect(result.current.register('name')['aria-describedby']).toBe('name-error');
  });

  it('clears the error as soon as the value is valid', () => {
    const { result } = setup();
    act(() => result.current.handleBlur('name'));
    expect(result.current.errorFor('name')).toBeTruthy();
    act(() => result.current.setValue('name', 'Sam'));
    expect(result.current.errorFor('name')).toBeUndefined();
    expect(result.current.register('name')['aria-invalid']).toBeUndefined();
  });

  it('keeps the first error visible while the value is still wrong', () => {
    const { result } = setup();
    act(() => result.current.handleBlur('email'));
    act(() => result.current.setValue('email', 'sam@'));
    expect(result.current.errorFor('email')).toBe('That does not look like an email address.');
  });

  it('refuses to submit while a field is invalid', async () => {
    const onSubmit = vi.fn();
    const { result } = setup({ onSubmit });
    let ok = true;
    await act(async () => {
      ok = await result.current.submit();
    });
    expect(ok).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(result.current.touched).toEqual({ name: true, email: true, username: true });
  });

  it('submits valid values', async () => {
    const onSubmit = vi.fn();
    const { result } = setup({ onSubmit });

    act(() => {
      result.current.setValue('name', 'Sam Rivera');
      result.current.setValue('email', 'sam@northwind.example');
      result.current.setValue('username', 'samr');
    });

    let ok = false;
    await act(async () => {
      ok = await result.current.submit();
    });

    expect(ok).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Sam Rivera',
      email: 'sam@northwind.example',
      username: 'samr',
    });
    expect(result.current.submitted).toBe(true);
  });

  it('runs the async rule on blur and reports the answer', async () => {
    const { result } = setup({ usernameRule: async (value) => (value === 'taken' ? 'That username is taken.' : null) });

    act(() => result.current.setValue('username', 'taken'));
    await act(async () => {
      result.current.handleBlur('username');
    });

    await waitFor(() => expect(result.current.errorFor('username')).toBe('That username is taken.'));
  });

  it('reports that a field is being checked while the rule is in flight', async () => {
    let release: (value: string | null) => void = () => {};
    const { result } = setup({
      usernameRule: () => new Promise<string | null>((resolve) => {
        release = resolve;
      }),
    });

    act(() => result.current.setValue('username', 'samr'));
    await act(async () => {
      result.current.handleBlur('username');
    });

    expect(result.current.isValidating('username')).toBe(true);
    await act(async () => {
      release(null);
    });
    await waitFor(() => expect(result.current.isValidating('username')).toBe(false));
  });

  it('ignores a stale async answer that arrives after a newer one', async () => {
    const resolvers: Record<string, (value: string | null) => void> = {};
    const { result } = setup({
      usernameRule: (value) =>
        new Promise<string | null>((resolve) => {
          resolvers[value] = resolve;
        }),
    });

    act(() => result.current.setValue('username', 'first'));
    await act(async () => {
      result.current.handleBlur('username');
    });

    act(() => result.current.setValue('username', 'second'));
    await act(async () => {
      result.current.handleBlur('username');
    });

    // The newer answer arrives first and clears the field...
    await act(async () => {
      resolvers.second(null);
    });
    await waitFor(() => expect(result.current.isValidating('username')).toBe(false));
    expect(result.current.errorFor('username')).toBeUndefined();

    // ...then the older one arrives and must not overwrite it.
    await act(async () => {
      resolvers.first('That username is taken.');
    });
    expect(result.current.errorFor('username')).toBeUndefined();
  });

  it('turns a rejected async rule into a message instead of an exception', async () => {
    const { result } = setup({
      usernameRule: async () => {
        throw new Error('offline');
      },
    });

    act(() => result.current.setValue('username', 'samr'));
    await act(async () => {
      result.current.handleBlur('username');
    });

    await waitFor(() =>
      expect(result.current.errorFor('username')).toBe('That check could not be completed. Try again.'),
    );
  });

  it('validates only the fields it is given', async () => {
    const { result } = setup();
    act(() => result.current.setValue('name', 'Sam Rivera'));

    let ok = false;
    await act(async () => {
      ok = await result.current.validateFields(['name']);
    });

    expect(ok).toBe(true);
    expect(result.current.touched.email).toBeUndefined();
  });

  it('resets back to the initial values', async () => {
    const { result } = setup();
    act(() => result.current.setValue('name', 'Sam Rivera'));
    act(() => result.current.reset());
    expect(result.current.values).toEqual(initialValues);
    expect(result.current.errors).toEqual({});
  });
});
