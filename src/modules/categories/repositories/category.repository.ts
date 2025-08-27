import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../entities/category.entity';
import { IBaseRepository } from '@/common/interfaces/base-repository.interface';

@Injectable()
export class CategoryRepository implements IBaseRepository<Category> {
  constructor(
    @InjectRepository(Category)
    private readonly repository: Repository<Category>,
  ) {}

  async findOne(id: string): Promise<Category | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['parent', 'children', 'products'],
    });
  }

  async findAll(): Promise<Category[]> {
    return this.repository.find({
      relations: ['parent', 'children'],
      where: { isActive: true },
    });
  }

  async create(data: Partial<Category>): Promise<Category> {
    const category = this.repository.create(data);
    return this.repository.save(category);
  }

  async update(id: string, data: Partial<Category>): Promise<Category> {
    await this.repository.update(id, data);
    return this.findOne(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async findByIds(ids: string[]): Promise<Category[]> {
    return this.repository.findByIds(ids);
  }

  async findParents(): Promise<Category[]> {
    return this.repository.find({
      where: { parentId: null, isActive: true },
      relations: ['children'],
    });
  }

  async findChildren(parentId: string): Promise<Category[]> {
    return this.repository.find({
      where: { parentId, isActive: true },
      relations: ['parent'],
    });
  }

  async findWithProductCount(): Promise<Category[]> {
    return this.repository
      .createQueryBuilder('category')
      .leftJoin('category.products', 'product')
      .addSelect('COUNT(product.id)', 'productCount')
      .where('category.isActive = :isActive', { isActive: true })
      .groupBy('category.id')
      .getMany();
  }

  async updateProductCount(id: string, count: number): Promise<void> {
    await this.repository.update(id, { productCount: count });
  }
} 