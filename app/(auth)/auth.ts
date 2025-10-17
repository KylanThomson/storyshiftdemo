import { compare } from 'bcrypt-ts';
import NextAuth, { type DefaultSession } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Okta from 'next-auth/providers/okta';
import Auth0 from 'next-auth/providers/auth0';
import {
  createGuestUser,
  getUser,
  getOrCreateOAuthUser,
  getUserTenants,
} from '@/lib/db/queries';
import { authConfig } from './auth.config';
import { DUMMY_PASSWORD } from '@/lib/constants';
import type { DefaultJWT } from 'next-auth/jwt';

export type UserType = 'guest' | 'regular';

declare module 'next-auth' {
  interface Session extends DefaultSession {
    user: {
      id: string;
      type: UserType;
      activeTenantId?: string;
      activeTenantSlug?: string;
      tenantIds?: string[];
      appMetadata?: Record<string, unknown>;
      userMetadata?: Record<string, unknown>;
    } & DefaultSession['user'];
  }

  interface User {
    id?: string;
    email?: string | null;
    type: UserType;
    activeTenantId?: string;
    activeTenantSlug?: string;
    tenantIds?: string[];
    appMetadata?: Record<string, unknown>;
    userMetadata?: Record<string, unknown>;
  }
}

declare module 'next-auth/jwt' {
  interface JWT extends DefaultJWT {
    id: string;
    type: UserType;
    appMetadata?: Record<string, unknown>;
    userMetadata?: Record<string, unknown>;
  }
}

const providers = [];

// Add Credentials provider
providers.push(
  Credentials({
    credentials: {},
    async authorize({ email, password }: any) {
      const users = await getUser(email);

      if (users.length === 0) {
        await compare(password, DUMMY_PASSWORD);
        return null;
      }

      const [user] = users;

      if (!user.password) {
        await compare(password, DUMMY_PASSWORD);
        return null;
      }

      const passwordsMatch = await compare(password, user.password);

      if (!passwordsMatch) return null;

      return {
        id: user.id,
        email: user.email,
        type: 'regular' as UserType,
        appMetadata: user.appMetadata as Record<string, unknown> | undefined,
        userMetadata: user.userMetadata as Record<string, unknown> | undefined,
      };
    },
  }),
);

// Add Guest credentials provider
providers.push(
  Credentials({
    id: 'guest',
    credentials: {},
    async authorize() {
      const [guestUser] = await createGuestUser();
      return {
        id: guestUser.id,
        email: guestUser.email,
        type: 'guest' as UserType,
      };
    },
  }),
);

// Add Okta provider if configured
if (
  process.env.AUTH_USE_OKTA === 'true' &&
  process.env.AUTH_OKTA_ID &&
  process.env.AUTH_OKTA_SECRET
) {
  providers.push(
    Okta({
      clientId: process.env.AUTH_OKTA_ID,
      clientSecret: process.env.AUTH_OKTA_SECRET,
      issuer: process.env.AUTH_OKTA_ISSUER,
    }),
  );
}

// Add Auth0 provider if configured
if (
  process.env.AUTH_USE_AUTH0 === 'true' &&
  process.env.AUTH_AUTH0_ID &&
  process.env.AUTH_AUTH0_SECRET
) {
  providers.push(
    Auth0({
      clientId: process.env.AUTH_AUTH0_ID,
      clientSecret: process.env.AUTH_AUTH0_SECRET,
      issuer: process.env.AUTH_AUTH0_ISSUER,
      authorization: {
        params: {
          scope: 'openid profile email',
        },
      },
      profile: async (profile) => {
        return {
          id: profile.sub,
          email: profile.email,
          name: profile.name,
          image: profile.picture,
          type: 'regular' as UserType,
        };
      },
    }),
  );
}

export const {
  handlers: { GET, POST },
  auth,
  signIn,
  signOut,
} = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  providers,
  callbacks: {
    async signIn({ user, account, profile }) {
      // Handle OAuth sign-ins
      if (account?.provider === 'okta' || account?.provider === 'auth0') {
        if (!user.email) {
          return false;
        }

        const oauthUser = await getOrCreateOAuthUser({
          email: user.email,
          oauthProvider: account.provider as 'okta' | 'auth0',
          oauthId: account.providerAccountId,
          name: user.name || undefined,
          appMetadata: (profile as any)?.app_metadata,
          userMetadata: (profile as any)?.user_metadata,
        });

        user.id = oauthUser.id;
        user.appMetadata = oauthUser.appMetadata as
          | Record<string, unknown>
          | undefined;
        user.userMetadata = oauthUser.userMetadata as
          | Record<string, unknown>
          | undefined;
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id as string;
        token.type = user.type || 'regular';
        token.appMetadata = user.appMetadata;
        token.userMetadata = user.userMetadata;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.type = token.type;
        session.user.appMetadata = token.appMetadata;
        session.user.userMetadata = token.userMetadata;

        // Load user's tenants
        if (token.type === 'regular') {
          try {
            const userTenants = await getUserTenants(token.id);

            if (userTenants.length > 0) {
              // Check for tenant cookie first (set by tenant switch API)
              const { cookies } = await import('next/headers');
              const cookieStore = await cookies();
              const currentTenantCookie = cookieStore.get('currentTenantSlug');

              let activeTenant: (typeof userTenants)[0] | undefined;

              if (currentTenantCookie?.value) {
                // Use tenant from cookie if it exists and user has access
                activeTenant = userTenants.find(
                  (t) => t.tenantSlug === currentTenantCookie.value,
                );
              }

              if (!activeTenant) {
                // Fallback: Prioritize branded tenants with dedicated databases
                const brandedTenants = ['usi', 'osaic', 'letsgobegreat'];
                const priorityTenant = userTenants.find((t) =>
                  brandedTenants.includes(t.tenantSlug),
                );

                // Use priority tenant if found, otherwise first tenant
                activeTenant = priorityTenant || userTenants[0];
              }

              if (activeTenant) {
                session.user.activeTenantId = activeTenant.tenantId;
                session.user.activeTenantSlug = activeTenant.tenantSlug;
                session.user.tenantIds = userTenants.map((t) => t.tenantId);
              }
            }
          } catch (error) {
            console.error('Failed to load user tenants:', error);
          }
        }
      }

      return session;
    },
  },
});
