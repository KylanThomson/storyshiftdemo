import { cookies } from 'next/headers';

import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { auth } from '../(auth)/auth';
import Script from 'next/script';
import { DataStreamProvider } from '@/components/data-stream-provider';
import { getUserRoleForTenant } from '@/lib/db/queries';

export const experimental_ppr = true;

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, cookieStore] = await Promise.all([auth(), cookies()]);
  const isCollapsed = cookieStore.get('sidebar:state')?.value !== 'true';

  // Check if user is admin of ANY tenant (since tenant selection is client-side)
  let isOrgAdmin = false;
  if (session?.user?.id) {
    const { getUserTenants } = await import('@/lib/db/queries');
    const userTenants = await getUserTenants(session.user.id);

    // User is an org admin if they have admin role in ANY tenant
    isOrgAdmin = userTenants.some((ut) => ut.role === 'admin');
  }

  return (
    <>
      <Script
        src="https://cdn.jsdelivr.net/pyodide/v0.23.4/full/pyodide.js"
        strategy="beforeInteractive"
      />
      <DataStreamProvider>
        <SidebarProvider defaultOpen={!isCollapsed}>
          <AppSidebar user={session?.user} isOrgAdmin={isOrgAdmin} />
          <SidebarInset>{children}</SidebarInset>
        </SidebarProvider>
      </DataStreamProvider>
    </>
  );
}
