import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Product } from '../entities/product.entity';
import { IBaseRepository, IPaginatedRepository } from '@/common/interfaces/base-repository.interface';
import { ProductQueryDto } from '../dto/product-query.dto';

@Injectable()
export class ProductRepository implements IBaseRepository<Product>, IPaginatedRepository<Product> {
  constructor(
    @InjectRepository(Product)
    private readonly repository: Repository<Product>,
  ) {}

  async findOne(id: string): Promise<Product | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['category', 'reviews'],
    });
  }

  async findAll(): Promise<Product[]> {
    return this.repository.find({
      relations: ['category'],
      where: { isActive: true },
    });
  }

  async create(data: Partial<Product>): Promise<Product> {
    const product = this.repository.create(data);
    return this.repository.save(product);
  }

  async update(id: string, data: Partial<Product>): Promise<Product> {
    await this.repository.update(id, data);
    return this.findOne(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async findByIds(ids: string[]): Promise<Product[]> {
    return this.repository.findByIds(ids);
  }

  async findWithPagination(page: number, limit: number): Promise<{
    data: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const [data, total] = await this.repository.findAndCount({
      relations: ['category'],
      where: { isActive: true },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByCategory(categoryId: string): Promise<Product[]> {
    return this.repository.find({
      where: { categoryId, isActive: true },
      relations: ['category'],
    });
  }

  async findOnSale(): Promise<Product[]> {
    return this.repository
      .createQueryBuilder('product')
      .where('product.salePrice IS NOT NULL')
      .andWhere('product.salePrice < product.price')
      .andWhere('product.isActive = :isActive', { isActive: true })
      .andWhere('product.stockQuantity > 0')
      .getMany();
  }

  async findFeatured(): Promise<Product[]> {
    return this.repository
      .createQueryBuilder('product')
      .where('product.isActive = :isActive', { isActive: true })
      .andWhere('product.averageRating >= :minRating', { minRating: 4.0 })
      .andWhere('product.stockQuantity > 0')
      .orderBy('product.averageRating', 'DESC')
      .addOrderBy('product.soldCount', 'DESC')
      .take(10)
      .getMany();
  }

  async searchProducts(query: ProductQueryDto): Promise<{
    data: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const queryBuilder = this.repository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .where('product.isActive = :isActive', { isActive: true });

    // Search term
    if (query.search) {
      queryBuilder.andWhere(
        '(product.name ILIKE :search OR product.description ILIKE :search)',
        { search: `%${query.search}%` }
      );
    }

    // Category filter
    if (query.categoryId) {
      queryBuilder.andWhere('product.categoryId = :categoryId', { categoryId: query.categoryId });
    }

    // Price range filter
    if (query.minPrice !== undefined) {
      queryBuilder.andWhere('product.price >= :minPrice', { minPrice: query.minPrice });
    }

    if (query.maxPrice !== undefined) {
      queryBuilder.andWhere('product.price <= :maxPrice', { maxPrice: query.maxPrice });
    }

    // On sale filter
    if (query.onSale) {
      queryBuilder.andWhere('product.salePrice IS NOT NULL')
        .andWhere('product.salePrice < product.price');
    }

    // In stock filter
    if (query.inStock) {
      queryBuilder.andWhere('product.stockQuantity > 0');
    }

    // Sorting
    if (query.sortBy) {
      const sortOrder = query.sortOrder || 'ASC';
      queryBuilder.orderBy(`product.${query.sortBy}`, sortOrder);
    } else {
      queryBuilder.orderBy('product.createdAt', 'DESC');
    }

    // Pagination
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    queryBuilder.skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateStockQuantity(id: string, quantity: number): Promise<void> {
    await this.repository
      .createQueryBuilder()
      .update(Product)
      .set({ stockQuantity: quantity })
      .where('id = :id', { id })
      .execute();
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.repository
      .createQueryBuilder()
      .update(Product)
      .set({ viewCount: () => 'viewCount + 1' })
      .where('id = :id', { id })
      .execute();
  }

  async updateAverageRating(id: string, averageRating: number, totalReviews: number): Promise<void> {
    await this.repository.update(id, { averageRating, totalReviews });
  }
} 