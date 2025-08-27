import { NestFactory } from '@nestjs/core';
import { Module, Controller, Get } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

// Minimal controller
@Controller()
export class MinimalController {
  @Get()
  getHello() {
    return {
      message: 'Welcome to Ecommerce API',
      version: '1.0.0',
      status: 'running',
      timestamp: new Date().toISOString()
    };
  }

  @Get('health')
  getHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    };
  }
}

// Minimal module
@Module({
  controllers: [MinimalController],
})
export class MinimalModule {}

// Bootstrap function
async function bootstrap() {
  const app = await NestFactory.create(MinimalModule);

  // CORS configuration
  app.enableCors({
    origin: '*',
    credentials: true,
  });

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Ecommerce API - Minimal Version')
    .setDescription('A minimal working version of the ecommerce API')
    .setVersion('1.0')
    .addTag('minimal', 'Basic API endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port);
  
  console.log(`🚀 Minimal API is running on: http://localhost:${port}`);
  console.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
  console.log(`🌐 Welcome Page: http://localhost:${port}`);
  console.log(`💚 Health Check: http://localhost:${port}/health`);
}

bootstrap(); 