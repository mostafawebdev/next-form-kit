# formkit

A typed form library for Next.js in five small files: schema validation, async
field validation with stale-answer protection, multi-step forms that only
validate the step you are on, and error wiring a screen reader can follow.
No validation library, no form library, no dependencies beyond React.

![Step one](docs/screenshots/01-step-one.png)

## What it does

- **Rules are data, values are typed.** `createSchema<Values>({ name: [required(), minLength(2)] })`
  gives you `validateField`, `validate`, `validateFieldAsync` and `hasAsync`,
  all keyed by the field names of your type. A field name that does not exist
  is a compile error.
- **One message per field.** Rules run in order and stop at the first failure,
  because a field that lists five problems is a field nobody reads.
- **Async rules never lie.** A username check is debounced, runs on blur, and
  carries a per-field sequence number: an answer that arrives after a newer
  request for the same field is dropped instead of overwriting the fresh one.
- **A rejected async rule is a message, not a crash.** A network failure turns
  into "That check could not be completed. Try again."
- **Steps own their fields.** `useWizard` validates the fields of the current
  step and nothing else, so a person is never blocked by a field two screens
  away.
- **Errors are wired for assistive tech.** `aria-invalid`, `aria-describedby`
  pointing at the message id, and `role="alert"` on the message. The hint and
  error slot has a reserved height, so a late message cannot move the button
  out from under a pointer.

| Validation, including an async rule | Step two | Review | Done |
| --- | --- | --- | --- |
| ![Validation](docs/screenshots/02-validation.png) | ![Step two](docs/screenshots/03-step-two.png) | ![Review](docs/screenshots/04-review.png) | ![Done](docs/screenshots/05-created.png) |

## The library

```
src/formkit/validators.ts   required, minLength, maxLength, pattern, email, oneOf, must, firstFailure
src/formkit/schema.ts       createSchema(rules, asyncRules)
src/formkit/use-form.ts     values, errors, touched, validating, submit, register, registerCheckbox
src/formkit/use-wizard.ts   steps, next, back, goTo, progress
src/formkit/index.ts        the public surface
```

A form, end to end:

```tsx
const form = useForm<Values>({ initialValues, schema, onSubmit });
const wizard = useWizard(steps, form);

<input {...form.register('email')} type="email" />
{form.errorFor('email') && <span id="email-error" role="alert">{form.errorFor('email')}</span>}
```

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (the demo app) |
| Language | TypeScript, strict |
| Runtime dependencies | `react`, `react-dom`, `next`. The library itself needs only React. |
| Tests | Vitest + jsdom + Testing Library, 39 tests |

## Requirements

- Node.js 20 or newer

## Run it locally

```bash
git clone <this-repo> formkit && cd formkit
npm install
npm run dev      # http://localhost:3000
```

```bash
npm test         # 39 tests
npm run build
```

The demo's handle check calls `GET /api/username`, which sleeps 400ms and
reserves a few names (`sam`, `admin`, `root`, `northwind`, …). Try `sam` to see
the async rule reject a value the synchronous rules accepted.

Every person, company and address in this repository is invented and every
domain is an example domain.

## How the pieces fit

- **`validateFields(names)` is the join between the two hooks.** The wizard
  passes the current step's fields; the form validates exactly those, sync
  first, then async, and returns a boolean. Submit calls it with every field.
- **`register(name)` returns the binding, not a stringly-typed prop bag.** It
  gives `id`, `name`, `value`, `onChange`, `onBlur`, `aria-invalid` and
  `aria-describedby`. Checkboxes use `registerCheckbox` because they bind to
  `checked`, and mixing the two is how type errors get silenced with `any`.
- **The async sequence lives in a ref, not in state.** It must be read and
  written synchronously by handlers that run in the same tick; state would lag.
- **The limiter of scope is deliberate.** This is a form library, not a data
  layer: no field arrays, no persistence, no server actions.

## Tests

```bash
npm test
```

39 tests: 13 on validators, 8 on the schema, 12 on `useForm`, 6 on `useWizard`.

| File | Covers |
| --- | --- |
| `validators.test.ts` | Blank, null and `NaN` handling, checkboxes, arrays, trimmed lengths, email shape, patterns, membership, custom predicates, first failure wins |
| `schema.test.ts` | Field names, single-field and whole-form validation, every failing field returned, async skipped when sync fails, async result passed through |
| `use-form.test.tsx` | Blur marks touched and shows the error, error clears on a valid value, submit refused while invalid, submit passes values, async on blur, validating flag, stale answer ignored, rejected rule becomes a message, partial validation, reset |
| `use-wizard.test.tsx` | Starts on step one, blocked by an invalid step, validates only that step, back keeps values, `goTo` clamps, does not advance past the last step |

## Decisions worth arguing about

- **Write the library instead of importing one.** For a form with five fields,
  react-hook-form or zod is the right answer. This exists to show the
  mechanics, and it stays under 400 lines.
- **Sync validation on every keystroke once a field is showing an error.**
  Quiet fields stay quiet, noisy fields get fixed quickly.
- **Debounce is a form-level option, not a per-field one.** One number is
  easier to reason about; per-field timing is a refinement nobody asked for.
- **The wizard owns the step index, not the form.** That keeps `useForm`
  usable without steps, and steps testable without a form.

## If this went to production

Add field arrays and nested objects, a `dirty` flag, an `onSubmit` error slot
for server-side rejections mapped back onto fields, and a Storybook or a test
page per control. Then publish it as a package with an `exports` map.

## License

MIT. See [LICENSE](LICENSE).
