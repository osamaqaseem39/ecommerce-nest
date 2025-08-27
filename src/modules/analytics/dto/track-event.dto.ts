import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject } from 'class-validator';

export class TrackEventDto {
  @ApiProperty({
    description: 'Type of analytics event',
    example: 'page_view',
    enum: ['page_view', 'product_view', 'add_to_cart', 'purchase', 'user_login', 'search']
  })
  @IsString()
  eventType: string;

  @ApiPropertyOptional({
    description: 'User ID (if authenticated)',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({
    description: 'Session ID for tracking user journey',
    example: 'sess_abc123def456'
  })
  @IsString()
  sessionId: string;

  @ApiPropertyOptional({
    description: 'Additional event metadata',
    example: { page: '/products', referrer: 'google.com' }
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'User agent information',
    example: { browser: 'Chrome', version: '120.0.0.0', os: 'Windows 10' }
  })
  @IsOptional()
  @IsObject()
  userAgent?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'IP address of the user',
    example: '192.168.1.1'
  })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional({
    description: 'Page-specific data',
    example: { url: '/products/123', title: 'Product Details' }
  })
  @IsOptional()
  @IsObject()
  pageData?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Product-related data (for product events)',
    example: { productId: 'prod_123', category: 'electronics', price: 99.99 }
  })
  @IsOptional()
  @IsObject()
  productData?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Shopping cart data (for cart events)',
    example: { cartId: 'cart_456', itemCount: 3, total: 299.97 }
  })
  @IsOptional()
  @IsObject()
  cartData?: Record<string, any>;
} 