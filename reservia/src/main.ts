import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  setupApp(app);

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

  await app.listen(Number(config.get('PORT') ?? 3000));
}
await bootstrap();
