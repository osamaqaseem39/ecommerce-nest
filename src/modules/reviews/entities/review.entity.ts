import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Product } from '@/modules/products/entities/product.entity';

@Entity('reviews')
@Index(['userId'])
@Index(['productId'])
@Index(['rating'])
export class Review extends BaseEntity {
  @Column()
  userId: string;

  @Column()
  productId: string;

  @Column({ type: 'int' })
  rating: number;

  @Column()
  title: string;

  @Column({ type: 'text' })
  comment: string;

  @Column({ default: false })
  isVerified: boolean;

  @Column({ default: false })
  isHelpful: boolean;

  @Column({ default: 0 })
  helpfulCount: number;

  @ManyToOne(() => User, user => user.reviews)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Product, product => product.reviews)
  @JoinColumn({ name: 'productId' })
  product: Product;

  get isPositive(): boolean {
    return this.rating >= 4;
  }

  get isNegative(): boolean {
    return this.rating <= 2;
  }

  get isNeutral(): boolean {
    return this.rating === 3;
  }
} 