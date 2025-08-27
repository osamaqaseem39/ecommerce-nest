import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';

// Simple app module with only working components
import { AppSimpleModule } from './app-simple.module';

async function bootstrap() {
  const app = await NestFactory.create(AppSimpleModule);

  // Security middleware
  app.use(helmet());

  // CORS configuration
  app.enableCors({
    origin: '*',
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Ecommerce API')
    .setDescription('A comprehensive ecommerce API built with NestJS supporting both PostgreSQL and MongoDB')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('public', 'Public endpoints (no authentication required)')
    .addTag('analytics', 'Analytics and tracking endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
  console.log(`🌐 Public Page: http://localhost:${port}`);
  console.log(`💚 Health Check: http://localhost:${port}/health`);
  console.log(`📊 Analytics: http://localhost:${port}/api/v1/analytics`);
}

bootstrap(); 