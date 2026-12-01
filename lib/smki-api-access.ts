import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { isITProfile, IT_ONLY_MESSAGE, loadSmkiProfile } from './smki-access';

export function withITAccess(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const token = request.headers.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
    const fail = (error: string, status: number) => Response.json({ error }, {
      status, headers: { 'Cache-Control': 'private, no-store' },
    });
    if (!token) return fail('Silakan login terlebih dahulu.', 401);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return fail('Layanan SMKI belum dikonfigurasi.', 503);
    try {
      const client = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: { user }, error } = await client.auth.getUser(token);
      if (error || !user) return fail('Sesi tidak valid. Silakan login kembali.', 401);
      if (!isITProfile(await loadSmkiProfile(client, user.id))) return fail(IT_ONLY_MESSAGE, 403);
    } catch {
      return fail('Profil SMKI tidak dapat diperiksa. Silakan coba lagi.', 503);
    }
    return handler(request);
  };
}
