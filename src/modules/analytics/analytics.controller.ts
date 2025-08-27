import { Controller, Post, Get, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { Analytics } from './schemas/analytics.schema';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { UserRole } from '../users/entities/user.entity';
import { 
  TrackEventDto, 
  GetEventsByTypeDto, 
  GetUserEventsDto,
  AnalyticsEventDto,
  AnalyticsSummaryDto 
} from './dto';

@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Public()
  @Post('track')
  @ApiOperation({ 
    summary: 'Track an analytics event',
    description: 'Track user behavior and interactions for analytics purposes. This endpoint is public and can be used to monitor page views, product interactions, cart activities, and more.'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Event tracked successfully',
    type: AnalyticsEventDto
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Invalid event data provided'
  })
  async trackEvent(@Body() eventData: TrackEventDto): Promise<Analytics> {
    return this.analyticsService.trackEvent(eventData);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('events')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Get events by type (Admin only)',
    description: 'Retrieve analytics events filtered by event type. Requires admin authentication.'
  })
  @ApiQuery({ name: 'eventType', description: 'Type of event to filter by', example: 'page_view' })
  @ApiQuery({ name: 'limit', description: 'Maximum number of events to return', example: 100, required: false })
  @ApiResponse({ 
    status: 200, 
    description: 'Events retrieved successfully',
    type: [AnalyticsEventDto]
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized - Authentication required'
  })
  @ApiResponse({ 
    status: 403, 
    description: 'Forbidden - Admin role required'
  })
  async getEventsByType(
    @Query('eventType') eventType: string,
    @Query('limit') limit: number = 100
  ): Promise<Analytics[]> {
    return this.analyticsService.getEventsByType(eventType, limit);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('user-events')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Get user events (Admin only)',
    description: 'Retrieve analytics events for a specific user. Requires admin authentication.'
  })
  @ApiQuery({ name: 'userId', description: 'User ID to filter events by', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'limit', description: 'Maximum number of events to return', example: 100, required: false })
  @ApiResponse({ 
    status: 200, 
    description: 'User events retrieved successfully',
    type: [AnalyticsEventDto]
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized - Authentication required'
  })
  @ApiResponse({ 
    status: 403, 
    description: 'Forbidden - Admin role required'
  })
  async getUserEvents(
    @Query('userId') userId: string,
    @Query('limit') limit: number = 100
  ): Promise<Analytics[]> {
    return this.analyticsService.getUserEvents(userId, limit);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('summary')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Get analytics summary (Admin only)',
    description: 'Retrieve comprehensive analytics summary including total events, user counts, and performance metrics. Requires admin authentication.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Analytics summary retrieved successfully',
    type: AnalyticsSummaryDto
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized - Authentication required'
  })
  @ApiResponse({ 
    status: 403, 
    description: 'Forbidden - Admin role required'
  })
  async getAnalyticsSummary(): Promise<{
    totalEvents: number;
    eventsByType: Record<string, number>;
    recentActivity: Analytics[];
  }> {
    return this.analyticsService.getAnalyticsSummary();
  }
} 