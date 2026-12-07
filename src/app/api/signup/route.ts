import { NextResponse } from 'next/server';
import { email, minLength, required } from '@/formkit/validators';

type Payload = {
  name: string;
  email: string;
  username: string;
  project: string;
  teamSize: string;
  goal: string;
  consent: boolean;
};

/**
 * The server does not trust the client's validation, even though the client
 * uses the same rules. This is the copy that decides what gets stored.
 */
function validate(payload: Partial<Payload>): Record<string, string> {
  const errors: Record<string, string> = {};
  const checks: [keyof Payload, (value: unknown) => string | null][] = [
    ['name', (value) => required<string>()(value as string) ?? minLength(2)(value as string)],
    ['email', (value) => required<string>()(value as string) ?? email()(value as string)],
    ['username', (value) => required<string>()(value as string) ?? minLength(3)(value as string)],
    ['project', (value) => required<string>()(value as string) ?? minLength(3)(value as string)],
    ['goal', (value) => minLength(10)(value as string)],
  ];

  for (const [field, check] of checks) {
    const message = check(payload[field]);
    if (message) errors[field] = message;
  }
  if (payload.consent !== true) errors.consent = 'Please agree before creating the workspace.';

  return errors;
}

export async function POST(request: Request): Promise<NextResponse> {
  const payload = (await request.json().catch(() => ({}))) as Partial<Payload>;
  const errors = validate(payload);

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, errors }, { status: 422 });
  }

  console.log('[signup] workspace created', { username: payload.username, project: payload.project });

  return NextResponse.json({ ok: true, workspace: payload.username });
}
