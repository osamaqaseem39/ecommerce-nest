import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';

// Feature modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProductsModule } from './modules/products/products.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { CartModule } from './modules/cart/cart.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { AdminModule } from './modules/admin/admin.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { PublicModule } from './modules/public/public.module';

// Common modules
import { CommonModule } from './common/common.module';

// Configuration
import { DatabaseConfig } from './config/database.config';
import { MongoDBConfig } from './config/mongodb.config';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Database - PostgreSQL (temporarily disabled for MongoDB testing)
    // TypeOrmModule.forRootAsync({
    //   useClass: DatabaseConfig,
    // }),

    // Database - MongoDB
    MongooseModule.forRootAsync({
      useFactory: (configService: ConfigService) => MongoDBConfig.createMongooseOptions(configService),
      inject: [ConfigService],
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
    ]),

    // Feature modules
    // AuthModule, // Temporarily disabled - requires PostgreSQL
    // UsersModule, // Temporarily disabled - requires PostgreSQL
    // ProductsModule, // Temporarily disabled - requires PostgreSQL
    // CategoriesModule, // Temporarily disabled - requires PostgreSQL
    // OrdersModule, // Temporarily disabled - requires PostgreSQL
    // ReviewsModule, // Temporarily disabled - requires PostgreSQL
    // CartModule, // Temporarily disabled - requires PostgreSQL
    // PaymentsModule, // Temporarily disabled - requires PostgreSQL
    // AdminModule, // Temporarily disabled - requires PostgreSQL
    AnalyticsModule, // MongoDB-based - should work
    PublicModule, // No database dependency - should work

    // Common modules
    CommonModule,
  ],
})
export class AppModule {} 