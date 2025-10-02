import { NextResponse, type NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { guestRegex, isDevelopmentEnvironment } from './lib/constants';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  /*
   * Playwright starts the dev server and requires a 200 status to
   * begin the tests, so this ensures that the tests can start
   */
  if (pathname.startsWith('/ping')) {
    return new Response('pong', { status: 200 });
  }

  if (pathname.startsWith('/api/auth')) {
    return NextResponse.next();
  }

  /*
   * API Key Authentication for service-to-service communication
   * Allows external applications to access API endpoints using a secret key
   */
  if (pathname.startsWith('/api/')) {
    const apiKey = request.headers.get('x-api-key');
    const expectedApiKey = process.env.API_SECRET_KEY;

    console.log('[Middleware] API Key Check:', {
      hasApiKeyHeader: !!apiKey,
      hasEnvVar: !!expectedApiKey,
      apiKeyMatch: apiKey && expectedApiKey && apiKey === expectedApiKey,
      pathname,
      // Show first 10 and last 10 chars to debug without exposing full key
      receivedKeyPreview: apiKey ? `${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 10)}` : 'none',
      expectedKeyPreview: expectedApiKey ? `${expectedApiKey.substring(0, 10)}...${expectedApiKey.substring(expectedApiKey.length - 10)}` : 'none'
    });

    if (apiKey && expectedApiKey && apiKey === expectedApiKey) {
      // Valid API key provided - allow access without session
      console.log('[Middleware] API Key validated - allowing access');
      return NextResponse.next();
    }
    // No valid API key - continue to regular auth flow below
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: !isDevelopmentEnvironment,
  });

  if (!token) {
    const redirectUrl = encodeURIComponent(request.url);

    return NextResponse.redirect(
      new URL(`/api/auth/guest?redirectUrl=${redirectUrl}`, request.url),
    );
  }

  const isGuest = guestRegex.test(token?.email ?? '');

  if (token && !isGuest && ['/login', '/register'].includes(pathname)) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/chat/:id',
    '/api/:path*',
    '/login',
    '/register',

    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
