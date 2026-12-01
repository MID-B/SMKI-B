import type { SupabaseClient } from '@supabase/supabase-js';
import { IT_DEPARTMENT_ID } from './activity';

export const IT_ONLY_MESSAGE = 'Akses SMKI hanya untuk Tim IT. Silakan gunakan akun Tim IT yang aktif.';
export const IT_POSITION_ID = '265c9357-105c-437c-a244-6897122f17c1';

export type SmkiProfile = {
  id: string;
  auth_user_id: string | null;
  full_name: string | null;
  departement_id: string | null;
  position_id: string | null;
  is_active: boolean | null;
};

export function isITProfile(profile: SmkiProfile | null): boolean {
  return profile?.is_active === true
    && profile.departement_id === IT_DEPARTMENT_ID
    && profile.position_id === IT_POSITION_ID;
}

// Use stored profile permissions, never user_metadata or an email suffix.
export async function loadSmkiProfile(client: SupabaseClient, userId: string) {
  const columns = 'id,auth_user_id,full_name,departement_id,position_id,is_active';
  let result = await client.from('b2_register').select(columns)
    .eq('auth_user_id', userId).maybeSingle();
  if (!result.error && !result.data) {
    result = await client.from('b2_register').select(columns).eq('id', userId).maybeSingle();
  }
  if (result.error) throw new Error('Profil SMKI tidak dapat diperiksa.');
  const profile = result.data as SmkiProfile | null;
  if (profile?.auth_user_id && profile.auth_user_id !== userId) return null;
  return profile;
}
