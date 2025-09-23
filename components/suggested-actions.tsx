'use client';

import { motion } from 'framer-motion';
import { Button } from './ui/button';
import { memo, useState, useEffect } from 'react';
import type { UseChatHelpers } from '@ai-sdk/react';
import type { VisibilityType } from './visibility-selector';
import type { ChatMessage } from '@/lib/types';
import { useBranding } from './branding-provider';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { ChevronUp, ChevronDown } from 'lucide-react';

interface SuggestedActionsProps {
  chatId: string;
  sendMessage: UseChatHelpers<ChatMessage>['sendMessage'];
  selectedVisibilityType: VisibilityType;
}

function PureSuggestedActions({
  chatId,
  sendMessage,
  selectedVisibilityType,
}: SuggestedActionsProps) {
  const { brand } = useBranding();
  const suggestedActions = brand.suggestedActions;
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  if (isMinimized && isMobile) {
    return (
      <div className="flex justify-center w-full px-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
        >
          <ChevronUp size={16} />
          Show suggested actions
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full px-2 sm:px-0">
      {isMobile && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-muted-foreground">Suggested actions</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMinimized(true)}
            className="h-6 w-6 p-0"
          >
            <ChevronDown size={16} />
          </Button>
        </div>
      )}

      <div
        data-testid="suggested-actions"
        className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full"
      >
        {suggestedActions.map((suggestedAction, index) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ delay: 0.05 * index }}
            key={`suggested-action-${suggestedAction.title}-${index}`}
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    title={`${suggestedAction.title} — ${suggestedAction.label}`}
                    onClick={async () => {
                      window.history.replaceState({}, '', `/chat/${chatId}`);

                      sendMessage({
                        role: 'user',
                        parts: [{ type: 'text', text: suggestedAction.action }],
                      });
                    }}
                    className="text-left border rounded-xl px-3 py-3 sm:px-4 sm:py-3.5 text-sm flex flex-col gap-1 w-full h-auto justify-start items-start min-h-[60px] sm:min-h-[80px]"
                  >
                    <span className="font-medium line-clamp-1 w-full text-xs sm:text-sm">
                      {suggestedAction.title}
                    </span>
                    <span className="text-muted-foreground line-clamp-2 w-full break-words text-xs sm:text-sm">
                      {suggestedAction.label}
                    </span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-[28rem] whitespace-pre-wrap break-words">
                  <div className="space-y-1">
                    <div className="font-medium">{suggestedAction.title}</div>
                    <div className="text-muted-foreground">{suggestedAction.label}</div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export const SuggestedActions = memo(PureSuggestedActions);
