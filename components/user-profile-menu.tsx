'use client';

import { User } from 'lucide-react';
import type { Session } from 'next-auth';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { UserDropdownContent } from '@/components/user-dropdown-content';

export function UserProfileMenu({
  session,
  isOrgAdmin,
}: {
  session: Session;
  isOrgAdmin?: boolean;
}) {
  const userEmail = session.user?.email || 'User';
  const displayName = userEmail.includes('@')
    ? userEmail.split('@')[0]
    : userEmail;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9 rounded-full brand-border-primary"
        >
          <div className="flex h-full w-full items-center justify-center rounded-full bg-primary/10">
            <User className="h-5 w-5" />
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{displayName}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {userEmail}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <UserDropdownContent isOrgAdmin={isOrgAdmin} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
