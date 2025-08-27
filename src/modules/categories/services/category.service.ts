import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { CategoryRepository } from '../repositories/category.repository';
import { Category } from '../entities/category.entity';
import { CreateCategoryDto } from '../dto/create-category.dto';
import { UpdateCategoryDto } from '../dto/update-category.dto';
import { IBaseService } from '@/common/interfaces/base-service.interface';

@Injectable()
export class CategoryService implements IBaseService<Category> {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async findOne(id: string): Promise<Category> {
    const category = await this.categoryRepository.findOne(id);
    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }
    return category;
  }

  async findAll(): Promise<Category[]> {
    return this.categoryRepository.findAll();
  }

  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    // Check if parent category exists if parentId is provided
    if (createCategoryDto.parentId) {
      const parentCategory = await this.categoryRepository.findOne(createCategoryDto.parentId);
      if (!parentCategory) {
        throw new NotFoundException('Parent category not found');
      }
    }

    return this.categoryRepository.create(createCategoryDto);
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);
    
    // Check if parent category exists if parentId is being updated
    if (updateCategoryDto.parentId && updateCategoryDto.parentId !== category.parentId) {
      const parentCategory = await this.categoryRepository.findOne(updateCategoryDto.parentId);
      if (!parentCategory) {
        throw new NotFoundException('Parent category not found');
      }
      
      // Prevent circular reference
      if (updateCategoryDto.parentId === id) {
        throw new ConflictException('Category cannot be its own parent');
      }
    }

    return this.categoryRepository.update(id, updateCategoryDto);
  }

  async delete(id: string): Promise<void> {
    const category = await this.findOne(id);
    
    // Check if category has children
    if (category.children && category.children.length > 0) {
      throw new ConflictException('Cannot delete category with subcategories');
    }
    
    // Check if category has products
    if (category.products && category.products.length > 0) {
      throw new ConflictException('Cannot delete category with products');
    }

    await this.categoryRepository.delete(id);
  }

  async findParents(): Promise<Category[]> {
    return this.categoryRepository.findParents();
  }

  async findChildren(parentId: string): Promise<Category[]> {
    await this.findOne(parentId); // Verify parent exists
    return this.categoryRepository.findChildren(parentId);
  }

  async findWithProductCount(): Promise<Category[]> {
    return this.categoryRepository.findWithProductCount();
  }

  async updateProductCount(id: string, count: number): Promise<void> {
    await this.findOne(id);
    await this.categoryRepository.updateProductCount(id, count);
  }

  async getCategoryTree(): Promise<Category[]> {
    const categories = await this.categoryRepository.findAll();
    return this.buildCategoryTree(categories);
  }

  private buildCategoryTree(categories: Category[], parentId?: string): Category[] {
    return categories
      .filter(category => category.parentId === parentId)
      .map(category => ({
        ...category,
        children: this.buildCategoryTree(categories, category.id),
      })) as Category[];
  }
} 