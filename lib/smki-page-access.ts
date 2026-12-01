import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isITProfile, loadSmkiProfile } from './smki-access';

export async function requireITPage() {
  const store = await cookies();
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => store.getAll(), setAll() { /* Proxy refreshes cookies. */ } } },
  );
  let allowed = false;
  try {
    const { data: { user }, error } = await client.auth.getUser();
    allowed = !error && !!user && isITProfile(await loadSmkiProfile(client, user.id));
  } catch { /* Fail closed when profile verification is unavailable. */ }
  if (!allowed) redirect('/login?error=it_only');
}
