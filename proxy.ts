import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { isITProfile, loadSmkiProfile } from '@/lib/smki-access';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    } },
  );
  const pathname = request.nextUrl.pathname;
  const protectedPage = pathname.startsWith('/smki') || pathname.startsWith('/profile');
  let authenticated = false;
  let allowed = false;
  let lookupFailed = false;
  try {
    const { data: { user }, error } = await client.auth.getUser();
    authenticated = !error && !!user;
    if (authenticated && user) allowed = isITProfile(await loadSmkiProfile(client, user.id));
  } catch { lookupFailed = true; }

  function redirect(path: string) {
    const url = request.nextUrl.clone();
    const [target, search] = path.split('?');
    url.pathname = target;
    url.search = search ? `?${search}` : '';
    const result = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => result.cookies.set(cookie));
    result.headers.set('Cache-Control', 'private, no-store');
    return result;
  }
  if (protectedPage && !allowed) {
    return redirect(lookupFailed ? '/login?error=profile_check' : authenticated ? '/login?error=it_only' : '/login');
  }
  if (pathname === '/') return redirect(allowed ? '/smki/dashboard' : '/login');
  if (pathname === '/login' && allowed) return redirect('/smki/dashboard');
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/', '/login', '/smki/:path*', '/profile/:path*'] };
