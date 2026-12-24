import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule, getSchemaPath } from '@nestjs/swagger';
import { ErrorResponse } from './common/responses/error.response.js';

export function setupSwagger(app: INestApplication): void {
  const config = app.get(ConfigService);
  const isOn =
    config.get<boolean>('SWAGGER_ENABLED') ??
    config.get<string>('NODE_ENV') !== 'production';
  if (!isOn) {
    return;
  }

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Reservia API')
    .setDescription('Ticket booking REST API')
    .setVersion('1.0')
    .addBearerAuth()
    .addSecurityRequirements('bearer')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig, {
    extraModels: [ErrorResponse],
  });
  const error = {
    description: 'Error',
    content: {
      'application/json': { schema: { $ref: getSchemaPath(ErrorResponse) } },
    },
  };
  for (const [path, methods] of Object.entries(document.paths)) {
    const tag = path.split('/')[1] || 'app';
    for (const operation of Object.values(methods)) {
      operation.tags = [tag];
      operation.responses['4XX'] = error;
      operation.responses['5XX'] = error;
    }
  }
  SwaggerModule.setup('api/docs', app, document);
}
