import { Entity, Column, Index, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';
import { Product } from '@/modules/products/entities/product.entity';

@Entity('categories')
@Index(['name'])
@Index(['parentId'])
export class Category extends BaseEntity {
  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ nullable: true })
  parentId?: string;

  @Column({ nullable: true })
  image?: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: 0 })
  productCount: number;

  @ManyToOne(() => Category, category => category.children)
  @JoinColumn({ name: 'parentId' })
  parent: Category;

  @OneToMany(() => Category, category => category.parent)
  children: Category[];

  @OneToMany(() => Product, product => product.category)
  products: Product[];

  get isParent(): boolean {
    return !this.parentId;
  }

  get isChild(): boolean {
    return !!this.parentId;
  }

  get fullPath(): string {
    if (this.isParent) {
      return this.name;
    }
    return `${this.parent?.name || ''} > ${this.name}`;
  }
} 