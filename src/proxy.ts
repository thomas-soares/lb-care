import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { env, isSupabaseConfigured } from '@/env';
import { appRoutes } from '@/lib/routes';
import type { Database } from '@/lib/supabase/database.types';

const publicPaths = [
  appRoutes.login,
  appRoutes.signUp,
  '/offline',
  '/auth',
  '/manifest.webmanifest',
  '/sw.js',
];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (
    !isSupabaseConfigured ||
    !env.NEXT_PUBLIC_SUPABASE_URL ||
    !env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return response;
  }

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const isPublicPath = publicPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path),
  );
  const isLoginPath =
    request.nextUrl.pathname === appRoutes.login ||
    request.nextUrl.pathname === appRoutes.signUp;

  if (!data?.claims && !isPublicPath && request.nextUrl.pathname !== '/') {
    return NextResponse.redirect(new URL(appRoutes.login, request.url));
  }

  if (data?.claims && (isLoginPath || request.nextUrl.pathname === '/')) {
    return NextResponse.redirect(new URL(appRoutes.today, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
