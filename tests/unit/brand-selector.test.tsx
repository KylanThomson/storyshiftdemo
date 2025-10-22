import React from 'react';
import {
  describe,
  test,
  expect,
  jest,
  beforeEach,
  afterEach,
} from '@jest/globals';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrandSelector } from '@/components/brand-selector';
import { BRAND_LIST } from '@/lib/brands';

// Mock fetch for API calls
const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

// Create mocks before jest.mock calls
const mockUseSWR = jest.fn();
const mockUseBranding = jest.fn();
const mockSetBrandById = jest.fn();
const mockMutate = jest.fn();

// Mock SWR
jest.mock('swr', () => ({
  __esModule: true,
  default: jest.fn((...args) => mockUseSWR(...args)),
  useSWRConfig: jest.fn(() => ({ mutate: mockMutate })),
}));

// Mock the branding provider
jest.mock('@/components/branding-provider', () => ({
  useBranding: jest.fn(() => mockUseBranding()),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  })),
}));

describe('BrandSelector', () => {
  beforeEach(() => {
    mockFetch.mockClear();
    mockSetBrandById.mockClear();
    mockMutate.mockClear();

    // Default mock for useBranding
    mockUseBranding.mockReturnValue({
      brandId: 'usi',
      brand: BRAND_LIST.find((b) => b.id === 'usi') || BRAND_LIST[0],
      setBrandById: mockSetBrandById,
      brands: BRAND_LIST,
    });

    // Default mock for useSWR - returns all tenants
    mockUseSWR.mockReturnValue({
      data: {
        tenants: [
          { id: '1', slug: 'usi', name: 'USI', role: 'admin' },
          { id: '2', slug: 'osaic', name: 'Osaic', role: 'admin' },
          {
            id: '3',
            slug: 'letsgobegreat',
            name: "Let's Go Be Great",
            role: 'admin',
          },
          { id: '4', slug: 'asnt', name: 'ASNT', role: 'admin' },
          { id: '5', slug: 'whereoware', name: 'Whereoware', role: 'admin' },
        ],
      },
      error: undefined,
      isLoading: false,
      mutate: mockMutate,
      isValidating: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('renders brand selector button with current brand', () => {
    render(<BrandSelector />);

    const button = screen.getByRole('button');
    expect(button).toBeDefined();
    expect(screen.getByRole('button').textContent).toContain('USI');
  });

  test('displays current brand colors swatches', () => {
    render(<BrandSelector />);

    const button = screen.getByRole('button');
    expect(button.textContent).toContain('USI');
    const swatches = button.querySelectorAll('span[style*="background"]');
    expect(swatches).toHaveLength(3);
  });

  test('opens dropdown menu when clicked', async () => {
    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    expect(screen.getByText('Select Brand')).toBeDefined();
  });

  test('displays accessible brands in dropdown', async () => {
    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    // Check that accessible brands are displayed
    expect(screen.getByText("Let's Go Be Great")).toBeDefined();
    expect(screen.getByText('Osaic')).toBeDefined();
    expect(screen.getByText('ASNT')).toBeDefined();
    expect(screen.getByText('Whereoware')).toBeDefined();
  });

  test('filters brands based on user tenant access', async () => {
    // Mock limited tenant access (only USI and Osaic)
    mockUseSWR.mockReturnValue({
      data: {
        tenants: [
          { id: '1', slug: 'usi', name: 'USI', role: 'admin' },
          { id: '2', slug: 'osaic', name: 'Osaic', role: 'admin' },
        ],
      },
      error: undefined,
      isLoading: false,
      mutate: mockMutate,
      isValidating: false,
    });

    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    // Should show only accessible brands (using getAllByText since brand appears in button too)
    const usiElements = screen.getAllByText('USI');
    expect(usiElements.length).toBeGreaterThan(0);
    const osaicElements = screen.getAllByText('Osaic');
    expect(osaicElements.length).toBeGreaterThan(0);

    // Should NOT show brands user doesn't have access to
    expect(screen.queryByText('ASNT')).toBeNull();
    expect(screen.queryByText('Whereoware')).toBeNull();
  });

  test('displays brand logos in dropdown', async () => {
    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    const logos = screen.getAllByRole('img');
    expect(logos.length).toBeGreaterThan(0);
    expect(logos[0].getAttribute('alt')).toContain('Logo');
  });

  test('displays brand color swatches in dropdown items', async () => {
    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    const menuItems = screen.getAllByRole('menuitemradio');
    expect(menuItems.length).toBeGreaterThan(0);
  });

  test('calls handleBrandChange when brand is selected', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    } as Response);

    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    const osiacBrand = screen.getByText('Osaic');
    await userEvent.click(osiacBrand);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/tenant/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantSlug: 'osaic' }),
      });
      expect(mockSetBrandById).toHaveBeenCalledWith('osaic');
    });
  });

  test('handles API error gracefully', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    const osiacBrand = screen.getByText('Osaic');
    await userEvent.click(osiacBrand);

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to switch tenant:',
        expect.any(Error),
      );
    });

    consoleSpy.mockRestore();
  });

  test('handles non-OK API response gracefully', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    } as Response);

    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    const osiacBrand = screen.getByText('Osaic');
    await userEvent.click(osiacBrand);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalled();
      expect(mockSetBrandById).not.toHaveBeenCalled();
    });
  });

  test('applies custom className prop', () => {
    const customClass = 'custom-brand-selector';
    render(<BrandSelector className={customClass} />);

    const button = screen.getByRole('button');
    expect(button.className).toContain(customClass);
  });

  test('handles loading state for tenant data', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: true,
      mutate: mockMutate,
      isValidating: false,
    });

    render(<BrandSelector />);

    const button = screen.getByRole('button');
    expect(button).toBeDefined();
  });

  test('shows all brands when tenant data not yet loaded', async () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: true,
      mutate: mockMutate,
      isValidating: false,
    });

    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    // Should show all brands when not loaded yet
    const menuItems = screen.getAllByRole('menuitemradio');
    expect(menuItems.length).toBe(BRAND_LIST.length);
  });

  test('handles brand with colors', () => {
    mockUseBranding.mockReturnValue({
      brandId: 'usi',
      brand: {
        ...(BRAND_LIST.find((b) => b.id === 'usi') || BRAND_LIST[0]),
        colors: {
          primary: '#ff0000',
          secondary: '#00ff00',
          accent: '#0000ff',
        },
      },
      setBrandById: mockSetBrandById,
      brands: BRAND_LIST,
    });

    render(<BrandSelector />);

    expect(screen.getByRole('button').textContent).toContain('USI');
  });

  test('handles brand without colors', () => {
    mockUseBranding.mockReturnValue({
      brandId: 'letsgobegreat',
      brand: BRAND_LIST.find((b) => b.id === 'letsgobegreat') || BRAND_LIST[0],
      setBrandById: mockSetBrandById,
      brands: BRAND_LIST,
    });

    render(<BrandSelector />);

    expect(screen.getByRole('button').textContent).toContain(
      "Let's Go Be Great",
    );
  });

  test('only displays whereoware when user has access to it', async () => {
    mockUseSWR.mockReturnValue({
      data: {
        tenants: [
          { id: '5', slug: 'whereoware', name: 'Whereoware', role: 'admin' },
        ],
      },
      error: undefined,
      isLoading: false,
      mutate: mockMutate,
      isValidating: false,
    });

    // Set current brand to whereoware
    mockUseBranding.mockReturnValue({
      brandId: 'whereoware',
      brand: BRAND_LIST.find((b) => b.id === 'whereoware') || BRAND_LIST[0],
      setBrandById: mockSetBrandById,
      brands: BRAND_LIST,
    });

    render(<BrandSelector />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    // Should only show whereoware (using getAllByText since brand appears in button too)
    const whereowareElements = screen.getAllByText('Whereoware');
    expect(whereowareElements.length).toBeGreaterThan(0);

    // Should NOT show other brands
    expect(screen.queryByText('USI')).toBeNull();
    expect(screen.queryByText('Osaic')).toBeNull();
    expect(screen.queryByText('ASNT')).toBeNull();
  });
});
