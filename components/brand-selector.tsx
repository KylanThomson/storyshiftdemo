'use client';

import React, { useMemo, useCallback } from 'react';
import { useBranding } from '@/components/branding-provider';
import { getAllBrands } from '@/lib/db/brand-utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { useSWRConfig } from 'swr';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type Brand = {
  id: string;
  name: string;
  logo: string;
  colors?: {
    primary: string;
    secondary: string;
    accent: string;
  };
  suggestedActions: [];
  prompt: null;
};

export function BrandSelector({ className }: { className?: string }) {
  const { brandId, brand, setBrandById } = useBranding();
  const router = useRouter();
  const { mutate } = useSWRConfig();

  // Fetch user's accessible tenants AND brands (using tenant data as brands)
  const { data: tenantsData, isLoading } = useSWR('/api/user/tenants', fetcher);
  const userTenantSlugs = useMemo(() => {
    if (!tenantsData?.tenants) return new Set<string>();
    return new Set(tenantsData.tenants.map((t: any) => t.slug));
  }, [tenantsData]);

  // Convert tenant data to brand format
  const brands: Brand[] = useMemo(() => {
    if (!tenantsData?.tenants) return [];
    return tenantsData.tenants.map((tenant: any) => ({
      id: tenant.slug,
      name: tenant.name,
      logo: tenant.logoData || '/images/storyshift-logo.svg',
      colors: tenant.brandPrimaryColor
        ? {
            primary: tenant.brandPrimaryColor,
            secondary: tenant.brandSecondaryColor,
            accent: tenant.brandAccentColor,
          }
        : undefined,
      suggestedActions: [],
      prompt: null,
    }));
  }, [tenantsData]);

  // Filter brands to only show those the user has access to
  const accessibleBrands = useMemo(() => {
    if (userTenantSlugs.size === 0) return brands; // Show all if not loaded yet
    return brands.filter((b) => userTenantSlugs.has(b.id));
  }, [userTenantSlugs, brands]);

  const handleBrandChange = useCallback(
    async (newBrandId: string) => {
      // Map brand to tenant slug (they use the same slugs)
      const tenantSlug = newBrandId;

      // Call tenant switch API to update server-side tenant context
      try {
        const response = await fetch('/api/tenant/switch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tenantSlug }),
        });

        if (response.ok) {
          // Update brand cookie and reload page (handled by BrandingProvider)
          setBrandById(newBrandId);
        }
      } catch (error) {
        console.error('Failed to switch tenant:', error);
      }
    },
    [setBrandById],
  );

  const swatches = useMemo(() => {
    const cols = brand.colors;
    if (!cols) return null;
    return (
      <div className="flex items-center gap-1">
        <span
          className="h-3 w-3 rounded-sm border"
          style={{ background: cols.primary }}
        />
        <span
          className="h-3 w-3 rounded-sm border"
          style={{ background: cols.secondary }}
        />
        <span
          className="h-3 w-3 rounded-sm border"
          style={{ background: cols.accent }}
        />
      </div>
    );
  }, [brand]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'px-1.5 sm:px-2 h-8 gap-1 sm:gap-2 brand-border-primary brand-glow border',
            className,
          )}
        >
          <span className="truncate max-w-[80px] sm:max-w-[120px] brand-gradient-text font-semibold text-xs sm:text-sm">
            {brand.name}
          </span>
          {swatches}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-[14rem] brand-border-primary brand-glow border"
      >
        <DropdownMenuLabel>Select Brand</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={brandId}
          onValueChange={handleBrandChange}
        >
          {accessibleBrands.map((b: any) => (
            <DropdownMenuRadioItem key={b.id} value={b.id}>
              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {/* Inline logo preview */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={b.logo}
                    alt={`${b.name} Logo`}
                    className="h-4 w-4 rounded-sm object-contain bg-white"
                  />
                  <span>{b.name}</span>
                </div>
                {b.colors ? (
                  <div className="flex items-center gap-1">
                    <span
                      className="h-3 w-3 rounded-sm border"
                      style={{ background: b.colors.primary }}
                    />
                    <span
                      className="h-3 w-3 rounded-sm border"
                      style={{ background: b.colors.secondary }}
                    />
                    <span
                      className="h-3 w-3 rounded-sm border"
                      style={{ background: b.colors.accent }}
                    />
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Default theme
                  </span>
                )}
              </div>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
