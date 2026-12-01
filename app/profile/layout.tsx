import type { ReactNode } from 'react';
import AuthTabGuard from '@/components/AuthTabGuard';
import { requireITPage } from '@/lib/smki-page-access';

export default async function ProfileLayout({ children }: { children: ReactNode }) {
  await requireITPage();
  return <AuthTabGuard>{children}</AuthTabGuard>;
}
