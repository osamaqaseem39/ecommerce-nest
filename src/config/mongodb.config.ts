import { MongooseModuleOptions } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';

export class MongoDBConfig {
  static createMongooseOptions(configService: ConfigService): MongooseModuleOptions {
    return {
      uri: configService.get<string>('MONGODB_URI', 'mongodb://localhost:27017/ecommerce'),
      connectionFactory: (connection) => {
        connection.on('connected', () => {
          console.log('✅ MongoDB connected successfully');
        });
        connection.on('error', (error) => {
          console.error('❌ MongoDB connection error:', error);
        });
        connection.on('disconnected', () => {
          console.log('⚠️ MongoDB disconnected');
        });
        return connection;
      },
    };
  }
} 