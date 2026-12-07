'use client';

import { useMemo } from 'react';
import { createSchema } from '@/formkit/schema';
import { useForm } from '@/formkit/use-form';
import { useWizard, type Step } from '@/formkit/use-wizard';
import { email, minLength, must, oneOf, pattern, required } from '@/formkit/validators';

type Values = {
  name: string;
  email: string;
  username: string;
  project: string;
  teamSize: 'just-me' | 'two-to-five' | 'six-plus';
  goal: string;
  consent: boolean;
};

const initialValues: Values = {
  name: '',
  email: '',
  username: '',
  project: '',
  teamSize: 'just-me',
  goal: '',
  consent: false,
};

async function checkUsername(value: string): Promise<string | null> {
  const response = await fetch(`/api/username?value=${encodeURIComponent(value)}`);
  if (!response.ok) return 'That check could not be completed. Try again.';
  const payload = (await response.json()) as { available: boolean; message?: string };
  return payload.available ? null : (payload.message ?? 'That username is taken.');
}

const schema = createSchema<Values>(
  {
    name: [required<string>(), minLength(2, 'Use at least two characters.')],
    email: [required<string>(), email()],
    username: [
      required<string>(),
      minLength(3, 'Use at least three characters.'),
      pattern(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes only.'),
    ],
    project: [required<string>(), minLength(3, 'Give the project a name of three characters or more.')],
    teamSize: [oneOf(['just-me', 'two-to-five', 'six-plus'] as const)],
    goal: [must<string>((value) => value.trim().length >= 10, 'Tell us a little more, ten characters or more.')],
    consent: [required<boolean>('Please agree before creating the workspace.')],
  },
  { username: checkUsername },
);

const steps: Step<Values>[] = [
  { id: 'account', title: 'Your account', fields: ['name', 'email', 'username'] },
  { id: 'project', title: 'The project', fields: ['project', 'teamSize', 'goal'] },
  { id: 'review', title: 'Review', fields: ['consent'] },
];

export function SignupDemo() {
  const form = useForm<Values>({
    initialValues,
    schema,
    onSubmit: async (values) => {
      const response = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error('The server rejected the form.');
    },
  });
  const wizard = useWizard(steps, form);

  const fieldError = (name: keyof Values) => {
    const message = form.errorFor(name);
    if (!message) return null;
    return (
      <span className="error" id={`${name}-error`} role="alert">
        {message}
      </span>
    );
  };

  const summary = useMemo(
    () => [
      ['Name', form.values.name],
      ['Email', form.values.email],
      ['Username', form.values.username],
      ['Project', form.values.project],
      ['Team', form.values.teamSize],
      ['Goal', form.values.goal],
    ],
    [form.values],
  );

  if (form.submitted) {
    return (
      <section className="card done">
        <h2>Workspace created</h2>
        <p>
          The server accepted the form and answered with a workspace name. Nothing was
          stored: the demo handler only logs.
        </p>
        <button className="button" type="button" onClick={form.reset}>
          Start again
        </button>
      </section>
    );
  }

  return (
    <section className="card">
      <ol className="steps" aria-label="Progress">
        {steps.map((step, index) => (
          <li
            key={step.id}
            className={index === wizard.index ? 'current' : index < wizard.index ? 'done' : undefined}
            aria-current={index === wizard.index ? 'step' : undefined}
          >
            <span className="number">{index + 1}</span>
            {step.title}
          </li>
        ))}
      </ol>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (wizard.isLast) void form.submit();
          else void wizard.next();
        }}
        noValidate
      >
        {wizard.step.id === 'account' && (
          <div className="fields">
            <p className="field">
              <label htmlFor="name">Full name</label>
              <input {...form.register('name')} autoComplete="name" />
              <span className="slot">{fieldError('name')}</span>
            </p>

            <p className="field">
              <label htmlFor="email">Work email</label>
              <input {...form.register('email')} type="email" autoComplete="email" />
              <span className="slot">{fieldError('email')}</span>
            </p>

            <p className="field">
              <label htmlFor="username">Workspace handle</label>
              <input {...form.register('username')} autoComplete="off" spellCheck={false} />
              <span className="slot">
                {form.isValidating('username') ? (
                  <span className="hint">Checking availability…</span>
                ) : (
                  fieldError('username')
                )}
              </span>
            </p>
          </div>
        )}

        {wizard.step.id === 'project' && (
          <div className="fields">
            <p className="field">
              <label htmlFor="project">Project name</label>
              <input {...form.register('project')} />
              <span className="slot">{fieldError('project')}</span>
            </p>

            <p className="field">
              <label htmlFor="teamSize">Team size</label>
              <select {...form.register('teamSize')}>
                <option value="just-me">Just me</option>
                <option value="two-to-five">Two to five</option>
                <option value="six-plus">Six or more</option>
              </select>
              <span className="slot">{fieldError('teamSize')}</span>
            </p>

            <p className="field">
              <label htmlFor="goal">What are you building?</label>
              <textarea {...form.register('goal')} rows={4} />
              <span className="slot">{fieldError('goal')}</span>
            </p>
          </div>
        )}

        {wizard.step.id === 'review' && (
          <div className="fields">
            <dl className="summary">
              {summary.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || '—'}</dd>
                </div>
              ))}
            </dl>

            <p className="field checkbox">
              <input {...form.registerCheckbox('consent')} type="checkbox" />
              <label htmlFor="consent">
                I understand this is a demo and nothing is stored.
              </label>
            </p>
            <span className="slot">{fieldError('consent')}</span>
          </div>
        )}

        <div className="actions">
          {!wizard.isFirst && (
            <button className="button" type="button" onClick={wizard.back}>
              Back
            </button>
          )}
          <button className="button primary" type="submit" disabled={form.submitting}>
            {wizard.isLast ? (form.submitting ? 'Creating…' : 'Create workspace') : 'Continue'}
          </button>
        </div>
      </form>
    </section>
  );
}
