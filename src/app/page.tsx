import { SignupDemo } from '@/components/SignupDemo';

export default function HomePage() {
  return (
    <main>
      <header className="intro">
        <p className="eyebrow">formkit</p>
        <h1>A typed form library for Next.js, in five small files.</h1>
        <p className="lede">
          Schema validation, async field checks with stale-answer protection, multi-step
          forms that only validate the step you are on, and error wiring that screen
          readers understand. No validation library, no form library, no dependencies
          beyond React.
        </p>
        <p className="lede small">
          The form below is the demo: try <code>sam</code> as a handle to see the async
          rule reject it.
        </p>
      </header>

      <SignupDemo />

      <section className="notes">
        <h2>What is in the library</h2>
        <ul>
          <li>
            <strong>validators.ts</strong> — required, minLength, maxLength, pattern, email,
            oneOf, must, and firstFailure.
          </li>
          <li>
            <strong>schema.ts</strong> — createSchema(rules, asyncRules) with sync and async
            validation per field.
          </li>
          <li>
            <strong>use-form.ts</strong> — values, errors, touched, debounced async checks
            with a per-field sequence number, submit gating.
          </li>
          <li>
            <strong>use-wizard.ts</strong> — steps that own their fields, next/back/goTo,
            progress.
          </li>
        </ul>
      </section>
    </main>
  );
}
