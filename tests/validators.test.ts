import { describe, expect, it } from 'vitest';
import {
  email,
  firstFailure,
  maxLength,
  minLength,
  must,
  oneOf,
  pattern,
  required,
} from '@/formkit/validators';

describe('required', () => {
  it('rejects blank strings, null and undefined', () => {
    const rule = required<string>();
    expect(rule('')).toBe('This field is required.');
    expect(rule('   ')).toBe('This field is required.');
    expect(rule(null as unknown as string)).toBe('This field is required.');
  });

  it('accepts a value with text in it', () => {
    expect(required<string>()('Sam')).toBeNull();
  });

  it('treats a checkbox as required until it is ticked', () => {
    const rule = required<boolean>('Please agree.');
    expect(rule(false)).toBe('Please agree.');
    expect(rule(true)).toBeNull();
  });

  it('rejects NaN but accepts zero', () => {
    const rule = required<number>();
    expect(rule(Number.NaN)).toBe('This field is required.');
    expect(rule(0)).toBeNull();
  });

  it('rejects an empty array', () => {
    expect(required<string[]>()([])).toBe('This field is required.');
    expect(required<string[]>()(['a'])).toBeNull();
  });
});

describe('length rules', () => {
  it('measures the trimmed value', () => {
    expect(minLength(3)('  ab  ')).toBe('Use at least 3 characters.');
    expect(minLength(3)('  abc  ')).toBeNull();
  });

  it('has a default and a custom message', () => {
    expect(maxLength(5)('abcdef')).toBe('Keep this under 6 characters.');
    expect(maxLength(5, 'Too long.')('abcdef')).toBe('Too long.');
  });
});

describe('format rules', () => {
  it('accepts a normal address and rejects a missing domain', () => {
    expect(email()('sam@northwind.example')).toBeNull();
    expect(email()('sam@northwind')).not.toBeNull();
    expect(email()('sam at northwind.example')).not.toBeNull();
  });

  it('checks a pattern', () => {
    const slug = pattern(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes only.');
    expect(slug('northwind-labs')).toBeNull();
    expect(slug('Northwind Labs')).toBe('Lowercase letters, numbers and dashes only.');
  });

  it('checks membership', () => {
    const size = oneOf(['small', 'large'] as const);
    expect(size('small')).toBeNull();
    expect(size('medium' as 'small')).toBe('Choose one of: small, large.');
  });

  it('accepts a custom predicate', () => {
    const even = must<number>((value) => value % 2 === 0, 'Use an even number.');
    expect(even(4)).toBeNull();
    expect(even(5)).toBe('Use an even number.');
  });
});

describe('firstFailure', () => {
  it('returns the first message and stops', () => {
    const rules = [required<string>(), minLength(5, 'Too short.'), maxLength(3, 'Never reached.')];
    expect(firstFailure('ab', rules)).toBe('Too short.');
  });

  it('returns null when every rule passes', () => {
    expect(firstFailure('abc', [required<string>(), minLength(3)])).toBeNull();
  });
});
