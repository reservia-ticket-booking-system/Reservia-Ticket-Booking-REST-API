import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { ServerResponse } from 'http';
import { resolve } from 'path';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { AppValidationPipe } from './common/pipes/app-validation.pipe.js';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';
import { TimingInterceptor } from './common/interceptors/timing.interceptor.js';

export function setupApp(app: NestExpressApplication): void {
  const config = app.get(ConfigService);

  app.set('trust proxy', Number(config.get('TRUST_PROXY') ?? 0));

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'validator.swagger.io'],
        },
      },
    }),
  );

  app.useStaticAssets(resolve(config.get<string>('UPLOAD_DIR', 'uploads')), {
    prefix: '/uploads/',
    index: false,
    redirect: false,
    immutable: true,
    maxAge: '365d',
    setHeaders: (res: ServerResponse) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  });

  app.use(cookieParser());

  const corsOrigins = (config.get<string>('CORS_ORIGINS') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    exposedHeaders: ['X-Request-Id', 'Retry-After'],
  });

  app.useGlobalPipes(new AppValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(
    new TimingInterceptor(),
    new ResponseInterceptor(app.get(Reflector)),
  );
}
