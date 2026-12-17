import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSafeRedirectPath } from '@/lib/supabase/safe-redirect';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const next = getSafeRedirectPath(
    request.nextUrl.searchParams.get('next'),
    request.nextUrl.origin,
  );
  const supabase = await createClient();

  if (!code || !supabase) {
    return NextResponse.redirect(new URL('/auth/auth-code-error', request.url));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL('/auth/auth-code-error', request.url));
  }

  return NextResponse.redirect(new URL(next, request.url));
}
