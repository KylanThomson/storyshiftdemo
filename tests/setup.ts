import '@testing-library/jest-dom';
import { TextEncoder, TextDecoder } from 'node:util';
import React from 'react';

// Make React globally available for JSX
global.React = React;

// Polyfill for TextEncoder/TextDecoder
global.TextEncoder = TextEncoder as any;
global.TextDecoder = TextDecoder as any;

// Polyfill for TransformStream
global.TransformStream = class TransformStream {
  readable: any;
  writable: any;
  constructor() {
    this.readable = {};
    this.writable = {};
  }
} as any;

// Extend Jest matchers
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeInTheDocument(): R;
      toHaveAttribute(attr: string, value?: string): R;
      toHaveClass(className: string): R;
    }
  }
}

// Mock Next.js globals
global.Request = class Request {
  constructor(
    public url: string,
    public init?: RequestInit,
  ) {}
} as any;

global.Response = class Response {
  constructor(
    public body?: any,
    public init?: ResponseInit,
  ) {}
  static json(data: any) {
    return new Response(JSON.stringify(data), {
      headers: { 'Content-Type': 'application/json' },
    });
  }
  static redirect(url: string, status?: number) {
    return new Response(null, {
      status: status || 302,
      headers: { Location: url },
    });
  }
} as any;

global.Headers = class Headers {
  private headers: Map<string, string> = new Map();
  set(name: string, value: string) {
    this.headers.set(name.toLowerCase(), value);
  }
  get(name: string) {
    return this.headers.get(name.toLowerCase()) || null;
  }
  has(name: string) {
    return this.headers.has(name.toLowerCase());
  }
} as any;

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
  }),
  redirect: jest.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

// Mock next/server
jest.mock('next/server', () => ({
  NextRequest: class NextRequest {
    constructor(
      public url: string,
      public init?: RequestInit,
    ) {}
    cookies = {
      get: jest.fn(),
      set: jest.fn(),
      delete: jest.fn(),
    };
    headers = new Map();
    nextUrl = {
      pathname: '/',
      searchParams: new URLSearchParams(),
    };
  },
  NextResponse: class NextResponse {
    public status: number;
    public headers: Map<string, string>;
    public body: any;

    constructor(
      body?: any,
      init?: ResponseInit & { status?: number; headers?: any },
    ) {
      this.body = body;
      this.status = init?.status || 200;
      this.headers = new Map();

      if (init?.headers) {
        if (init.headers instanceof Map) {
          this.headers = init.headers;
        } else if (typeof init.headers === 'object') {
          Object.entries(init.headers).forEach(([key, value]) => {
            this.headers.set(key.toLowerCase(), value as string);
          });
        }
      }
    }

    static json(data: any, init?: ResponseInit & { status?: number }) {
      return new NextResponse(JSON.stringify(data), {
        ...init,
        status: init?.status || 200,
        headers: {
          'content-type': 'application/json',
          ...(init?.headers || {}),
        },
      });
    }

    static redirect(url: string, status?: number) {
      return new NextResponse(null, {
        status: status || 307,
        headers: { location: url },
      });
    }

    static next() {
      return new NextResponse(null, { status: 200 });
    }

    async text() {
      return this.body || '';
    }
  },
}));

// Mock next-auth/react
jest.mock('next-auth/react', () => ({
  __esModule: true,
  signIn: jest.fn(),
  signOut: jest.fn(),
  useSession: jest.fn(() => ({
    data: null,
    status: 'unauthenticated',
  })),
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock next-auth/jwt
jest.mock('next-auth/jwt', () => ({
  getToken: jest.fn(),
}));

// Mock bcrypt-ts
jest.mock('bcrypt-ts', () => ({
  __esModule: true,
  compare: jest.fn(),
  hash: jest.fn(),
  genSalt: jest.fn(),
  compareSync: jest.fn(),
  hashSync: jest.fn(() => '$2a$10$mockedhashvalue'),
  genSaltSync: jest.fn(() => '$2a$10$mockSalt'),
}));

// Set up environment variables for tests
process.env.AUTH_SECRET = 'test-secret-key-for-unit-tests-only';

// Mock nanoid
jest.mock('nanoid', () => ({
  nanoid: jest.fn(() => 'test-id-123'),
}));

// Mock react-markdown and related packages
jest.mock('react-markdown', () => {
  return ({ children }: { children: string }) =>
    React.createElement('div', null, children);
});

jest.mock('remark-gfm', () => () => {});

// Mock server-only
jest.mock('server-only', () => ({}));

// Mock SWR
jest.mock('swr', () => ({
  __esModule: true,
  default: jest.fn(() => ({ data: {}, error: null, isLoading: false })),
  useSWR: jest.fn(() => ({ data: {}, error: null, isLoading: false })),
  useSWRConfig: () => ({
    mutate: jest.fn(),
  }),
}));
