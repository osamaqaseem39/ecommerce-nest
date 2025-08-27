import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from '../entities/review.entity';
import { ReviewRepository } from '../repositories/review.repository';
import { CreateReviewDto } from '../dto/create-review.dto';
import { UpdateReviewDto } from '../dto/update-review.dto';
import { IBaseService, IPaginatedService } from '@/common/interfaces/base-service.interface';
import { PaginationDto } from '@/common/dto/pagination.dto';
import { Product } from '@/modules/products/entities/product.entity';
import { User } from '@/modules/users/entities/user.entity';
import { LoggerService } from '@/common/services/logger.service';

@Injectable()
export class ReviewService implements IBaseService<Review>, IPaginatedService<Review> {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly logger: LoggerService,
  ) {}

  async create(createReviewDto: CreateReviewDto, userId: string): Promise<Review> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate product exists and is active
    const product = await this.productRepository.findOne({
      where: { id: createReviewDto.productId, isActive: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found or inactive');
    }

    // Check if user has already reviewed this product
    const existingReview = await this.reviewRepository.findByUserId(userId);
    const hasReviewed = existingReview.some(review => review.productId === createReviewDto.productId);
    
    if (hasReviewed) {
      throw new ConflictException('You have already reviewed this product');
    }

    // Create review
    const review = await this.reviewRepository.create({
      userId,
      productId: createReviewDto.productId,
      rating: createReviewDto.rating,
      title: createReviewDto.title,
      comment: createReviewDto.comment,
      isVerified: false, // Reviews need admin verification
      isHelpful: false,
      helpfulCount: 0,
    });

    // Update product average rating
    await this.updateProductRating(createReviewDto.productId);

    return await this.reviewRepository.findById(review.id);
  }

  async findById(id: string): Promise<Review | null> {
    return await this.reviewRepository.findById(id);
  }

  async findOne(id: string): Promise<Review> {
    const review = await this.reviewRepository.findById(id);
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return review;
  }

  async findAll(): Promise<Review[]> {
    return await this.reviewRepository.findAll();
  }

  async update(id: string, updateReviewDto: UpdateReviewDto, userId: string): Promise<Review | null> {
    const review = await this.reviewRepository.findById(id);
    if (!review) {
      throw new NotFoundException('Review not found');
    }

    // Only the review author or admin can update the review
    if (review.userId !== userId) {
      throw new BadRequestException('You can only update your own reviews');
    }

    // If review is verified, it cannot be updated
    if (review.isVerified) {
      throw new ConflictException('Cannot update verified reviews');
    }

    const updatedReview = await this.reviewRepository.update(id, updateReviewDto);

    // Update product average rating if rating changed
    if (updateReviewDto.rating && updateReviewDto.rating !== review.rating) {
      await this.updateProductRating(review.productId);
    }

    return updatedReview;
  }

  async delete(id: string, userId: string): Promise<void> {
    const review = await this.reviewRepository.findById(id);
    if (!review) {
      throw new NotFoundException('Review not found');
    }

    // Only the review author or admin can delete the review
    if (review.userId !== userId) {
      throw new BadRequestException('You can only delete your own reviews');
    }

    await this.reviewRepository.delete(id);

    // Update product average rating after deletion
    await this.updateProductRating(review.productId);
  }

  async findPaginated(paginationDto: PaginationDto): Promise<{ data: Review[]; total: number }> {
    return await this.reviewRepository.findPaginated(paginationDto);
  }

  async findWithPagination(page: number, limit: number): Promise<{
    data: Review[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return await this.reviewRepository.findWithPagination(page, limit);
  }

  async findByProductId(productId: string): Promise<Review[]> {
    return await this.reviewRepository.findByProductId(productId);
  }

  async findByProductIdPaginated(
    productId: string,
    paginationDto: PaginationDto,
  ): Promise<{ data: Review[]; total: number }> {
    return await this.reviewRepository.findByProductIdPaginated(productId, paginationDto);
  }

  async findByUserId(userId: string): Promise<Review[]> {
    return await this.reviewRepository.findByUserId(userId);
  }

  async findMyReviews(userId: string): Promise<Review[]> {
    return await this.reviewRepository.findByUserId(userId);
  }

  async findVerifiedReviews(): Promise<Review[]> {
    return await this.reviewRepository.findVerifiedReviews();
  }

  async findPendingReviews(): Promise<Review[]> {
    return await this.reviewRepository.findPendingReviews();
  }

  async markAsHelpful(reviewId: string, userId: string): Promise<Review | null> {
    const review = await this.reviewRepository.findById(reviewId);
    if (!review) {
      throw new NotFoundException('Review not found');
    }

    // Users cannot mark their own reviews as helpful
    if (review.userId === userId) {
      throw new BadRequestException('You cannot mark your own review as helpful');
    }

    return await this.reviewRepository.markAsHelpful(reviewId);
  }

  async verifyReview(reviewId: string): Promise<Review | null> {
    const review = await this.reviewRepository.findById(reviewId);
    if (!review) {
      throw new NotFoundException('Review not found');
    }

    const verifiedReview = await this.reviewRepository.verifyReview(reviewId);

    // Update product average rating when review is verified
    await this.updateProductRating(review.productId);

    return verifiedReview;
  }

  async unverifyReview(reviewId: string): Promise<Review | null> {
    const review = await this.reviewRepository.findById(reviewId);
    if (!review) {
      throw new NotFoundException('Review not found');
    }

    const unverifiedReview = await this.reviewRepository.unverifyReview(reviewId);

    // Update product average rating when review is unverified
    await this.updateProductRating(review.productId);

    return unverifiedReview;
  }

  async getProductAverageRating(productId: string): Promise<{
    averageRating: number;
    totalReviews: number;
  }> {
    return await this.reviewRepository.getProductAverageRating(productId);
  }

  private async updateProductRating(productId: string): Promise<void> {
    try {
      const { averageRating, totalReviews } = await this.reviewRepository.getProductAverageRating(productId);
      
      await this.productRepository.update(productId, {
        averageRating,
        totalReviews,
      });
    } catch (error) {
      this.logger.error('Failed to update product rating', JSON.stringify({ productId, error }));
    }
  }
} 