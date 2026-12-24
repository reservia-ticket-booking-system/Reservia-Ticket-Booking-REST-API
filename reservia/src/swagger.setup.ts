import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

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
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  for (const [path, methods] of Object.entries(document.paths)) {
    const tag = path.split('/')[1] || 'app';
    for (const operation of Object.values(methods)) {
      operation.tags = [tag];
    }
  }
  SwaggerModule.setup('api/docs', app, document);
}
