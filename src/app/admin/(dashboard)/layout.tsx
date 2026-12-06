import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/admin-shell';
import { getAdminSession } from '@/lib/auth/session';
import { settingsRepo } from '@/repositories/settings.repo';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  const settings = await settingsRepo.get();

  return (
    <AdminShell
      user={session}
      brandName={settings.brandName}
      logoUrl={settings.logoUrl}
      logoMarkUrl={settings.logoMarkUrl}
    >
      {children}
    </AdminShell>
  );
}
