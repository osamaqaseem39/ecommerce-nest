import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AnalyticsEventDto {
  @ApiProperty({
    description: 'Unique event ID',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  id: string;

  @ApiProperty({
    description: 'Type of analytics event',
    example: 'page_view'
  })
  eventType: string;

  @ApiPropertyOptional({
    description: 'User ID (if authenticated)',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  userId?: string;

  @ApiProperty({
    description: 'Session ID for tracking user journey',
    example: 'sess_abc123def456'
  })
  sessionId: string;

  @ApiProperty({
    description: 'Event metadata',
    example: { page: '/products', referrer: 'google.com' }
  })
  metadata: Record<string, any>;

  @ApiProperty({
    description: 'User agent information',
    example: { browser: 'Chrome', version: '120.0.0.0', os: 'Windows 10' }
  })
  userAgent: Record<string, any>;

  @ApiPropertyOptional({
    description: 'IP address of the user',
    example: '192.168.1.1'
  })
  ipAddress?: string;

  @ApiProperty({
    description: 'Event timestamp',
    example: '2024-08-27T23:55:00.000Z'
  })
  timestamp: Date;

  @ApiPropertyOptional({
    description: 'Page-specific data',
    example: { url: '/products/123', title: 'Product Details' }
  })
  pageData?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Product-related data',
    example: { productId: 'prod_123', category: 'electronics', price: 99.99 }
  })
  productData?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Shopping cart data',
    example: { cartId: 'cart_456', itemCount: 3, total: 299.97 }
  })
  cartData?: Record<string, any>;
}

export class AnalyticsSummaryDto {
  @ApiProperty({
    description: 'Total number of events',
    example: 15420
  })
  totalEvents: number;

  @ApiProperty({
    description: 'Total number of unique users',
    example: 3240
  })
  uniqueUsers: number;

  @ApiProperty({
    description: 'Total number of sessions',
    example: 5670
  })
  totalSessions: number;

  @ApiProperty({
    description: 'Events by type',
    example: {
      page_view: 8500,
      product_view: 3200,
      add_to_cart: 1800,
      purchase: 920,
      user_login: 1000
    }
  })
  eventsByType: Record<string, number>;

  @ApiProperty({
    description: 'Top performing pages',
    example: [
      { page: '/products', views: 3200 },
      { page: '/home', views: 2800 },
      { page: '/categories', views: 1500 }
    ]
  })
  topPages: Array<{ page: string; views: number }>;

  @ApiProperty({
    description: 'Conversion rate',
    example: 5.8
  })
  conversionRate: number;
} 