'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useWindowSize } from 'usehooks-ts';

import { Logo } from '@/components/logo';
import { SidebarToggle } from '@/components/sidebar-toggle';
import { Button } from '@/components/ui/button';
import { UI_SIZES } from '@/lib/brands';
import { BrandSelector } from '@/components/brand-selector';
import { FullGraphSheet } from '@/components/full-graph-sheet';
import { DocsDropdown } from '@/components/docs-dropdown';
import { UserProfileMenu } from '@/components/user-profile-menu';
import { PlusIcon, VercelIcon } from './icons';
import { useSidebar } from './ui/sidebar';
import { memo, useEffect, useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import { type VisibilityType, VisibilitySelector } from './visibility-selector';
import type { Session } from 'next-auth';

function PureChatHeader({
  chatId,
  selectedVisibilityType,
  isReadonly,
  session,
}: {
  chatId: string;
  selectedVisibilityType: VisibilityType;
  isReadonly: boolean;
  session: Session;
}) {
  const router = useRouter();
  const { open } = useSidebar();
  const { width: windowWidth } = useWindowSize();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Determine if we should show the logo (mobile) and new chat button (desktop only)
  const shouldShowLogo =
    isClient && (!open || (windowWidth && windowWidth < 768));
  const shouldShowNewChatButton =
    isClient && !open && windowWidth && windowWidth >= 768;

  return (
    <header className="relative overflow-hidden flex sticky top-0 z-20 glass brand-glow brand-border-primary py-1.5 items-center px-2 md:px-2 gap-1 md:gap-2">
      <SidebarToggle />

      {shouldShowLogo && (
        <Logo
          href="/"
          size={UI_SIZES.header}
          showText={false}
          className="order-1 flex-shrink-0"
        />
      )}

      {shouldShowNewChatButton && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              className="order-2 md:order-1 px-2 h-fit ml-0 brand-border-primary brand-glow flex-shrink-0"
              onClick={() => {
                router.push('/');
                router.refresh();
              }}
            >
              <PlusIcon size={16} />
              <span className="ml-1">New Chat</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>New Chat</TooltipContent>
        </Tooltip>
      )}

      {!isReadonly && (
        <VisibilitySelector
          chatId={chatId}
          selectedVisibilityType={selectedVisibilityType}
          className="order-1 md:order-3 flex-shrink-0"
        />
      )}

      <div className="flex items-center gap-1 md:gap-2 ml-auto order-4">
        <DocsDropdown className="flex-shrink-0" />
        <BrandSelector className="flex-shrink-0" />
        <FullGraphSheet className="flex-shrink-0" />
        <UserProfileMenu session={session} />
      </div>

      <Button
        className="bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-zinc-50 dark:text-zinc-900 hidden md:flex py-1.5 px-2 h-fit md:h-[34px] order-6 flex-shrink-0"
        asChild
      >
        <Link
          href={`https://vercel.com/new/clone?repository-url=https://github.com/vercel/ai-chatbot&env=AUTH_SECRET&envDescription=Learn more about how to get the API Keys for the application&envLink=https://github.com/vercel/ai-chatbot/blob/main/.env.example&demo-title=AI Chatbot&demo-description=An Open-Source AI Chatbot Template Built With Next.js and the AI SDK by Vercel.&demo-url=https://chat.vercel.ai&products=[{"type":"integration","protocol":"ai","productSlug":"grok","integrationSlug":"xai"},{"type":"integration","protocol":"storage","productSlug":"neon","integrationSlug":"neon"},{"type":"integration","protocol":"storage","productSlug":"upstash-kv","integrationSlug":"upstash"},{"type":"blob"}]`}
          target="_noblank"
        >
          <VercelIcon size={16} />
          Deploy with Vercel
        </Link>
      </Button>
      <div className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] bg-gradient-to-r from-[hsl(var(--primary))] via-[hsl(var(--accent))] to-[hsl(var(--secondary))] opacity-60" />
    </header>
  );
}

export const ChatHeader = memo(PureChatHeader);
