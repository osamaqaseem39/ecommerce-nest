import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from '../entities/review.entity';
import { IBaseRepository, IPaginatedRepository } from '@/common/interfaces/base-repository.interface';
import { PaginationDto } from '@/common/dto/pagination.dto';

@Injectable()
export class ReviewRepository implements IBaseRepository<Review>, IPaginatedRepository<Review> {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
  ) {}

  async create(data: Partial<Review>): Promise<Review> {
    const review = this.reviewRepository.create(data);
    return await this.reviewRepository.save(review);
  }

  async findById(id: string): Promise<Review | null> {
    return await this.reviewRepository.findOne({
      where: { id },
      relations: ['user', 'product'],
    });
  }

  async findOne(id: string): Promise<Review> {
    const review = await this.findById(id);
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return review;
  }

  async findByIds(ids: string[]): Promise<Review[]> {
    return await this.reviewRepository.findByIds(ids);
  }

  async findAll(): Promise<Review[]> {
    return await this.reviewRepository.find({
      relations: ['user', 'product'],
    });
  }

  async update(id: string, data: Partial<Review>): Promise<Review | null> {
    await this.reviewRepository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    const result = await this.reviewRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Review not found');
    }
  }

  async findPaginated(paginationDto: PaginationDto): Promise<{ data: Review[]; total: number }> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.reviewRepository.findAndCount({
      relations: ['user', 'product'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { data, total };
  }

  async findWithPagination(page: number, limit: number): Promise<{
    data: Review[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;

    const [data, total] = await this.reviewRepository.findAndCount({
      relations: ['user', 'product'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    const totalPages = Math.ceil(total / limit);

    return { data, total, page, limit, totalPages };
  }

  async findByProductId(productId: string): Promise<Review[]> {
    return await this.reviewRepository.find({
      where: { productId, isVerified: true },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByUserId(userId: string): Promise<Review[]> {
    return await this.reviewRepository.find({
      where: { userId },
      relations: ['product'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByProductIdPaginated(
    productId: string,
    paginationDto: PaginationDto,
  ): Promise<{ data: Review[]; total: number }> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.reviewRepository.findAndCount({
      where: { productId, isVerified: true },
      relations: ['user'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { data, total };
  }

  async findVerifiedReviews(): Promise<Review[]> {
    return await this.reviewRepository.find({
      where: { isVerified: true },
      relations: ['user', 'product'],
      order: { createdAt: 'DESC' },
    });
  }

  async findPendingReviews(): Promise<Review[]> {
    return await this.reviewRepository.find({
      where: { isVerified: false },
      relations: ['user', 'product'],
      order: { createdAt: 'DESC' },
    });
  }

  async getProductAverageRating(productId: string): Promise<{
    averageRating: number;
    totalReviews: number;
  }> {
    const result = await this.reviewRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'averageRating')
      .addSelect('COUNT(review.id)', 'totalReviews')
      .where('review.productId = :productId', { productId })
      .andWhere('review.isVerified = :isVerified', { isVerified: true })
      .getRawOne();

    return {
      averageRating: parseFloat(result?.averageRating || '0'),
      totalReviews: parseInt(result?.totalReviews || '0'),
    };
  }

  async markAsHelpful(reviewId: string): Promise<Review | null> {
    await this.reviewRepository.increment({ id: reviewId }, 'helpfulCount', 1);
    return await this.findById(reviewId);
  }

  async verifyReview(reviewId: string): Promise<Review | null> {
    await this.reviewRepository.update(reviewId, { isVerified: true });
    return await this.findById(reviewId);
  }

  async unverifyReview(reviewId: string): Promise<Review | null> {
    await this.reviewRepository.update(reviewId, { isVerified: false });
    return await this.findById(reviewId);
  }
} 