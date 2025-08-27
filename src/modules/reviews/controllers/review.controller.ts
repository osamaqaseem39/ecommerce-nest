import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewService } from '../services/review.service';
import { CreateReviewDto } from '../dto/create-review.dto';
import { UpdateReviewDto } from '../dto/update-review.dto';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/modules/auth/guards/roles.guard';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { UserRole } from '@/modules/users/entities/user.entity';
import { PaginationDto } from '@/common/dto/pagination.dto';

@ApiTags('Reviews')
@Controller('reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new review' })
  @ApiResponse({ status: 201, description: 'Review created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid data' })
  @ApiResponse({ status: 404, description: 'Product or user not found' })
  @ApiResponse({ status: 409, description: 'User has already reviewed this product' })
  async create(@Body() createReviewDto: CreateReviewDto, @Request() req) {
    return await this.reviewService.create(createReviewDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all reviews (Admin only)' })
  @ApiResponse({ status: 200, description: 'Reviews retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async findAll(@Query() paginationDto: PaginationDto) {
    return await this.reviewService.findPaginated(paginationDto);
  }

  @Get('my-reviews')
  @ApiOperation({ summary: 'Get current user reviews' })
  @ApiResponse({ status: 200, description: 'User reviews retrieved successfully' })
  async findMyReviews(@Request() req) {
    return await this.reviewService.findMyReviews(req.user.id);
  }

  @Get('product/:productId')
  @ApiOperation({ summary: 'Get reviews for a specific product' })
  @ApiResponse({ status: 200, description: 'Product reviews retrieved successfully' })
  async findByProductId(
    @Param('productId') productId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return await this.reviewService.findByProductIdPaginated(productId, paginationDto);
  }

  @Get('verified')
  @ApiOperation({ summary: 'Get verified reviews (Admin only)' })
  @ApiResponse({ status: 200, description: 'Verified reviews retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async findVerifiedReviews() {
    return await this.reviewService.findVerifiedReviews();
  }

  @Get('pending')
  @ApiOperation({ summary: 'Get pending reviews (Admin only)' })
  @ApiResponse({ status: 200, description: 'Pending reviews retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async findPendingReviews() {
    return await this.reviewService.findPendingReviews();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get review by ID' })
  @ApiResponse({ status: 200, description: 'Review retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async findOne(@Param('id') id: string) {
    return await this.reviewService.findById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update review' })
  @ApiResponse({ status: 200, description: 'Review updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - unauthorized or invalid data' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  @ApiResponse({ status: 409, description: 'Cannot update verified review' })
  async update(
    @Param('id') id: string,
    @Body() updateReviewDto: UpdateReviewDto,
    @Request() req,
  ) {
    return await this.reviewService.update(id, updateReviewDto, req.user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete review' })
  @ApiResponse({ status: 200, description: 'Review deleted successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - unauthorized' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async remove(@Param('id') id: string, @Request() req) {
    return await this.reviewService.delete(id, req.user.id);
  }

  @Post(':id/helpful')
  @ApiOperation({ summary: 'Mark review as helpful' })
  @ApiResponse({ status: 200, description: 'Review marked as helpful successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - cannot mark own review as helpful' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async markAsHelpful(@Param('id') id: string, @Request() req) {
    return await this.reviewService.markAsHelpful(id, req.user.id);
  }

  @Patch(':id/verify')
  @ApiOperation({ summary: 'Verify review (Admin only)' })
  @ApiResponse({ status: 200, description: 'Review verified successfully' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  @Roles(UserRole.ADMIN)
  async verifyReview(@Param('id') id: string) {
    return await this.reviewService.verifyReview(id);
  }

  @Patch(':id/unverify')
  @ApiOperation({ summary: 'Unverify review (Admin only)' })
  @ApiResponse({ status: 200, description: 'Review unverified successfully' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  @Roles(UserRole.ADMIN)
  async unverifyReview(@Param('id') id: string) {
    return await this.reviewService.unverifyReview(id);
  }

  @Get('product/:productId/rating')
  @ApiOperation({ summary: 'Get product average rating' })
  @ApiResponse({ status: 200, description: 'Product rating retrieved successfully' })
  async getProductAverageRating(@Param('productId') productId: string) {
    return await this.reviewService.getProductAverageRating(productId);
  }
} 