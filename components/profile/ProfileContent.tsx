'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Text } from '@/components/language';
import { useRouter } from 'next/navigation';

type Profile = { name: string; department: string; position: string; email: string; phone: string };

// Keep profile position labels consistent with the existing SMKI position ID mapping.
const POSITION_LABELS_BY_ID: Record<string, string> = {
  '4acac2d4-8441-4cd8-bcd3-cf3ce4ca0ee0': 'Director',
  '0ec333af-8737-413f-adab-841a3067e485': 'Director',
  '446c8f5a-e923-4668-924d-75e28002fa03': 'HR Manager',
  '7f6c629b-2300-4229-8c24-9df137c3cff2': 'Associate Officer',
  '265c9357-105c-437c-a244-6897122f17c1': 'Information Technology',
  '8669bd7b-bad6-497e-8bbd-39039949224a': 'Accounting Associate',
  '8b14d133-0c6c-4867-a807-373cf462e5fe': 'Manager of Accounting',
  '4b7c8e36-f133-4e2b-9b98-c1a1554d1545': 'Cash Manager',
  '67a8e1ba-daa7-4230-9c82-8dfef7e8fd15': 'Tax Manager',
  '44f4f4b2-edb9-46c8-933d-9c0dc0fd3646': 'Tax Associate',
  'a8be934a-5d25-46cc-94c7-3be79e3ba035': 'Cash Associate',
  '7539f5e1-5729-423e-bd87-e15a51fae54c': 'Billing',
  'ba43f1eb-7e99-4a85-8471-9d3e54e526b9': 'Sales Administration Associate',
  'bc015ef6-0515-4875-a15d-0f38dbf3d2c3': 'Sales Executive',
  '48e90a83-86bd-4bd9-8b34-0fe7da11cc18': 'Manager of Customer Success',
  '2f1901c6-0617-45ba-852f-9556ed957f21': 'Field Agent',
};

export default function ProfileContent() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>({ name: '', department: '', position: '', email: '', phone: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (active) setLoading(false); return; }
      const { data } = await supabase.from('b2_register')
        .select('full_name,email,phone,position_id,departement_id')
        .eq('id', user.id).maybeSingle();
      const [{ data: position }, { data: department }] = data
        ? await Promise.all([
            supabase.from('d3_positions').select('title').eq('id', data.position_id).maybeSingle(),
            supabase.from('d3_departments').select('name').eq('id', data.departement_id).maybeSingle(),
          ])
        : [{ data: null }, { data: null }];
      if (active) setProfile({
        name: data?.full_name ?? user.user_metadata?.full_name ?? '',
        department: department?.name ?? '',
        position: (data?.position_id ? POSITION_LABELS_BY_ID[data.position_id] : undefined) ?? position?.title ?? '',
        email: data?.email ?? user.email ?? '',
        phone: data?.phone ?? '',
      });
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const fields: [string, string][] = [
    ['Nama', profile.name], ['Departemen', profile.department], ['Posisi', profile.position],
    ['Akun', profile.email], ['Nomor telepon', profile.phone],
  ];

  return <div className="h-full overflow-y-auto bg-[#f1f3fc] p-3 sm:p-5">
    <div className="mb-4 px-2 sm:px-3"><h1 className="text-2xl font-bold text-black sm:text-[28px]"><Text>Profil pengguna</Text></h1><p className="mt-1 text-sm text-gray-500"><Text>Seluruh data profil tidak bisa diubah kecuali kata sandi</Text></p></div>
    <section className="grid min-h-[470px] grid-cols-1 rounded-xl bg-white p-5 shadow-sm sm:grid-cols-[1fr_1fr] sm:p-6">
      <div className="space-y-4 border-b border-slate-300 pb-6 sm:border-b-0 sm:border-r sm:pr-12 sm:pb-0">
        {fields.map(([label, value]) => <label key={label} className="block"><span className="mb-1.5 block text-lg font-semibold text-black"><Text>{label}</Text></span>{label === 'Departemen' || label === 'Posisi' ? <div className="flex min-h-[43px] w-full items-center rounded-lg bg-[#edf4f8] px-3 text-sm text-gray-600">{loading ? '...' : value ? <Text dynamic>{value}</Text> : '—'}</div> : <input readOnly value={loading ? '...' : value || '—'} className="h-[43px] w-full rounded-lg bg-[#edf4f8] px-3 text-sm text-gray-600 outline-none" />}</label>)}
      </div>
      <div className="flex flex-col items-center px-2 pt-7 sm:px-10 sm:pt-2">
        <div className="grid size-28 place-items-center rounded-full border border-emerald-800/20 bg-[#d2e9df] text-6xl font-semibold text-emerald-800">{loading ? '...' : profile.name.trim().charAt(0).toUpperCase() || '•'}</div>
        <div className="mt-7 w-full border-t border-slate-400 pt-6">
          <label className="mb-1.5 block text-lg font-semibold text-black"><Text>Kata Sandi</Text></label>
          <input readOnly value="••••••••••••••" className="h-[43px] w-full rounded-lg bg-[#edf4f8] px-3 text-sm text-gray-500" />
          <button type="button" onClick={() => router.push('/profile/update-password2')} className="mt-2 px-2 text-xs font-semibold text-gray-500 hover:text-blue-600"><Text>Ganti Kata Sandi?</Text></button>
        </div>
      </div>
    </section>
  </div>;
}
