import { Entity, Column, Index, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';
import { Category } from '@/modules/categories/entities/category.entity';
import { Review } from '@/modules/reviews/entities/review.entity';

@Entity('products')
@Index(['name'])
@Index(['sku'], { unique: true })
@Index(['categoryId'])
export class Product extends BaseEntity {
  @Column()
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  salePrice?: number;

  @Column({ unique: true })
  sku: string;

  @Column({ default: 0 })
  stockQuantity: number;

  @Column()
  categoryId: string;

  @Column({ type: 'simple-array', nullable: true })
  images: string[];

  @Column({ type: 'jsonb', nullable: true })
  specifications: Record<string, any>;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  averageRating: number;

  @Column({ default: 0 })
  totalReviews: number;

  @Column({ default: 0 })
  viewCount: number;

  @Column({ default: 0 })
  soldCount: number;

  @ManyToOne(() => Category, category => category.products)
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @OneToMany(() => Review, review => review.product)
  reviews: Review[];

  get isOnSale(): boolean {
    return this.salePrice !== null && this.salePrice < this.price;
  }

  get currentPrice(): number {
    return this.isOnSale ? this.salePrice : this.price;
  }

  get discountPercentage(): number {
    if (!this.isOnSale) return 0;
    return Math.round(((this.price - this.salePrice) / this.price) * 100);
  }

  get isInStock(): boolean {
    return this.stockQuantity > 0;
  }
} 