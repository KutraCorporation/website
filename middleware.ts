import {NextRequest, NextResponse} from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';

import {routing} from './app/i18n/i18n';

const intlMiddleware = createIntlMiddleware(routing);

// Gerçek üretim domainlerini buraya ekle.
const allowedOrigins = new Set([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  // 'https://apeironhq.com',
  // 'https://www.apeironhq.com',
]);

const corsOptions = {
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimits = new Map<string, RateLimitEntry>();

const defaultConfig: RateLimitConfig = {
  windowMs: 60 * 1000,
  maxRequests: 100,
};

const aggressiveConfig: RateLimitConfig = {
  windowMs: 60 * 1000,
  maxRequests: 10,
};

const AGGRESSIVE_ROUTES = [
  '/api/auth/login',
  '/api/auth/logout',
  '/api/checkout',
];

let lastCleanTime = Date.now();

function getClientIp(request: NextRequest): string {
  // Cloudflare arkasında çalışıyorsan öncelikli IP başlığı.
  const cloudflareIp = request.headers.get('cf-connecting-ip');
  if (cloudflareIp) return cloudflareIp;

  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp;

  // x-forwarded-for, güvenilir proxy tarafından doğrulanmıyorsa
  // istemci tarafından taklit edilebilir. Bu nedenle fallback olarak
  // kullanılmıyor.
  return 'unknown';
}

function isAggressiveRoute(pathname: string): boolean {
  return AGGRESSIVE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function cleanOldEntriesLazy(): void {
  const now = Date.now();

  if (now - lastCleanTime < 60 * 1000) return;

  for (const [key, value] of rateLimits.entries()) {
    if (now >= value.resetTime) {
      rateLimits.delete(key);
    }
  }

  lastCleanTime = now;
}

function getRateLimitConfig(pathname: string): RateLimitConfig {
  return isAggressiveRoute(pathname)
    ? aggressiveConfig
    : defaultConfig;
}

function applyRateLimiting(
  request: NextRequest
): {
  response: NextResponse | null;
  headers: Headers;
} {
  const pathname = request.nextUrl.pathname;
  const config = getRateLimitConfig(pathname);
  const clientIp = getClientIp(request);

  cleanOldEntriesLazy();

  const key = `${clientIp}:${request.method}:${pathname}`;
  const now = Date.now();

  let entry = rateLimits.get(key);

  if (!entry || now >= entry.resetTime) {
    entry = {
      count: 0,
      resetTime: now + config.windowMs,
    };
  }

  entry.count += 1;
  rateLimits.set(key, entry);

  const remaining = Math.max(0, config.maxRequests - entry.count);
  const retryAfter = Math.max(
    1,
    Math.ceil((entry.resetTime - now) / 1000)
  );

  const headers = new Headers({
    'X-RateLimit-Limit': config.maxRequests.toString(),
    'X-RateLimit-Remaining': remaining.toString(),
    'X-RateLimit-Reset': Math.ceil(entry.resetTime / 1000).toString(),
  });

  if (entry.count > config.maxRequests) {
    headers.set('Retry-After', retryAfter.toString());

    return {
      response: NextResponse.json(
        {
          error: 'Too many requests',
          retryAfter,
        },
        {
          status: 429,
          headers,
        }
      ),
      headers,
    };
  }

  return {
    response: null,
    headers,
  };
}

function applyCors(
  response: NextResponse,
  request: NextRequest
): NextResponse {
  const origin = request.headers.get('origin');

  if (!origin) return response;

  if (allowedOrigins.has(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Vary', 'Origin');

    for (const [key, value] of Object.entries(corsOptions)) {
      response.headers.set(key, value);
    }
  }

  return response;
}

function applySecurityHeaders(
  response: NextResponse,
  request: NextRequest
): NextResponse {
  const securityHeaders: Record<string, string> = {
    'X-DNS-Prefetch-Control': 'on',
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy':
      'camera=(), microphone=(), geolocation=()',
  };

  for (const [key, value] of Object.entries(securityHeaders)) {
    response.headers.set(key, value);
  }

  // HSTS yalnızca HTTPS bağlantılarında gönderilir.
  if (request.nextUrl.protocol === 'https:') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
  }

  return response;
}

function finalizeResponse(
  response: NextResponse,
  request: NextRequest,
  isApiRoute: boolean
): NextResponse {
  if (isApiRoute) {
    applyCors(response, request);
  }

  return applySecurityHeaders(response, request);
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isApiRoute = pathname.startsWith('/api/');

  // Well-known uç noktalarını next-intl yönlendirmesinden hariç tut.
  if (pathname.startsWith('/.well-known/')) {
    const response = NextResponse.next();
    return applySecurityHeaders(response, request);
  }

  // İstek header'larını downstream uygulamaya aktar.
  const requestHeaders = new Headers(request.headers);

  // İstemcinin gönderdiği olası sahte değeri üzerine yazar.
  requestHeaders.set('x-current-path', pathname);

  // API CORS preflight: rate limit sayacına dahil edilmez.
  if (isApiRoute && request.method === 'OPTIONS') {
    const origin = request.headers.get('origin') ?? '';

    if (!allowedOrigins.has(origin)) {
      const response = NextResponse.json(
        {error: 'Origin not allowed'},
        {status: 403}
      );

      return finalizeResponse(response, request, true);
    }

    const response = new NextResponse(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': corsOptions[
          'Access-Control-Allow-Methods'
          ],
        'Access-Control-Allow-Headers': corsOptions[
          'Access-Control-Allow-Headers'
          ],
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      },
    });

    return finalizeResponse(response, request, true);
  }

  // API rate limiting.
  if (isApiRoute) {
    const rateLimit = applyRateLimiting(request);

    if (rateLimit.response) {
      return finalizeResponse(
        rateLimit.response,
        request,
        true
      );
    }

    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

    for (const [key, value] of rateLimit.headers.entries()) {
      response.headers.set(key, value);
    }

    return finalizeResponse(response, request, true);
  }

  // next-intl middleware'ine güncellenmiş request header'larını aktar.
  const requestWithHeaders = new NextRequest(request, {
    headers: requestHeaders,
  });

  const response = intlMiddleware(requestWithHeaders);

  return finalizeResponse(response, request, false);
}

export const config = {
  matcher: [
    // Normal sayfalar: API ve statik dosyalar hariç.
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.json|.*\\..*).*)',

    // API istekleri.
    '/api/:path*',

    // Well-known yolları.
    '/.well-known/:path*',
  ],
};
