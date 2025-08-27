import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Security middleware
  app.use(helmet());

  // CORS configuration
  app.enableCors({
    origin: configService.get('CORS_ORIGIN', '*'),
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
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management endpoints')
    .addTag('products', 'Product management endpoints')
    .addTag('categories', 'Category management endpoints')
    .addTag('orders', 'Order management endpoints')
    .addTag('reviews', 'Review management endpoints')
    .addTag('cart', 'Shopping cart endpoints')
    .addTag('payments', 'Payment processing endpoints')
    .addTag('admin', 'Admin management endpoints')
    .addTag('analytics', 'Analytics and tracking endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = configService.get('PORT', 3000);
  await app.listen(port);
  
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
  console.log(`🌐 Public Page: http://localhost:${port}`);
  console.log(`💚 Health Check: http://localhost:${port}/health`);
  console.log(`📊 Analytics: http://localhost:${port}/api/v1/analytics`);
}

bootstrap(); 