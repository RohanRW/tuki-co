import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/features/admin/login-form';
import { getAdminSession } from '@/lib/auth/session';
import { settingsRepo } from '@/repositories/settings.repo';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect('/admin');
  }

  const settings = await settingsRepo.get();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <Image
            src={settings.logoStackedUrl}
            alt={settings.brandName}
            width={150}
            height={98}
            className="h-20 w-auto object-contain"
          />
          <h1 className="mt-4 text-lg font-semibold text-slate-900">
            Admin Console Sign In
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Protected portal for {settings.brandName} operations &amp; CMS
          </p>
        </div>

        <Suspense fallback={<div className="py-6 text-center text-sm text-slate-500">Loading...</div>}>
          <AdminLoginForm />
        </Suspense>

        <div className="mt-6 border-t border-slate-100 pt-4 text-center">
          <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
            &larr; Return to {settings.brandName} Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
