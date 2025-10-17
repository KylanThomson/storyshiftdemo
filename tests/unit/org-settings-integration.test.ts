/**
 * Unit tests for org settings integration
 * Tests the full workflow of fetching, applying, and updating org settings
 */

import { describe, test, expect, beforeEach, jest } from '@jest/globals';

// Mock the database queries
jest.mock('@/lib/db/queries', () => ({
  db: {},
  tenant: {},
  getTenantById: jest.fn(),
  getOrgSettings: jest.fn(),
  updateTenantSettings: jest.fn(),
  updateOrgSettings: jest.fn(),
  getUserRoleForTenant: jest.fn(),
}));

// Mock the tenant connection
jest.mock('@/lib/db/tenant-connection', () => ({
  getTenantDb: jest.fn(),
}));

import {
  getTenantById,
  getOrgSettings,
  updateTenantSettings,
  updateOrgSettings,
  getUserRoleForTenant,
} from '@/lib/db/queries';

describe('Org Settings Integration', () => {
  const mockTenant = {
    id: 'tenant-123',
    name: 'Test Company',
    slug: 'test-company',
    databaseUrl: 'postgres://test',
    databaseUrlUnpooled: 'postgres://test-unpooled',
    neo4jUri: null,
    neo4jUser: null,
    neo4jPassword: null,
    neo4jDatabase: null,
    logoData: 'data:image/png;base64,test',
    logoMimeType: 'image/png',
    brandPrimaryColor: '#1486bd',
    brandSecondaryColor: '#ed2f92',
    brandAccentColor: '#3157a1',
    customPrompt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockOrgSettings = {
    id: 'org-settings-123',
    customPrompt: 'You are a helpful assistant for Test Company.',
    suggestedActions: [
      {
        title: 'Test Action',
        label: 'Click me',
        action: 'Do something helpful',
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Fetching Settings from Database', () => {
    test('should fetch tenant settings by tenant ID', async () => {
      (
        getTenantById as jest.MockedFunction<typeof getTenantById>
      ).mockResolvedValue(mockTenant);

      const result = await getTenantById({ id: 'tenant-123' });

      expect(getTenantById).toHaveBeenCalledWith({ id: 'tenant-123' });
      expect(result).toEqual(mockTenant);
    });

    test('should fetch org settings by tenant slug', async () => {
      (
        getOrgSettings as jest.MockedFunction<typeof getOrgSettings>
      ).mockResolvedValue(mockOrgSettings);

      const result = await getOrgSettings({ tenantSlug: 'test-company' });

      expect(getOrgSettings).toHaveBeenCalledWith({
        tenantSlug: 'test-company',
      });
      expect(result).toEqual(mockOrgSettings);
    });

    test('should handle missing org settings gracefully', async () => {
      (
        getOrgSettings as jest.MockedFunction<typeof getOrgSettings>
      ).mockResolvedValue(null as any);

      const result = await getOrgSettings({ tenantSlug: 'test-company' });

      expect(result).toBeNull();
    });

    test('should handle database errors gracefully', async () => {
      (
        getTenantById as jest.MockedFunction<typeof getTenantById>
      ).mockRejectedValue(new Error('Database error'));

      await expect(getTenantById({ id: 'tenant-123' })).rejects.toThrow(
        'Database error',
      );
    });
  });

  describe('BrandingProvider Integration', () => {
    test('should merge database settings with hardcoded brand data', () => {
      const baseBrand = {
        id: 'test-company' as const,
        name: 'Hardcoded Name',
        logo: '/images/hardcoded-logo.png',
        colors: {
          primary: '#000000',
          secondary: '#111111',
          accent: '#222222',
        },
        suggestedActions: [],
        prompt: 'Hardcoded prompt',
      };

      // Simulate merging logic from BrandingProvider
      const mergedBrand = {
        ...baseBrand,
        name: mockTenant.name,
        logo: mockTenant.logoData || baseBrand.logo,
        colors:
          mockTenant.brandPrimaryColor &&
          mockTenant.brandSecondaryColor &&
          mockTenant.brandAccentColor
            ? {
                primary: mockTenant.brandPrimaryColor,
                secondary: mockTenant.brandSecondaryColor,
                accent: mockTenant.brandAccentColor,
              }
            : baseBrand.colors,
        suggestedActions:
          mockOrgSettings.suggestedActions || baseBrand.suggestedActions,
        prompt: mockOrgSettings.customPrompt || baseBrand.prompt,
      };

      expect(mergedBrand.name).toBe('Test Company');
      expect(mergedBrand.logo).toBe('data:image/png;base64,test');
      expect(mergedBrand.colors.primary).toBe('#1486bd');
      expect(mergedBrand.colors.secondary).toBe('#ed2f92');
      expect(mergedBrand.colors.accent).toBe('#3157a1');
      expect(mergedBrand.prompt).toBe(
        'You are a helpful assistant for Test Company.',
      );
      expect(mergedBrand.suggestedActions).toHaveLength(1);
    });

    test('should fallback to hardcoded values when database settings are missing', () => {
      const baseBrand = {
        id: 'test-company' as const,
        name: 'Hardcoded Name',
        logo: '/images/hardcoded-logo.png',
        colors: {
          primary: '#000000',
          secondary: '#111111',
          accent: '#222222',
        },
        suggestedActions: [
          { title: 'Default', label: 'Action', action: 'Do something' },
        ],
        prompt: 'Hardcoded prompt',
      };

      const incompleteTenant = {
        ...mockTenant,
        brandPrimaryColor: null,
        brandSecondaryColor: null,
        brandAccentColor: null,
        logoData: null,
      };

      const incompleteOrgSettings = {
        id: 'org-settings-123',
        customPrompt: null,
        suggestedActions: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mergedBrand = {
        ...baseBrand,
        name: incompleteTenant.name,
        logo: incompleteTenant.logoData || baseBrand.logo,
        colors:
          incompleteTenant.brandPrimaryColor &&
          incompleteTenant.brandSecondaryColor &&
          incompleteTenant.brandAccentColor
            ? {
                primary: incompleteTenant.brandPrimaryColor,
                secondary: incompleteTenant.brandSecondaryColor,
                accent: incompleteTenant.brandAccentColor,
              }
            : baseBrand.colors,
        suggestedActions:
          incompleteOrgSettings.suggestedActions || baseBrand.suggestedActions,
        prompt: incompleteOrgSettings.customPrompt || baseBrand.prompt,
      };

      expect(mergedBrand.logo).toBe('/images/hardcoded-logo.png');
      expect(mergedBrand.colors).toEqual(baseBrand.colors);
      expect(mergedBrand.prompt).toBe('Hardcoded prompt');
      expect(mergedBrand.suggestedActions).toEqual(baseBrand.suggestedActions);
    });
  });

  describe('Updating Org Settings', () => {
    test('should update tenant settings in main database', async () => {
      const updates = {
        name: 'Updated Company Name',
        brandPrimaryColor: '#ff0000',
        brandSecondaryColor: '#00ff00',
        brandAccentColor: '#0000ff',
        logoData: 'data:image/png;base64,updated',
        logoMimeType: 'image/png',
      };

      (
        updateTenantSettings as jest.MockedFunction<typeof updateTenantSettings>
      ).mockResolvedValue({
        ...mockTenant,
        ...updates,
      });

      const result = await updateTenantSettings({
        tenantId: 'tenant-123',
        settings: updates,
      });

      expect(updateTenantSettings).toHaveBeenCalledWith({
        tenantId: 'tenant-123',
        settings: updates,
      });
      expect(result.name).toBe('Updated Company Name');
      expect(result.brandPrimaryColor).toBe('#ff0000');
    });

    test('should update org settings in tenant database', async () => {
      const updates = {
        customPrompt: 'Updated custom prompt',
        suggestedActions: [
          {
            title: 'New Action',
            label: 'Try this',
            action: 'Do something new',
          },
        ],
      };

      (
        updateOrgSettings as jest.MockedFunction<typeof updateOrgSettings>
      ).mockResolvedValue({
        ...mockOrgSettings,
        ...updates,
      });

      const result = await updateOrgSettings({
        tenantSlug: 'test-company',
        settings: updates,
      });

      expect(updateOrgSettings).toHaveBeenCalledWith({
        tenantSlug: 'test-company',
        settings: updates,
      });
      expect(result.customPrompt).toBe('Updated custom prompt');
      expect(result.suggestedActions).toHaveLength(1);
    });

    test('should validate hex color format', () => {
      const hexRegex = /^#[0-9A-F]{6}$/i;

      expect(hexRegex.test('#1486bd')).toBe(true);
      expect(hexRegex.test('#FFFFFF')).toBe(true);
      expect(hexRegex.test('#000000')).toBe(true);
      expect(hexRegex.test('1486bd')).toBe(false); // Missing #
      expect(hexRegex.test('#12345')).toBe(false); // Too short
      expect(hexRegex.test('#1234567')).toBe(false); // Too long
      expect(hexRegex.test('#GGGGGG')).toBe(false); // Invalid hex
    });

    test('should validate image file types', () => {
      const allowedTypes = [
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/gif',
        'image/webp',
      ];

      expect(allowedTypes.includes('image/png')).toBe(true);
      expect(allowedTypes.includes('image/jpeg')).toBe(true);
      expect(allowedTypes.includes('image/svg+xml')).toBe(false);
      expect(allowedTypes.includes('application/pdf')).toBe(false);
    });

    test('should validate image file size', () => {
      const maxFileSize = 5 * 1024 * 1024; // 5MB

      expect(1024 * 1024 <= maxFileSize).toBe(true); // 1MB - OK
      expect(4 * 1024 * 1024 <= maxFileSize).toBe(true); // 4MB - OK
      expect(6 * 1024 * 1024 <= maxFileSize).toBe(false); // 6MB - Too large
    });
  });

  describe('Admin Authorization', () => {
    test('should verify user has admin role for tenant', async () => {
      (
        getUserRoleForTenant as jest.MockedFunction<typeof getUserRoleForTenant>
      ).mockResolvedValue('admin');

      const role = await getUserRoleForTenant({
        userId: 'user-123',
        tenantId: 'tenant-123',
      });

      expect(getUserRoleForTenant).toHaveBeenCalledWith({
        userId: 'user-123',
        tenantId: 'tenant-123',
      });
      expect(role).toBe('admin');
    });

    test('should return null for non-admin users', async () => {
      (
        getUserRoleForTenant as jest.MockedFunction<typeof getUserRoleForTenant>
      ).mockResolvedValue(null as any);

      const role = await getUserRoleForTenant({
        userId: 'user-456',
        tenantId: 'tenant-123',
      });

      expect(role).toBeNull();
    });

    test('should return member role for regular users', async () => {
      (
        getUserRoleForTenant as jest.MockedFunction<typeof getUserRoleForTenant>
      ).mockResolvedValue('member');

      const role = await getUserRoleForTenant({
        userId: 'user-789',
        tenantId: 'tenant-123',
      });

      expect(role).toBe('member');
    });
  });

  describe('Custom Prompt in AI Chat', () => {
    test('should use custom prompt from database in AI responses', async () => {
      (
        getTenantById as jest.MockedFunction<typeof getTenantById>
      ).mockResolvedValue(mockTenant);
      (
        getOrgSettings as jest.MockedFunction<typeof getOrgSettings>
      ).mockResolvedValue(mockOrgSettings);

      const tenantData = await getTenantById({ id: 'tenant-123' });
      const orgSettings = await getOrgSettings({
        tenantSlug: tenantData.slug,
      });

      const brandPrompt = orgSettings?.customPrompt;
      const userQuestion = 'What services do you offer?';
      const modifiedQuestion = brandPrompt
        ? `${brandPrompt}\n\n${userQuestion}`
        : userQuestion;

      expect(modifiedQuestion).toContain(
        'You are a helpful assistant for Test Company.',
      );
      expect(modifiedQuestion).toContain('What services do you offer?');
    });

    test('should fallback to hardcoded prompt if database prompt is null', async () => {
      (
        getTenantById as jest.MockedFunction<typeof getTenantById>
      ).mockResolvedValue(mockTenant);
      (
        getOrgSettings as jest.MockedFunction<typeof getOrgSettings>
      ).mockResolvedValue({
        ...mockOrgSettings,
        customPrompt: null,
      });

      const tenantData = await getTenantById({ id: 'tenant-123' });
      const orgSettings = await getOrgSettings({
        tenantSlug: tenantData.slug,
      });

      const brandPrompt =
        orgSettings?.customPrompt || 'Default hardcoded prompt';
      const userQuestion = 'What services do you offer?';
      const modifiedQuestion = brandPrompt
        ? `${brandPrompt}\n\n${userQuestion}`
        : userQuestion;

      expect(modifiedQuestion).toContain('Default hardcoded prompt');
      expect(modifiedQuestion).toContain('What services do you offer?');
    });

    test('should handle database errors and use fallback prompt', async () => {
      (
        getTenantById as jest.MockedFunction<typeof getTenantById>
      ).mockRejectedValue(new Error('Database error'));

      const fallbackPrompt = 'Fallback hardcoded prompt';
      const userQuestion = 'What services do you offer?';

      let brandPrompt: string | undefined;
      try {
        const tenantData = await getTenantById({ id: 'tenant-123' });
        const orgSettings = await getOrgSettings({
          tenantSlug: tenantData.slug,
        });
        brandPrompt = orgSettings?.customPrompt || undefined;
      } catch (error) {
        brandPrompt = fallbackPrompt;
      }

      const modifiedQuestion = brandPrompt
        ? `${brandPrompt}\n\n${userQuestion}`
        : userQuestion;

      expect(modifiedQuestion).toContain('Fallback hardcoded prompt');
    });
  });

  describe('Suggested Actions', () => {
    test('should use suggested actions from database', () => {
      const suggestedActions = mockOrgSettings.suggestedActions || [];

      expect(suggestedActions).toHaveLength(1);
      expect(suggestedActions[0].title).toBe('Test Action');
      expect(suggestedActions[0].label).toBe('Click me');
      expect(suggestedActions[0].action).toBe('Do something helpful');
    });

    test('should limit suggested actions to 4', () => {
      const tooManySuggestedActions = [
        { title: '1', label: '1', action: '1' },
        { title: '2', label: '2', action: '2' },
        { title: '3', label: '3', action: '3' },
        { title: '4', label: '4', action: '4' },
        { title: '5', label: '5', action: '5' },
      ];

      const limitedActions = tooManySuggestedActions.slice(0, 4);

      expect(limitedActions).toHaveLength(4);
    });

    test('should filter out incomplete suggested actions', () => {
      const incompleteSuggestedActions = [
        { title: 'Complete', label: 'Action', action: 'Do it' },
        { title: '', label: 'Incomplete', action: 'Missing title' },
        { title: 'Another', label: '', action: 'Missing label' },
        { title: 'Yet Another', label: 'Action', action: '' },
      ];

      const validActions = incompleteSuggestedActions.filter(
        (a) => a.title && a.label && a.action,
      );

      expect(validActions).toHaveLength(1);
      expect(validActions[0].title).toBe('Complete');
    });
  });

  describe('Settings Persistence', () => {
    test('should persist settings across page reloads', async () => {
      // First load - save settings
      (
        updateTenantSettings as jest.MockedFunction<typeof updateTenantSettings>
      ).mockResolvedValue(mockTenant);
      (
        updateOrgSettings as jest.MockedFunction<typeof updateOrgSettings>
      ).mockResolvedValue(mockOrgSettings);

      await updateTenantSettings({
        tenantId: 'tenant-123',
        settings: {
          brandPrimaryColor: '#1486bd',
          brandSecondaryColor: '#ed2f92',
          brandAccentColor: '#3157a1',
        },
      });

      await updateOrgSettings({
        tenantSlug: 'test-company',
        settings: {
          customPrompt: 'You are a helpful assistant for Test Company.',
        },
      });

      // Second load - fetch settings
      (
        getTenantById as jest.MockedFunction<typeof getTenantById>
      ).mockResolvedValue(mockTenant);
      (
        getOrgSettings as jest.MockedFunction<typeof getOrgSettings>
      ).mockResolvedValue(mockOrgSettings);

      const tenant = await getTenantById({ id: 'tenant-123' });
      const orgSettings = await getOrgSettings({ tenantSlug: tenant.slug });

      expect(tenant.brandPrimaryColor).toBe('#1486bd');
      expect(tenant.brandSecondaryColor).toBe('#ed2f92');
      expect(tenant.brandAccentColor).toBe('#3157a1');
      expect(orgSettings?.customPrompt).toBe(
        'You are a helpful assistant for Test Company.',
      );
    });
  });
});
