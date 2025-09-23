'use client';

import Link from 'next/link';
import { FileIcon, ChevronDownIcon } from './icons';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function DocsDropdown({ className }: { className?: string }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    className={`px-2 h-8 gap-1 brand-border-primary brand-glow border ${className}`}
                >
                    <FileIcon size={16} />
                    <span className="hidden sm:inline">Docs</span>
                    <ChevronDownIcon size={12} />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[200px] brand-border-primary brand-glow border">
                <DropdownMenuLabel>Documentation</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link
                        href="/docs/adding-companies"
                        className="flex items-center gap-2"
                    >
                        <span>📁</span>
                        <div className="flex flex-col">
                            <span className="font-medium">Adding Companies</span>
                            <span className="text-xs text-muted-foreground">Brand integration guide</span>
                        </div>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link
                        href="/docs/graphrag-api"
                        className="flex items-center gap-2"
                    >
                        <span>🔗</span>
                        <div className="flex flex-col">
                            <span className="font-medium">GraphRAG API</span>
                            <span className="text-xs text-muted-foreground">Chat API integration</span>
                        </div>
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
