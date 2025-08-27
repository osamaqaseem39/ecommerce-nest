import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart, CartItem } from '../entities/cart.entity';
import { CartRepository } from '../repositories/cart.repository';
import { AddToCartDto } from '../dto/add-to-cart.dto';
import { UpdateCartItemDto } from '../dto/update-cart-item.dto';
import { IBaseService } from '@/common/interfaces/base-service.interface';
import { Product } from '@/modules/products/entities/product.entity';
import { User } from '@/modules/users/entities/user.entity';
import { LoggerService } from '@/common/services/logger.service';

@Injectable()
export class CartService implements IBaseService<Cart> {
  constructor(
    private readonly cartRepository: CartRepository,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly logger: LoggerService,
  ) {}

  async create(data: Partial<Cart>): Promise<Cart> {
    return await this.cartRepository.create(data);
  }

  async findById(id: string): Promise<Cart | null> {
    return await this.cartRepository.findById(id);
  }

  async findOne(id: string): Promise<Cart> {
    const cart = await this.cartRepository.findById(id);
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }
    return cart;
  }

  async findAll(): Promise<Cart[]> {
    return await this.cartRepository.findAll();
  }

  async update(id: string, data: Partial<Cart>): Promise<Cart | null> {
    return await this.cartRepository.update(id, data);
  }

  async delete(id: string): Promise<void> {
    await this.cartRepository.delete(id);
  }

  // Cart-specific methods with inventory management

  async getCart(userId: string): Promise<Cart> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const cart = await this.cartRepository.findOrCreateByUserId(userId);
    
    // Validate cart items against current stock
    await this.validateCartItems(cart);
    
    return cart;
  }

  async addToCart(userId: string, addToCartDto: AddToCartDto): Promise<Cart> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate product exists and is active
    const product = await this.productRepository.findOne({
      where: { id: addToCartDto.productId, isActive: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found or inactive');
    }

    // Check stock availability
    if (product.stockQuantity < addToCartDto.quantity) {
      throw new BadRequestException(
        `Insufficient stock for product ${product.name}. Available: ${product.stockQuantity}, Requested: ${addToCartDto.quantity}`
      );
    }

    // Get or create cart
    const cart = await this.cartRepository.findOrCreateByUserId(userId);

    // Check if product already exists in cart
    const existingCartItem = await this.cartRepository.findCartItemByProductId(
      cart.id,
      addToCartDto.productId
    );

    if (existingCartItem) {
      // Update existing cart item
      const newQuantity = existingCartItem.quantity + addToCartDto.quantity;
      
      // Check if new total quantity exceeds stock
      if (product.stockQuantity < newQuantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${product.name}. Available: ${product.stockQuantity}, Requested total: ${newQuantity}`
        );
      }

      const price = product.salePrice || product.price;
      const total = price * newQuantity;

      await this.cartRepository.updateCartItem(existingCartItem.id, {
        quantity: newQuantity,
        price,
        total,
      });
    } else {
      // Add new cart item
      const price = product.salePrice || product.price;
      const total = price * addToCartDto.quantity;

      await this.cartRepository.addItemToCart(cart.id, {
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        quantity: addToCartDto.quantity,
        price,
        total,
      });
    }

    // Recalculate cart totals
    await this.recalculateCartTotals(cart.id);

    return await this.cartRepository.getCartWithItems(cart.id);
  }

  async updateCartItem(userId: string, cartItemId: string, updateCartItemDto: UpdateCartItemDto): Promise<Cart> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get cart item
    const cartItem = await this.cartRepository.updateCartItem(cartItemId, {});
    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    // Validate cart belongs to user
    const cart = await this.cartRepository.findById(cartItem.cartId);
    if (cart.userId !== userId) {
      throw new BadRequestException('Unauthorized access to cart');
    }

    // Validate product exists and check stock
    const product = await this.productRepository.findOne({
      where: { id: cartItem.productId, isActive: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found or inactive');
    }

    if (product.stockQuantity < updateCartItemDto.quantity) {
      throw new BadRequestException(
        `Insufficient stock for product ${product.name}. Available: ${product.stockQuantity}, Requested: ${updateCartItemDto.quantity}`
      );
    }

    // Update cart item
    const price = product.salePrice || product.price;
    const total = price * updateCartItemDto.quantity;

    await this.cartRepository.updateCartItem(cartItemId, {
      quantity: updateCartItemDto.quantity,
      price,
      total,
    });

    // Recalculate cart totals
    await this.recalculateCartTotals(cart.id);

    return await this.cartRepository.getCartWithItems(cart.id);
  }

  async removeFromCart(userId: string, cartItemId: string): Promise<Cart> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get cart item
    const cartItem = await this.cartRepository.updateCartItem(cartItemId, {});
    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    // Validate cart belongs to user
    const cart = await this.cartRepository.findById(cartItem.cartId);
    if (cart.userId !== userId) {
      throw new BadRequestException('Unauthorized access to cart');
    }

    // Remove cart item
    await this.cartRepository.removeCartItem(cartItemId);

    // Recalculate cart totals
    await this.recalculateCartTotals(cart.id);

    return await this.cartRepository.getCartWithItems(cart.id);
  }

  async clearCart(userId: string): Promise<Cart> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const cart = await this.cartRepository.findByUserId(userId);
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    // Clear cart items
    await this.cartRepository.clearCart(cart.id);

    // Reset cart totals
    await this.cartRepository.updateCartTotals(cart.id, {
      subtotal: 0,
      tax: 0,
      shippingCost: 0,
      total: 0,
    });

    return await this.cartRepository.getCartWithItems(cart.id);
  }

  async validateCartItems(cart: Cart): Promise<void> {
    if (!cart.items || cart.items.length === 0) {
      return;
    }

    const validationErrors: string[] = [];

    for (const item of cart.items) {
      const product = await this.productRepository.findOne({
        where: { id: item.productId },
      });

      if (!product) {
        validationErrors.push(`Product ${item.productName} no longer exists`);
        continue;
      }

      if (!product.isActive) {
        validationErrors.push(`Product ${item.productName} is no longer available`);
        continue;
      }

      if (product.stockQuantity < item.quantity) {
        validationErrors.push(
          `Insufficient stock for ${item.productName}. Available: ${product.stockQuantity}, In cart: ${item.quantity}`
        );
        continue;
      }

      // Check if price has changed
      const currentPrice = product.salePrice || product.price;
      if (currentPrice !== item.price) {
        validationErrors.push(
          `Price for ${item.productName} has changed from $${item.price} to $${currentPrice}`
        );
      }
    }

    if (validationErrors.length > 0) {
      this.logger.warn('Cart validation errors', JSON.stringify({ cartId: cart.id, errors: validationErrors }));
      // Note: In a real application, you might want to automatically update prices or remove invalid items
    }
  }

  private async recalculateCartTotals(cartId: string): Promise<void> {
    const cart = await this.cartRepository.getCartWithItems(cartId);
    if (!cart || !cart.items) {
      return;
    }

    const subtotal = cart.items.reduce((sum, item) => sum + item.total, 0);
    const tax = subtotal * 0.1; // 10% tax
    const shippingCost = subtotal > 100 ? 0 : 10; // Free shipping over $100
    const total = subtotal + tax + shippingCost;

    await this.cartRepository.updateCartTotals(cartId, {
      subtotal,
      tax,
      shippingCost,
      total,
    });
  }
} 