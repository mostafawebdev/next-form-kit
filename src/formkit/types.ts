/** A rule that returns the first problem it finds, or null when the value is fine. */
export type Validator<V> = (value: V) => string | null;

/** A rule that needs the network (or a database) and so returns a promise. */
export type AsyncValidator<V, T> = (value: V, values: T) => Promise<string | null>;

/** Every field needs at least one synchronous rule: it is what keeps submit honest. */
export type Rules<T> = { [K in keyof T]-?: Validator<T[K]>[] };

export type AsyncRules<T> = { [K in keyof T]?: AsyncValidator<T[K], T> };

export type Errors<T> = Partial<Record<keyof T, string>>;

export type FieldName<T> = Extract<keyof T, string>;

export type Touched<T> = Partial<Record<keyof T, boolean>>;
