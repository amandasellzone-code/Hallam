import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { randomBytes, createHash } from 'crypto';
import { join } from 'path';
import { requestQuotaKey } from './request-quota';
import { CORS_ALLOWED_HEADERS } from './common/cors';
import { AppModule } from './app.module';

const isUnsafeMethod = (method: string) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
const csrfCookieName = 'mf_csrf';
const csrfHeaderName = 'x-csrf-token';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const configService = app.get(ConfigService);
  const isProduction = configService.get<string>('NODE_ENV') === 'production';

  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // CORS must run before body parsing, rate limiting, and auth middleware so
  // browser clients always receive CORS headers, including on validation errors.
  const configuredFrontendUrl = configService.get<string>('FRONTEND_URL');
  const allowedOrigins = [
    configuredFrontendUrl,
    'https://www.hallam.services',
    'https://hallam.services',
    'https://www.marketflowing.com',
    'https://marketflowing.com',
    'https://marketflow-bay.vercel.app',
    'https://localhost',
    'capacitor://localhost',
    'ionic://localhost',
    'http://localhost:3000',
    'http://localhost:5173',
  ].filter(Boolean) as string[];

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked: ${origin}`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    // Every custom header sent by the clients must be listed here, otherwise the
    // browser blocks the request during the CORS preflight and the app only
    // sees a generic "Failed to fetch" (which is what broke the token refresh).
    allowedHeaders: CORS_ALLOWED_HEADERS,
  });

  // Security
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(cookieParser());
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ limit: '15mb', extended: true }));
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));
  // Login has its own strict limiter and must not share the browsing quota.
  app.use('/auth/login', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 100, skipSuccessfulRequests: true,
    standardHeaders: true, legacyHeaders: false,
  }));
  app.use('/auth/login', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true,
    keyGenerator: (req) => {
      const identity = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      return `${req.ip}:${createHash('sha256').update(identity).digest('hex')}`;
    },
    standardHeaders: true, legacyHeaders: false,
  }));
  app.use('/training-auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }));
  app.use(['/forms/candidate-rater/training-access', '/forms/candidate-rater/status'], rateLimit({
    windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  }));
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    keyGenerator: requestQuotaKey(configService.get<string>('JWT_SECRET') || ''),
    skip: (req) => /^(?:\/auth\/login|\/training-auth\/login)\/?$/i.test(req.path),
    standardHeaders: true,
    legacyHeaders: false,
  }));
  app.use('/auth/register', rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }));
  app.use('/careers/jobs', rateLimit({
    windowMs: 60 * 60 * 1000, limit: 10,
    skip: (req) => req.method !== 'POST', standardHeaders: true, legacyHeaders: false,
  }));
  app.use('/auth/password-reset/request', rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false }));

  app.use((req, res, next) => {
    let token = req.cookies?.[csrfCookieName];
    if (!token) {
      token = randomBytes(32).toString('hex');
      res.cookie(csrfCookieName, token, {
        httpOnly: false,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        path: '/',
      });
    }

    if (req.method === 'GET' && req.path === '/csrf-token') {
      res.json({ csrfToken: token });
      return;
    }

    const publicUnsafePaths = [
      '/auth/login',
      '/auth/register',
      '/training-auth/login',
      // The clients renew their session without a CSRF header (they authenticate
      // with the refresh token carried by the request), so these two routes must
      // stay exempt: a cross-site caller cannot read the response anyway because
      // CORS rejects unknown origins.
      '/auth/refresh',
      '/auth/logout',
      '/auth/password-reset/request',
      '/auth/password-change/confirm',
      '/receipts/receiptlab/login',
      '/receipts/receiptlab/register',
    ];
    const hasBearerAuth = Boolean(req.headers.authorization?.startsWith('Bearer '));
    const shouldValidateCsrf = isUnsafeMethod(req.method) && !publicUnsafePaths.includes(req.path) && !hasBearerAuth;

    if (shouldValidateCsrf && req.headers[csrfHeaderName] !== token) {
      res.status(403).json({ statusCode: 403, message: 'Invalid CSRF token' });
      return;
    }

    next();
  });

  // Validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: false,
  }));

  const port = configService.get('PORT') || 3001;
  await app.listen(port);
  console.log(`Marketflow API running on port ${port}`);
}
bootstrap();
