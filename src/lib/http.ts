import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function apiError(err: unknown, fallbackStatus = 400): NextResponse {
  if (err instanceof ZodError) {
    const first = err.errors[0];
    return NextResponse.json(
      {
        error: first ? `${first.path.join('.') || 'input'}: ${first.message}` : 'Validation failed',
        issues: err.errors,
      },
      { status: 400 }
    );
  }

  if (err && typeof err === 'object' && 'statusCode' in err && typeof (err as { statusCode: unknown }).statusCode === 'number') {
    const message = err instanceof Error ? err.message : 'Request failed';
    return NextResponse.json(
      { error: message },
      { status: (err as { statusCode: number }).statusCode }
    );
  }

  if (err instanceof Error) {
    // Handle Prisma unique constraint P2002 gracefully
    if ('code' in err && (err as { code?: string }).code === 'P2002') {
      return NextResponse.json(
        { error: 'A record with this unique identifier (code, slug, SKU, or email) already exists.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: err.message }, { status: fallbackStatus });
  }

  return NextResponse.json({ error: 'Unexpected server error' }, { status: 500 });
}
