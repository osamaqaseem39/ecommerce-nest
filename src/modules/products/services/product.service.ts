import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { ProductRepository } from '../repositories/product.repository';
import { Product } from '../entities/product.entity';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateProductDto } from '../dto/update-product.dto';
import { ProductQueryDto } from '../dto/product-query.dto';
import { IBaseService, IPaginatedService } from '@/common/interfaces/base-service.interface';

@Injectable()
export class ProductService implements IBaseService<Product>, IPaginatedService<Product> {
  constructor(private readonly productRepository: ProductRepository) {}

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOne(id);
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    
    // Increment view count
    await this.productRepository.incrementViewCount(id);
    
    return product;
  }

  async findAll(): Promise<Product[]> {
    return this.productRepository.findAll();
  }

  async create(createProductDto: CreateProductDto): Promise<Product> {
    // Check if SKU already exists
    const existingProduct = await this.productRepository.findOne(createProductDto.sku);
    if (existingProduct) {
      throw new ConflictException('Product with this SKU already exists');
    }

    return this.productRepository.create(createProductDto);
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    
    // Check if SKU is being updated and if it already exists
    if (updateProductDto.sku && updateProductDto.sku !== product.sku) {
      const existingProduct = await this.productRepository.findOne(updateProductDto.sku);
      if (existingProduct) {
        throw new ConflictException('Product with this SKU already exists');
      }
    }

    return this.productRepository.update(id, updateProductDto);
  }

  async delete(id: string): Promise<void> {
    await this.findOne(id);
    await this.productRepository.delete(id);
  }

  async findWithPagination(page: number, limit: number): Promise<{
    data: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.productRepository.findWithPagination(page, limit);
  }

  async findByCategory(categoryId: string): Promise<Product[]> {
    return this.productRepository.findByCategory(categoryId);
  }

  async findOnSale(): Promise<Product[]> {
    return this.productRepository.findOnSale();
  }

  async findFeatured(): Promise<Product[]> {
    return this.productRepository.findFeatured();
  }

  async searchProducts(query: ProductQueryDto): Promise<{
    data: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.productRepository.searchProducts(query);
  }

  async updateStockQuantity(id: string, quantity: number): Promise<void> {
    await this.findOne(id);
    await this.productRepository.updateStockQuantity(id, quantity);
  }

  async updateAverageRating(id: string, averageRating: number, totalReviews: number): Promise<void> {
    await this.findOne(id);
    await this.productRepository.updateAverageRating(id, averageRating, totalReviews);
  }

  async bulkUpdateStock(updates: { id: string; quantity: number }[]): Promise<void> {
    for (const update of updates) {
      await this.updateStockQuantity(update.id, update.quantity);
    }
  }

  async getProductStats(): Promise<{
    totalProducts: number;
    activeProducts: number;
    outOfStockProducts: number;
    onSaleProducts: number;
  }> {
    const products = await this.findAll();
    
    return {
      totalProducts: products.length,
      activeProducts: products.filter(p => p.isActive).length,
      outOfStockProducts: products.filter(p => !p.isInStock).length,
      onSaleProducts: products.filter(p => p.isOnSale).length,
    };
  }
} 