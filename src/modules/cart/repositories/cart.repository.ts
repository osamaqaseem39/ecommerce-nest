import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart, CartItem } from '../entities/cart.entity';
import { IBaseRepository } from '@/common/interfaces/base-repository.interface';

@Injectable()
export class CartRepository implements IBaseRepository<Cart> {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
  ) {}

  async create(data: Partial<Cart>): Promise<Cart> {
    const cart = this.cartRepository.create(data);
    return await this.cartRepository.save(cart);
  }

  async findById(id: string): Promise<Cart | null> {
    return await this.cartRepository.findOne({
      where: { id },
      relations: ['items'],
    });
  }

  async findOne(id: string): Promise<Cart> {
    const cart = await this.findById(id);
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }
    return cart;
  }

  async findByIds(ids: string[]): Promise<Cart[]> {
    return await this.cartRepository.findByIds(ids);
  }

  async findAll(): Promise<Cart[]> {
    return await this.cartRepository.find({
      relations: ['items'],
    });
  }

  async update(id: string, data: Partial<Cart>): Promise<Cart | null> {
    await this.cartRepository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    const result = await this.cartRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Cart not found');
    }
  }

  async findByUserId(userId: string): Promise<Cart | null> {
    return await this.cartRepository.findOne({
      where: { userId },
      relations: ['items'],
    });
  }

  async findOrCreateByUserId(userId: string): Promise<Cart> {
    let cart = await this.findByUserId(userId);
    
    if (!cart) {
      cart = await this.create({
        userId,
        subtotal: 0,
        tax: 0,
        shippingCost: 0,
        total: 0,
      });
    }
    
    return cart;
  }

  async addItemToCart(cartId: string, itemData: Partial<CartItem>): Promise<CartItem> {
    const cartItem = this.cartItemRepository.create({
      ...itemData,
      cartId,
    });
    return await this.cartItemRepository.save(cartItem);
  }

  async updateCartItem(cartItemId: string, data: Partial<CartItem>): Promise<CartItem | null> {
    await this.cartItemRepository.update(cartItemId, data);
    return await this.cartItemRepository.findOne({
      where: { id: cartItemId },
    });
  }

  async removeCartItem(cartItemId: string): Promise<boolean> {
    const result = await this.cartItemRepository.delete(cartItemId);
    return result.affected > 0;
  }

  async findCartItemByProductId(cartId: string, productId: string): Promise<CartItem | null> {
    return await this.cartItemRepository.findOne({
      where: { cartId, productId },
    });
  }

  async clearCart(cartId: string): Promise<void> {
    await this.cartItemRepository.delete({ cartId });
  }

  async updateCartTotals(cartId: string, totals: {
    subtotal: number;
    tax: number;
    shippingCost: number;
    total: number;
  }): Promise<Cart | null> {
    await this.cartRepository.update(cartId, totals);
    return await this.findById(cartId);
  }

  async getCartWithItems(cartId: string): Promise<Cart | null> {
    return await this.cartRepository.findOne({
      where: { id: cartId },
      relations: ['items'],
    });
  }
} 