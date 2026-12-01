import type { ReactNode } from 'react';
import { requireITPage } from '@/lib/smki-page-access';

export default async function SmkiLayout({ children }: { children: ReactNode }) {
  await requireITPage();
  return children;
}
