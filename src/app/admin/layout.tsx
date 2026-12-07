import type { Metadata } from 'next';
import { isAdmin } from '@/lib/server';
import { Login } from '@/components/admin/login';
import { AdminShell } from '@/components/admin/shell';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Rome — Kitchen', robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) return <Login />;
  return <AdminShell>{children}</AdminShell>;
}
