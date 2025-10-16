'use client';

import Link from 'next/link';
import { Settings, LogOut, Building2 } from 'lucide-react';
import { signOut } from 'next-auth/react';
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

export function UserMenuItems({ isOrgAdmin }: { isOrgAdmin?: boolean }) {
  return (
    <>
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
      <DropdownMenuSeparator />
      <DropdownMenuItem
        className="cursor-pointer text-red-600 focus:text-red-600"
        onClick={() => {
          signOut({ callbackUrl: '/login' });
        }}
      >
        <LogOut className="mr-2 h-4 w-4" />
        <span>Log out</span>
      </DropdownMenuItem>
    </>
  );
}
