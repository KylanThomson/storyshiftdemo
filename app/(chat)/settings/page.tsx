import { auth } from '@/app/(auth)/auth';
import { redirect } from 'next/navigation';
import { SettingsForm } from '@/components/settings-form';

export default async function SettingsPage() {
  const session = await auth();

  if (!session || !session.user) {
    redirect('/login');
  }

  return (
    <div className="flex flex-col items-center justify-start min-h-screen pt-20 px-4">
      <div className="w-full max-w-2xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage your account settings and preferences
          </p>
        </div>
        <SettingsForm user={session.user} />
      </div>
    </div>
  );
}
