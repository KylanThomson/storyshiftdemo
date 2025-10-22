import { Toaster } from 'sonner';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import { BrandingProvider } from '@/components/branding-provider';

import './globals.css';
import { SessionProvider } from 'next-auth/react';
import { cookies } from 'next/headers';
// BrandId is now just a string for tenant slug
type BrandId = string;
import { db, tenant } from '@/lib/db/queries';
import { eq } from 'drizzle-orm';
import { getOrgSettings } from '@/lib/db/queries';

export const metadata: Metadata = {
  metadataBase: new URL('https://chat.vercel.ai'),
  title: 'Next.js Chatbot Template',
  description: 'Next.js chatbot template using the AI SDK.',
};

export const viewport = {
  maximumScale: 1, // Disable auto-zoom on mobile Safari
};

const geist = Geist({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-geist',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-geist-mono',
});

const LIGHT_THEME_COLOR = 'hsl(0 0% 100%)';
const DARK_THEME_COLOR = 'hsl(240deg 10% 3.92%)';
const THEME_COLOR_SCRIPT = `\
(function() {
  var html = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  function updateThemeColor() {
    var isDark = html.classList.contains('dark');
    meta.setAttribute('content', isDark ? '${DARK_THEME_COLOR}' : '${LIGHT_THEME_COLOR}');
  }
  var observer = new MutationObserver(updateThemeColor);
  observer.observe(html, { attributes: true, attributeFilter: ['class'] });
  updateThemeColor();
})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieBrand = cookieStore.get('brandId')?.value;
  // No fallback validation needed since brands are now managed via database
  const initialBrandId: BrandId = cookieBrand ?? 'letsgobegreat';

  // Fetch tenant settings from database
  let tenantSettings = null;
  let orgSettings: {
    id: string;
    customPrompt: string | null;
    suggestedActions: Array<{
      title: string;
      label: string;
      action: string;
    }> | null;
    createdAt: Date;
    updatedAt: Date;
  } | null = null;
  if (cookieBrand) {
    try {
      const [tenantData] = await db
        .select()
        .from(tenant)
        .where(eq(tenant.slug, cookieBrand))
        .limit(1);

      if (tenantData) {
        tenantSettings = tenantData;
        // Fetch org settings from tenant database
        try {
          const settings = await getOrgSettings({ tenantSlug: cookieBrand });
          if (settings) {
            orgSettings = {
              id: settings.id,
              customPrompt: settings.customPrompt,
              suggestedActions: settings.suggestedActions as Array<{
                title: string;
                label: string;
                action: string;
              }> | null,
              createdAt: settings.createdAt,
              updatedAt: settings.updatedAt,
            };
          }
        } catch (error) {
          console.error('Failed to fetch org settings:', error);
        }
      }
    } catch (error) {
      console.error('Failed to fetch tenant settings:', error);
    }
  }
  return (
    <html
      lang="en"
      // `next-themes` injects an extra classname to the body element to avoid
      // visual flicker before hydration. Hence the `suppressHydrationWarning`
      // prop is necessary to avoid the React hydration mismatch warning.
      // https://github.com/pacocoursey/next-themes?tab=readme-ov-file#with-app
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable} theme-cyberpunk`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: THEME_COLOR_SCRIPT,
          }}
        />
      </head>
      <body className="antialiased bg-cyber-grid min-h-screen">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <BrandingProvider
            initialBrandId={initialBrandId}
            tenantSettings={tenantSettings}
            orgSettings={orgSettings}
          >
            <Toaster position="top-center" />
            <SessionProvider>{children}</SessionProvider>
          </BrandingProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
