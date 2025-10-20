'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useBranding } from '@/components/branding-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { toast } from '@/components/toast';
import type { Tenant } from '@/lib/db/schema';
import Image from 'next/image';
import { TeamManagementCard } from '@/components/team-management-card';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
];

type AdminTenant = {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  role: string;
};

export function OrgSettingsForm({
  adminTenants,
  userId,
  currentTenantId,
}: {
  adminTenants: AdminTenant[];
  userId: string;
  currentTenantId: string;
}) {
  const router = useRouter();
  const { setBrandById } = useBranding();
  const [selectedTenantId, setSelectedTenantId] = useState<string>(
    currentTenantId || adminTenants[0]?.tenantId || '',
  );
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingTenant, setIsLoadingTenant] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    brandPrimaryColor: '#1486bd',
    brandSecondaryColor: '#ed2f92',
    brandAccentColor: '#3157a1',
    customPrompt: '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [suggestedActions, setSuggestedActions] = useState<
    Array<{ title: string; label: string; action: string }>
  >([]);

  const selectedTenant = adminTenants.find(
    (t) => t.tenantId === selectedTenantId,
  );

  const handleTenantChange = async (newTenantId: string) => {
    const newTenant = adminTenants.find((t) => t.tenantId === newTenantId);
    if (newTenant) {
      // Set the brandId cookie directly and refresh the current page
      document.cookie = `brandId=${newTenant.tenantSlug}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;

      // Also call the tenant switch API to update backend state
      try {
        await fetch('/api/tenant/switch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tenantSlug: newTenant.tenantSlug }),
        });
      } catch (error) {
        // Silently handle error - page will still reload with new brand
      }

      // Refresh current page to apply new brand
      window.location.reload();
    }
  };

  // Load tenant data when selection changes
  useEffect(() => {
    if (!selectedTenantId || !selectedTenant) return;

    const loadTenant = async () => {
      setIsLoadingTenant(true);
      try {
        const response = await fetch(
          `/api/tenant/settings?tenantId=${selectedTenantId}`,
        );

        if (!response.ok) {
          throw new Error('Failed to load tenant data');
        }

        const data = await response.json();
        setTenant(data.tenant);

        // Update form with tenant data
        setFormData({
          name: data.tenant.name || '',
          brandPrimaryColor: data.tenant.brandPrimaryColor || '#1486bd',
          brandSecondaryColor: data.tenant.brandSecondaryColor || '#ed2f92',
          brandAccentColor: data.tenant.brandAccentColor || '#3157a1',
          customPrompt: data.orgSettings?.customPrompt || '',
        });
        setLogoPreview(data.tenant.logoData || null);
        setLogoFile(null);
        setSuggestedActions(data.orgSettings?.suggestedActions || []);
      } catch (error) {
        toast({
          type: 'error',
          description: 'Failed to load organization settings',
        });
      } finally {
        setIsLoadingTenant(false);
      }
    };

    loadTenant();
  }, [selectedTenantId, selectedTenant]);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast({
        type: 'error',
        description:
          'Please upload a valid image file (PNG, JPEG, GIF, or WebP)',
      });
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      toast({
        type: 'error',
        description: 'Image must be less than 5MB',
      });
      return;
    }

    setLogoFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleColorChange = (field: string, value: string) => {
    // Validate hex color
    const hexRegex = /^#[0-9A-F]{6}$/i;
    if (value && !hexRegex.test(value)) {
      return; // Don't update if invalid hex
    }
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const payload: any = {
        name: formData.name,
        brandPrimaryColor: formData.brandPrimaryColor,
        brandSecondaryColor: formData.brandSecondaryColor,
        brandAccentColor: formData.brandAccentColor,
        customPrompt: formData.customPrompt,
        suggestedActions: suggestedActions.filter(
          (a) => a.title && a.label && a.action,
        ),
      };

      // Convert logo to base64 if a new file was selected
      if (logoFile) {
        const reader = new FileReader();
        const base64Logo = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(logoFile);
        });

        payload.logoData = base64Logo;
        payload.logoMimeType = logoFile.type;
      }

      const response = await fetch(
        `/api/tenant/settings?tenantId=${selectedTenantId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update organization settings');
      }

      toast({
        type: 'success',
        description: 'Organization settings updated successfully!',
      });

      // Reload the page to fetch fresh settings from database
      window.location.reload();
    } catch (error) {
      toast({
        type: 'error',
        description:
          error instanceof Error
            ? error.message
            : 'Failed to update organization settings',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (adminTenants.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground">
            You do not have admin access to any organizations.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {adminTenants.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Organization</CardTitle>
            <CardDescription>
              Choose which organization to manage
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedTenantId} onValueChange={handleTenantChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select an organization" />
              </SelectTrigger>
              <SelectContent>
                {adminTenants.map((t) => (
                  <SelectItem key={t.tenantId} value={t.tenantId}>
                    {t.tenantName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {isLoadingTenant ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">Loading...</p>
          </CardContent>
        </Card>
      ) : tenant ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Organization Details</CardTitle>
              <CardDescription>
                Update your organization name and information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Organization Name</Label>
                <Input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Enter organization name"
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organization Logo</CardTitle>
              <CardDescription>
                Upload your organization logo (max 5MB, PNG, JPEG, GIF, or WebP)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="logo">Logo File</Label>
                <Input
                  id="logo"
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
                  onChange={handleLogoChange}
                />
              </div>
              {logoPreview && (
                <div className="space-y-2">
                  <Label>Preview</Label>
                  <div className="relative w-32 h-32 border rounded-lg overflow-hidden">
                    <Image
                      src={logoPreview}
                      alt="Logo preview"
                      fill
                      className="object-contain"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Brand Colors</CardTitle>
              <CardDescription>
                Set your organization&apos;s brand colors
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="primaryColor">Primary Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="primaryColor"
                    type="color"
                    value={formData.brandPrimaryColor}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        brandPrimaryColor: e.target.value,
                      })
                    }
                    className="w-20 h-10"
                  />
                  <Input
                    type="text"
                    value={formData.brandPrimaryColor}
                    onChange={(e) =>
                      handleColorChange('brandPrimaryColor', e.target.value)
                    }
                    placeholder="#1486bd"
                    pattern="^#[0-9A-Fa-f]{6}$"
                    className="flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="secondaryColor">Secondary Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="secondaryColor"
                    type="color"
                    value={formData.brandSecondaryColor}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        brandSecondaryColor: e.target.value,
                      })
                    }
                    className="w-20 h-10"
                  />
                  <Input
                    type="text"
                    value={formData.brandSecondaryColor}
                    onChange={(e) =>
                      handleColorChange('brandSecondaryColor', e.target.value)
                    }
                    placeholder="#ed2f92"
                    pattern="^#[0-9A-Fa-f]{6}$"
                    className="flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="accentColor">Accent Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="accentColor"
                    type="color"
                    value={formData.brandAccentColor}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        brandAccentColor: e.target.value,
                      })
                    }
                    className="w-20 h-10"
                  />
                  <Input
                    type="text"
                    value={formData.brandAccentColor}
                    onChange={(e) =>
                      handleColorChange('brandAccentColor', e.target.value)
                    }
                    placeholder="#3157a1"
                    pattern="^#[0-9A-Fa-f]{6}$"
                    className="flex-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Custom Prompt</CardTitle>
              <CardDescription>
                Custom AI prompt for your organization&apos;s responses
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customPrompt">Prompt Text</Label>
                <Textarea
                  id="customPrompt"
                  value={formData.customPrompt}
                  onChange={(e) =>
                    setFormData({ ...formData, customPrompt: e.target.value })
                  }
                  placeholder="Enter a custom prompt to guide AI responses for your organization..."
                  rows={5}
                />
                <p className="text-sm text-muted-foreground">
                  This prompt will be used to customize AI responses for your
                  organization
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Suggested Actions</CardTitle>
              <CardDescription>
                Configure suggested actions shown to users (up to 4)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {suggestedActions.map((action, index) => (
                <div key={index} className="space-y-3 p-4 border rounded-lg">
                  <div className="flex justify-between items-center">
                    <Label>Action {index + 1}</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const newActions = suggestedActions.filter(
                          (_, i) => i !== index,
                        );
                        setSuggestedActions(newActions);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`title-${index}`}>Title</Label>
                    <Input
                      id={`title-${index}`}
                      value={action.title}
                      onChange={(e) => {
                        const newActions = [...suggestedActions];
                        newActions[index].title = e.target.value;
                        setSuggestedActions(newActions);
                      }}
                      placeholder="What insurance coverage"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`label-${index}`}>Label</Label>
                    <Input
                      id={`label-${index}`}
                      value={action.label}
                      onChange={(e) => {
                        const newActions = [...suggestedActions];
                        newActions[index].label = e.target.value;
                        setSuggestedActions(newActions);
                      }}
                      placeholder="does my business need?"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`action-${index}`}>Full Action</Label>
                    <Textarea
                      id={`action-${index}`}
                      value={action.action}
                      onChange={(e) => {
                        const newActions = [...suggestedActions];
                        newActions[index].action = e.target.value;
                        setSuggestedActions(newActions);
                      }}
                      placeholder="What insurance coverage does my business need?"
                      rows={2}
                    />
                  </div>
                </div>
              ))}
              {suggestedActions.length < 4 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSuggestedActions([
                      ...suggestedActions,
                      { title: '', label: '', action: '' },
                    ]);
                  }}
                  className="w-full"
                >
                  Add Suggested Action
                </Button>
              )}
            </CardContent>
          </Card>

          <TeamManagementCard
            tenantId={selectedTenantId}
            currentUserId={userId}
          />

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </>
      ) : null}
    </form>
  );
}
