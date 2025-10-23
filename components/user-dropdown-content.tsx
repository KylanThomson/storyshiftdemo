'use client';

import { Settings, Building2 } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { toast } from './toast';
import { guestRegex } from '@/lib/constants';

export function UserDropdownContent({
  isOrgAdmin,
}: {
  isOrgAdmin?: boolean;
}) {
  const router = useRouter();
  const { data, status } = useSession();
  const { setTheme, resolvedTheme } = useTheme();

  const isGuest = guestRegex.test(data?.user?.email ?? '');

  return (
    <>
      <DropdownMenuItem
        className="cursor-pointer"
        onSelect={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      >
        {`Toggle ${resolvedTheme === 'light' ? 'dark' : 'light'} mode`}
      </DropdownMenuItem>
      {!isGuest && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/settings" className="cursor-pointer">
              <Settings className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </Link>
          </DropdownMenuItem>
          {isOrgAdmin && (
            <DropdownMenuItem asChild>
              <Link href="/org-settings" className="cursor-pointer">
                <Building2 className="mr-2 h-4 w-4" />
                <span>Organization Settings</span>
              </Link>
            </DropdownMenuItem>
          )}
        </>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild>
        <button
          type="button"
          className="w-full cursor-pointer"
          onClick={() => {
            if (status === 'loading') {
              toast({
                type: 'error',
                description:
                  'Checking authentication status, please try again!',
              });
              return;
            }

            if (isGuest) {
              router.push('/login');
            } else {
              signOut({
                redirectTo: '/',
              });
            }
          }}
        >
          {isGuest ? 'Login to your account' : 'Sign out'}
        </button>
      </DropdownMenuItem>
    </>
  );
}
