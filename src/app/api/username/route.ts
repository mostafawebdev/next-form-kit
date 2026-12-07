import { NextResponse } from 'next/server';

/**
 * Stand-in for a real availability check: it takes a moment, and a handful of
 * names are reserved so the demo has something to reject.
 */
const RESERVED = new Set(['admin', 'root', 'support', 'northwind', 'sam', 'mostafa']);

export async function GET(request: Request): Promise<NextResponse> {
  const value = new URL(request.url).searchParams.get('value')?.trim().toLowerCase() ?? '';

  await new Promise((resolve) => setTimeout(resolve, 400));

  if (value.length < 3) {
    return NextResponse.json({ available: false, message: 'Use at least 3 characters.' });
  }
  if (RESERVED.has(value)) {
    return NextResponse.json({ available: false, message: `"${value}" is taken. Try another one.` });
  }
  return NextResponse.json({ available: true });
}
