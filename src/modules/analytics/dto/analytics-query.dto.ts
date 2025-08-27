import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class GetEventsByTypeDto {
  @ApiPropertyOptional({
    description: 'Type of event to filter by',
    example: 'page_view'
  })
  @IsString()
  eventType: string;

  @ApiPropertyOptional({
    description: 'Maximum number of events to return',
    example: 100,
    minimum: 1,
    maximum: 1000,
    default: 100
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(1000)
  limit?: number = 100;
}

export class GetUserEventsDto {
  @ApiPropertyOptional({
    description: 'User ID to filter events by',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsString()
  userId: string;

  @ApiPropertyOptional({
    description: 'Maximum number of events to return',
    example: 100,
    minimum: 1,
    maximum: 1000,
    default: 100
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(1000)
  limit?: number = 100;
} 