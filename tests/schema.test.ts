import { describe, expect, it, vi } from 'vitest';
import { createSchema } from '@/formkit/schema';
import { email, maxLength, minLength, required } from '@/formkit/validators';

type Signup = {
  name: string;
  email: string;
  username: string;
  age: number;
};

function buildSchema(overrides: { username?: (value: string, values: Signup) => Promise<string | null> } = {}) {
  return createSchema<Signup>(
    {
      name: [required<string>(), minLength(2)],
      email: [required<string>(), email()],
      username: [required<string>(), minLength(3), maxLength(20)],
      age: [required<number>()],
    },
    { username: overrides.username ?? (async () => null) },
  );
}

const values: Signup = { name: 'Sam Rivera', email: 'sam@northwind.example', username: 'samr', age: 34 };

describe('createSchema', () => {
  it('exposes the field names it was given', () => {
    expect(buildSchema().fieldNames).toEqual(['name', 'email', 'username', 'age']);
  });

  it('validates a single field', () => {
    const schema = buildSchema();
    expect(schema.validateField('email', { ...values, email: 'nope' })).not.toBeNull();
    expect(schema.validateField('email', values)).toBeNull();
  });

  it('returns every failing field at once', () => {
    const schema = buildSchema();
    const errors = schema.validate({ name: '', email: 'nope', username: 'ab', age: Number.NaN });
    expect(Object.keys(errors).sort()).toEqual(['age', 'email', 'name', 'username']);
  });

  it('returns an empty object when everything passes', () => {
    expect(buildSchema().validate(values)).toEqual({});
  });

  it('knows which fields have an async rule', () => {
    const schema = buildSchema();
    expect(schema.hasAsync('username')).toBe(true);
    expect(schema.hasAsync('email')).toBe(false);
  });

  it('does not call the async rule when a sync rule already failed', async () => {
    const username = vi.fn(async () => 'That username is taken.');
    const schema = buildSchema({ username });
    const message = await schema.validateFieldAsync('username', { ...values, username: 'ab' });
    expect(message).toBe('Use at least 3 characters.');
    expect(username).not.toHaveBeenCalled();
  });

  it('runs the async rule when the sync rules pass', async () => {
    const schema = buildSchema({ username: async () => 'That username is taken.' });
    expect(await schema.validateFieldAsync('username', values)).toBe('That username is taken.');
  });

  it('returns null for a field with no async rule', async () => {
    expect(await buildSchema().validateFieldAsync('email', values)).toBeNull();
  });
});
